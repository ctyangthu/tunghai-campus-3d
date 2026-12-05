import * as T from 'three';
import {createBoxBatch, paint, textPanel} from './kit.js';

export const technologyBuildingId = 'w1302996436';

// 大智慧科技大樓, after a drone photograph of its east side and the NLSC 2024
// orthophoto. The building is a ㄈ shape around a courtyard that opens east, towards
// the car park: a long west block and two wings. The mapped outline closes the
// courtyard, so the model is built in the outline's own frame instead: u runs along
// the west wall from its south end (73.6 m), v eastwards across the building.
//
// - West block (v 0–16 m), the tallest part, with a band of small square windows under
//   the roof and two small towers with half-moon windows where the wings meet it.
// - In the courtyard (u 24.1–50.1 m), the west block's wall has a great round opening,
//   12.4 m across, onto recessed balconies; a green steel truss bridge with X bracing
//   joins the wings across the courtyard's mouth at the second and third floors, a
//   walkway with railings on top. The wings' courtyard sides are open corridors.
// - Each wing's east end has a glass stair tower with green frames, salmon brick
//   below cream walls, and a curved roof that falls from the courtyard side to the
//   outer wall, edged in green.
// The entrance on the west side faces 中正紀念堂 across the plaza. Floor heights,
// window rows and the rear facades are approximate.
const FLOOR = 3.6;
const WEST = {u0: 0, u1: 73.6, v0: 0, v1: 16, top: 26.5};
const COURT = {u0: 24.1, u1: 50.1};
const WINGS = [
  {u0: 10, u1: COURT.u0, v1: 41, outer: 10},     // south wing; its outer wall faces −u
  {u0: COURT.u1, u1: 64.2, v1: 39.8, outer: 64.2}, // north wing
];
const WING = {low: 19.6, high: 23.6, brick: 14};
const TOWERS = [{u: 23, w: 6}, {u: 51.2, w: 6}];
const TOWER_TOP = 29.4;
const CIRCLE = {u: (COURT.u0 + COURT.u1) / 2, y: 16.4, r: 6.2};
const BRIDGE = {v0: 35.6, v1: 38.8, bottom: 5.6, deck: 10.6};

const colour = {
  cream: '#ece2c6', concrete: '#d8cfb6', brick: '#e2ab92', roof: '#c4c6bd', green: '#4c7a63',
  glass: '#9cb9b3', window: '#4f5f5c', recess: '#d9a184', shade: '#8f877a', dark: '#5b605d',
};

// The west wall is the outline's longest edge; u runs from its south end.
function frame(points) {
  let best = null;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!best || length > best.length) best = {a, b, length};
  });
  const [south, north] = best.a[1] > best.b[1] ? [best.a, best.b] : [best.b, best.a];
  const d = [(north[0] - south[0]) / best.length, (north[1] - south[1]) / best.length];
  return {origin: south, d};
}

// A 2D shape in the (u, y) plane, extruded along v from v0 by `depth`.
function sideExtrusion(points, v0, depth, material, holes = []) {
  const shape = new T.Shape(points.map(([u, y]) => new T.Vector2(u, y)));
  for (const hole of holes) shape.holes.push(new T.Path(hole.map(([u, y]) => new T.Vector2(u, y))));
  const geometry = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 1});
  geometry.translate(0, 0, v0);
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// The curved roof's profile across a wing, from the outer wall (with a short
// overhang) up to the courtyard side.
function roofCurve(wing, lift = 0, steps = 16) {
  const inner = wing.outer === wing.u0 ? wing.u1 : wing.u0;
  const out = Math.sign(wing.outer - inner);
  const span = Math.abs(inner - wing.outer) + .8;
  return Array.from({length: steps + 1}, (_, i) => {
    const s = i / steps;   // 0 at the overhang's edge, 1 at the courtyard side
    return [wing.outer + out * .8 - out * span * s, WING.low - .4 + (WING.high - WING.low + .4) * Math.sqrt(1 - (1 - s) ** 2) + lift];
  });
}

// A truss face: chords, posts and X bracing cut out of a plate.
function trussHoles(u0, u1, y0, y1, panels, member = .32, brace = .16) {
  const holes = [], width = (u1 - u0) / panels;
  for (let i = 0; i < panels; i++) {
    const xa = u0 + i * width + member / 2, xb = u0 + (i + 1) * width - member / 2;
    const ya = y0 + member, yb = y1 - member;
    const xm = (xa + xb) / 2, ym = (ya + yb) / 2;
    const angle = Math.atan2(yb - ya, xb - xa);
    const along = brace / Math.sin(angle), up = brace / Math.cos(angle);
    holes.push(
      [[xa + along, ya], [xb - along, ya], [xm, ym - up]],
      [[xb, ya + up], [xb, yb - up], [xm + along, ym]],
      [[xb - along, yb], [xa + along, yb], [xm, ym + up]],
      [[xa, yb - up], [xa, ya + up], [xm - along, ym]],
    );
  }
  return holes;
}

