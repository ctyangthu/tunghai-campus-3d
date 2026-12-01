import * as T from 'three';

// Running tracks and the swimming pool drawn to their measured geometry on sharp
// overlays draped over the ground, instead of the OpenStreetMap outlines in the
// campus-wide ground texture. Each overlay is drawn in its own frame: positions are
// local metres (x east, z south), `angle` turns the long axis (u) from +x towards +z
// (degrees), and v runs across it. Everything was measured on the NLSC 2024 orthophoto.
//
// A track is a stadium shape: two straights joined by half circles, `radius` being the
// inner kerb, eight or four lanes of 1.22 m and an outer apron (`margin`).
//
// - 第一教學區運動場 (r5467507): straights 78.3 m and kerb radius 35.3 m between the
//   straights' kerbs (70.7 m apart) and the curves' outer edges (171.6 m apart), so lane
//   1 measures about 380 m. The west straight (v > 0) runs on past both curves, 157 m
//   in all; the grass field lies between u = −49.4 and 47.8.
// - 東大附小操場 (w227076917): four lanes around a field with a basketball court; its
//   kerb is 49.8 × 26.3 m, so lane 1 measures about 131 m.
// - 邦華游泳池 (w367197981): an outdoor 50 m pool (體育室). OpenStreetMap outlines the
//   whole 75 × 47 m facility, now poolside paving; the water, assumed 21 m wide with
//   eight lanes, lies between the two shade canopies seen on the photo (not modelled).
const lane = 1.22;
export const tracks = [
  {
    id: 'r5467507', centre: [-80.76, -317.56], angle: 106.01, radius: 35.34, straight: 78.31, lanes: 8, margin: 1.55,
    extension: {from: -80.2, to: 77}, finish: 78.31 / 2,
    colour: '#61859e', apron: '#6c90a8', grass: [-49.4, 47.8], pitch: 'football',
  },
  {
    id: 'w227076917', centre: [228.9, -383.95], angle: 9.95, radius: 13.15, straight: 23.5, lanes: 4, margin: 0,
    colour: '#5f86ad', apron: '#a6c28a', pitch: 'basketball',
  },
];
export const pools = [
  {id: 'w367197981', centre: [-161.4, -373.4], angle: -14.5, length: 50, width: 21, lanes: 8},
];
// Land areas these overlays replace in the ground texture.
export const groundLandIds = new Set(['r5467507', 'r5467506', 'w227076917', 'w368104084']);
// The pool facility's outline stays, painted as paving.
export const poolDeckIds = new Set(pools.map(pool => pool.id));

const line = '#f3f2ea';

// Outline of a stadium `radius` from the straight's centre line, as [u, v] points.
function stadium(straight, radius, steps = 48) {
  const points = [];
  for (const [end, from] of [[straight / 2, -Math.PI / 2], [-straight / 2, Math.PI / 2]]) {
    for (let k = 0; k <= steps; k++) {
      const t = from + Math.PI * k / steps;
      points.push([end + radius * Math.cos(t), radius * Math.sin(t)]);
    }
  }
  return points;
}

function drawTrack(ctx, track) {
  const {radius, straight, lanes, margin, extension} = track;
  const width = lanes * lane;
  const ring = (r, fill) => {
    ctx.beginPath();
    stadium(straight, r).forEach(([u, v], i) => ctx[i ? 'lineTo' : 'moveTo'](u, v));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  };
  // Lanes and apron (with the straight's extension), then the infield over them.
  ring(radius + width + margin, track.colour);
  if (extension) {
    ctx.fillStyle = track.colour;
    ctx.fillRect(extension.from, radius, extension.to - extension.from, width + margin);
  }
  ring(radius, track.apron);
  if (track.grass) {
    ctx.save();
    ring(radius);
    ctx.clip();
    ctx.fillStyle = '#9fbd7b';
    ctx.fillRect(track.grass[0], -radius, track.grass[1] - track.grass[0], 2 * radius);
    ctx.restore();
  }
  // Lane lines and the kerb.
  ctx.strokeStyle = line;
  ctx.lineWidth = .1;
  for (let k = 0; k <= lanes; k++) {
    ring(radius + k * lane);
    ctx.stroke();
  }
  if (extension) {
    ctx.beginPath();
    for (let k = 0; k <= lanes; k++) {
      ctx.moveTo(extension.from, radius + k * lane);
      ctx.lineTo(extension.to, radius + k * lane);
    }
    for (const end of [extension.from, extension.to]) {
      ctx.moveTo(end, radius);
      ctx.lineTo(end, radius + width);
    }
    ctx.stroke();
  }
  if (track.finish) {
    ctx.lineWidth = .3;
    ctx.beginPath();
    ctx.moveTo(track.finish, radius);
    ctx.lineTo(track.finish, radius + width);
    ctx.stroke();
  }
  ctx.lineWidth = .12;
  if (track.pitch === 'football') football(ctx, track.grass);
  if (track.pitch === 'basketball') basketball(ctx);
}

