import * as T from 'three';
import {createBoxBatch, textPanel} from './kit.js';

// 管理學院 (College of Management), second teaching area. OpenStreetMap maps the whole
// complex as one rough outline that does not follow the buildings, so the wings are
// measured from the NLSC 2024 orthophoto instead. Most wings follow one grid, turned 19°
// from east: u runs along the road to the north (ESE), v away from it (SSW), from the
// north-east corner of the north hall. Photographs of the entrance plaza at the north-east
// corner give the details there: a three-storey block raised on round, partly raked
// columns, a six-storey block across the plaza whose roof slab juts out over its west end
// on a raking strut, and a glass stair tower between them.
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

// `ref` is where the ground floor meets the ground; `floors` count from there.
const wings = [
  {name: 'north-east', outline: rect(11, 56, 11, 33), ref: [30, 10], floors: 6, facade: 'ribbon', railing: true,
    solar: [panel(13, 20, 13, 16.5), panel(14, 50, 25, 31.6)], plant: [[22, 40, 18, 22]]},
  {name: 'pilotis', outline: rect(-12, 5.5, -1.5, 15), ref: [0, 5], floors: 3, lift: PILOTIS, facade: 'punched', railing: true},
  {name: 'north-hall', outline: rect(-38, -12, -1.5, 30), ref: [-25, 5], floors: 4, facade: 'ribbon', well: [-24, -13, 11, 17.5]},
  {name: 'link', outline: rect(4, 11, 19, 33), ref: [8, 14], floors: 4, facade: 'ribbon'},
  {name: 'spine-north', outline: rect(-10, 4, 15, 45), ref: [-3, 30], floors: 5, facade: 'ribbon', solar: [panel(-9.4, -4.4, 17, 44.4)]},
  {name: 'spine-middle', outline: rect(-10, 4, 45, 75), ref: [-3, 60], floors: 5, facade: 'ribbon', solar: [panel(-9.4, -4.4, 45.6, 74.4)]},
  {name: 'spine-south', outline: rect(-10, 4, 75, 103), ref: [-3, 89], floors: 5, facade: 'ribbon', solar: [panel(-9.4, -4.4, 75.6, 102.4)]},
  {name: 'east', outline: rect(46, 57, 33, 65), ref: [51, 49], floors: 5, facade: 'ribbon', solar: [panel(46.8, 51.2, 38, 58)]},
  {name: 'east-end', outline: rect(56, 70, 55.5, 65), ref: [63, 60], floors: 4, facade: 'punched', solar: [panel(56.6, 69.4, 56.2, 64.3)]},
  {name: 'south-east', outline: rect(4, 55, 84, 95.5), ref: [30, 90], floors: 4, facade: 'ribbon', solar: [panel(8, 53, 85, 94.6)]},
  {name: 'south-east-end', outline: rect(55, 70, 85, 97), ref: [62, 91], floors: 3, facade: 'punched'},
  {name: 'west-north', outline: rect(-64, -30, 50.5, 60), ref: [-47, 55], floors: 4, facade: 'ribbon', solar: [panel(-63, -38, 51.3, 59.2)]},
  {name: 'west', outline: worldRect(618.5, 629.5, -383, -337), ref: toLocal(624, -360), floors: 4, facade: 'ribbon',
    solar: [worldPanel(620.2, 628, -374.5, -340.5)]},
  {name: 'west-south', outline: worldRect(618.5, 660, -336.5, -325), ref: toLocal(640, -331), floors: 3, facade: 'ribbon',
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
function getFinishes() {
  if (finishes) return finishes;
  finishes = {
    // one bay (3.6 m) by one storey of concrete with a strip window
    ribbon: {tile: [3.6, STOREY], material: canvasFinish(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#c3c2ba';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b2b1a9';
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillStyle = '#4b585e';
      ctx.fillRect(0, 36, w, 56);
      ctx.fillStyle = '#62727a';
      ctx.fillRect(0, 36, w, 15);
      ctx.fillStyle = '#7d878a';
      for (const x of [0, 42, 84, 125]) ctx.fillRect(x, 36, 3, 56);
      ctx.fillStyle = '#dad9d2';
      ctx.fillRect(0, 92, w, 4);
      ctx.fillStyle = '#a3a29a';
      ctx.fillRect(0, 33, w, 3);
    })},
    // two bays by two storeys of board-marked concrete: vertical panel strips and
    // small square windows, staggered as on the raised block by the plaza
    punched: {tile: [7.2, 2 * STOREY], material: canvasFinish(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#cfcdc5';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b5b3ab';
      for (const x of [18, 146]) ctx.fillRect(x, 0, 34, h);
      ctx.fillStyle = '#a19f97';
      for (const x of [52, 112, 182, 236]) ctx.fillRect(x, 0, 2, h);
      for (let row = 0; row < 2; row++) ctx.fillRect(0, row * 128 + 124, w, 4);
      const window = (x, y, ww, wh) => {
        ctx.fillStyle = '#eeede7';
        ctx.fillRect(x - 3, y - 3, ww + 6, wh + 6);
        ctx.fillStyle = '#3f4b51';
        ctx.fillRect(x, y, ww, wh);
        ctx.fillStyle = '#5b6a71';
        ctx.fillRect(x, y, ww, wh * .3);
        ctx.fillStyle = '#eeede7';
        ctx.fillRect(x + ww / 2 - 1, y, 2, wh);
      };
      window(66, 42, 40, 44);
      window(196, 42, 40, 44);
      window(98, 170, 40, 44);
      window(170, 170, 70, 44);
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
    // grey paving slabs
    paving: {tile: [2.4, 2.4], material: canvasFinish(64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#c9c7be';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b3b1a8';
      ctx.fillRect(0, 0, w, 2);
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(0, h / 2, w, 1);
    })},
    roof: new T.MeshLambertMaterial({color: '#a3a39b'}),
    well: new T.MeshLambertMaterial({color: '#5d625f'}),
    coping: new T.MeshLambertMaterial({color: '#d5d4cc'}),
    column: new T.MeshLambertMaterial({color: '#e2e0d7'}),
    concrete: new T.MeshLambertMaterial({color: '#c0bfb7'}),
    dark: new T.MeshLambertMaterial({color: '#3c4346'}),
    rail: new T.MeshLambertMaterial({color: '#7b8285'}),
    frame: new T.MeshLambertMaterial({color: '#3b4f64'}),
    plant: new T.MeshLambertMaterial({color: '#8e918c'}),
    board: new T.MeshLambertMaterial({color: '#5a4434'}),
    statue: new T.MeshLambertMaterial({color: '#f1efe8'}),
    panelEdge: new T.MeshLambertMaterial({color: '#41485a'}),
  };
  // the light well's walls are seen from inside
  finishes.wellWall = finishes.ribbon.material.clone();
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
// corner, t up from the ground floor, both divided by the finish's tile size.
function walls(outline, bottom, top, floor, finish) {
  const positions = [], uvs = [];
  for (let i = 0; i < outline.length; i++) {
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
  const tops = new Map();

  for (const wing of wings) {
    const floor = grade(...wing.ref);
    const low = Math.min(...wing.outline.map(([u, v]) => grade(u, v))) - .6;
    const lift = wing.lift ?? 0;
    const top = floor + lift + wing.floors * STOREY;
    tops.set(wing.name, top + PARAPET);
    const facade = f[wing.facade];
    addMesh(group, walls(wing.outline, lift ? floor + lift : low, top, floor + lift, facade), facade.material, pickables);
    if (wing.well) {
      const [u0, u1, v0, v1] = wing.well;
      const hole = rect(u0, u1, v0, v1);
      addMesh(group, flat(wing.outline, top, [hole]), f.roof, pickables);
      addMesh(group, flat(hole, top - 3.2), f.well, pickables);
      addMesh(group, walls(hole, top - 3.2, top, top - 3.2, f.ribbon), f.wellWall, pickables);
    } else {
      addMesh(group, flat(wing.outline, top), f.roof, pickables);
    }
    roofEdge(batch, wing.outline, top, f, wing.railing);
    for (const {centre, size, yaw} of wing.solar ?? []) {
      const array = addMesh(group, tiled(size[0], size[1], f.solar), f.solar.material, pickables);
      array.position.set(centre[0], top + .62, centre[1]);
      array.rotation.y = yaw;
      batch.add(f.panelEdge, centre[0], top + .3, centre[1], size[0] - .3, .58, size[1] - .3, yaw);
    }
    for (const [u0, u1, v0, v1] of wing.plant ?? []) {
      for (let u = u0; u < u1; u += 4.5) batch.add(f.plant, u + 1.4, top + .7, (v0 + v1) / 2, 2.8, 1.4, v1 - v0);
    }
  }

  // The raised block: open colonnade under its plaza end (u > -3), a glass lobby behind,
  // round columns, the outer row partly raked, and a coffered soffit.
  const raised = wings.find(w => w.name === 'pilotis');
  const raisedFloor = grade(...raised.ref);
  const [ru0, ru1, rv0, rv1] = [-12, 5.5, -1.5, 15];
  const lobbyU = -3;
  const lobbyOutline = rect(ru0, lobbyU, rv0, rv1);
  const lobbyLow = Math.min(...lobbyOutline.map(([u, v]) => grade(u, v))) - .6;
  addMesh(group, walls(lobbyOutline, lobbyLow, raisedFloor + PILOTIS, raisedFloor, f.lobby), f.lobby.material, pickables);
  const soffit = addMesh(group, tiled(ru1 - lobbyU, rv1 - rv0, f.coffer, true), f.coffer.material, pickables);
  soffit.position.set((ru1 + lobbyU) / 2, raisedFloor + PILOTIS - .01, (rv0 + rv1) / 2);
  const paving = addMesh(group, new T.BoxGeometry(ru1 - lobbyU + 6, .6, rv1 - rv0 + 1),
    f.concrete, pickables);
  paving.position.set((ru1 + lobbyU) / 2 + 3, raisedFloor - .28, (rv0 + rv1) / 2);
  const outer = [
    {v: 14.1, lean: -1.6}, {v: 11.4, lean: 0}, {v: 8.6, lean: -1.4}, {v: 5.9, lean: 0},
    {v: 3.1, lean: 0}, {v: -.6, lean: 1.5},
  ];
  for (const {v, lean} of outer) {
    cylinderBetween(group, [3.9, raisedFloor - .1, v + lean], [4.3, raisedFloor + PILOTIS, v], .36, f.column, pickables);
  }
  for (const v of [.8, 7, 13.2]) {
    cylinderBetween(group, [-.6, raisedFloor - .1, v], [-.6, raisedFloor + PILOTIS, v], .36, f.column, pickables);
  }
  batch.add(f.concrete, ru1 - .2, raisedFloor + PILOTIS + .18, (rv0 + rv1) / 2, .5, .4, rv1 - rv0);

  // The six-storey block across the plaza: a recessed glazed ground floor along the
  // plaza, a blank stair core near its west end and the roof slab raking up and out
  // over that end on a strut.
  const tall = wings.find(w => w.name === 'north-east');
  const tallFloor = grade(...tall.ref);
  const tallTop = tallFloor + tall.floors * STOREY;
  const lobby = addMesh(group, upright(56 - 17, STOREY, f.lobby), f.lobby.material, pickables);
  lobby.rotation.y = Math.PI;
  lobby.position.set((56 + 17) / 2, tallFloor + STOREY / 2, 10.97);
  addMesh(group, walls(rect(12.2, 17, 8.8, 11), tallFloor - .4, tallTop - STOREY, tallFloor, f.punched), f.punched.material, pickables);
  addMesh(group, flat(rect(12.2, 17, 8.8, 11), tallTop - STOREY), f.coping, pickables);
  // wedge profile (u, height above the roof), extruded across the block's west end
  const wedge = new T.Shape([[11.3, PARAPET], [5.6, PARAPET + .7], [5.6, PARAPET + .15], [11.3, -2.6]]
    .map(([u, y]) => new T.Vector2(u, y)));
  const beakGeometry = new T.ExtrudeGeometry(wedge, {depth: 21.4, bevelEnabled: false});
  beakGeometry.translate(0, tallTop, 11.4);
  addMesh(group, beakGeometry, f.coping, pickables);
  for (const v of [12, 32]) {
    cylinderBetween(group, [11, tallTop - 7.2, v], [6.6, tallTop + PARAPET, v], .26, f.coping, pickables);
  }

  // glass stair tower between the two, with the brown notice board on its plaza side
  const towerFloor = grade(7.8, 12);
  const towerLow = Math.min(...stairTower.map(([u, v]) => grade(u, v))) - .6;
  const towerTop = towerFloor + 17.2;
  addMesh(group, walls(stairTower, towerLow, towerTop, towerFloor, f.curtain), f.curtain.material, pickables);
  addMesh(group, flat(stairTower, towerTop), f.roof, pickables);
  roofEdge(batch, stairTower, towerTop, f, false);
  for (let y = towerFloor + STOREY; y < towerTop - 1; y += STOREY) {
    edges(stairTower, ({dx, dz, length, yaw, mid}) => {
      batch.add(f.frame, mid[0], y, mid[1], length + .1, .22, .22, yaw);
    });
  }
  batch.add(f.board, 10.12, towerFloor + 4.6, 16, .2, 2.1, 4.4);

  // the paved entrance plaza between the two blocks, draped over the ground
  const [pu0, pu1, pv0, pv1] = [4, 48, -7, 11];
  const segments = new T.PlaneGeometry(pu1 - pu0, pv1 - pv0, 22, 9);
  const plazaUv = segments.attributes.uv;
  for (let i = 0; i < plazaUv.count; i++) {
    plazaUv.setXY(i, plazaUv.getX(i) * (pu1 - pu0) / f.paving.tile[0], plazaUv.getY(i) * (pv1 - pv0) / f.paving.tile[1]);
  }
  segments.rotateX(-Math.PI / 2);
  const corners = segments.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const u = corners.getX(i) + (pu0 + pu1) / 2, v = corners.getZ(i) + (pv0 + pv1) / 2;
    corners.setXYZ(i, u, grade(u, v) + .28, v);
  }
  segments.computeVertexNormals();
  const plaza = addMesh(group, segments, f.paving.material, pickables);
  plaza.castShadow = false;

  // spine stair bays on the courtyard side
  for (const v of stairBays) {
    const spine = wings.find(w => w.outline[0][1] <= v && w.outline[2][1] >= v && w.name.startsWith('spine'));
    const bayFloor = grade(-3, v);
    const low = Math.min(grade(4, v - 1.6), grade(6.6, v + 1.6)) - .6;
    const bay = rect(4, 6.6, v - 1.6, v + 1.6);
    const bayTop = tops.get(spine.name) - PARAPET + .6;
    addMesh(group, walls(bay, low, bayTop, bayFloor, f.punched), f.punched.material, pickables);
    addMesh(group, flat(bay, bayTop), f.coping, pickables);
  }

  // the college's name on a low wall at the plaza's road corner, and the white statue
  const signFloor = grade(26, 1);
  const wall = addMesh(group, new T.BoxGeometry(5.2, 1.25, .6), f.concrete, pickables);
  const signYaw = Math.atan2(.6, -.8);
  wall.position.set(26, signFloor + .5, 1);
  wall.rotation.y = signYaw + Math.PI;
  const name = textPanel('管理學院', 4.4, .82, {background: '#dedcd4', color: '#3d4442', serif: true});
  name.position.set(26 + .6 * .31, signFloor + .62, 1 - .8 * .31);
  name.rotation.y = signYaw;
  group.add(name);
  pickables.push(name);
  const statueFloor = grade(14.5, 7.5);
  const plinth = addMesh(group, new T.BoxGeometry(1.4, .9, 1.4), f.concrete, pickables);
  plinth.position.set(14.5, statueFloor + .45, 7.5);
  const statue = addMesh(group, new T.SphereGeometry(.7, 14, 10), f.statue, pickables);
  statue.scale.set(.85, 2.1, .7);
  statue.position.set(14.5, statueFloor + .9 + 1.45, 7.5);

  pickables.push(...batch.flush(group));
  for (const mesh of pickables) mesh.userData.osm = managementCollegeId;
  const plantingExclusions = [
    ...wings.map(w => w.outline), stairTower, rect(-12, 12, -3, 15), rect(5, 52, -6, 11),
  ].map(outline => outline.map(([u, v]) => toWorld(u, v)));
  return {group, top: tops.get('spine-middle'), pickables, plantingExclusions};
}
