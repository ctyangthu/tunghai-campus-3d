import * as T from 'three';
import {createBoxBatch, textPanel} from './kit.js';

// 管理學院 (College of Management), second teaching area. OpenStreetMap maps the whole
// complex as one rough outline that does not follow the buildings, so the wings are
// measured from the NLSC 2024 orthophoto instead. Most wings follow one grid, turned 19°
// from east: u runs along the road to the north (ESE), v away from it (SSW), from the
// north-east corner of the north hall. Photographs of the entrance plaza at the north-east
// corner give the details there: a three-storey block raised on round, partly raked
// columns, a six-storey block across the plaza whose roof slab juts out over its west end
// on a raking strut, and a glass stair tower between them. More photographs give the
// rest: the grey granite of those two blocks (light panels against darker tiles, window
// boxes stepping from floor to floor), the striped paving, the LED screen and the name
// wall by the road, a two-storey glass pavilion at the six-storey block's east end, and
// tan aggregate wings with open galleries and solar panels on raised frames around the
// courtyards. In the east courtyard a red sculpture stands on a round lawn, wide steps
// lead down to a lower plaza and a bridge crosses it at upper-floor level.
export const managementCollegeId = 'w226829984';

const origin = [700, -414];
const turn = 19 * Math.PI / 180;
const cos = Math.cos(turn), sin = Math.sin(turn);
const toWorld = (u, v) => [origin[0] + u * cos - v * sin, origin[1] + u * sin + v * cos];
const toLocal = (x, z) => [(x - origin[0]) * cos + (z - origin[1]) * sin, -(x - origin[0]) * sin + (z - origin[1]) * cos];
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// The west wings follow the north–south grid instead (world x/z rectangles).
const worldRect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => toLocal(x, z));
const worldPanel = (x0, x1, z0, z1) => ({centre: toLocal((x0 + x1) / 2, (z0 + z1) / 2), size: [x1 - x0, z1 - z0], yaw: turn});
const panel = (u0, u1, v0, v1) => ({centre: [(u0 + u1) / 2, (v0 + v1) / 2], size: [u1 - u0, v1 - v0], yaw: 0});

const STOREY = 3.6;
const PARAPET = .9;
const PILOTIS = 6.6;

// The courtyard wings: tan aggregate with open galleries behind a band at every floor,
// a louvred top floor and solar panels on frames above the roof.
const tan = {facade: 'gallery', top: 'louvre', bands: true, railing: true, solarLift: 2.2};

// `ref` is where the ground floor meets the ground; `floors` count from there. `north`
// gives the side facing the road (v0) its own finish; `lower` pulls the lowest floors
// back from that side behind a row of square columns.
const wings = [
  {name: 'north-east', outline: rect(11, 56, 11, 33), ref: [30, 10], floors: 6, facade: 'granite', north: 'recessWall', railing: true,
    lower: {floors: 2, recess: 2.4, facade: 'podium', columns: [17.6, 24.8, 32, 39.2]},
    solar: [panel(13, 20, 13, 16.5), panel(14, 50, 25, 31.6)], plant: [[22, 40, 18, 22]]},
  {name: 'pilotis', outline: rect(-12, 5.5, -1.5, 15), ref: [0, 5], floors: 3, lift: PILOTIS, facade: 'checker', railing: true},
  {name: 'north-hall', outline: rect(-38, -12, -1.5, 30), ref: [-25, 5], floors: 4, ...tan, well: [-24, -13, 11, 17.5]},
  {name: 'link', outline: rect(4, 11, 19, 33), ref: [8, 14], floors: 4, ...tan},
  {name: 'spine-north', outline: rect(-10, 4, 15, 45), ref: [-3, 30], floors: 5, ...tan, solar: [panel(-9.4, -4.4, 17, 44.4)]},
  {name: 'spine-middle', outline: rect(-10, 4, 45, 75), ref: [-3, 60], floors: 5, ...tan, solar: [panel(-9.4, -4.4, 45.6, 74.4)]},
  {name: 'spine-south', outline: rect(-10, 4, 75, 103), ref: [-3, 89], floors: 5, ...tan, solar: [panel(-9.4, -4.4, 75.6, 102.4)]},
  {name: 'east', outline: rect(46, 57, 33, 65), ref: [51, 49], floors: 2, ...tan, solar: [panel(46.8, 51.2, 38, 58)]},
  {name: 'east-end', outline: rect(56, 70, 55.5, 65), ref: [63, 60], floors: 2, ...tan, solar: [panel(56.6, 69.4, 56.2, 64.3)]},
  {name: 'south-east', outline: rect(4, 55, 84, 95.5), ref: [30, 90], floors: 4, ...tan, facade: 'checkerWarm', top: null, bands: false,
    lower: {floors: 2, recess: 2.6, facade: 'gallery', columns: [7.6, 14.8, 22, 29.2, 36.4, 43.6, 50.8], gallery: true},
    solar: [panel(8, 53, 85, 94.6)]},
  {name: 'south-east-end', outline: rect(55, 70, 85, 97), ref: [62, 91], floors: 2, ...tan},
  {name: 'west-north', outline: rect(-64, -30, 50.5, 60), ref: [-47, 55], floors: 3, ...tan, solar: [panel(-63, -38, 51.3, 59.2)]},
  {name: 'west', outline: worldRect(618.5, 629.5, -383, -337), ref: toLocal(624, -360), floors: 3, ...tan,
    solar: [worldPanel(620.2, 628, -374.5, -340.5)]},
  {name: 'west-south', outline: worldRect(618.5, 660, -336.5, -325), ref: toLocal(640, -331), floors: 3, ...tan,
    solar: [worldPanel(625, 641.5, -334.2, -325.8)]},
];
// stair bays standing out from the spine's courtyard (east) side
const stairBays = [35, 57, 79, 99];
const stairTower = rect(5.5, 10, 13, 19);