// A football pitch filling the grass field, 64 m wide.
function football(ctx, [from, to]) {
  const a = from + .6, b = to - .6, w = 32, mid = (a + b) / 2;
  ctx.beginPath();
  ctx.rect(a, -w, b - a, 2 * w);
  ctx.moveTo(mid, -w);
  ctx.lineTo(mid, w);
  ctx.moveTo(mid + 9.15, 0);
  ctx.arc(mid, 0, 9.15, 0, Math.PI * 2);
  for (const [goal, dir] of [[a, 1], [b, -1]]) {
    ctx.rect(Math.min(goal, goal + dir * 16.5), -20.16, 16.5, 40.32);
    ctx.rect(Math.min(goal, goal + dir * 5.5), -9.16, 5.5, 18.32);
    const spot = goal + dir * 11;
    ctx.moveTo(spot + .2, 0);
    ctx.arc(spot, 0, .2, 0, Math.PI * 2);
    const start = dir > 0 ? -0.927 : Math.PI - 0.927;
    ctx.moveTo(spot + 9.15 * Math.cos(start), 9.15 * Math.sin(start));
    ctx.arc(spot, 0, 9.15, start, start + 2 * 0.927);
  }
  ctx.stroke();
}

// The infield's basketball court: a red border, red keys and centre circle.
function basketball(ctx) {
  const red = '#b5574a';
  ctx.fillStyle = red;
  ctx.fillRect(-15.6, -9.3, 31.2, 18.6);
  ctx.fillStyle = '#9fbd7b';
  ctx.fillRect(-14, -7.5, 28, 15);
  ctx.fillStyle = red;
  for (const end of [-14, 14 - 5.8]) ctx.fillRect(end, -2.45, 5.8, 4.9);
  ctx.beginPath();
  ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.rect(-14, -7.5, 28, 15);
  ctx.moveTo(0, -7.5);
  ctx.lineTo(0, 7.5);
  ctx.stroke();
}

// Pool water with a light coping, lane lines on the floor and the end walls' targets.
function drawPool(ctx, {length, width, lanes}) {
  const u = length / 2, v = width / 2;
  ctx.fillStyle = '#eeebe2';
  ctx.fillRect(-u - .5, -v - .5, length + 1, width + 1);
  ctx.fillStyle = '#5fa9bf';
  ctx.fillRect(-u, -v, length, width);
  const step = width / lanes;
  ctx.strokeStyle = '#2f6f86';
  ctx.lineWidth = .25;
  ctx.beginPath();
  for (let k = 0; k < lanes; k++) {
    const y = -v + step * (k + .5);
    ctx.moveTo(-u + 2, y);
    ctx.lineTo(u - 2, y);
    for (const end of [-u + 2, u - 2]) { ctx.moveTo(end, y - .5); ctx.lineTo(end, y + .5); }
  }
  ctx.stroke();
  ctx.strokeStyle = '#e8f4f6';
  ctx.lineWidth = .08;
  ctx.beginPath();
  for (let k = 1; k < lanes; k++) {
    ctx.moveTo(-u, -v + step * k);
    ctx.lineTo(u, -v + step * k);
  }
  ctx.stroke();
}

// A canvas drawn in the overlay's own frame, on a grid laid over the ground.
function drape(surface, {centre, angle}, [u0, u1, v0, v1], draw) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(24, 2600 / (u1 - u0));
  canvas.width = Math.ceil((u1 - u0) * scale);
  canvas.height = Math.ceil((v1 - v0) * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(-u0, -v0);
  draw(ctx);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const [cx, cz] = centre;
  const world = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
  const columns = Math.ceil((u1 - u0) / 2), rows = Math.ceil((v1 - v0) / 2);
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const [x, z] = world(u0 + (u1 - u0) * i / columns, v0 + (v1 - v0) * j / rows);
      // 0.2 m up, so the flat grid never dips under the terrain's own triangles.
      positions.push(x, surface(x, z) + .2, z);
      uvs.push(i / columns, 1 - j / rows);
      if (i < columns && j < rows) {
        const p = j * (columns + 1) + i, q = p + 1, r = p + columns + 1, t = r + 1;
        indices.push(p, r, q, q, r, t);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({
    map: texture, transparent: true, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  }));
  mesh.receiveShadow = true;
  return {mesh, world};
}

export function addSportsGrounds(scene, surface) {
  const group = new T.Group();
  const exclusions = [];
  for (const track of tracks) {
    const {radius, straight, lanes, margin, extension} = track;
    const outer = radius + lanes * lane + margin;
    const u0 = Math.min(-straight / 2 - outer, extension?.from ?? 0) - 1;
    const u1 = Math.max(straight / 2 + outer, extension?.to ?? 0) + 1;
    const {mesh, world} = drape(surface, track, [u0, u1, -outer - 1, outer + 1], ctx => drawTrack(ctx, track));
    mesh.userData.osm = track.id;
    group.add(mesh);
    // Keep trees off the track and a metre around it.
    exclusions.push(stadium(straight, outer + 1, 16).map(([u, v]) => world(u, v)));
    if (extension) {
      exclusions.push([[extension.from - 1, radius - 1], [extension.to + 1, radius - 1], [extension.to + 1, outer + 1], [extension.from - 1, outer + 1]]
        .map(([u, v]) => world(u, v)));
    }
  }
  for (const pool of pools) {
    const u = pool.length / 2 + 1, v = pool.width / 2 + 1;
    const {mesh} = drape(surface, pool, [-u, u, -v, v], ctx => drawPool(ctx, pool));
    mesh.userData.osm = pool.id;
    group.add(mesh);
  }
  scene.add(group);
  return {group, exclusions};
}
