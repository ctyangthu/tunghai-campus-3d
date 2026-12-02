import * as T from 'three';

// Live data from the university's bus API (東海校園 3D 地圖公車 API｜校內接駁車與市區
// 354, checked 2026-12-02; the document is served at `${vehicleFeedUrl}?doc=354`).
// Rules from that document, kept here:
// - plain GET, no credentials; the API allows https://ctyangthu.github.io cross-origin;
// - one request in flight per public IP across both feeds, so the page sends them
//   one after another through a single queue;
// - campus shuttles: a single loop while the layer is shown, the next request at least
//   20 s after the previous one finished (longer if a 429 says so in Retry-After); each
//   snapshot is complete: add or move by id, drop vehicles missing from it, an empty
//   list clears the layer; on failure keep the last snapshot on screen;
// - city bus 354: only when the person asks (a button), at most once every 30 s, no
//   timers, retries or preloading; the answer lists the 354 buses whose last fix is on
//   campus and the arrival estimate at 東海路思義教堂 (toward Tunghai);
// - coordinates are [longitude, latitude]; gpsTime is each vehicle's own last fix.
export const vehicleFeedUrl = 'https://gis.th-thu.com/api/bus/vehicles.geojson';
export const route354Url = `${vehicleFeedUrl}?route=354`;
const shuttleGap = 20, route354Gap = 30;

let queue = Promise.resolve();
function readBus(url, signal) {
  const operation = queue.then(async () => {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const response = await fetch(url, {signal, credentials: 'omit'});
    const retryAfter = Number(response.headers.get('Retry-After'));
    const data = response.ok ? await response.json() : null;
    return {ok: response.ok, status: response.status, retryAfter, data};
  });
  queue = operation.catch(() => {});
  return operation;
}

// Earliest time the next shuttle request may go out; kept across stop and start, so
// turning the layer off and on again never polls sooner than the API allows.
let earliest = 0;
export function startCampusBusFeed({onSnapshot, onIssue}) {
  const controller = new AbortController();
  let timer;
  async function update() {
    let waitSeconds = shuttleGap;
    try {
      const response = await readBus(vehicleFeedUrl, controller.signal);
      if (controller.signal.aborted) return;
      if (response.status === 429) {
        if (Number.isFinite(response.retryAfter)) waitSeconds = Math.max(shuttleGap, response.retryAfter);
        onIssue({kind: 'limit', seconds: waitSeconds});
      } else if (!response.ok) {
        onIssue({kind: 'http', status: response.status});
      } else {
        const snapshot = response.data;
        if (snapshot?.type !== 'FeatureCollection' || !Array.isArray(snapshot.features)) throw new Error('format');
        onSnapshot(snapshot);
      }
    } catch (error) {
      if (!controller.signal.aborted) onIssue({kind: 'error', message: error.message});
    } finally {
      earliest = Date.now() + waitSeconds * 1000;
      if (!controller.signal.aborted) timer = setTimeout(update, waitSeconds * 1000);
    }
  }
  timer = setTimeout(update, Math.max(0, earliest - Date.now()));
  return function stop() {
    controller.abort();
    clearTimeout(timer);
  };
}

// One 354 lookup, for a click. Resolves to the API's answer (status 'ok',
// 'outside_service_hours' or 'monthly_limit') or to {status: 'busy' | 'wait' | 'limit'
// | 'unavailable'}; 'wait' and 'limit' carry the seconds until the next lookup.
let asking = false, next354 = 0;
export const route354Busy = () => asking;
export const route354Wait = (now = Date.now()) => Math.max(0, Math.ceil((next354 - now) / 1000));
export async function query354() {
  if (asking) return {status: 'busy'};
  const remaining = route354Wait();
  if (remaining > 0) return {status: 'wait', seconds: remaining};
  asking = true;
  let waitSeconds = route354Gap;
  try {
    const response = await readBus(route354Url);
    if (response.status === 429) {
      if (Number.isFinite(response.retryAfter)) waitSeconds = Math.max(route354Gap, response.retryAfter);
      return {status: 'limit', seconds: waitSeconds};
    }
    if (!response.ok) return {status: 'unavailable', http: response.status};
    const data = response.data;
    if (data?.status === 'outside_service_hours' || data?.status === 'monthly_limit') return data;
    if (data?.route !== 'TXG3541' || !Array.isArray(data.campusVehicles) || !Array.isArray(data.chapelArrivals)) {
      return {status: 'unavailable'};
    }
    return data;
  } catch {
    return {status: 'unavailable'};
  } finally {
    next354 = Date.now() + waitSeconds * 1000;
    asking = false;
  }
}

// The 354 answer's campus buses in the vehicle layer's snapshot shape.
export const route354Snapshot = data => ({
  type: 'FeatureCollection',
  fetchedAt: data?.fetchedAt ?? null,
  features: (data?.campusVehicles ?? []).map(vehicle => ({
    type: 'Feature', id: vehicle.id,
    geometry: {type: 'Point', coordinates: vehicle.coordinates},
    properties: {gpsTime: vehicle.gpsTime},
  })),
});

