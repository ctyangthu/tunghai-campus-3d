import * as T from 'three';
import {axisFrame, createBoxBatch, paint, textPanel} from './kit.js';
import {zhihuiBuilding} from './zhihui-building.js';

// Fit the 12 corners of the concept plan's parking outline to campus-geo
// w227135312. The plan's origin is (730.975, -443.292) in scene metres.
// Its NW podium corner is (-75.7, -40.2) from there. +u points ESE and
// +v faces Lixing Road. The proposal does not replace the surveyed map data.
const angle = (16.5 * Math.PI) / 180;
const frame = axisFrame([655.3, -483.5], [Math.cos(angle), Math.sin(angle)]);
export const zhihuiId = 'zhihui-hall';
const [x, z] = frame.at(27, 13.5);
export const zhihuiPoint = {osm: zhihuiId, x, z};
export const zhihuiCentre = frame.at(45, 15.75);

// Only the ground material is clipped, inside this one rectangle. The terrain,
// the parking aisle and the original ground texture remain intact underneath.
function sitePlanes() {
  const edge = (axis, sign, u, v) => {
    const [x, z] = frame.at(u, v);
    return new T.Plane().setFromNormalAndCoplanarPoint(
      new T.Vector3(sign * axis[0], 0, sign * axis[1]),
      new T.Vector3(x, 0, z),
    );
  };
  return [
    edge(frame.axis, -1, -1.95, 0),
    edge(frame.axis, 1, 94.95, 0),
    edge(frame.across, -1, 0, -0.55),
    edge(frame.across, 1, 0, 33.45),
  ];
}

export function addZhihuiHall(scene, ground, surface) {
  // The map's DEM drops roughly eight metres across the site. Use one
  // horizontal datum near the south doors, with cut on the uphill edge and
  // a terraced entrance on the east. All landscape adjustments are illustrative.
  const level = surface(...frame.at(77, 30)) + 0.22;
  const grade = (u, v) => surface(...frame.at(u, v)) - level;
  const group = new T.Group();
  group.name = zhihuiId;
  const [west, north] = frame.at(0, 0);
  group.position.set(west, level, north);
  group.rotation.y = frame.yaw;
  const hall = zhihuiBuilding();
  hall.position.set(45, 0, 15.75);
  group.add(hall);

  const batch = createBoxBatch();
  const stone = paint('#c7c2af'),
    pavers = paint('#ded7c5'),
    cap = paint('#eae6d7');
  const soil = paint('#82966a'),
    hedge = paint('#6d8654');
  const block = (mat, u0, u1, v0, v1, bottom, top) => {
    batch.add(mat, (u0 + u1) / 2, (bottom + top) / 2, (v0 + v1) / 2, u1 - u0, top - bottom, v1 - v0);
  };
  block(stone, -2, 95, -0.6, 33.5, -8, -0.2);
  block(pavers, -2, 95, -0.6, 33.5, -0.2, -0.02);

  // Retain the existing slope where it rises above the walk. The entire
  // wall stays within the parking-lot polygon and well clear of the road.
  function retainingEdge(u, v, du, dv, n) {
    for (let j = 0; j < n; j++) {
      const a = u + j * du,
        b = v + j * dv;
      const top = Math.max(0.06, grade(a, b), grade(a + du, b + dv)) + 0.12;
      block(stone, a - 0.12, a + du + 0.12, b - 0.12, b + dv + 0.12, -0.18, top);
      block(cap, a - 0.145, a + du + 0.145, b - 0.145, b + dv + 0.145, top, top + 0.075);
    }
  }
  retainingEdge(-2, -0.6, 1, 0, 97);
  retainingEdge(-2, -0.6, 0, 1, 34);
  retainingEdge(-2, 33.5, 1, 0, 75);
  for (let j = 0; j < 8; j++) {
    const u = 1 + j * 9;
    block(stone, u, u + 6.8, 32.52, 33.26, -0.05, 0.41);
    block(hedge, u + 0.1, u + 6.7, 32.57, 33.21, 0.41, 0.76);
  }

  // Two flights with a mid-landing lead from the lower east plaza to the
  // clear atrium. Flanking planted seats step down in four terraces.
  const foot = Math.max(...[15, 18, 21, 24, 27].map((v) => grade(105, v))) + 0.1;
  const steps = Math.max(2, 2 * Math.round(-foot / 0.34));
  const tread = 9 / steps;
  for (let j = 0; j < steps; j++) {
    const u = 95 + j * tread + (j >= steps / 2 ? 1 : 0);
    const length = tread + (j === steps / 2 - 1 ? 1 : 0);
    const h = (foot * (j + 1)) / steps;
    block(j % 2 ? cap : pavers, u, u + length, 15, 27, -9, h);
  }
  for (let j = 0; j < 4; j++) {
    const u = 95 + 2.5 * j,
      h = (foot * j) / 4;
    for (const v of [13.25, 27]) {
      block(stone, u, u + 2.5, v, v + 1.6, -9, h + 0.24);
      block(cap, u, u + 2.5, v, v + 1.6, h + 0.24, h + 0.34);
      block(soil, u + 0.14, u + 2.36, v + 0.12, v + 1.48, h + 0.34, h + 0.55);
    }
  }
  // Keep the secondary entrance connected to the street on the south.
  for (let j = 0; j < 6; j++) {
    block(j % 2 ? cap : pavers, 75.5, 88, 33.5 + j * 0.38, 33.88 + j * 0.38, -4, -0.12 * j - 0.04);
  }
  // A low name wall beside the entrance, clear of the glazing.
  block(cap, 89.8, 94.8, 31.96, 32.54, -0.06, 1.39);
  const sign = textPanel('智 匯 樓', 4.94, 1.38, {background: '#ebe5d7', color: '#714328', serif: true});
  sign.position.set(92.3, 0.7, 32.56);
  group.add(sign);
  batch.flush(group);

  const pickables = [];
  group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.userData.osm = zhihuiId;
    pickables.push(mesh);
  });
  scene.add(group);
  const cut = sitePlanes();
  function show(visible) {
    group.visible = visible;
    // The app raycasts a flat mesh list, so hiding the parent alone does
    // not remove the building from picking.
    for (const mesh of pickables) {
      if (visible) mesh.layers.enable(0);
      else mesh.layers.disable(0);
    }
    ground.material.clipIntersection = visible;
    ground.material.clippingPlanes = visible ? cut : null;
    ground.material.needsUpdate = true;
  }
  show(true);
  const exclusion = [
    [-4, -4],
    [109, -4],
    [109, 35],
    [-4, 35],
  ].map((p) => frame.at(...p));
  return {group, show, level, top: level + 57.5, pickables, exclusion};
}
