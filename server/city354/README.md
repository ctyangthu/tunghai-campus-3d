# 臺中市公車 354 即時位置端點（提案）

東海大學 3D 校園地圖（`https://ctyangthu.github.io/tunghai-campus-3d/`）的公車圖層已能顯示校車即時位置，下一步要讓臺中市公車 354 駛入校園時也出現在地圖上。

354 的即時 GPS 來自交通部 TDX 運輸資料流通服務。TDX 不帶金鑰時每個 IP 每天只能呼叫 20 次，帶金鑰則不能把金鑰放在公開網頁裡。因此請 `gis.th-thu.com` 在伺服器端以 TDX 金鑰取得資料，再以和 `/api/bus/vehicles.geojson` 相同的方式提供給地圖。地圖端已完成，端點上線後即可發布。

## 請求

```http
GET https://gis.th-thu.com/api/bus/city354.geojson
```

| 項目 | 規格 |
| --- | --- |
| 驗證 | 免登入、免 API key |
| 參數 | 無。一次取得 354 全線行駛中車輛的完整快照 |
| 瀏覽器來源 | 允許 `https://ctyangthu.github.io` 跨站讀取，並以 `Access-Control-Expose-Headers` 開放 `Retry-After` |
| 更新頻率 | 伺服器每 20 秒向 TDX 取一次。地圖在上一個請求完成後至少 20 秒才再請求 |
| 用量限制 | 與 `vehicles.geojson` 相同（同一公網 IP 每 20 秒 1 次、同時 1 個），但**兩個端點分開計算**，因為地圖會同時讀兩者 |
| 超限 | `429`，`Retry-After: 20`，內容 `{"error":"rate_or_concurrency_limit","retryAfter":20}` |

## 回應

HTTP `200`，`application/geo+json`。以下是 2026-12-01 16:33 實際取得的一筆 TDX 資料轉換後的結果。

```json
{
  "type": "FeatureCollection",
  "fetchedAt": "2026-12-01T08:33:50Z",
  "route": "354",
  "features": [
    {
      "type": "Feature",
      "id": "EAL-1382",
      "geometry": { "type": "Point", "coordinates": [120.625176, 24.181928] },
      "properties": {
        "route": "354",
        "plate": "EAL-1382",
        "direction": 0,
        "toward": "水湳轉運中心",
        "speed": 35,
        "azimuth": 112,
        "gpsTime": "2026-12-01T08:33:23.000Z"
      }
    }
  ]
}
```

| 欄位 | 說明 |
| --- | --- |
| `fetchedAt` | 伺服器上次成功取得 TDX 資料的時間（UTC）。TDX 失敗時保留上一份快照，這個值不變 |
| `features` | 354 全線行駛中的車輛，每個車號一筆。`[]` 代表目前沒有定位。地圖只畫出地圖範圍內的車，其餘計入「全線行駛中」 |
| `id`、`properties.plate` | 車號（TDX `PlateNumb`） |
| `geometry.coordinates` | `[經度, 緯度]`（TDX `BusPosition.PositionLon`、`PositionLat`） |
| `properties.direction` | TDX `Direction`：`0` 東海路思義教堂 → 水湳轉運中心，`1` 反向 |
| `properties.toward` | 行駛方向的終點站名（依 TDX `Bus/Route` 的起訖站） |
| `properties.speed` | 車速，公里／小時（TDX `Speed`），可為 `null` |
| `properties.azimuth` | 方位角，度，正北為 0、順時針（TDX `Azimuth`），地圖用來決定車頭方向，可為 `null` |
| `properties.gpsTime` | 該車最後一筆 GPS 定位時間，轉為 UTC ISO 8601（TDX `GPSTime` 為 +08:00） |

## 伺服器端取得 TDX 資料

1. 在 TDX 註冊會員並建立 API 金鑰（Client Id、Client Secret）。金鑰只存在伺服器。
2. 以 client credentials 換取 access token，並快取到過期前再更新：
   `POST https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token`，表單 `grant_type=client_credentials&client_id=…&client_secret=…`。
3. 每 20 秒（上一次完成後）呼叫：
   `GET https://tdx.transportdata.tw/api/basic/v2/Bus/RealTimeByFrequency/City/Taichung/354?$format=JSON`，標頭 `Authorization: Bearer <token>`。
4. 只保留 `RouteName.Zh_tw` 為 `354` 的資料；同一車號有多筆時取 `GPSTime` 最新的一筆；座標或時間無效的資料略過。
5. 依上表轉為 GeoJSON。TDX 回應失敗時保留上一份快照。

每 20 秒呼叫一次約為每日 4,320 次，另加換取 token 的次數。請依 TDX 會員方案確認額度；若額度不足，可放寬為每 30 秒一次，地圖不需修改。

## 參考實作

同目錄的 `relay.mjs` 是不需要套件的 Node.js（18 以上）參考實作，涵蓋上述取得、轉換、CORS、每 IP 20 秒限制、`429` 與 `405` 回應：

```sh
TDX_CLIENT_ID=… TDX_CLIENT_SECRET=… PORT=8354 node relay.mjs
```

若既有服務已有自己的框架與限流機制，只需沿用其中的 `toGeoJSON()` 轉換即可。

## 地圖端行為（已完成）

地圖端目前以 `src/live-bus.js` 的 `cityFeedEnabled = false` 關閉，端點上線並測試後改為 `true` 即啟用。

- 開啟公車圖層時，每 20 秒（上一次完成後）讀取一次；分頁切到背景或關閉圖層時停止。
- 收到 `429` 依 `Retry-After` 等待；其他失敗保留上一份資料並註明。
- 端點回傳 `404` 時，該頁面不再請求 354 資料，面板也不顯示 354 即時區塊。
- 354 公車以紫色的 12 公尺公車模型與「354 · 幾分鐘前」標籤顯示，貼齊地圖上的 354 路線並朝行駛方向；最後定位超過 5 分鐘的車輛以灰色標示。