function inside(x, z, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, zi] = points[i], [xj, zj] = points[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

let finishes;
function canvasFinish(width, height, draw, color = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({color, map});
}
// granite and aggregate grain, the same on every load
function speckle(ctx, x, y, w, h, colours, count) {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(x + random() * w, y + random() * h, 1 + random() * 1.4, 1 + random() * 1.4);
  }
}
function glazing(ctx, x, y, w, h, frame, glass, sheen, mullions = 1) {
  ctx.fillStyle = frame;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = glass;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h * .3);
  ctx.fillStyle = frame;
  for (let i = 1; i <= mullions; i++) ctx.fillRect(x + w * i / (mullions + 1) - 1, y, 2, h);
}
// light granite panels against darker tiles, alternating from floor to floor, with the
// windows staggered: the raised block and the upper floors of the south-east block
function checkerFinish(base, dark, grain) {
  return {tile: [4.8, 2 * STOREY], material: canvasFinish(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let storey = 0; storey < 2; storey++) {
      for (let column = 0; column < 4; column++) {
        const x = column * 64, y = storey * 128;
        if ((column + storey) % 2 === 0) {
          ctx.fillStyle = dark;
          ctx.fillRect(x + 6, y, 52, 128);
          ctx.fillStyle = 'rgba(0,0,0,.12)';
          for (let row = 8; row < 128; row += 10) ctx.fillRect(x + 6, y + row, 52, 1);
        } else if ((column + storey) % 4 === 1) {
          glazing(ctx, x + 12, y + 36, 40, 52, '#e4e3dd', '#3b464d', '#5b6a72');
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(0, storey * 128 + 125, w, 3);
    }
    speckle(ctx, 0, 0, w, h, grain, 2600);
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    for (let x = 0; x < w; x += 64) ctx.fillRect(x + 5, 0, 1, h);
  })};
}
// one bay of a tan gallery: a solid band at the bottom, the gallery's shadow above it and
// windows at the back
function galleryFinish(screen) {
  return {tile: [3.6, STOREY], material: canvasFinish(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#4e463b';
    ctx.fillRect(0, 0, w, h);
    if (screen) {
      ctx.fillStyle = '#7a7266';
      ctx.fillRect(0, 10, w, 82);
      ctx.fillStyle = '#9b9283';
      for (let x = 1; x < w; x += 5) ctx.fillRect(x, 10, 2, 82);
    } else {
      glazing(ctx, 9, 22, 48, 62, '#d3cec4', '#3c4950', '#5a6a72');
      glazing(ctx, 71, 22, 48, 62, '#d3cec4', '#3c4950', '#5a6a72');
    }
    ctx.fillStyle = '#857a69';
    ctx.fillRect(0, 0, w, 9);
    ctx.fillStyle = '#bcab90';
    ctx.fillRect(0, 92, w, 36);
    speckle(ctx, 0, 92, w, 36, ['#a89676', '#cfc0a6', '#9b8a6d'], 260);
    speckle(ctx, 0, 0, w, 9, ['#766b5b'], 40);
  })};
}
function getFinishes() {
  if (finishes) return finishes;
  const grain = ['#b9b8b2', '#dddcd6', '#a9a8a2', '#c3c2bc'];
  finishes = {
    checker: checkerFinish('#cfcec8', '#8f877d', grain),
    checkerWarm: checkerFinish('#d1c8b8', '#988771', ['#bdb3a2', '#e0d8c9', '#ab9f8c']),
    gallery: galleryFinish(false),
    louvre: galleryFinish(true),
    // two bays by two storeys of board-marked concrete: vertical panel strips and
    // small square windows
    punched: {tile: [7.2, 2 * STOREY], material: canvasFinish(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#cfcdc5';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b5b3ab';
      for (const x of [18, 146]) ctx.fillRect(x, 0, 34, h);
      ctx.fillStyle = '#a19f97';
      for (const x of [52, 112, 182, 236]) ctx.fillRect(x, 0, 2, h);
      for (let row = 0; row < 2; row++) ctx.fillRect(0, row * 128 + 124, w, 4);
      glazing(ctx, 66, 42, 40, 44, '#eeede7', '#3f4b51', '#5b6a71');
      glazing(ctx, 196, 42, 40, 44, '#eeede7', '#3f4b51', '#5b6a71');
      glazing(ctx, 98, 170, 40, 44, '#eeede7', '#3f4b51', '#5b6a71');
      glazing(ctx, 170, 170, 70, 44, '#eeede7', '#3f4b51', '#5b6a71');
    })},
    // the six-storey block: light granite with a window per bay on its ends and south side
    granite: {tile: [3.6, STOREY], material: canvasFinish(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#c8c9c5';
      ctx.fillRect(0, 0, w, h);
      glazing(ctx, 30, 36, 68, 50, '#e2e2de', '#39444b', '#56656d', 2);
      speckle(ctx, 0, 0, w, h, grain, 700);
      ctx.fillStyle = 'rgba(0,0,0,.1)';
      ctx.fillRect(0, 125, w, 3);
    })},
    // ... and darker, set back between the window boxes on the side facing the road
    recessWall: {tile: [3.6, STOREY], material: canvasFinish(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#7f8484';
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, 0, 0, w, h, ['#737878', '#8d9292'], 500);
      glazing(ctx, 18, 34, 92, 54, '#cfd0cc', '#343f46', '#4f5e66', 2);
    })},
    // the front of a window box: two windows over a solid sill
    boxFront: {tile: [6.6, 2.7], material: canvasFinish(256, 104, (ctx, w, h) => {
      ctx.fillStyle = '#cdcec9';
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, 0, 0, w, h, grain, 900);
      glazing(ctx, 22, 12, 96, 46, '#e4e4e0', '#36414a', '#55646c', 2);
      glazing(ctx, 138, 12, 96, 46, '#e4e4e0', '#36414a', '#55646c', 2);
    })},
    // the six-storey block's two lowest floors, set back: glazing below, a band with a
    // strip window above
    podium: {tile: [3.6, 2 * STOREY], material: canvasFinish(128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c4c5c1';
      ctx.fillRect(0, 0, w, 128);
      glazing(ctx, 0, 40, w, 46, '#c4c5c1', '#3a454c', '#55646c', 3);
      ctx.fillStyle = '#56666c';
      ctx.fillRect(0, 128, w, 128);
      ctx.fillStyle = '#7a8b91';
      ctx.fillRect(0, 128, w, 40);
      ctx.fillStyle = '#353d40';
      for (const x of [0, 42, 84, 125]) ctx.fillRect(x, 128, 3, 128);
      ctx.fillRect(0, 168, w, 3);
      ctx.fillStyle = '#a9aaa6';
      ctx.fillRect(0, 128, w, 8);
    })},
    // storey-high glazing behind the colonnade
    lobby: {tile: [3.6, STOREY], material: canvasFinish(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#56666c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#6f8188';
      ctx.fillRect(0, 0, w, 40);
      ctx.fillStyle = '#353d40';
      for (const x of [0, 42, 84, 125]) ctx.fillRect(x, 0, 3, h);
      ctx.fillRect(0, 34, w, 3);
      ctx.fillStyle = '#b9b8b0';
      ctx.fillRect(0, 0, w, 10);
    })},
    // the stair tower's curtain wall
    curtain: {tile: [1.8, 1.8], material: canvasFinish(64, 64, (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, w, h);
      sky.addColorStop(0, '#a9bcc6');
      sky.addColorStop(1, '#7e939f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#3b4f64';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, 0, 4, h);
      ctx.fillRect(w / 2 - 1, 0, 2, h);
    })},
    // the pavilion's storey-high glazing in grey frames, chairs showing through
    pavilion: {tile: [1.75, 3.3], material: canvasFinish(64, 120, (ctx, w, h) => {
      ctx.fillStyle = '#9fb0b6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c4d0d3';
      ctx.fillRect(0, 0, w, 40);
      ctx.fillStyle = '#5d6f78';
      ctx.fillRect(4, 84, w - 8, 12);
      ctx.fillStyle = '#6b7276';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, 0, 4, h);
      ctx.fillRect(0, 38, w, 3);
    })},
    solar: {tile: [1, 1.65], material: canvasFinish(32, 52, (ctx, w, h) => {
      ctx.fillStyle = '#2f3e5c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#273350';
      for (let x = 8; x < w; x += 8) ctx.fillRect(x, 0, 1, h);
      for (let y = 8; y < h; y += 8) ctx.fillRect(0, y, w, 1);
      ctx.fillStyle = '#9aa3b3';
      ctx.fillRect(0, 0, w, 1);
      ctx.fillRect(0, 0, 1, h);
    })},
    // coffered underside of the raised block
    coffer: {tile: [2.4, 2.4], material: canvasFinish(64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#d0cfc7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#9c9b93';
      ctx.fillRect(9, 9, w - 18, h - 18);
      ctx.fillStyle = '#b4b3ab';
      ctx.fillRect(14, 14, w - 28, h - 28);
    })},
    // granite paving in long light and dark stripes, running away from the road
    stripes: {tile: [3, 3], material: canvasFinish(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#cfcec7';
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, 0, 0, w, h, grain, 900);
      ctx.fillStyle = '#7f807c';
      ctx.fillRect(0, 0, 13, h);
      ctx.fillStyle = '#8e8f8a';
      ctx.fillRect(62, 0, 9, h);
      ctx.fillStyle = '#b7b6af';
      for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 1);
    })},
    roof: new T.MeshLambertMaterial({color: '#a3a39b'}),
    well: new T.MeshLambertMaterial({color: '#5d625f'}),
    coping: new T.MeshLambertMaterial({color: '#d5d4cc'}),
    column: new T.MeshLambertMaterial({color: '#e2e0d7'}),
    concrete: new T.MeshLambertMaterial({color: '#c0bfb7'}),
    granitePlain: new T.MeshLambertMaterial({color: '#c9cac6'}),
    band: new T.MeshLambertMaterial({color: '#bead92'}),
    beige: new T.MeshLambertMaterial({color: '#cdb999'}),
    steps: new T.MeshLambertMaterial({color: '#bdb9b0'}),
    rail: new T.MeshLambertMaterial({color: '#7b8285'}),
    steel: new T.MeshLambertMaterial({color: '#8d9399'}),
    frame: new T.MeshLambertMaterial({color: '#3b4f64'}),
    plant: new T.MeshLambertMaterial({color: '#8e918c'}),
    screen: new T.MeshLambertMaterial({color: '#13171b', emissive: '#06090c'}),
    screenFrame: new T.MeshLambertMaterial({color: '#2b3034'}),
    nameWall: new T.MeshLambertMaterial({color: '#e8e7e2'}),
    statue: new T.MeshLambertMaterial({color: '#f1efe8'}),
    sculpture: new T.MeshLambertMaterial({color: '#c3161c'}),
    lawn: new T.MeshLambertMaterial({color: '#78a04c'}),
    panelEdge: new T.MeshLambertMaterial({color: '#41485a'}),
  };
  // the light well's walls are seen from inside
  finishes.wellWall = finishes.gallery.material.clone();
  finishes.wellWall.side = T.BackSide;
  return finishes;
}

