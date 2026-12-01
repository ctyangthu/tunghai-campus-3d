import * as T from 'three';

// Running tracks drawn to their real geometry on a sharp overlay draped over the ground,
// instead of the OpenStreetMap outlines in the campus-wide ground texture.
//
// A track is a stadium shape: two straights joined by half circles, `radius` being the
// inner kerb and each lane 1.22 m wide. Positions are local metres (x east, z south);
// `angle` turns the track's long axis from +x towards +z (degrees). Both were fitted to
// the NLSC 2024 orthophoto.
//
// - 第一教學區運動場 (r5467507): a standard 400 m track (IAAF: kerb radius 36.5 m,
//   straights 84.39 m), eight lanes, the west straight run on 35 m past the south curve;
//   the grass field and its football pitch sit 5.5 m south of the track's centre.
// - 東大附小操場 (w227076917): four lanes around a field with a basketball court. On the
//   orthophoto its kerb is 49.8 × 26.3 m, so lane 1 measures about 131 m.
const lane = 1.22;
export const tracks = [
  {
    id: 'r5467507', centre: [-81.1, -323.9], angle: 101.2, radius: 36.5, straight: 84.39, lanes: 8,
    // The west straight (v > 0) continues 35 m beyond the south curve (u > 0).
    extension: {from: 84.39 / 2, to: 77},
    finish: 84.39 / 2,
    colour: '#61859e', apron: '#6c90a8', grass: [-44, 55], pitch: 'football',
  },
  {
    id: 'w227076917', centre: [228.9, -383.95], angle: 9.95, radius: 13.15, straight: 23.5, lanes: 4,
    colour: '#5f86ad', apron: '#a6c28a', pitch: 'basketball',
  },
];
// Land areas the tracks replace in the ground texture: the tracks and their fields.
export const trackLandIds = new Set(['r5467507', 'r5467506', 'w227076917', 'w368104084']);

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
  const {radius, straight, lanes, extension} = track;
  const outer = radius + lanes * lane;
  const ring = (r, fill) => {
    ctx.beginPath();
    stadium(straight, r).forEach(([u, v], i) => ctx[i ? 'lineTo' : 'moveTo'](u, v));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  };
  // Lanes (with the straight's extension), then the infield over them.
  ring(outer, track.colour);
  if (extension) {
    ctx.fillStyle = track.colour;
    ctx.fillRect(extension.from - 1, radius, extension.to - extension.from + 1, lanes * lane);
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
    ctx.moveTo(extension.to, radius);
    ctx.lineTo(extension.to, radius + lanes * lane);
    ctx.stroke();
  }
  if (track.finish) {
    ctx.lineWidth = .3;
    ctx.beginPath();
    ctx.moveTo(track.finish, radius);
    ctx.lineTo(track.finish, radius + lanes * lane);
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

export function addTracks(scene, surface) {
  const group = new T.Group();
  const exclusions = [];
  for (const track of tracks) {
    const {radius, straight, lanes, extension} = track;
    const outer = radius + lanes * lane;
    const u0 = -straight / 2 - outer - 1, u1 = Math.max(straight / 2 + outer, extension?.to ?? 0) + 1;
    const v0 = -outer - 1, v1 = outer + 1;
    const canvas = document.createElement('canvas');
    const scale = Math.min(24, 2600 / (u1 - u0));
    canvas.width = Math.ceil((u1 - u0) * scale);
    canvas.height = Math.ceil((v1 - v0) * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(-u0, -v0);
    drawTrack(ctx, track);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;

    // A grid over the track's rectangle, turned onto the map and laid on the ground.
    const a = track.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const [cx, cz] = track.centre;
    const world = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
    const columns = Math.ceil((u1 - u0) / 2), rows = Math.ceil((v1 - v0) / 2);
    const positions = [], uvs = [], indices = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const [x, z] = world(u0 + (u1 - u0) * i / columns, v0 + (v1 - v0) * j / rows);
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
    mesh.userData.osm = track.id;
    group.add(mesh);
    // Keep trees off the track and a metre around it.
    const outline = stadium(straight, outer + 1, 16);
    exclusions.push(outline.map(([u, v]) => world(u, v)));
    if (extension) {
      exclusions.push([[extension.from, radius - 1], [extension.to + 1, radius - 1], [extension.to + 1, outer + 1], [extension.from, outer + 1]]
        .map(([u, v]) => world(u, v)));
    }
  }
  scene.add(group);
  return {group, exclusions};
}