export function technologyBuilding(footprint, terrainHeight) {
  const {origin, d} = frame(footprint.points);
  const grade = terrainHeight(footprint.x, footprint.z);
  const low = Math.min(grade, ...footprint.points.map(([x, z]) => terrainHeight(x, z)));
  const base = low - grade - .4;
  // The group's local x is u and local z is v.
  const group = new T.Group();
  group.position.set(origin[0], grade, origin[1]);
  group.rotation.y = Math.atan2(-d[1], d[0]);
  const batch = createBoxBatch();
  const box = (material, u0, u1, y0, y1, v0, v1) =>
    batch.add(paint(material), (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0));

  // Volumes.
  box(colour.concrete, WEST.u0, WEST.u1, base, WEST.top, WEST.v0, WEST.v1);
  // Flat roof inside a cream parapet with a green coping, two stair and plant houses.
  box(colour.roof, WEST.u0, WEST.u1, WEST.top - .1, WEST.top + .1, WEST.v0, WEST.v1);
  const parapet = [
    [WEST.u0 - .2, WEST.u1 + .2, WEST.v0 - .2, WEST.v0 + .2], [WEST.u0 - .2, WEST.u1 + .2, WEST.v1 - .2, WEST.v1 + .2],
    [WEST.u0 - .2, WEST.u0 + .2, WEST.v0 - .2, WEST.v1 + .2], [WEST.u1 - .2, WEST.u1 + .2, WEST.v0 - .2, WEST.v1 + .2],
  ];
  for (const [u0, u1, v0, v1] of parapet) {
    box(colour.cream, u0, u1, WEST.top - .2, WEST.top + .6, v0, v1);
    box(colour.green, u0 - .05, u1 + .05, WEST.top + .6, WEST.top + .75, v0 - .05, v1 + .05);
  }
  for (const u of [14, 60]) box(colour.concrete, u - 2.5, u + 2.5, WEST.top, WEST.top + 2.6, 3, 9);
  for (const wing of WINGS) {
    box(colour.brick, wing.u0, wing.u1, base, WING.brick, WEST.v1, wing.v1);
    box(colour.cream, wing.u0, wing.u1, WING.brick, WING.low, WEST.v1, wing.v1);
    const curve = roofCurve(wing);
    const inner = curve[curve.length - 1][0], outer = wing.outer;
    const profile = [[outer, WING.low - .4], ...curve, [inner, WING.low - .4]];
    group.add(sideExtrusion(profile, WEST.v1, wing.v1 - .1 - WEST.v1, paint(colour.roof)));
    // The cream gable under the curve at the east end, edged in green.
    group.add(sideExtrusion(profile, wing.v1 - .1, .12, paint(colour.cream)));
    const edge = roofCurve(wing, .3);
    group.add(sideExtrusion([...curve, ...edge.slice().reverse()], wing.v1 - .2, .7, paint(colour.green)));
  }
  for (const tower of TOWERS) {
    box(colour.cream, tower.u - tower.w / 2, tower.u + tower.w / 2, WEST.top, TOWER_TOP, 9.5, WEST.v1 + .4);
    box(colour.green, tower.u - tower.w / 2 - .2, tower.u + tower.w / 2 + .2, TOWER_TOP - .3, TOWER_TOP, 9.3, WEST.v1 + .6);
    box(colour.roof, tower.u - tower.w / 2, tower.u + tower.w / 2, TOWER_TOP, TOWER_TOP + .1, 9.5, WEST.v1 + .4);
    // Half-moon window under a green sill.
    const lunette = new T.Mesh(new T.CircleGeometry(1.5, 24, 0, Math.PI), paint(colour.window));
    lunette.position.set(tower.u, WEST.top + .9, WEST.v1 + .45);
    group.add(lunette);
    box(colour.green, tower.u - 1.8, tower.u + 1.8, WEST.top + .75, WEST.top + .9, WEST.v1 + .4, WEST.v1 + .6);
  }

  // Windows: rows of punched windows on the outer walls, a band of small square ones
  // under the west block's roof all round.
  const floors = [1, 2, 3, 4, 5].map(k => k * FLOOR + 1.9);
  const rowU = (u0, u1, v, y, w, h, step, out) => {
    for (let u = u0 + step / 2; u < u1 - step / 2 + .01; u += step) box(colour.window, u - w / 2, u + w / 2, y - h / 2, y + h / 2, v, v + out * .12);
  };
  const rowV = (v0, v1, u, y, w, h, step, out) => {
    for (let v = v0 + step / 2; v < v1 - step / 2 + .01; v += step) box(colour.window, u, u + out * .12, y - h / 2, y + h / 2, v - w / 2, v + w / 2);
  };
  for (const y of [...floors, 1.9]) rowU(WEST.u0, WEST.u1, -.06, y, 1.9, 1.6, 3.4, -1);      // west front
  for (const y of floors) {
    rowV(WEST.v0, WEST.v1, WEST.u0 - .06, y, 1.6, 1.5, 3.2, -1);                              // south end
    rowV(WEST.v0, WEST.v1, WEST.u1 + .06, y, 1.6, 1.5, 3.2, 1);                               // north end
    rowU(WEST.u0, WINGS[0].u0, WEST.v1 + .06, y, 1.6, 1.5, 3.3, 1);                          // east, beyond the wings
    rowU(WINGS[1].u1, WEST.u1, WEST.v1 + .06, y, 1.6, 1.5, 3.1, 1);
  }
  rowU(WEST.u0, WEST.u1, -.06, WEST.top - 2, 1.1, 1.1, 2, -1);
  rowU(WEST.u0, WEST.u1, WEST.v1 + .06, WEST.top - 2, 1.1, 1.1, 2, 1);
  rowV(WEST.v0, WEST.v1, WEST.u0 - .06, WEST.top - 2, 1.1, 1.1, 2, -1);
  rowV(WEST.v0, WEST.v1, WEST.u1 + .06, WEST.top - 2, 1.1, 1.1, 2, 1);
  for (const wing of WINGS) {
    const out = Math.sign(wing.outer - (wing.u0 + wing.u1) / 2);
    for (const y of floors) rowV(WEST.v1 + 1, wing.v1, wing.outer + out * .06, y, 1.6, 1.4, 3.4, out);
  }

  // Wing ends: the glass stair tower between slot windows.
  for (const wing of WINGS) {
    const mid = (wing.u0 + wing.u1) / 2, front = wing.v1;
    box(colour.glass, mid - 2.3, mid + 2.3, .4, WING.high - 1.6, front - .2, front + .9);
    for (const u of [mid - 2.3, mid, mid + 2.3]) box(colour.green, u - .14, u + .14, .4, WING.high - 1.6, front + .85, front + 1.05);
    for (let y = 2.2; y < WING.high - 1.6; y += 1.8) box(colour.green, mid - 2.3, mid + 2.3, y - .06, y + .06, front + .85, front + 1.05);
    box(colour.green, mid - 2.5, mid + 2.5, WING.high - 1.6, WING.high - 1.3, front - .2, front + 1.2);
    for (const y of [...floors.slice(0, 3), 1.9]) {
      for (const side of [-1, 1]) {
        const u = mid + side * 4.7;
        box(colour.window, u - 1.2, u + 1.2, y - .3, y + .3, front, front + .12);
      }
    }
  }

  // The courtyard.
  const courtMid = CIRCLE.u, mouth = Math.min(...WINGS.map(wing => wing.v1));
  box('#cfc8b6', COURT.u0, COURT.u1, base, .05, WEST.v1, mouth);
  // Ground floor of the west block: columns before a dark glazed hall, steps up to it.
  box(colour.dark, COURT.u0 + 3, COURT.u1 - 3, 0, 4.4, WEST.v1, WEST.v1 + .1);
  for (let u = COURT.u0 + 3; u <= COURT.u1 - 3 + .01; u += (COURT.u1 - COURT.u0 - 6) / 4) box(colour.concrete, u - .45, u + .45, 0, 4.6, WEST.v1, WEST.v1 + 1.6);
  for (let step = 0; step < 4; step++) box(colour.concrete, courtMid - 7 + step * .4, courtMid + 7 - step * .4, .05 + step * .18, .23 + step * .18, WEST.v1 + 2.4 - step * .55, WEST.v1 + 2.4);
  // Floor bands and the round opening on the west block's courtyard wall.
  for (const y of floors) box(colour.cream, COURT.u0, COURT.u1, y + 1.3, y + 1.6, WEST.v1, WEST.v1 + .15);
  const {r} = CIRCLE;
  const recess = new T.Mesh(new T.CircleGeometry(r, 48), paint(colour.recess));
  recess.position.set(courtMid, CIRCLE.y, WEST.v1 + .2);
  group.add(recess);
  const rim = new T.Mesh(new T.RingGeometry(r, r + .75, 48), paint(colour.cream));
  rim.position.set(courtMid, CIRCLE.y, WEST.v1 + .9);
  group.add(rim);
  const reveal = new T.Mesh(new T.CylinderGeometry(r, r, .75, 48, 1, true), paint(colour.concrete, T.DoubleSide));
  reveal.rotation.x = Math.PI / 2;
  reveal.position.set(courtMid, CIRCLE.y, WEST.v1 + .55);
  group.add(reveal);
  // Balconies seen through the opening: slabs, railings and windows behind.
  for (let y = CIRCLE.y - r + 1.2; y < CIRCLE.y + r - .5; y += FLOOR) {
    const half = Math.sqrt(Math.max(0, r * r - (y - CIRCLE.y) ** 2)) - .1;
    if (half < 1) continue;
    box(colour.cream, courtMid - half, courtMid + half, y - .2, y + .15, WEST.v1 + .2, WEST.v1 + .85);
    const rail = Math.sqrt(Math.max(0, r * r - (y + 1 - CIRCLE.y) ** 2)) - .1;
    if (rail > 1) box(colour.green, courtMid - rail, courtMid + rail, y + .95, y + 1.05, WEST.v1 + .8, WEST.v1 + .85);
    const glazing = Math.sqrt(Math.max(0, r * r - (y + 1.6 - CIRCLE.y) ** 2)) - 1.2;
    if (glazing > 1) box(colour.window, courtMid - glazing, courtMid + glazing, y + .9, y + 2.5, WEST.v1 + .22, WEST.v1 + .3);
  }
  // The wings' courtyard sides: open corridors, a slab and a railing on every floor.
  for (const wing of WINGS) {
    const face = wing.outer === wing.u0 ? wing.u1 : wing.u0;
    const into = Math.sign((COURT.u0 + COURT.u1) / 2 - face);
    box(colour.shade, face, face + into * .1, 0, WING.high - .4, WEST.v1, wing.v1);
    for (const y of floors.map(y => y - 1.9)) {
      box(colour.cream, face, face + into * 1.4, y - .1, y + .25, WEST.v1, wing.v1);
      box(colour.green, face + into * 1.3, face + into * 1.4, y + .25, y + 1.3, WEST.v1, wing.v1);
    }
    box(colour.dark, face, face + into * 1.8, WING.high - .9, WING.high - .5, WEST.v1, wing.v1 + .3);
  }

  // The bridge across the courtyard's mouth: two X-braced trusses, a deck and a
  // walkway with railings on top.
  const span = [COURT.u0, COURT.u1], holes = trussHoles(span[0], span[1], BRIDGE.bottom, BRIDGE.deck, 9);
  const plate = [[span[0], BRIDGE.bottom], [span[1], BRIDGE.bottom], [span[1], BRIDGE.deck], [span[0], BRIDGE.deck]];
  for (const v of [BRIDGE.v0, BRIDGE.v1 - .3]) group.add(sideExtrusion(plate, v, .3, paint(colour.green), holes));
  box(colour.dark, span[0], span[1], BRIDGE.bottom, BRIDGE.bottom + .3, BRIDGE.v0, BRIDGE.v1);
  box(colour.concrete, span[0], span[1], BRIDGE.deck, BRIDGE.deck + .35, BRIDGE.v0 - .2, BRIDGE.v1 + .2);
  for (const v of [BRIDGE.v0 - .15, BRIDGE.v1 + .15]) {
    for (const y of [1.45, .95, .45]) box(colour.green, span[0], span[1], BRIDGE.deck + y, BRIDGE.deck + y + .07, v - .04, v + .04);
    for (let u = span[0]; u <= span[1] + .01; u += (span[1] - span[0]) / 13) box(colour.green, u - .05, u + .05, BRIDGE.deck + .35, BRIDGE.deck + 1.5, v - .05, v + .05);
  }

  // The entrance on the west side: canopy, posts, steps and the name.
  const entrance = (WEST.u0 + WEST.u1) / 2;
  box(colour.dark, entrance - 6, entrance + 6, 3.4, 3.75, -4.6, 0);
  for (const offset of [-5.5, 5.5]) box(colour.concrete, entrance + offset - .18, entrance + offset + .18, 0, 3.4, -4.3, -3.9);
  for (let step = 0; step < 2; step++) box(colour.concrete, entrance - 6.5 + step * .75, entrance + 6.5 - step * .75, -.4 + step * .15, -.1 + step * .15, -1.2 - step * .9 - .6, -step * .9);
  const sign = textPanel('大智慧科技大樓', 9, 1.1, {background: '#f1f0ea', color: '#2f4a3d'});
  sign.position.set(entrance, 4.6 + .7, -.3);
  sign.rotation.y = Math.PI;
  group.add(sign);

  batch.flush(group);
  const pickables = [];
  group.traverse(object => {
    if (object.isMesh) {
      object.userData.osm = technologyBuildingId;
      object.castShadow = object.receiveShadow = true;
      pickables.push(object);
    }
  });
  return {group, top: grade + TOWER_TOP, pickables};
}
