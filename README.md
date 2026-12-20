# 東海大學 3D 校園

互動導覽涵蓋臺中東海大學的第一、第二教學區，可旋轉、縮放並選取 93 處地標。既有地標的名稱、編號與分區依東海大學校園地圖，另收錄未編號的智匯樓概念提案。

頁面採滿版配置：地圖填滿視窗，右側地標面板可用地圖右上角的按鈕收合，地圖控制列另有全螢幕按鈕；手機上地圖占滿寬度、約四分之三螢幕高度，地標面板在下方。

An English version is at [/en/](https://ctyangthu.github.io/tunghai-campus-3d/en/): the same 3D campus with English interface, landmark names and descriptions.

- [開啟 3D 校園](https://ctyangthu.github.io/tunghai-campus-3d/) · [English version](https://ctyangthu.github.io/tunghai-campus-3d/en/)
- [智匯樓（提案）](https://ctyangthu.github.io/tunghai-campus-3d/?place=zhihui-hall) · [與管理學院相對位置](https://ctyangthu.github.io/tunghai-campus-3d/?view=690,-400,265,0.18,0.86) · [Zhihui Hall (Proposed)](https://ctyangthu.github.io/tunghai-campus-3d/en/?place=zhihui-hall)
- [近看文理大道](https://ctyangthu.github.io/tunghai-campus-3d/?place=w367700897)
- [近看校友鐘樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=n2358488959)
- [近看美術系館](https://ctyangthu.github.io/tunghai-campus-3d/?place=w367198636)
- [近看省政研究大樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=w226831045)
- [近看新建學生宿舍](https://ctyangthu.github.io/tunghai-campus-3d/?place=w1344753003)
- [近看楊瑞祥綜合活動大樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=yang-activity-center)
- [近看 400 公尺田徑場](https://ctyangthu.github.io/tunghai-campus-3d/?place=r5467507)
- [近看東海路 136 號教師宿舍](https://ctyangthu.github.io/tunghai-campus-3d/?place=faculty-residence-136)
- [近看 B House 教職員宿舍（東海路 24 號）](https://ctyangthu.github.io/tunghai-campus-3d/?place=faculty-house-b) · [學人宿舍](https://ctyangthu.github.io/tunghai-campus-3d/?place=scholars-residence) · [鳥瞰教職員宿舍區](https://ctyangthu.github.io/tunghai-campus-3d/?view=130,200,380,0.5,0.75)
- [近看小王子玫瑰園](https://ctyangthu.github.io/tunghai-campus-3d/?place=w1507803521)
- [公車路線（校園公車與臺中市公車 354）](https://ctyangthu.github.io/tunghai-campus-3d/?bus=1)
- [近看圖書館總館](https://ctyangthu.github.io/tunghai-campus-3d/?place=w367196899)
- [近看康敦樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=w227124380)
- [近看中正紀念堂入口](https://ctyangthu.github.io/tunghai-campus-3d/?place=w367195941) · [近看大智慧科技大樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=w1302996436) · [近看行政中心](https://ctyangthu.github.io/tunghai-campus-3d/?place=administration-center) · [近看行政大樓](https://ctyangthu.github.io/tunghai-campus-3d/?place=w368304652) · [近看管理學院](https://ctyangthu.github.io/tunghai-campus-3d/?place=w226829984) · [近看智慧碳中和園區](https://ctyangthu.github.io/tunghai-campus-3d/?place=carbon-neutrality-park)
- [近看大門與校名塔](https://ctyangthu.github.io/tunghai-campus-3d/?place=n5439892666)
- [近看第二教學區校門](https://ctyangthu.github.io/tunghai-campus-3d/?place=second-teaching-area-gate)
- [鳥瞰男生宿舍區](https://ctyangthu.github.io/tunghai-campus-3d/?view=-470,-245,150,0.3,0.6) · [鳥瞰女生宿舍區](https://ctyangthu.github.io/tunghai-campus-3d/?view=-320,165,140,0.35,0.55)

選擇地標後，可在資料卡查看建築特徵。14 處建物另附 Google Maps 鳥瞰連結，可逐棟比對模型和實景。

網址參數 `?view=x,z,寬度,方位角,仰角` 可直接開啟任意視角，x、z 為場景公尺座標（x 向東、z 向南），方位角與仰角以弧度表示，可省略。

<a id="zhihui-hall"></a>
## 智匯樓（AI 教學研究大樓概念提案）

智匯樓概念設計以第二教學區管理學院北側的停車場為基地。選取「智匯樓（提案）」或「管理學院」後，可在地標資料卡切換提案與原停車場，從同一視角比較。樓名、配置及高程均為示意。

- 以原提案基地圖的 12 個轉角對應 OpenStreetMap 停車場 [w227135312](https://www.openstreetmap.org/way/227135312)。裙樓西北角位於校園模型公尺座標 (655.3, −483.5)，長軸由東向南轉 16.5°，面向力行路。
- 裙樓 90 × 31.5 公尺，東端為高 19 公尺的三層挑空光廳。西側塔樓 54 × 27 公尺，地上 12 層，主屋頂高 52.8 公尺。塔樓頂部兩層以古銅色外框圍出空中花園。
- `src/zhihui-building.js` 以實例化幾何繪製原外觀模型。`src/zhihui-site.js` 將建築、基座及入口階梯銜接地圖的近似坡地。只在顯示提案時裁切基座下的地表，保留原始地形、道路與公車資料。街景及高程均未經實地測量。

## 建置

執行 `npm ci` 和 `npm run build`，然後以支援 WebGL 2 的瀏覽器開啟 `docs/index.html`（中文）或 `docs/en/index.html`（英文）。直接從磁碟開啟時瀏覽器不會載入圖書館模型，會顯示手工建模的圖書館；要看完整模型，請在 `docs/` 啟動本機伺服器（例如 `python3 -m http.server`）。

`docs/index.html` 與 `docs/en/index.html` 是建置產物，不納入版本控制。GitHub Actions（`.github/workflows/pages.yml`）在每次推送到 `main` 時重新建置，並把 `docs/` 發布到 GitHub Pages；pull request 只建置不發布。儲存庫的 Settings → Pages → Build and deployment 的 Source 須設為「GitHub Actions」。

## 資料產生

`npm run build` 只把 `src/` 與資料檔打包成 `docs/index.html` 與 `docs/en/index.html`，兩頁共用同一份程式，各自以 `__LANG__` 編譯。介面文字在 `src/i18n.js`，地標的英文說明與分區在 `src/places-en.js`；新增地標時須同時補上英文說明，否則建置會失敗。資料檔由 `scripts/` 內的腳本重建，需要 Node.js 22 以上。下載的原始資料暫存在 `.cache/`，不納入版本控制。

| 資料檔 | 指令 | 來源 | 與目前發布版比對 |
| --- | --- | --- | --- |
| `data/terrain.json` | `npm run data:terrain` | Mapzen Terrain Tiles，zoom 14，雙線性取樣 | 逐位元相同 |
| `docs/data/campus-geo.json` | `npm run data:osm` | OpenStreetMap | 校界、315 棟建物、135 塊土地、22 處標籤、樹木皆相同；道路 374 段中 323 段相同 |
| `data/campus-extras.json` | `npm run data:extras` | OpenStreetMap 中未標為建物的設施：學生福音中心、養雞場雞舍、馬場 | 新增 |
| `data/roof-colors.json` | `npm run data:roofs` | 國土測繪中心 2024 年正射影像，逐棟取樣屋頂顏色（需 Python 3 與 Pillow） | 新增 |
| `data/luce-chapel.json` | `npm run chapel:export`、`npm run chapel:import <檔案>` | 教堂模型，經 glTF 編輯 | 匯出再匯入逐位元相同 |

### 地圖資料（OpenStreetMap）

`npm run data:osm` 先以 `scripts/fetch-osm.mjs` 下載校園周邊資料，再以 `scripts/build-geo.mjs` 產生 `docs/data/campus-geo.json`。下載預設使用 Overpass，並以 `scripts/config.mjs` 的 `osmDate` 固定快照日期；無法連線時改用 OSM API，只能取得當下資料。加上 `--latest` 取用 Overpass 最新資料，或以 `--source=api` 指定 OSM API。

取捨規則集中在 `scripts/geo-rules.mjs`，包括：

- 建物與土地的篩選：中心點須在校界內或距校界 8 公尺（土地為 5 公尺）以內，並排除過小的面積。
- 建物高度：有 `building:levels` 時每層 3.25 公尺。其餘依地標高度表、建物類型或占地面積估計；第一教學區的低層校舍為 7 公尺。
- 道路寬度與裁切方式。
- 地標標籤清單。

道路的原始裁切與簡化步驟沒有留下紀錄，腳本以文件化的規則近似。差異集中在校界外緣的裁切位置與少數校內短步道。取代發布版之前，請先比對：

```sh
node scripts/fetch-osm.mjs
node scripts/build-geo.mjs --out=.cache/campus-geo.json
node scripts/compare-geo.mjs docs/data/campus-geo.json .cache/campus-geo.json --verbose
```

地圖資料與地形沿用發布時的兩種等距圓柱投影，兩者在場景邊緣相差約 1.5 公尺，說明見 `scripts/lib/projection.mjs`。若透過 HTTPS proxy 連線，Node.js 22.21 以上需設定 `NODE_USE_ENV_PROXY=1`。

### 路思義教堂模型

`data/luce-chapel.json` 依材質分組，儲存 Float32 頂點、法向量與 Uint16 索引。最初產生這些曲面的程式沒有保留，因此這個 JSON 檔就是模型原始檔。編輯時執行 `npm run chapel:export` 匯出 `.cache/luce-chapel.gltf`，在 Blender 等工具修改後匯出 `.gltf` 或 `.glb`，再執行 `npm run chapel:import <檔案>` 寫回。匯入時會合併同材質的網格、套用節點變換，並為缺少法向量的網格補算。

## 資料來源

- 校園配置與地標名稱參考東海大學。 [校園地圖](https://thupr.thu.edu.tw/traffic.php)
- 道路、建物輪廓與地表配置取自 © OpenStreetMap contributors。這些資料的整理版本 `docs/data/campus-geo.json` 依 ODbL 1.0 開放。 [資料檔](docs/data/campus-geo.json) · [OpenStreetMap 著作權資訊](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- 地形使用 Mapzen Terrain Tiles，SRTM 資料由美國地質調查局提供。本場景取樣並略為加強垂直起伏。 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)
- 教堂曲面依線稿重建。美術系館的清水混凝土、入口與植生曲面參考建築專文和攝影。建築高度、造型細節與植栽為近似建模。 [臺中市政府建築專文](https://www.taichung.gov.tw/media/271345/5102811383171.pdf) · [Shawn Liu 建築攝影](https://www.shawnliustudio.com/tunghai-university-dept-of-fine-art)
- 省政研究大樓沿用地圖輪廓。紅磚立面、入口雨棚、玻璃格窗及深色坡屋頂參考外觀照與公開空拍。 [外觀照片](https://commons.wikimedia.org/wiki/File:%E7%9C%81%E6%94%BF%E7%A0%94%E7%A9%B6%E5%A4%A7%E6%A8%93.jpg) · [空拍來源，第 6 頁](https://ilabor.ntpc.gov.tw/ckeditor/downloadFile/629301842?serverName=00249f5a-49d5-47e4-9481-f0be739637df)
- 宿舍 32、33 棟保留 OpenStreetMap 輪廓，依建築師公布的地上九層、29.85 公尺重建。 [校方沿革](https://sustainable.thu.edu.tw/public/cat1-1/) · [建築師作品資料](https://www.twarchitect.org.tw/works/東海大學學生宿舍/)
- 楊瑞祥綜合活動大樓以國土測繪中心 2024 年正射影像的施工基礎定位，並參考校方 2026 年外觀照片近似建模。田徑場跑道色澤依校方照片更新。 [國土測繪中心圖資](https://maps.nlsc.gov.tw/S09SOA/pro/Wmts_ajax_main.jsp) · [校方場館照片](https://thupr.thu.edu.tw/newsdetail.php?c=60&id=53630)
- 建物屋頂顏色取自國土測繪中心 2024 年正射影像：`scripts/build-roof-colors.py` 在每棟建物輪廓內取屋頂像素的中位數，略去邊緣、樹冠與陰影。牆面顏色、樓高與屋頂形式仍為近似。依校園地圖逐號比對後，補上地圖資料未標為建物的學生福音中心、養雞場雞舍與馬場，並依影像繪出第二教學區運動場的內野紅土。 [國土測繪中心正射影像](https://maps.nlsc.gov.tw/)
- 地標的名稱、編號與五個分區依東海大學校園地圖（教學行政區、生活機能區、附屬學校區、學生宿舍及教職員宿舍區、其他區），未編號的校門與景點另列一組。校園地圖的 12 號行政大樓為校長室等單位所在的院落，13 號行政中心為教務處、學務處、總務處所在的建築群；OpenStreetMap 將行政中心分為五個翼棟，此處合為一個地標。師資培育中心與銘賢樓的位置依校園地圖推定。 [東海大學校園地圖](https://thupr.thu.edu.tw/traffic.php)
- 中正紀念堂的入口朝東，與圖書館的入口同樣面向文理大道，金色弧形雨棚、柱列與台階設在東側立面。大智慧科技大樓依校方空拍照片與 2024 年正射影像重建：ㄈ字形量體，西側主棟較高，頂部一排小方窗，兩翼交接處各有一座半圓窗小塔；朝東的中庭裡，主棟牆面開有直徑約 12 公尺的大圓窗，可見後方退縮的陽台；綠色 X 形鋼桁架天橋在二、三樓高度橫跨中庭口；兩翼面向中庭為開放走廊，東端立面下段為鮭魚色磚、上段為米色牆，中央是綠框玻璃樓梯間，屋頂由中庭側向外弧形下降並以綠色收邊。地圖輪廓未畫出中庭，模型改依輪廓的長邊建立座標自行配置。系所樓層依各單位公告，樓高與背面立面為近似。智慧碳中和園區的拱形溫室、棚架與太陽能屋頂建築依 2024 年正射影像配置。管理學院在 OpenStreetMap 只有一個與建物不吻合的粗略輪廓，模型改依 2024 年正射影像量測各翼（多數翼棟沿與東西向夾 19° 的軸線排列，西側兩翼為正南北向），以太陽能板、天井與空調機組對應屋頂；外觀依校方提供的照片建立：東北角入口廣場鋪深淺相間的條紋石材；三層樓量體以淺灰花崗石板與深色磚面交錯、窗戶錯落，架在部分斜置的圓柱上，底面為格子樑，南端下方掛 LED 大螢幕；對面六層樓低兩層退縮在方柱後，上方淺灰窗盒逐層錯開，西端屋頂板楔形斜挑並有斜撐，東端為米色框的兩層玻璃廳；兩者之間為玻璃樓梯間，路旁白色矮牆上有金色「管理學院」字樣，另有白色雕塑。中庭各翼改為米色洗石子外牆，每層有開放走廊的實心欄板，頂層加百葉，屋頂太陽能板架在鋼架上；南側翼棟北面低兩層為柱廊後的走廊，上兩層為深淺交錯的石板。東中庭有圓形草坪與紅色雕塑、通往下方廣場的寬階梯，以及從東翼跨到南側翼棟的空橋。地形資料解析度約 22 公尺，下沉廣場未挖低，階梯依兩端地面高度推定。各翼依所在地面高度分段，樓層數為近似。src/management-college.js。 [資訊工程學系樓層圖](https://www.cs.thu.edu.tw/web/page/page.php?lang=zh_tw&scid=18&sid=12) · [圖資處服務台](https://lis.thu.edu.tw/web/page/page.php?lang=zh_tw&scid=57&sid=106) · [智慧碳中和園區](https://sustainable.thu.edu.tw/campus/carbon/)
- 大門（第一教學區校門）依國土測繪中心 2024 年正射影像配置車道與中央分隔島。校門於 2024 年 7 月至 8 月拓寬；從臺灣大道面向大門，右側（西側）的白色校名塔約 15 公尺高，塔頂東西兩面嵌有校名；塔身比例與警衛亭、柵欄機為近似建模。第二教學區校門依同一影像與交通及安全組公告設置車辨柵欄機與繳費機。 [校門拓寬工程公告](https://business.thu.edu.tw/web/news/detail.php?id=151) · [東海大學校門介紹](http://thugo.thu.edu.tw/chinese/04_school/02_detail.php?sdid=3) · [交通及安全組公告](https://tcs.thu.edu.tw/web/news/list.php?page=2)
- 學生宿舍的外觀依正射影像的屋頂色彩、屋脊與太陽能板，並參考臺中市文化資產處「東海大學早期校園」文化景觀照片：早期男生宿舍為清水紅磚牆與灰瓦廡殿頂，女生宿舍為白牆、木作走廊欄杆與灰瓦屋頂，30、72、73 棟為平屋頂的中高層建築。樓層取自 OpenStreetMap，未標註者依住宿輔導組的床位公告估計（30 棟至少 10 層、73 棟 8 層），其餘早期宿舍以兩層建模。 [東海大學早期校園文化景觀](https://www.tchac.taichung.gov.tw/uploads/tchac/files/202105/5ee76a08-09f2-485d-971c-66f35e46a3f0.pdf) · [住宿輔導組公告](https://dorm.thu.edu.tw/upload/dorm/files/115學年度第二階段宿舍申請抽籤最新公告_0413v5.pdf)
- 東海路教職員宿舍分 A House、B House、C House 與學人宿舍四型（src/faculty-housing.js）。型別定義與坪數取自總務處保管組：A、B 為民國 46 年前完工的木構架屋頂獨棟平房（50.40、52.30 坪），C 為民國 68 年 9 月前完工的雙併平房（每戶 35.60 坪，含中庭），學人宿舍為民國 68 年至 81 年完工的加強磚造二層連棟（SA、SC 一層一戶，SB 兩層一戶）。各棟歸類依 OpenStreetMap 的東海路門牌點：一個門牌為獨棟，兩個門牌為雙併，巷號加 A、B 為學人宿舍的上下層。東海路 24 號為 B House（臺中市文化資產處圖說），以長條主屋加側翼的平面為 B 型，平面較寬或呈 T 字、十字者為 A 型，此 A、B 劃分為依正射影像推定。保管組另列的 E 型（雙併，23.17 坪）無公開位置，一併以 C 型呈現。 [教職員宿舍資訊](https://property.thu.edu.tw/web/student/detail.php?id=8) · [東海大學早期校園文化景觀](https://www.tchac.taichung.gov.tw/uploads/tchac/files/202105/5ee76a08-09f2-485d-971c-66f35e46a3f0.pdf)
- 奧柏林廣場依 OpenStreetMap 的廣場範圍（w368218361）標示於銘賢堂西側的草坪，地標點取範圍中心；地面沿用既有的草坪與步道，與國土測繪中心 2024 年正射影像相符。奧柏林廣場與銘賢堂由美國奧伯林學院為紀念山西銘賢學院捐贈。 [維基百科：東海大學 (台灣)](https://zh.wikipedia.org/zh-tw/%E6%9D%B1%E6%B5%B7%E5%A4%A7%E5%AD%B8_(%E5%8F%B0%E7%81%A3))
- 第二教學區東北角的三棟建物中，校園地圖 30 號的產學大樓正整建為半導體大樓（大渡山學會理事長鄭清和捐贈 1 億元），以「半導體大樓（產學大樓）」標示；其北側的東海大學人工智慧中心（大渡山—東海 AI 中心）另列為地標，位置依 Google 地圖地標與 OpenStreetMap 的「東海大學AI中心」建物輪廓。 [半導體大樓捐贈](https://www.cna.com.tw/postwrite/chi/449180)
- 頁首的「公車」按鈕顯示平日的兩條校園公車路線（社科院 → 管理學院、管理學院 → 社科院）、停靠站與下一班發車時間；網址加上 `?bus=1` 會直接開啟。發車時刻與停靠站順序取自東海大學校園公車時刻表，`npm run data:bus`（`scripts/build-bus.mjs`）重新擷取並寫入 `data/campus-bus.json`。停靠站位置採用 OpenStreetMap 的公車站點，社科院、農法學院（化材系）與基礎科學館沒有站點，取建物旁的路邊；路線依停靠站順序沿校內道路求最短路徑；社科院 → 管理學院一線依校方標示，改走教堂草坪西側的約農路，再經篤信路過女舍陽光草坪。第二教學區依學校即時公車地圖：社科院 → 管理學院於農牧場東海湖轉力行路北上直達管理學院，不經第二教學區學生宿舍（時刻表仍列此站，地圖上該線第 7 站即為管理學院）；管理學院 → 社科院則繞行東側道路，在南側道路的學生宿舍站停靠。管理學院與第二教學區學生宿舍兩站的位置也依即時公車地圖調整。其餘路段為推定路線。下一班時間依臺灣時間計算，週末顯示下週一的首班。開啟公車圖層時，地圖讀取學校的校車定位 API（`https://gis.th-thu.com/api/bus/vehicles.geojson`，src/live-bus.js），以 3D 校車模型與標籤顯示每輛車的即時位置與「幾分鐘前定位」；距路線 15 公尺內的定位會貼齊道路並朝行進方向。依 API 說明，同一頁只有一個更新迴圈，上一次請求完成後至少 20 秒才再請求，遇到 429 依 Retry-After 等待，失敗時保留上一份資料並註明；公車圖層關閉或分頁切到背景時停止查詢。最後定位超過 5 分鐘的車輛以灰色標示。 [校園公車時刻表](https://bus.service.thu.edu.tw/)
- 同一圖層以紫色標示臺中市公車 354 路（東海路思義教堂 ⇄ 水湳轉運中心，經逢甲大學）：路線與站位取自 OpenStreetMap 的公車路線關聯（route 17992606、17992607，`npm run data:bus` 一併擷取），只畫地圖範圍內的一段，即由路思義教堂經大門出臺灣大道、沿東大路北上；面板列出範圍內的站名並連到臺中市公車動態資訊查班次。354 的即時資料依學校的〈東海校園 3D 地圖公車 API｜校內接駁車與市區 354〉（2026-12-02，`https://gis.th-thu.com/api/bus/vehicles.geojson?doc=354`）：學校伺服器向交通部 TDX 取得 354 的 GPS 與到站資訊，只回傳最近定位在校內的車與往東海方向「東海路思義教堂」站的到站預估（`?route=354`）。因 TDX 有每月額度，地圖只在使用者按下「查詢 354 即時動態」或「重新整理」時查詢，同一頁至少間隔 30 秒，不自動更新、不重試；06:10–19:10 以外與本月額度用完時清除 354 標記並顯示發車時刻。查詢結果以紫色 12 公尺公車與「354 · 幾分鐘前」標籤畫在地圖上，面板列出車號與定位時間，並顯示教堂站的到站倒數（依本機時間計算）。接駁車與 354 兩種請求共用一個佇列，同一時間只送出一個。面板另列 354 兩端的每日發車時刻（TDX 定期班表），以學校說明書所載為準。 [臺中市公車動態資訊](https://citybus.taichung.gov.tw/) · [TDX 運輸資料流通服務](https://tdx.transportdata.tw/)
- 圖書館外觀採用「東海大學校園建築模型」的圖書總館（thu-library-v04，作者依現場照片、俯視圖與斜視影像重建）。`scripts/optimize-library-model.mjs` 把原始 22.6 MB、48.7 萬面的模型精簡為 `docs/models/thu-library.glb`（約 2.5 MB、14.8 萬面）：去除法線與粗糙度貼圖和光電模組鋁框、合併同材質構件、貼圖縮為 512 像素、幾何以 meshopt 壓縮。頁面先畫出校園，再於背景載入模型取代手工建模的圖書館；模型以 OpenStreetMap 屋頂輪廓的中心定位、維持原尺寸，正門朝東。OSM 另繪於圖書館東北角的「二悅蒔室」量體已包含在模型內，載入後隱藏。 [圖書總館模型](https://gis.th-thu.com/models/?building=LIB)
- 小王子玫瑰園的兩朵玫瑰花圃、盤旋到花心的碎石步道、葉片造型花圃與綠籬，依東海大學與古典玫瑰園發布的空拍照描繪（src/rose-garden.js）。國土測繪中心 2024、2025 年正射影像拍攝時花園尚未完成，因此以旋轉與等比縮放把照片配準到 OpenStreetMap 的花園輪廓，東側行道樹、西側湖東路出口與南側空地都與周邊相符，位置與尺寸為近似。花圃依地形起伏高出地面約 0.4 至 0.6 公尺。 [小王子玫瑰園揭幕](https://thupr.thu.edu.tw/newsdetail.php?c=60&id=53364)
- 戶外田徑場的門牌來自場館登錄（登錄為 400 公尺跑道）。跑道依國土測繪中心 2024 年正射影像量測繪製：兩側直道內緣相距 70.7 公尺、兩端彎道外緣相距 171.6 公尺，即直道 78.3 公尺、內緣半徑 35.3 公尺，8 道各 1.22 公尺加外側約 1.5 公尺邊帶，依此第 1 道一圈約 380 公尺；西側直道延伸過兩端彎道，全長約 157 公尺，內場草地與足球場介於跑道中心軸線 −49.4 至 47.8 公尺。東大附小操場依同一影像繪出 4 道跑道與內場籃球場：內緣約 49.8 × 26.3 公尺，第 1 道一圈約 131 公尺、第 4 道約 155 公尺，比 200 公尺跑道（約需 90 × 45 公尺）小。兩座跑道以高解析度貼地圖層繪製（src/sports-grounds.js），取代 OpenStreetMap 的輪廓。東海路 136 號在另一處，三棟教師宿舍沿用 OpenStreetMap 輪廓，樓層依校方配置圖建模，建物高度與外觀為近似。 [全國運動場館資訊網](https://iplay.sports.gov.tw/gyminfo/index/15050) · [教職員宿舍資訊](https://ppms.thu.edu.tw/web/student/detail.php?cid=1&id=8)
- 邦華游泳池為室外 50 公尺池，另有兒童池，下方為健身房（體育室場地介紹）。OpenStreetMap 的泳池範圍約 75 × 47 公尺，涵蓋整個泳池設施，因此改畫為池畔鋪面；池面依 50 公尺池、8 水道、寬 21 公尺近似（水道數與池寬為推定），置於正射影像上兩座藍色遮陽棚之間，遮陽棚未建模。 [體育室場地介紹](https://phed.thu.edu.tw/web/equipment/page.php?scid=146&sid=165)
- 校友鐘樓的位置採用 OpenStreetMap 節點 2358488959，名稱與位置對照校方導覽。塔身依照片近似建模。文、理、工與大道西段的教學院落沿用 OpenStreetMap 輪廓，雙坡灰瓦、柱梁與磚牆參考建築研究、文資照片和鳥瞰畫面。 [東海大學文理大道空拍](https://thupr.thu.edu.tw/photos/2211074611.png) · [鐘樓照片](https://commons.wikimedia.org/wiki/File:Bell_tower_-_Tunghai_University_-_DSC01614.JPG) · [臺中市文化資產處](https://www.tchac.taichung.gov.tw/historybuilding?pid=252&uid=37) · [羅時瑋建築專文](https://www.tunghai74.org/yearbook/whitewallsinTunghai.htm)
- 社會科學院、圖書館總館與中正紀念堂的屋頂和量體以鳥瞰核對，入口與立面參考校方照片。 [Google Maps 北側鳥瞰](https://www.google.com/maps/@24.177724,120.595837,347a,35y,39.6t/data=!3m1!1e3) · [社會科學院](https://sosc.thu.edu.tw/) · [圖書館格局](https://lis.thu.edu.tw/web/building/page.php?lang=zh_tw&scid=21&sid=35) · [中正紀念堂](https://space.thu.edu.tw/detail/AS/AS3)
- 語文館的平頂中庭、行政大樓翼棟的灰瓦紅磚、宗教中心的琉璃瓦斜牆，分別參考地圖與外觀照。行政大樓（校長室）主棟依中庭側照片重建：兩層樓、灰瓦四坡大屋頂，五開間清水混凝土柱，一樓兩端為開放柱廊、中間三開間為玻璃門窗，二樓外廊為白色欄杆柱與灰色扶手，木框格窗上方是深色百葉，中央門上懸「東海大學」匾額。 [臺中市文化資產處早期校園圖照](https://www.tchac.taichung.gov.tw/uploads/tchac/files/202105/5ee76a08-09f2-485d-971c-66f35e46a3f0.pdf) · [宗教中心外觀](https://thupr.thu.edu.tw/photos/22113924419.png)
- 體育館、銘賢堂、舊郵局（路思義文創咖啡館）、男生宿舍餐廳與花園餐廳的屋頂、立面和露台依照片與鳥瞰近似建模。 [臺中市文化局校園建築介紹](https://www.culture.taichung.gov.tw/2061062/2099383/3337384/3338327/3338335/3346548) · [奧柏林廣場](https://sites.google.com/go.thu.edu.tw/oberlin/%E9%A6%96%E9%A0%81) · [舊郵局修復](https://thupr.thu.edu.tw/newsdetail.php?c=60&id=52874) · [東海大學校園餐廳](https://thueat.thu.edu.tw/web/teacher/list.php?lang=zh_tw)
- 康敦樓的白牆、灰瓦與陶管漏牆參考校方修復記錄。衛理樓的前後棟、白牆與高低錯落配置參考文化資產圖照。 [康敦樓整修](https://thupr.thu.edu.tw/newsdetail.php?id=53442) · [東海大學衛理會館](https://www.tchac.taichung.gov.tw/historybuilding?pid=211&uid=34)