// A bus: white body, coloured stripe, dark window band. The campus shuttle is a small
// bus with the campus-green stripe; a city bus is a 12 m bus in its route colour.
function busModel(stripe = '#23634e', length = 8.6) {
  const group = new T.Group();
  const part = (color, w, h, d, y, z = 0) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({color}));
    mesh.position.set(0, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const half = length / 2;
  part('#f2f0e8', 2.4, 2.5, length, 1.65);              // body
  part('#2c383d', 2.46, .95, length - 1, 2.15, -.3);    // side windows
  part('#2c383d', 2.2, 1, .1, 2.1, half);              // windscreen
  part(stripe, 2.48, .32, length + .04, 1.05);          // stripe
  part('#d9d6cb', 2.2, .12, length - .4, 2.96);         // roof
  for (const z of [-(half - 1.5), half - 1.7]) for (const x of [-1.15, 1.15]) {
    const wheel = new T.Mesh(new T.CylinderGeometry(.48, .48, .3, 12), new T.MeshLambertMaterial({color: '#222'}));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, .48, z);
    group.add(wheel);
  }
  return group;
}

// Vehicles on the 3D map. `origin` is the map's [longitude, latitude]; `paths` are the
// route polylines, used to set a vehicle on the road and to point it along it. With
// `bounds` ([west, north, east, south] in local metres) only vehicles inside the map are
// drawn; update() returns how many of the snapshot's vehicles that is.
export function createVehicleLayer(scene, terrainHeight, origin, paths, {bounds = null, stripe, length} = {}) {
  const [lon0, lat0] = origin;
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), kz = 110770;
  const group = new T.Group();
  group.visible = false;
  scene.add(group);
  const vehicles = new Map();

  function nearestRoad(x, z) {
    let best = null;
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], [bx, bz] = path[i];
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(px - x, pz - z);
        if (!best || d < best.d) best = {d, x: px, z: pz, yaw: Math.atan2(dx, dz)};
      }
    }
    return best;
  }

  function update(snapshot) {
    const seen = new Set();
    let total = 0;
    for (const feature of snapshot.features) {
      const coordinates = feature?.geometry?.coordinates;
      if (!feature?.id || !Array.isArray(coordinates) || !coordinates.every(Number.isFinite)) continue;
      total++;
      const [lon, lat] = coordinates;
      let x = (lon - lon0) * kx, z = -(lat - lat0) * kz;
      if (bounds && (x < bounds[0] || z < bounds[1] || x > bounds[2] || z > bounds[3])) continue;
      // GPS within a few metres of a route sits on it, facing along the road.
      const road = nearestRoad(x, z);
      let yaw = null;
      if (road && road.d < 15) {
        x = road.x;
        z = road.z;
        yaw = road.yaw;
      }
      // A reported compass heading (degrees clockwise from north) decides between the
      // two ways along the road, or sets the heading off the road.
      const azimuth = Number(feature.properties?.azimuth);
      const heading = Number.isFinite(azimuth) ? Math.atan2(Math.sin(azimuth * Math.PI / 180), -Math.cos(azimuth * Math.PI / 180)) : null;
      let vehicle = vehicles.get(feature.id);
      if (!vehicle) {
        vehicle = {id: feature.id, model: busModel(stripe, length), yaw: yaw ?? heading ?? 0};
        vehicle.model.traverse(object => { if (object.isMesh) object.userData.vehicle = feature.id; });
        group.add(vehicle.model);
        vehicles.set(feature.id, vehicle);
      }
      const moved = Math.hypot(x - (vehicle.x ?? x), z - (vehicle.z ?? z)) > 3 ? Math.atan2(x - vehicle.x, z - vehicle.z) : null;
      const way = heading ?? moved;
      if (yaw === null) yaw = way ?? vehicle.yaw;
      else if (Math.cos((way ?? vehicle.yaw) - yaw) < 0) yaw += Math.PI;
      vehicle.x = x;
      vehicle.z = z;
      vehicle.yaw = yaw;
      vehicle.gpsTime = Date.parse(feature.properties?.gpsTime) || null;
      vehicle.properties = feature.properties ?? {};
      vehicle.model.position.set(x, terrainHeight(x, z) + .15, z);
      vehicle.model.rotation.y = vehicle.yaw;
      seen.add(feature.id);
    }
    for (const [id, vehicle] of vehicles) {
      if (seen.has(id)) continue;
      group.remove(vehicle.model);
      vehicles.delete(id);
    }
    return {total, shown: vehicles.size};
  }

  return {group, vehicles, update};
}

// "剛剛" / minutes / hours since a vehicle's last fix.
export function fixAge(gpsTime, now = Date.now()) {
  if (!gpsTime) return null;
  const minutes = Math.max(0, Math.floor((now - gpsTime) / 60000));
  return minutes < 60 ? {minutes} : {hours: Math.floor(minutes / 60)};
}

const clock = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'});
export const taipeiTime = time => clock.format(new Date(time));
