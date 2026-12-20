import * as T from 'three';

// 智匯樓 AI 教學研究大樓（概念設計）. Original façade model in metres.
// The construction grid starts at the NW corner. The returned group is
// centred on the 90 x 31.5 m podium, with +Z toward 力行路.
const levels = [0, 6, 10.5, 15, 19.2, 23.4, 27.6, 31.8, 36, 40.2, 44.4, 48.6, 52.8];
function finDepth(x, floor) {
  return 0.6 + 0.3 * Math.sin(2 * Math.PI * (x / 34 + (floor - 5) / 10));
}
export function zhihuiBuilding() {
  const root = new T.Group();
  root.name = 'ZhiHui-AI';
  let seed = 613;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const opaque = new T.MeshLambertMaterial();
  const glassMaterial = (color, opacity) =>
    new T.MeshLambertMaterial({color, opacity, transparent: true, depthWrite: false});
  const paint = (color) => new T.Color(color);
  const white = paint('#f6f3e8'),
    iv = paint('#dbd9cf'),
    light = paint('#fffdf4'),
    detail = paint('#aaa99e'),
    shadow = paint('#717572'),
    base = paint('#bdb9a9');
  const bronze = paint('#ca8847'),
    bright = paint('#eca969'),
    dark = paint('#2b4045'),
    oak = paint('#c98c56'),
    wall = paint('#9d5e37');
  const translucent = glassMaterial('#75aec7', 0.25),
    railing = glassMaterial('#a3caca', 0.5);
  const glasses = ['#36556a', '#456674', '#3f5967', '#546e77', '#334d59'].map(paint);
  const classroom = ['#806c4f', '#9b876d', '#887761', '#595d57', '#6c7a7b'].map(paint);
  const warm = paint('#ffe4ab'),
    deep = paint('#21353d'),
    solar = paint('#2e485f');
  const greens = ['#778b47', '#819a5f', '#627e52', '#508061', '#a7af6a'].map(paint);
  const pot = paint('#c0b6a0'),
    bark = paint('#74513a'),
    grass = paint('#859c68'),
    paving = paint('#dcd6c6');
  // One draw per primitive and glass finish instead of one per façade part.
  const cube = new T.BoxGeometry(),
    globe = new T.IcosahedronGeometry(1, 0),
    rod = new T.CylinderGeometry(1, 1, 1, 8),
    bulb = new T.SphereGeometry(1, 10, 7);
  const batches = new Map();
  const Q = new T.Quaternion(),
    S = new T.Vector3(),
    A = new T.Vector3(),
    B = new T.Vector3(),
    Y = new T.Vector3(0, 1, 0);
  function add(g, c, x, y, z, w, h, d, rot) {
    const key = c.isMaterial ? c : g;
    if (!batches.has(key)) batches.set(key, {geometry: g, material: c.isMaterial ? c : opaque, entries: []});
    const matrix = new T.Matrix4().compose(A.set(x - 45, y, z - 15.75), rot || Q.identity(), S.set(w, h, d));
    batches.get(key).entries.push([matrix, c]);
  }
  function box(c, x, y, z, w, h, d) {
    add(cube, c, x, y, z, w, h, d);
  }
  function span(c, x, y, z, u, v, n, w, d = w, round = false) {
    B.set(u - x, v - y, n - z);
    const len = B.length();
    add(
      round ? rod : cube,
      c,
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + n) * 0.5,
      w,
      len,
      d,
      Q.setFromUnitVectors(Y, B.normalize()),
    );
  }
  function bush(x, y, z, r) {
    for (let i = 0; i < 4; i++)
      add(
        globe,
        pick(greens),
        x + (rnd() - 0.5) * r * 1.25,
        y + r * (0.29 + 0.29 * rnd()),
        z + (rnd() - 0.5) * r,
        r * (0.54 + 0.29 * rnd()),
        r * (0.46 + 0.26 * rnd()),
        r * (0.41 + 0.33 * rnd()),
      );
  }
  function tree(x, y, z, h) {
    span(bark, x, y, z, x, y + h * 0.75, z, h * 0.022, h * 0.022, true);
    for (let j = 0; j < 8; j++) {
      let a = 2.399 * j,
        r = j === 0 ? 0 : (0.12 + rnd() * 0.135) * h,
        u = x + Math.cos(a) * r,
        v = y + h * (j === 0 ? 0.88 : 0.56 + rnd() * 0.26),
        b = z + Math.sin(a) * r;
      span(bark, x, y + h * 0.31, z, u, v, b, h * 0.009, h * 0.009, true);
      for (let i = 0; i < 4; i++)
        add(
          globe,
          pick(greens),
          u + (rnd() - 0.5) * 0.14 * h,
          v + (rnd() - 0.5) * 0.18 * h,
          b + (rnd() - 0.5) * 0.14 * h,
          h * (0.105 + 0.09 * rnd()),
          h * (0.105 + 0.09 * rnd()),
          h * 0.14,
        );
    }
  }
  function human(x, y, z, scale = 1) {
    let a = scale * (0.93 + 0.14 * rnd()),
      shirt = pick([bronze, iv, dark, glasses[0], white, deep]);
    add(bulb, wall, x, y + 1.57 * a, z, 0.122 * a, 0.152 * a, 0.125 * a);
    add(bulb, deep, x, y + 1.645 * a, z, 0.131 * a, 0.115 * a, 0.139 * a);
    add(rod, shirt, x, y + 1.11 * a, z, 0.21 * a, 0.59 * a, 0.144 * a);
    for (let q of [-1, 1]) {
      span(
        deep,
        x + 0.095 * q * a,
        y + 0.84 * a,
        z,
        x + 0.132 * q * a,
        y + 0.06 * a,
        z + 0.107 * q * a,
        0.074 * a,
        0.08 * a,
        true,
      );
      span(
        shirt,
        x + 0.18 * q * a,
        y + 1.33 * a,
        z,
        x + 0.26 * q * a,
        y + 0.82 * a,
        z + 0.05 * a,
        0.055 * a,
        0.055 * a,
        true,
      );
    }
  }
  // Teaching podium. The south strip is the exhibition gallery.

  box(base, 45, -0.22, 15.75, 90, 0.44, 31.5);
  for (let i = 0; i < 3; i++) {
    let lo = levels[i],
      hi = levels[i + 1],
      h = hi - lo;
    box(shadow, 36, lo + h / 2, 13.55, 71.6, h, 26.65);
    box(white, 36, hi - 0.18, 15.75, 72, 0.36, 31.5);
    box(white, 81, hi - 0.18, 4.5, 18, 0.36, 9);
    box(oak, 36, hi - 0.385, 29.17, 71.95, 0.08, 4.54);
    box(iv, 36, lo + 0.055, 29.14, 71.8, 0.11, 4.6);
    for (let j = 0; j < 24; j++) {
      const x = 1.5 + j * 3;
      box(pick(classroom), x, lo + h / 2, 27, 2.96, h - 0.29, 0.12);
      box(dark, x - 1.49, lo + h / 2, 27.12, 0.08, h - 0.26, 0.11);
      box(warm, x, hi - 0.48, 28.2, 2.05, 0.045, 0.095);
      if (j % 3 === 0) box(oak, x, lo + 0.43, 28.2, 1.9, 0.13, 0.63);
      if (rnd() > 0.55) human(x, lo + 0.1, 29.7, 0.97);
    }
    box(translucent, 36, lo + h / 2, 31.03, 71.95, h - 0.28, 0.043);
    for (let j = 0; j <= 48; j++) box(dark, j * 1.5, lo + h / 2, 31.04, 0.055, h - 0.34, 0.105);
    box(dark, 36, lo + 1.05, 31.1, 72, 0.048, 0.05);
    box(dark, 36, hi - 0.52, 31.08, 72, 0.09, 0.08);
    for (let j = 0; j < 30; j++) {
      box(pick(glasses), 1.5 + 3 * j, lo + h / 2, 0.13, 2.95, h - 0.35, 0.16);
      box(dark, 3 * j, lo + h / 2, 0.03, 0.09, h - 0.35, 0.15);
    }
    box(iv, 81, lo + h / 2, 4.61, 18, h - 0.36, 8.75);
    box(iv, 0.13, lo + h / 2, 13.5, 0.26, h - 0.36, 27);
    box(translucent, 0.1, lo + h / 2, 29.24, 0.05, h - 0.35, 4.5);
    for (let k = 0; k < 3; k++) box(dark, 0.05, lo + h / 2, 27 + 2.2 * k, 0.08, h - 0.3, 0.09);
  }
  for (let j = 0; j < 8; j++) {
    let x = 4.5 + 9 * j;
    for (let k of [-1, 1]) span(white, x, 0, 31.29, x + k * 2.55, 14.85, 31.29, 0.39, 0.38);
    box(white, x, 7.5, 27.32, 0.38, 15, 0.37);
  }
  box(white, 36, 14.78, 31.38, 72, 0.44, 0.46);
  box(white, 90, 7.5, 4.5, 0.15, 15, 9);
  for (let k = 1; k < 5; k++) box(detail, 90.09, 7.5, k * 1.8, 0.02, 15, 0.035);
  // Clear lobby; three facades, east canopy and two entrances.

  box(paving, 81, 0.03, 20.25, 18, 0.06, 22.5);
  box(oak, 81, 18.78, 20.25, 18, 0.26, 22.5);
  box(glasses[3], 81, 18.95, 20.25, 18.12, 0.1, 22.6);
  for (let k = 0; k <= 8; k++) box(iv, 72 + k * 2.25, 19.017, 20.25, 0.075, 0.055, 22.63);
  for (let j = 0; j <= 10; j++) box(iv, 81, 19.017, 9 + j * 2.25, 18.09, 0.055, 0.07);
  for (let j = 0; j < 12; j++) box(wall, 72.75 + j * 1.5, 18.59, 20.25, 0.08, 0.14, 22.46);
  for (const x of [72.08, 89.92]) {
    box(translucent, x, 9.44, 20.25, 0.038, 18.88, 22.5);
    for (let j = 0; j <= 10; j++) box(dark, x, 9.415, 9 + 2.25 * j, 0.105, 18.83, 0.074);
    for (let j = 1; j < 6; j++) box(dark, x, (j * 19) / 6, 20.25, 0.108, 0.047, 22.5);
  }
  for (const z of [9.05, 31.45]) {
    box(translucent, 81, 9.45, z, 18, 18.9, 0.033);
    for (let j = 0; j <= 8; j++) box(dark, 72 + j * 2.25, 9.44, z, 0.07, 18.88, 0.1);
    for (let j = 1; j < 6; j++) box(dark, 81, (j * 19) / 6, z, 18, 0.048, 0.12);
  }
  for (const x of [72.2, 89.8]) for (const z of [9.18, 31.3]) box(iv, x, 9.4, z, 0.195, 18.8, 0.195);
  for (let j = 0; j < 4; j++) {
    let lo = levels[j];
    box(oak, 73.46, lo - 0.12, 19, 2.85, 0.28, 20);
    if (j > 0) {
      box(railing, 74.83, lo + 0.56, 19, 0.06, 1.1, 20);
      box(dark, 74.83, lo + 1.11, 19, 0.069, 0.055, 20);
    }
  }
  for (let i = 0; i < 3; i++) {
    let h = levels[i],
      hh = levels[i + 1],
      x = i % 2 ? 75 : 87,
      xx = 162 - x,
      z = 26.7 - 3 * i;
    const n = i ? 27 : 36;
    for (let j = 0; j < n; j++) {
      let t = (j + 0.5) / n;
      box(oak, x + (xx - x) * t, h + ((j + 1) / n) * (hh - h) - 0.095, z, 12 / n + 0.005, 0.19, 2.8);
    }
    for (let side of [-1, 1]) {
      let zp = z + side * 1.385;
      span(oak, x, h - 0.13, zp, xx, hh - 0.13, zp, 0.48, 0.12);
      span(dark, x, h + 1.13, zp, xx, hh + 1.13, zp, 0.055, 0.065);
      for (let k = 0; k <= 8; k++)
        box(bronze, x + ((xx - x) * k) / 8, h + ((hh - h) * k) / 8 + 0.55, zp, 0.045, 1.18, 0.045);
    }
    box(oak, xx + (i % 2 ? 1 : -1) * 1.45, hh - 0.17, z - 1.5, 2.95, 0.34, 5.9);
    if (i === 1) {
      box(oak, 80.7, hh - 0.17, 17.6, 15.65, 0.34, 2.5);
      box(oak, 88.34, hh - 0.17, 18.91, 2.98, 0.34, 1.96);
      for (let zz of [16.37, 18.8]) {
        box(railing, 80.63, hh + 0.55, zz, 12.64, 1.1, 0.045);
        box(dark, 80.63, hh + 1.13, zz, 12.64, 0.055, 0.052);
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    let x = 81 + (j - 1) * 2.1,
      y = 13.3 + j * 1.55,
      z = 18.8 + 2.9 * j,
      r = 2.25 - 0.25 * j;
    for (let i = 0; i < 36; i++) {
      let a = (i * Math.PI) / 18,
        b = ((i + 1) * Math.PI) / 18;
      span(
        warm,
        x + Math.cos(a) * r,
        y,
        z + Math.sin(a) * r,
        x + Math.cos(b) * r,
        y,
        z + Math.sin(b) * r,
        0.1,
        0.105,
      );
      if (i % 12 === 0)
        span(
          dark,
          x + Math.cos(a) * r,
          y,
          z + Math.sin(a) * r,
          x + Math.cos(a) * r,
          18.7,
          z + Math.sin(a) * r,
          0.018,
        );
    }
  }
  box(bronze, 92, 4.54, 21, 4, 0.32, 12);
  box(oak, 92, 4.36, 21, 3.93, 0.07, 11.89);
  box(bright, 94, 4.687, 21, 0.04, 0.04, 12);
  for (let i = 0; i < 6; i++) for (let x of [90.7, 93.3]) box(warm, x, 4.3, 16 + 2 * i, 0.17, 0.048, 0.17);
  for (let j = -2; j <= 2; j++) box(dark, 90.03, 2, 21 + j * 1.67, 0.18, 4, 0.11);
  box(dark, 90.02, 4, 21, 0.27, 0.17, 6.89);
  for (let j = -1; j <= 1; j++) box(dark, 81 + j * 2.25, 1.87, 31.55, 0.12, 3.74, 0.17);
  box(dark, 81, 3.75, 31.55, 4.7, 0.19, 0.19);
  for (let k = 0; k < 8; k++) human(77 + 12 * rnd(), 0.08, 10 + 7 * rnd());
  // 4F shadow band.
  // Commons
  box(deep, 27, 17.1, 13.5, 51, 4.2, 24);
  for (let z of [1.467, 25.533]) {
    for (let k = 0; k < 34; k++) {
      box(k % 6 === 4 ? glasses[1] : glasses[4], 2.25 + k * 1.5, 17.12, z, 1.435, 3.55, 0.053);
      box(dark, 1.5 + k * 1.5, 17.1, z, 0.085, 4.2, 0.18);
    }
  }
  for (let x of [1.5, 52.5])
    for (let k = 0; k <= 16; k++) box(shadow, x, 17.1, 1.5 + 1.5 * k, 0.125, 4.12, 0.065);

  // White fins vary in depth by bay and floor. The upper two floors reserve the southeast half for the bronze frame.
  for (let floor = 5; floor <= 12; floor++) {
    let lo = levels[floor - 1],
      hi = levels[floor],
      y = (lo + hi) / 2;
    box(deep, 27, y, 13.5, 53.72, 4.09, 26.74);
    for (let side of [-1, 1]) {
      let z = side === 1 ? 27 : 0,
        limit = side === 1 && floor > 10 ? 20 : 40;
      for (let j = 0; j < 40; j++) {
        const x = j * 1.35;
        const c = side === 1 && floor > 10 && j >= 20 ? pick(classroom) : pick(glasses);
        box(c, x + 0.675, y, z, 1.317, 3.76, 0.089);
        box(dark, x, y, z + 0.063 * side, 0.07, 4.04, 0.102);
        if (rnd() > 0.78) box(glasses[3], x + 0.675, hi - 0.93, z + 0.062 * side, 1.23, 1.33, 0.026);
        if (j < limit) {
          const d = finDepth(x, floor);
          box(light, x + 0.06, y, z + side * (d * 0.5 + 0.033), 0.125, 3.96, d);
        }
      }
      box(deep, 27, hi - 0.47, z + 0.09 * side, 54, 0.49, 0.079);
      box(dark, 27, lo + 1.05, z + 0.083 * side, 54, 0.06, 0.048);
      box(white, limit * 0.675, hi - 0.115, z + 0.19 * side, limit * 1.35 + 0.16, 0.23, 1.35);
    }
    for (let side of [-1, 1]) {
      let x = side === 1 ? 54 : 0;
      box(detail, x, y, 13.5, 0.15, 4.2, 27);
      for (let i = 0; i < 2; i++)
        for (let b = 0; b < 6; b++) {
          let z = (i === 0 ? 0 : 14.4) + (b + 0.5) * 2.1;
          box(white, x + side * 0.091, y, z, 0.085, 4.163, 2.079);
        }
      box(deep, x + side * 0.076, y, 13.5, 0.065, 4.2, 1.8);
      box(shadow, x + side * 0.12, lo + 0.05, 13.5, 0.039, 0.1, 1.8);
    }
  }
  box(white, 27, 19.165, 13.5, 54.56, 0.32, 28.18);
  box(iv, 27, 52.615, 13.5, 54.16, 0.37, 27.2);
  // SkyGarden
  for (let x of [27.315, 53.685]) box(bronze, x, 49, 29, 0.63, 9.2, 4);
  for (let y of [44.715, 53.285]) {
    box(bronze, 40.5, y, 29, 27, 0.63, 4);
    box(bright, 40.5, y + 0.28, 31.005, 26.99, 0.04, 0.05);
  }
  box(oak, 40.5, 52.94, 29, 25.74, 0.06, 3.93);
  for (let i = 0; i < 13; i++) box(warm, 28.5 + 2 * i, 52.89, 29.75, 0.43, 0.049, 0.11);
  for (let k = 0; k < 2; k++) {
    let y = k === 0 ? 45.05 : 48.6,
      z = k === 0 ? 30.77 : 28.32;
    if (k) box(iv, 40.5, y - 0.157, 27.69, 25.7, 0.314, 1.39);
    box(railing, 40.5, y + 0.57, z, 25.7, 1.14, 0.04);
    box(dark, 40.5, y + 1.15, z, 25.75, 0.047, 0.07);
    for (let j = 0; j < 18; j++) box(dark, 27.76 + j * 1.5, y + 0.57, z, 0.045, 1.13, 0.07);
  }
  for (let x of [30, 35, 42, 47, 51]) {
    box(pot, x, 45.31, 29.87, 3.2, 0.52, 1.09);
    tree(x, 45.56, 29.8, 3.1 + 1.8 * rnd());
    for (let j = 0; j < 6; j++) bush(x - 1.35 + 0.57 * j, 45.48, 29.85, 0.56);
  }
  for (let i = 0; i < 7; i++)
    human(28 + 24 * rnd(), i % 2 === 0 ? 48.61 : 45.04, i % 2 === 0 ? 27.83 : 28.94, 0.98);
  // RoofGarden
  box(grass, 63, 15.05, 13.65, 17.9, 0.1, 27.25);
  box(paving, 63, 15.12, 15, 13.6, 0.12, 27.8);
  box(grass, 63, 15.2, 15, 10.4, 0.11, 24);
  box(paving, 36, 15.025, 28.98, 71.9, 0.05, 3.35);
  box(iv, 36, 15.19, 31.31, 72, 0.38, 0.33);
  box(railing, 36, 15.66, 31.29, 71.92, 0.95, 0.07);
  box(dark, 36, 16.17, 31.29, 72, 0.05, 0.064);
  box(railing, 72, 15.53, 4.5, 0.056, 1.09, 9);
  box(dark, 72, 16.12, 4.5, 0.064, 0.053, 9);
  box(railing, 36, 15.55, 0.08, 72, 1.1, 0.065);
  box(dark, 36, 16.12, 0.08, 72, 0.05, 0.06);
  box(railing, 0.08, 15.55, 15.75, 0.065, 1.1, 31.5);
  box(dark, 0.08, 16.12, 15.75, 0.06, 0.05, 31.5);
  for (let i = 0; i < 8; i++) {
    box(pot, 4.5 + i * 9, 15.29, 30.38, 8.25, 0.57, 1.32);
    for (let j = 0; j < 12; j++) bush(0.82 + 9 * i + 0.66 * j, 15.51, 30.37, 0.58);
    tree(2.35 + 9 * i, 15.54, 30.38, 2.4 + 1.28 * rnd());
    if (i % 2) human(2.3 + 9 * i, 15.06, 28.46);
  }
  for (let j = 0; j < 5; j++)
    for (let x of [59, 66]) {
      let z = 4.75 + j * 5;
      tree(x, 15.25, z, 3.3 + 1.86 * rnd());
      bush(x, 15.23, z, 0.9);
      box(oak, x + (x === 59 ? -1.45 : 1.45), 15.55, z, 0.65, 0.17, 2);
      box(shadow, x + (x === 59 ? -1.45 : 1.45), 15.36, z, 0.4, 0.32, 1.7);
    }
  // Roof
  box(iv, 27, 55.15, 13.5, 12, 4.7, 6);
  for (let i = 0; i < 38; i++) box(detail, 21.28 + 0.308 * i, 55.02, 16.521, 0.135, 4.22, 0.09);
  box(white, 27, 57.42, 13.5, 12.22, 0.16, 6.18);
  for (let a of [3, 32])
    for (let b of [2.7, 19.3]) {
      box(shadow, a + 9.62, 53.05, b + 2.47, 19.21, 0.14, 4.89);
      for (let k = 0; k < 6; k++)
        for (let j = 0; j < 2; j++) {
          let x = a + 3.23 * k + 1.55,
            z = b + 2.55 * j + 1.2;
          add(cube, solar, x, 53.43, z, 3.14, 0.09, 2.43, Q.setFromAxisAngle(new T.Vector3(1, 0, 0), 0.2));
          for (let v of [-0.8, 0, 0.8])
            add(
              cube,
              glasses[3],
              x + v,
              53.485,
              z,
              0.022,
              0.018,
              2.38,
              Q.setFromAxisAngle(new T.Vector3(1, 0, 0), 0.2),
            );
        }
    }

  for (const {geometry, material, entries} of batches.values()) {
    const mesh = new T.InstancedMesh(geometry, material, entries.length);
    entries.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      if (color.isColor) mesh.setColorAt(i, color);
    });
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
