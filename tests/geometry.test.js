import test from 'node:test';
import assert from 'node:assert/strict';
import {
  circlePoints,
  getBoxFaces,
  projectPoint,
  rotatePoint,
  roundedRectPoints
} from '../geometry.js';
import { buildModel, DIMENSIONS, getDoorLayout } from '../model.js';

const closeTo = (actual, expected) => {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);
};

test('projection maps front-view coordinates and preserves depth', () => {
  const result = projectPoint([10, 20, 30], {
    yaw: 0,
    pitch: 0,
    scale: 2,
    offsetX: 100,
    offsetY: 200,
    target: [0, 0, 0]
  });
  closeTo(result.x, 120);
  closeTo(result.y, 140);
  closeTo(result.depth, 20);
});

test('front and top normals face the default camera', () => {
  closeTo(rotatePoint([0, -1, 0], 0, 0)[1], -1);
  assert.ok(rotatePoint([0, 0, 1], 0, Math.PI / 6)[1] < 0);
  closeTo(rotatePoint([0, 1, 0], 0, 0)[1], 1);
});

test('box geometry exposes six outward-facing sides', () => {
  const faces = getBoxFaces({ center: [0, 0, 0], size: [2, 4, 6] });
  assert.equal(faces.length, 6);
  assert.equal(new Set(faces.map((face) => face.normal.join(','))).size, 6);
  assert.ok(faces.every((face) => face.vertices.length === 4));
});

test('square door outlines use four corners and stay within exact bounds', () => {
  const door = getDoorLayout(0).left;
  const points = roundedRectPoints(door);
  assert.equal(door.radius, 0);
  assert.equal(points.length, 4);
  const xs = points.map((point) => point[0]);
  const zs = points.map((point) => point[2]);
  closeTo(Math.min(...xs), door.centerX - door.width / 2);
  closeTo(Math.max(...xs), door.centerX + door.width / 2);
  closeTo(Math.min(...zs), door.centerZ - door.height / 2);
  closeTo(Math.max(...zs), door.centerZ + door.height / 2);
});

test('rounded rectangle geometry remains supported', () => {
  const door = { ...getDoorLayout(0).left, radius: 4 };
  const points = roundedRectPoints(door);
  assert.equal(points.length, 28);
});

test('circle outlines have finite coordinates and the requested radius', () => {
  const points = circlePoints({ centerX: 4, y: 2, centerZ: 8, radius: 3 }, 16);
  assert.equal(points.length, 16);
  assert.ok(points.every((point) => point.every(Number.isFinite)));
  closeTo(Math.hypot(points[0][0] - 4, points[0][2] - 8), 3);
});

test('bypass doors travel outwards and clamp at both endpoints', () => {
  const closed = getDoorLayout(0);
  const open = getDoorLayout(1);
  closeTo(closed.left.centerX, -15);
  closeTo(closed.right.centerX, 15);
  closeTo(open.left.centerX, -46);
  closeTo(open.right.centerX, 46);
  assert.deepEqual(getDoorLayout(-2), closed);
  assert.deepEqual(getDoorLayout(2), open);
  assert.equal(open.left.radius, 0);
  assert.equal(open.right.width, 33);
});

test('model uses the approved carcass and leg dimensions', () => {
  const model = buildModel(0);
  const top = model.boxes.find((box) => box.name === 'top');
  const side = model.boxes.find((box) => box.name === 'left-side');
  const leg = model.boxes.find((box) => box.name === 'leg');
  assert.deepEqual(top.size, [DIMENSIONS.width, DIMENSIONS.depth, 1.8]);
  assert.equal(side.size[2], 38.4);
  assert.equal(leg.size[2], DIMENSIONS.legHeight);
  closeTo(top.center[2] + top.size[2] / 2, DIMENSIONS.height);
});

test('opening doors does not alter the carcass', () => {
  const closed = buildModel(0);
  const open = buildModel(1);
  assert.deepEqual(open.boxes, closed.boxes);
  assert.notDeepEqual(open.doors, closed.doors);
  assert.equal(open.doors.length, 2);
});
