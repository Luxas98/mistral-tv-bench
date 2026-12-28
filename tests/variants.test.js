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
  const kerf = getDoorPanels(0, 'kerf-mesh')[0];
  const hand = getDoorPanels(0, 'hand-drilled')[0];
  assert.equal(kerf.kerf.diamonds.length, 42);
  assert.equal(kerf.kerf.slits.length, 74);
  assert.equal(kerf.kerf.strandWidth, 0.8);
  assert.equal(kerf.cutouts, undefined);
  assert.ok(kerf.kerf.diamonds.every((diamond) => (
    diamond.rx === 3.5 && diamond.rz === 2
  )));
  assert.equal(hand.cutouts.length, 15);
  assert.ok(hand.cutouts.every((cutout) => cutout.shape === 'circle' && cutout.radius === 3));
});

test('hand-drilled cutouts preserve side, bottom, and top rails', () => {
  const panel = getDoorPanels(0, 'hand-drilled')[0];
  for (const cutout of panel.cutouts) {
    assert.ok(Math.abs(cutout.x) + cutout.radius <= panel.width / 2 - 4);
    assert.ok(cutout.z + cutout.radius <= panel.height / 2 - 7);
    assert.ok(cutout.z - cutout.radius >= -panel.height / 2 + 4);
  }
});

test('kerf diamonds stay inside the expanded lattice opening', () => {
  const panel = getDoorPanels(0, 'kerf-mesh')[0];
  const { opening, diamonds } = panel.kerf;
  assert.equal(opening.width, 56);
  assert.equal(opening.height, 29);
  assert.equal(opening.z, -1.5);
  for (const diamond of diamonds) {
    assert.ok(Math.abs(diamond.x - opening.x) + diamond.rx <= opening.width / 2);
    assert.ok(Math.abs(diamond.z - opening.z) + diamond.rz <= opening.height / 2);
  }
});

test('kerf slits stay within the solid top and bottom rails', () => {
  const { slits } = getDoorPanels(0, 'kerf-mesh')[0].kerf;
  assert.equal(slits.filter((slit) => slit.z1 > 0).length, 37);
  assert.equal(slits.filter((slit) => slit.z1 < 0).length, 37);
  for (const slit of slits) {
    assert.ok(slit.x >= -27 && slit.x <= 27);
    const inTopRail = slit.z1 >= 13 && slit.z2 <= 20;
    const inBottomRail = slit.z1 >= -20 && slit.z2 <= -16;
    assert.ok(inTopRail || inBottomRail);
  }
});

test('all door variants use square outer corners', () => {
  for (const variant of ['dual-mesh', 'single-mesh', 'kerf-mesh', 'hand-drilled']) {
    for (const panel of getDoorPanels(0, variant)) {
      assert.equal(panel.radius, 0);
    }
  }
  const kerf = getDoorPanels(0, 'kerf-mesh')[0];
  assert.equal(kerf.kerf.opening.radius, 0);
});

test('door variants leave the carcass unchanged', () => {
  const withoutTracks = (model) => model.boxes.filter((box) => !box.name.endsWith('-track'));
  const expected = withoutTracks(buildModel(0));
  for (const variant of ['single-mesh', 'kerf-mesh', 'hand-drilled']) {
    assert.deepEqual(withoutTracks(buildModel(0, { variant })), expected);
  }
});
