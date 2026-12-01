// Reference relay for GET /api/bus/city354.geojson (see README.md in this folder).
// It reads Taichung city bus 354's live positions from TDX with the API key on the
// server, every 20 s, and serves the latest snapshot to the 3D campus map in the same
// GeoJSON shape as /api/bus/vehicles.geojson. Node.js 18 or later, no dependencies.
//
//   TDX_CLIENT_ID=… TDX_CLIENT_SECRET=… node relay.mjs
//
// Optional: PORT (8354), ALLOW_ORIGIN (https://ctyangthu.github.io), POLL_SECONDS (20),
// TDX_BASE (https://tdx.transportdata.tw, for testing against a mock).
import http from 'node:http';
import {pathToFileURL} from 'node:url';

const routeName = '354';
// TDX Direction for route 354 (Bus/Route/City/Taichung/354): 0 東海路思義教堂 → 水湳轉運中心.
const toward = {0: '水湳轉運中心', 1: '東海路思義教堂'};
export const path = '/api/bus/city354.geojson';

// TDX RealTimeByFrequency records → the map's GeoJSON. One feature per plate (the
// latest GPS fix), coordinates [longitude, latitude], times in UTC.
export function toGeoJSON(records, fetchedAt) {
  const latest = new Map();
  for (const record of Array.isArray(records) ? records : []) {
    if (record?.RouteName?.Zh_tw !== routeName) continue;
    const lon = record.BusPosition?.PositionLon, lat = record.BusPosition?.PositionLat;
    const gps = Date.parse(record.GPSTime);
    if (!record.PlateNumb || !Number.isFinite(lon) || !Number.isFinite(lat) || !Number.isFinite(gps)) continue;
    const known = latest.get(record.PlateNumb);
    if (!known || gps > known.gps) latest.set(record.PlateNumb, {record, gps, lon, lat});
  }
  return {
    type: 'FeatureCollection',
    fetchedAt,
    route: routeName,
    features: [...latest.values()].map(({record, gps, lon, lat}) => ({
      type: 'Feature',
      id: record.PlateNumb,
      geometry: {type: 'Point', coordinates: [lon, lat]},
      properties: {
        route: routeName,
        plate: record.PlateNumb,
        direction: record.Direction === 0 || record.Direction === 1 ? record.Direction : null,
        toward: toward[record.Direction] ?? null,
        speed: Number.isFinite(record.Speed) ? record.Speed : null,
        azimuth: Number.isFinite(record.Azimuth) ? record.Azimuth : null,
        gpsTime: new Date(gps).toISOString(),
      },
    })),
  };
}

export function startRelay({
  clientId = process.env.TDX_CLIENT_ID,
  clientSecret = process.env.TDX_CLIENT_SECRET,
  port = Number(process.env.PORT ?? 8354),
  allowOrigin = process.env.ALLOW_ORIGIN ?? 'https://ctyangthu.github.io',
  pollSeconds = Number(process.env.POLL_SECONDS ?? 20),
  tdx = process.env.TDX_BASE ?? 'https://tdx.transportdata.tw',
} = {}) {
  if (!clientId || !clientSecret) throw new Error('TDX_CLIENT_ID and TDX_CLIENT_SECRET are required');
  let snapshot = {type: 'FeatureCollection', fetchedAt: null, route: routeName, features: []};
  let token = null, tokenExpires = 0, timer;

  async function accessToken() {
    if (token && Date.now() < tokenExpires - 60_000) return token;
    const response = await fetch(`${tdx}/auth/realms/TDXConnect/protocol/openid-connect/token`, {
      method: 'POST',
      headers: {'content-type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret}),
    });
    if (!response.ok) throw new Error(`TDX token: HTTP ${response.status}`);
    const body = await response.json();
    token = body.access_token;
    tokenExpires = Date.now() + (Number(body.expires_in) || 3600) * 1000;
    return token;
  }

  // One request at a time; the next one 20 s after this one finishes. On failure the
  // last snapshot stays, with its fetchedAt.
  async function poll() {
    try {
      const response = await fetch(`${tdx}/api/basic/v2/Bus/RealTimeByFrequency/City/Taichung/${routeName}?$format=JSON`, {
        headers: {authorization: `Bearer ${await accessToken()}`, accept: 'application/json'},
      });
      if (response.status === 401) token = null;
      if (!response.ok) throw new Error(`TDX: HTTP ${response.status}`);
      snapshot = toGeoJSON(await response.json(), new Date().toISOString());
    } catch (error) {
      console.warn(new Date().toISOString(), error.message);
    } finally {
      timer = setTimeout(poll, pollSeconds * 1000);
    }
  }
  poll();

  // Same limits as vehicles.geojson, counted separately: one request per public IP every
  // 20 s, one at a time. Behind a reverse proxy, take the client IP from its header.
  const lastByIp = new Map();
  const server = http.createServer((request, response) => {
    const origin = request.headers.origin;
    if (origin === allowOrigin) {
      response.setHeader('Access-Control-Allow-Origin', allowOrigin);
      response.setHeader('Access-Control-Expose-Headers', 'Retry-After');
      response.setHeader('Vary', 'Origin');
    }
    if (new URL(request.url, 'http://relay').pathname !== path) {
      response.writeHead(404, {'content-type': 'application/json'}).end('{"error":"not_found"}');
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, {allow: 'GET, HEAD', 'content-type': 'application/json'}).end('{"error":"method_not_allowed"}');
      return;
    }
    const ip = request.socket.remoteAddress;
    const now = Date.now();
    if (now - (lastByIp.get(ip) ?? 0) < pollSeconds * 1000) {
      response.writeHead(429, {'retry-after': String(pollSeconds), 'content-type': 'application/json'})
        .end(JSON.stringify({error: 'rate_or_concurrency_limit', retryAfter: pollSeconds}));
      return;
    }
    lastByIp.set(ip, now);
    for (const [key, time] of lastByIp) if (now - time > 600_000) lastByIp.delete(key);
    const body = JSON.stringify(snapshot);
    response.writeHead(200, {'content-type': 'application/geo+json', 'cache-control': 'no-store'});
    response.end(request.method === 'HEAD' ? undefined : body);
  });
  server.listen(port);
  return {server, stop() { clearTimeout(timer); server.close(); }};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  startRelay();
  console.log(`354 relay on port ${process.env.PORT ?? 8354}${path}`);
}