function addMesh(group, geometry, material, pickables) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  pickables.push(mesh);
  return mesh;
}

// Outward-facing walls with texture coordinates in metres: s along each wall from its
// corner, t up from the ground floor, both divided by the finish's tile size. `only`
// picks sides by index (for a rect: 0 faces the road, 1 east, 2 south, 3 west).
function walls(outline, bottom, top, floor, finish, only = () => true) {
  const positions = [], uvs = [];
  for (let i = 0; i < outline.length; i++) {
    if (!only(i)) continue;
    let a = outline[i], b = outline[(i + 1) % outline.length];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    if (length < .01) continue;
    if (inside((a[0] + b[0]) / 2 - dz / length * .05, (a[1] + b[1]) / 2 + dx / length * .05, outline)) {
      [a, b] = [b, a];
      dx = -dx;
      dz = -dz;
    }
    const s = length / finish.tile[0], t0 = (bottom - floor) / finish.tile[1], t1 = (top - floor) / finish.tile[1];
    positions.push(a[0], bottom, a[1], b[0], bottom, b[1], b[0], top, b[1], a[0], bottom, a[1], b[0], top, b[1], a[0], top, a[1]);
    uvs.push(0, t0, s, t0, s, t1, 0, t0, s, t1, 0, t1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// upright rectangles [u, v, bottom, width, height, facing ±1 along v], one tile each
function fronts(list, finish) {
  const positions = [], uvs = [];
  for (const [u, v, y0, width, height, facing] of list) {
    const ua = u - facing * width / 2, ub = u + facing * width / 2, y1 = y0 + height;
    const s = width / finish.tile[0], t = height / finish.tile[1];
    positions.push(ua, y0, v, ub, y0, v, ub, y1, v, ua, y0, v, ub, y1, v, ua, y1, v);
    uvs.push(0, 0, s, 0, s, t, 0, 0, s, t, 0, t);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

const bounds = outline => [
  Math.min(...outline.map(p => p[0])), Math.max(...outline.map(p => p[0])),
  Math.min(...outline.map(p => p[1])), Math.max(...outline.map(p => p[1])),
];
// an offset (du, dv) turned by yaw, as three.js turns a mesh about the vertical
const turned = (du, dv, yaw) => [du * Math.cos(yaw) + dv * Math.sin(yaw), -du * Math.sin(yaw) + dv * Math.cos(yaw)];

function flat(outline, y, holes = []) {
  const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, -v)));
  for (const hole of holes) shape.holes.push(new T.Path(hole.map(([u, v]) => new T.Vector2(u, -v))));
  const geometry = new T.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return geometry;
}

// a horizontal surface tiled with a finish, e.g. solar panels or the coffered soffit
function tiled(width, depth, finish, faceDown = false) {
  const geometry = upright(width, depth, finish);
  geometry.rotateX(faceDown ? Math.PI / 2 : -Math.PI / 2);
  return geometry;
}

// an upright panel facing +v
function upright(width, height, finish) {
  const geometry = new T.PlaneGeometry(width, height);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / finish.tile[0], uv.getY(i) * height / finish.tile[1]);
  return geometry;
}

function edges(outline, visit) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    if (length > .01) visit({a, b, dx, dz, length, yaw: -Math.atan2(dz, dx), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]});
  }
}

