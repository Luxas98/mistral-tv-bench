import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, getDoorPanels } from '../model.js';

const closeTo = (actual, expected) => {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);
};

test('a single panel clears the centre opening in either direction', () => {
  const closed = getDoorPanels(0, 'single-mesh', 'right');
  const openRight = getDoorPanels(1, 'single-mesh', 'right')[0];
  const openLeft = getDoorPanels(1, 'single-mesh', 'left')[0];
  assert.equal(closed.length, 1);
  closeTo(closed[0].centerX, 0);
  closeTo(closed[0].width, 64);
  closeTo(openRight.centerX, 62.5);
  closeTo(openRight.centerX - openRight.width / 2, 30.5);
  closeTo(openLeft.centerX, -62.5);
  closeTo(openLeft.centerX + openLeft.width / 2, -30.5);
  assert.equal(openRight.handleSide, -1);
  assert.equal(openLeft.handleSide, 1);
});

test('single-panel travel clamps and invalid options are rejected', () => {
  assert.deepEqual(
    getDoorPanels(-1, 'single-mesh', 'right'),
    getDoorPanels(0, 'single-mesh', 'right')
  );
  assert.deepEqual(
    getDoorPanels(2, 'single-mesh', 'right'),
    getDoorPanels(1, 'single-mesh', 'right')
  );
  assert.throws(() => getDoorPanels(0, 'unknown'), RangeError);
  assert.throws(() => getDoorPanels(0, 'single-mesh', 'up'), RangeError);
});

test('single-panel variants use one full-width track instead of bypass tracks', () => {
  const dual = buildModel(0);
  const single = buildModel(1, { variant: 'single-mesh', direction: 'right' });
  const dualTracks = dual.boxes.filter((box) => box.name.endsWith('-track'));
  const singleTracks = single.boxes.filter((box) => box.name.endsWith('-track'));
  assert.equal(dual.doors.length, 2);
  assert.equal(single.doors.length, 1);
  assert.equal(dualTracks.length, 4);
  assert.equal(singleTracks.length, 2);
  assert.ok(dualTracks.every((box) => box.size[0] === 130));
  assert.ok(singleTracks.every((box) => box.size[0] === 190));
  assert.equal(single.variant, 'single-mesh');
  assert.equal(single.direction, 'right');
});

test('wooden variants contain the intended one-piece patterns', () => {
  const cnc = getDoorPanels(0, 'cnc-grille')[0];
  const hand = getDoorPanels(0, 'hand-drilled')[0];
  assert.equal(cnc.cutouts.length, 8);
  assert.ok(cnc.cutouts.every((cutout) => (
    cutout.shape === 'roundedRect' &&
    cutout.width === 8 &&
    cutout.height === 11 &&
    cutout.radius === 3.5
  )));
  assert.equal(hand.cutouts.length, 15);
  assert.ok(hand.cutouts.every((cutout) => cutout.shape === 'circle' && cutout.radius === 3));
});

test('pattern cutouts preserve side, bottom, and top rails', () => {
  for (const variant of ['cnc-grille', 'hand-drilled']) {
    const panel = getDoorPanels(0, variant)[0];
    for (const cutout of panel.cutouts) {
      const halfWidth = cutout.shape === 'circle' ? cutout.radius : cutout.width / 2;
      const halfHeight = cutout.shape === 'circle' ? cutout.radius : cutout.height / 2;
      assert.ok(Math.abs(cutout.x) + halfWidth <= panel.width / 2 - 4);
      assert.ok(cutout.z + halfHeight <= panel.height / 2 - 7);
      assert.ok(cutout.z - halfHeight >= -panel.height / 2 + 4);
    }
  }
});

test('door variants leave the carcass unchanged', () => {
  const withoutTracks = (model) => model.boxes.filter((box) => !box.name.endsWith('-track'));
  const expected = withoutTracks(buildModel(0));
  for (const variant of ['single-mesh', 'cnc-grille', 'hand-drilled']) {
    assert.deepEqual(withoutTracks(buildModel(0, { variant })), expected);
  }
});