function roofEdge(batch, outline, top, f, railing) {
  edges(outline, ({a, dx, dz, length, yaw, mid}) => {
    const nx = -dz / length, nz = dx / length;
    const inward = inside(mid[0] + nx * .5, mid[1] + nz * .5, outline) ? 1 : -1;
    const x = mid[0] + nx * inward * .15, z = mid[1] + nz * inward * .15;
    batch.add(f.coping, x, top + PARAPET / 2, z, length, PARAPET, .3, yaw);
    if (!railing) return;
    const rx = mid[0] + nx * inward * .2, rz = mid[1] + nz * inward * .2;
    batch.add(f.rail, rx, top + PARAPET + 1.05, rz, length, .06, .06, yaw);
    batch.add(f.rail, rx, top + PARAPET + .55, rz, length, .04, .04, yaw);
    const posts = Math.max(1, Math.round(length / 2.2));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      batch.add(f.rail, a[0] + dx * t + nx * inward * .2, top + PARAPET + .52, a[1] + dz * t + nz * inward * .2, .06, 1.06, .06, yaw);
    }
  });
}

function cylinderBetween(group, from, to, radius, material, pickables) {
  const start = new T.Vector3(...from), end = new T.Vector3(...to);
  const length = start.distanceTo(end);
  const column = addMesh(group, new T.CylinderGeometry(radius, radius, length, 14), material, pickables);
  column.position.copy(start).add(end).multiplyScalar(.5);
  column.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  return column;
}

export function managementCollege(item, height) {
  const f = getFinishes();
  const group = new T.Group();
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = -turn;
  const pickables = [];
  const batch = createBoxBatch();
  const grade = (u, v) => height(...toWorld(u, v));
  const lowest = outline => Math.min(...outline.map(([u, v]) => grade(u, v))) - .6;
  const tops = new Map();
  const floors = new Map();

  // a surface draped over the ground, e.g. paving
  function drape(u0, u1, v0, v1, material, tile, lift = .28) {
    const columns = Math.max(2, Math.ceil((u1 - u0) / 2)), rows = Math.max(2, Math.ceil((v1 - v0) / 2));
    const geometry = new T.PlaneGeometry(u1 - u0, v1 - v0, columns, rows);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (u1 - u0) / tile[0], uv.getY(i) * (v1 - v0) / tile[1]);
    geometry.rotateX(-Math.PI / 2);
    const corners = geometry.attributes.position;
    for (let i = 0; i < corners.count; i++) {
      const u = corners.getX(i) + (u0 + u1) / 2, v = corners.getZ(i) + (v0 + v1) / 2;
      corners.setXYZ(i, u, grade(u, v) + lift, v);
    }
    geometry.computeVertexNormals();
    const mesh = addMesh(group, geometry, material, pickables);
    mesh.castShadow = false;
    return mesh;
  }

  for (const wing of wings) {
    const floor = grade(...wing.ref);
    const low = lowest(wing.outline);
    const lift = wing.lift ?? 0;
    const base = floor + lift;
    const top = base + wing.floors * STOREY;
    floors.set(wing.name, base);
    tops.set(wing.name, top + PARAPET);
    const facade = f[wing.facade];
    let from = lift ? base : low;
    if (wing.lower) {
      // the lowest floors set back from the road side, behind square columns
      const {floors: count, recess, facade: name, columns, gallery} = wing.lower;
      const [u0, u1, v0, v1] = bounds(wing.outline);
      const split = base + count * STOREY;
      const back = rect(u0, u1, v0 + recess, v1);
      addMesh(group, walls(back, low, split, base, f[name]), f[name].material, pickables);
      const soffit = addMesh(group, tiled(u1 - u0, recess, {tile: [1, 1]}, true), f.concrete, pickables);
      soffit.position.set((u0 + u1) / 2, split - .02, v0 + recess / 2);
      for (const u of columns) {
        const foot = Math.min(grade(u, v0), grade(u, v0 + 1)) - .3;
        batch.add(f.granitePlain, u, (foot + split) / 2, v0 + .45, .8, split - foot, .8);
      }
      if (gallery) {
        for (let k = 1; k < count; k++) {
          const y = base + k * STOREY;
          batch.add(f.concrete, (u0 + u1) / 2, y - .15, v0 + recess / 2, u1 - u0, .3, recess);
          batch.add(f.rail, (u0 + u1) / 2, y + 1.05, v0 + .25, u1 - u0, .06, .06);
          batch.add(f.rail, (u0 + u1) / 2, y + .5, v0 + .25, u1 - u0, .04, .04);
          for (let u = u0 + .9; u < u1; u += 1.8) batch.add(f.rail, u, y + .52, v0 + .25, .05, 1.04, .05);
        }
      }
      from = split;
    }
    const roofFrom = wing.top ? top - STOREY : top;
    if (wing.north) {
      const north = f[wing.north];
      addMesh(group, walls(wing.outline, from, roofFrom, base, north, i => i === 0), north.material, pickables);
      addMesh(group, walls(wing.outline, from, roofFrom, base, facade, i => i !== 0), facade.material, pickables);
    } else {
      addMesh(group, walls(wing.outline, from, roofFrom, base, facade), facade.material, pickables);
    }
    if (wing.top) addMesh(group, walls(wing.outline, roofFrom, top, base, f[wing.top]), f[wing.top].material, pickables);
    if (wing.bands) {
      // the gallery parapets: a band at the foot of every upper floor
      edges(wing.outline, ({dx, dz, length, yaw, mid}) => {
        const nx = -dz / length, nz = dx / length;
        const out = inside(mid[0] + nx * .5, mid[1] + nz * .5, wing.outline) ? -1 : 1;
        for (let k = 1; k < wing.floors; k++) {
          batch.add(f.band, mid[0] + nx * out * .12, base + k * STOREY + .5, mid[1] + nz * out * .12, length + .5, 1, .5, yaw);
        }
      });
    }
    if (wing.well) {
      const [u0, u1, v0, v1] = wing.well;
      const hole = rect(u0, u1, v0, v1);
      addMesh(group, flat(wing.outline, top, [hole]), f.roof, pickables);
      addMesh(group, flat(hole, top - 3.2), f.well, pickables);
      addMesh(group, walls(hole, top - 3.2, top, top - 3.2, f.gallery), f.wellWall, pickables);
    } else {
      addMesh(group, flat(wing.outline, top), f.roof, pickables);
    }
    roofEdge(batch, wing.outline, top, f, wing.railing);
    for (const {centre, size, yaw} of wing.solar ?? []) {
      const array = addMesh(group, tiled(size[0], size[1], f.solar), f.solar.material, pickables);
      if (wing.solarLift) {
        // panels on a steel frame above the roof
        const rise = wing.solarLift;
        array.position.set(centre[0], top + rise, centre[1]);
        batch.add(f.steel, centre[0], top + rise - .09, centre[1], size[0], .14, size[1], yaw);
        const long = size[0] >= size[1] ? 0 : 1;
        const span = size[long] - .6, count = Math.max(1, Math.round(span / 4.5));
        for (let i = 0; i <= count; i++) {
          const along = -span / 2 + span * i / count;
          for (const side of [-1, 1]) {
            const across = side * (size[1 - long] / 2 - .3);
            const [du, dv] = turned(long ? across : along, long ? along : across, yaw);
            batch.add(f.steel, centre[0] + du, top + rise / 2, centre[1] + dv, .12, rise, .12, yaw);
          }
        }
      } else {
        array.position.set(centre[0], top + .62, centre[1]);
        batch.add(f.panelEdge, centre[0], top + .3, centre[1], size[0] - .3, .58, size[1] - .3, yaw);
      }
      array.rotation.y = yaw;
    }
    for (const [u0, u1, v0, v1] of wing.plant ?? []) {
      for (let u = u0; u < u1; u += 4.5) batch.add(f.plant, u + 1.4, top + .7, (v0 + v1) / 2, 2.8, 1.4, v1 - v0);
    }
  }

  // The raised block: open colonnade under its plaza end (u > -3), a glass lobby behind,
  // round columns, the outer row partly raked, and a coffered soffit.
  const raisedFloor = floors.get('pilotis') - PILOTIS;
  const [ru0, ru1, rv0, rv1] = [-12, 5.5, -1.5, 15];
  const lobbyU = -3;
  const lobbyOutline = rect(ru0, lobbyU, rv0, rv1);
  addMesh(group, walls(lobbyOutline, lowest(lobbyOutline), raisedFloor + PILOTIS, raisedFloor, f.lobby), f.lobby.material, pickables);
  const soffit = addMesh(group, tiled(ru1 - lobbyU, rv1 - rv0, f.coffer, true), f.coffer.material, pickables);
  soffit.position.set((ru1 + lobbyU) / 2, raisedFloor + PILOTIS - .01, (rv0 + rv1) / 2);
  const porch = addMesh(group, new T.BoxGeometry(ru1 - lobbyU + 6, .6, rv1 - rv0 + 1), f.concrete, pickables);
  porch.position.set((ru1 + lobbyU) / 2 + 3, raisedFloor - .28, (rv0 + rv1) / 2);
  const outer = [
    {v: 10, lean: -1.6}, {v: 7.8, lean: 0}, {v: 5.6, lean: -1.4}, {v: 3.4, lean: 0},
    {v: 1.2, lean: 0}, {v: -1, lean: 1.4},
  ];
  for (const {v, lean} of outer) {
    cylinderBetween(group, [3.9, raisedFloor - .1, v + lean], [4.3, raisedFloor + PILOTIS, v], .36, f.column, pickables);
  }
  for (const v of [.8, 7, 13.2]) {
    cylinderBetween(group, [-.6, raisedFloor - .1, v], [-.6, raisedFloor + PILOTIS, v], .36, f.column, pickables);
  }
  batch.add(f.concrete, ru1 - .2, raisedFloor + PILOTIS + .18, (rv0 + rv1) / 2, .5, .4, rv1 - rv0);
  // the LED screen hung under the block's south end, over the passage into the courtyard
  batch.add(f.granitePlain, ru1 - .35, raisedFloor + 4.9, 12.5, .7, 3.4, 5.2);
  batch.add(f.screenFrame, ru1 + .2, raisedFloor + 5.15, 12.5, .4, 3.45, 6);
  const screen = addMesh(group, new T.PlaneGeometry(5.6, 3.15), f.screen, pickables);
  screen.rotation.y = Math.PI / 2;
  screen.position.set(ru1 + .41, raisedFloor + 5.15, 12.5);

  // The six-storey block across the plaza: granite, its two lowest floors set back behind
  // square columns, window boxes stepping from floor to floor on the side facing the
  // road, a blank stair core near its west end and the roof slab raking up and out over
  // that end on a strut.
  const tall = wings.find(w => w.name === 'north-east');
  const tallFloor = floors.get('north-east');
  const tallTop = tallFloor + tall.floors * STOREY;
  const core = rect(12.2, 17, 8.8, 13.4);
  addMesh(group, walls(core, lowest(core), tallTop - STOREY, tallFloor, f.granite, i => i !== 0), f.granite.material, pickables);
  addMesh(group, walls(core, lowest(core), tallTop - STOREY, tallFloor, {tile: [1, 1]}, i => i === 0), f.granitePlain, pickables);
  addMesh(group, flat(core, tallTop - STOREY), f.coping, pickables);
  const boxes = [];
  for (let k = 2; k < tall.floors; k++) {
    const y0 = tallFloor + k * STOREY + .45;
    for (let u = 18.2 + (k % 2) * 5.4; u + 6.6 <= 55.5; u += 10.8) {
      boxes.push([u + 3.3, 10.29, y0, 6.6, 2.7, -1]);
      batch.add(f.granitePlain, u + 3.3, y0 + 1.35, 10.65, 6.6, 2.7, .7);
    }
  }
  addMesh(group, fronts(boxes, f.boxFront), f.boxFront.material, pickables);
  // wedge profile (u, height above the roof), extruded across the block's west end
  const wedge = new T.Shape([[11.3, PARAPET], [5.6, PARAPET + .7], [5.6, PARAPET + .15], [11.3, -2.6]]
    .map(([u, y]) => new T.Vector2(u, y)));
  const beakGeometry = new T.ExtrudeGeometry(wedge, {depth: 21.4, bevelEnabled: false});
  beakGeometry.translate(0, tallTop, 11.4);
  addMesh(group, beakGeometry, f.coping, pickables);
  for (const v of [12, 32]) {
    cylinderBetween(group, [11, tallTop - 7.2, v], [6.6, tallTop + PARAPET, v], .26, f.coping, pickables);
  }

  // the two-storey glass pavilion at its east end, in a thick beige frame over a
  // recessed base, and the college's name in gold on a white wall by the road
  const pavilion = rect(45, 55.5, 2.5, 11.4);
  const pavilionFloor = grade(50, 6) + 1;
  const glassTop = pavilionFloor + 2 * 3.3;
  const plinth = rect(46.2, 54.3, 3.8, 11.4);
  addMesh(group, walls(plinth, lowest(plinth), pavilionFloor, pavilionFloor, {tile: [1, 1]}), f.concrete, pickables);
  addMesh(group, walls(pavilion, pavilionFloor, glassTop, pavilionFloor, f.pavilion), f.pavilion.material, pickables);
  batch.add(f.beige, 50.25, pavilionFloor - .25, 6.95, 10.9, .5, 9.3);
  batch.add(f.beige, 50.25, pavilionFloor + 3.3, 6.95, 10.7, .22, 9.1);
  batch.add(f.beige, 50.25, glassTop + .4, 6.95, 11.1, .8, 9.5);
  for (const [u, v] of [[45, 2.5], [55.5, 2.5], [55.5, 11.4]]) {
    batch.add(f.beige, u, (pavilionFloor + glassTop) / 2, v, .55, glassTop - pavilionFloor, .55);
  }
  addMesh(group, flat(pavilion, glassTop + .81), f.roof, pickables);
  const [nameA, nameB] = [[41.5, -4.6], [52.5, -4.6]];
  const nameLow = Math.min(grade(...nameA), grade(...nameB)), nameHigh = Math.max(grade(...nameA), grade(...nameB));
  batch.add(f.nameWall, 47, (nameLow - .4 + nameHigh + 1.05) / 2, -4.6, 11, nameHigh + 1.45 - nameLow, .8);
  const name = textPanel('管理學院', 6.4, .82, {background: '#f1f0eb', color: '#b28a2c', serif: true});
  name.position.set(47, nameHigh + .58, -5.01);
  name.rotation.y = Math.PI;
  group.add(name);
  pickables.push(name);

  // glass stair tower between the raised block and the six-storey block
  const towerFloor = grade(7.8, 12);
  const towerTop = towerFloor + 17.2;
  addMesh(group, walls(stairTower, lowest(stairTower), towerTop, towerFloor, f.curtain), f.curtain.material, pickables);
  addMesh(group, flat(stairTower, towerTop), f.roof, pickables);
  roofEdge(batch, stairTower, towerTop, f, false);
  for (let y = towerFloor + STOREY; y < towerTop - 1; y += STOREY) {
    edges(stairTower, ({length, yaw, mid}) => {
      batch.add(f.frame, mid[0], y, mid[1], length + .1, .22, .22, yaw);
    });
  }

  // the striped entrance plaza between the two blocks, draped over the ground
  drape(4, 48, -7, 13.4, f.stripes.material, f.stripes.tile);

  // spine stair bays on the courtyard side
  for (const v of stairBays) {
    const spine = wings.find(w => w.outline[0][1] <= v && w.outline[2][1] >= v && w.name.startsWith('spine'));
    const bay = rect(4, 6.6, v - 1.6, v + 1.6);
    const bayTop = tops.get(spine.name) - PARAPET + .6;
    addMesh(group, walls(bay, lowest(bay), bayTop, grade(-3, v), f.punched), f.punched.material, pickables);
    addMesh(group, flat(bay, bayTop), f.coping, pickables);
  }

  // the white statue by the six-storey block
  const statueFloor = grade(14.5, 7.5);
  const statueBase = addMesh(group, new T.BoxGeometry(1.4, .9, 1.4), f.concrete, pickables);
  statueBase.position.set(14.5, statueFloor + .45, 7.5);
  const statue = addMesh(group, new T.SphereGeometry(.7, 14, 10), f.statue, pickables);
  statue.scale.set(.85, 2.1, .7);
  statue.position.set(14.5, statueFloor + .9 + 1.45, 7.5);

  // East courtyard: a red sculpture on a round lawn, wide steps down to a lower plaza
  // and a bridge across it from the east wing to the south-east block.
  const lawn = new T.RingGeometry(.001, 1, 40, 4);
  lawn.rotateX(-Math.PI / 2);
  const lawnPoints = lawn.attributes.position;
  for (let i = 0; i < lawnPoints.count; i++) {
    const u = 35.5 + lawnPoints.getX(i) * 10, v = 56.5 + lawnPoints.getZ(i) * 6.5;
    lawnPoints.setXYZ(i, u, grade(u, v) + .2, v);
  }
  lawn.computeVertexNormals();
  addMesh(group, lawn, f.lawn, pickables).castShadow = false;
  const art = [38.5, 55.5];
  const artFloor = grade(...art);
  batch.add(f.concrete, art[0], artFloor + .2, art[1], 2.4, .9, 1.4, .5);
  const curve = new T.CatmullRomCurve3([
    [-.9, .1], [.7, .1], [.95, .45], [.2, 1.3], [-.5, 2.2], [-.45, 2.85], [.15, 3.15], [.7, 2.85], [.62, 2.3], [.1, 2.22],
  ].map(([s, y]) => new T.Vector3(s, y, 0)));
  const sculpture = addMesh(group, new T.TubeGeometry(curve, 80, .18, 8, false), f.sculpture, pickables);
  sculpture.position.set(art[0], artFloor + .65, art[1]);
  sculpture.rotation.y = .5;
  sculpture.scale.setScalar(1.15);

  const [su0, su1, sv0, sv1] = [15, 36, 63, 71];
  const stepCount = 6, tread = (sv1 - sv0) / stepCount;
  const stepLow = grade((su0 + su1) / 2, sv1) + .1;
  const stepHigh = Math.max(grade(su0, sv0), grade((su0 + su1) / 2, sv0), grade(su1, sv0)) + .15;
  const stepFoot = lowest(rect(su0, su1, sv0, sv1));
  for (let k = 0; k < stepCount; k++) {
    const front = sv1 - k * tread, y = stepLow + (k + 1) * (stepHigh - stepLow) / stepCount;
    batch.add(f.steps, (su0 + su1) / 2, (y + stepFoot) / 2, (sv0 + front) / 2, su1 - su0, y - stepFoot, front - sv0);
  }
  drape(su0, 56, sv1, 84, f.stripes.material, f.stripes.tile, .2);
  drape(36, 46, sv0, sv1, f.stripes.material, f.stripes.tile, .2);

  const deck = floors.get('east') + STOREY;
  const [bu, bv0, bv1, bw] = [55.75, 65, 84.4, 3.2];
  batch.add(f.concrete, bu, deck - .3, (bv0 + bv1) / 2, bw, .6, bv1 - bv0);
  for (const side of [-1, 1]) {
    const u = bu + side * (bw / 2 - .1);
    batch.add(f.rail, u, deck + 1.1, (bv0 + bv1) / 2, .06, .06, bv1 - bv0);
    batch.add(f.rail, u, deck + .55, (bv0 + bv1) / 2, .04, .04, bv1 - bv0);
    for (let v = bv0 + .8; v < bv1; v += 1.6) batch.add(f.rail, u, deck + .55, v, .05, 1.1, .05);
  }
  for (const v of [70.5, 75.5, 80.5]) {
    const foot = grade(bu, v) - .3;
    batch.add(f.band, bu, (foot + deck - .6) / 2, v, .75, deck - .6 - foot, .75);
  }

  pickables.push(...batch.flush(group));
  for (const mesh of pickables) mesh.userData.osm = managementCollegeId;
  const plantingExclusions = [
    ...wings.map(w => w.outline), stairTower, rect(-12, 12, -3, 15), rect(5, 52, -6, 13.4),
    pavilion, rect(41, 53, -5.5, -3.6), rect(25, 46, 49.5, 63.5), rect(su0, 57.5, sv0, 84.5),
  ].map(outline => outline.map(([u, v]) => toWorld(u, v)));
  return {group, top: tops.get('spine-middle'), pickables, plantingExclusions};
}
