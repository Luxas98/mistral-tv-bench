import { clamp } from './geometry.js';

export const DIMENSIONS = Object.freeze({
  width: 190,
  depth: 40,
  height: 50,
  bodyHeight: 42,
  legHeight: 8,
  boardThickness: 1.8
});

export function getDoorLayout(open) {
  const amount = clamp(open, 0, 1);
  const travel = 31 * amount;
  const shared = {
    centerZ: 29,
    width: 33,
    height: 40,
    radius: 0,
    frame: 2.6,
    depth: 1.4,
    color: '#29302c',
    meshSpacing: 2
  };
  return {
    left: { ...shared, name: 'left-door', centerX: -15 - travel, y: -2, handleSide: 1 },
    right: { ...shared, name: 'right-door', centerX: 15 + travel, y: -3.6, handleSide: -1 }
  };
}

function getKerfPattern() {
  const diamonds = [];
  const slits = [];
  for (const x of [-21, -14, -7, 0, 7, 14, 21]) {
    for (const z of [-11.5, -7.5, -3.5, 0.5, 4.5, 8.5]) {
      diamonds.push({ x, z, rx: 3.5, rz: 2 });
    }
  }
  for (let x = -27; x <= 27; x += 1.5) {
    slits.push({ x, z1: 13.5, z2: 19.5 });
    slits.push({ x, z1: -19.5, z2: -16.5 });
  }
  return {
    opening: { x: 0, z: -1.5, width: 56, height: 29, radius: 0 },
    diamonds,
    slits,
    strandWidth: 0.8
  };
}

export function getDoorPanels(open, variant = 'dual-mesh', direction = 'right') {
  if (variant === 'dual-mesh') {
    const layout = getDoorLayout(open);
    return [layout.left, layout.right];
  }
  if (!['single-mesh', 'kerf-mesh', 'hand-drilled'].includes(variant)) {
    throw new RangeError(`Unknown door variant: ${variant}`);
  }
  if (!['left', 'right'].includes(direction)) {
    throw new RangeError(`Unknown slide direction: ${direction}`);
  }
  const amount = clamp(open, 0, 1);
  const width = 64;
  const travel = 30.5 + width / 2;
  const sign = direction === 'right' ? 1 : -1;
  const shared = {
    name: `${variant}-door`,
    centerX: sign * travel * amount,
    y: -2.4,
    centerZ: 29,
    width,
    height: 40,
    radius: 0,
    depth: 1.8,
    handleSide: direction === 'right' ? -1 : 1
  };
  if (variant === 'single-mesh') {
    return [{
      ...shared,
      frame: 2.6,
      color: '#29302c',
      meshSpacing: 2
    }];
  }
  if (variant === 'kerf-mesh') {
    return [{
      ...shared,
      frame: 4,
      color: '#d2a56d',
      kerf: getKerfPattern()
    }];
  }
  const cutouts = [];
  for (const x of [-20, -10, 0, 10, 20]) {
    for (const z of [-12, -2, 8]) {
      cutouts.push({ shape: 'circle', x, z, radius: 3 });
    }
  }
  return [{
    ...shared,
    frame: 4,
    color: '#d2a56d',
    cutouts
  }];
}

export function buildModel(open, { variant = 'dual-mesh', direction = 'right' } = {}) {
  const background = [];
  const boxes = [];
  const discs = [];
  const lines = [];
  const addBox = (name, center, size, color, isBackground = false) => {
    const box = { name, center, size, color };
    (isBackground ? background : boxes).push(box);
  };

  addBox('floor', [0, 10, -0.3], [280, 180, 0.6], '#d8d2c8', true);
  addBox('wall', [0, 45, 65], [260, 1, 130], '#e8e4dc', true);

  addBox('top', [0, 20, 49.1], [190, 40, 1.8], '#d8ba88');
  addBox('bottom', [0, 20, 8.9], [190, 40, 1.8], '#cda976');

  for (const [name, x] of [
    ['left-side', -94.1],
    ['left-divider', -31.4],
    ['right-divider', 31.4],
    ['right-side', 94.1]
  ]) {
    addBox(name, [x, 20, 29], [1.8, 40, 38.4], '#c7a374');
  }

  for (const [name, x, width] of [
    ['left-back', -62.75, 60.9],
    ['middle-back', 0, 61],
    ['right-back', 62.75, 60.9]
  ]) {
    addBox(name, [x, 38.65, 29], [width, 0.7, 38.2], '#806447');
  }

  addBox('ps5-shelf', [-62.75, 20.2, 25.5], [60.9, 36.4, 1.8], '#d8ba88');
  addBox('right-shelf', [62.75, 20.2, 22.5], [60.9, 36.4, 1.8], '#d8ba88');

  for (const x of [-82, 82]) {
    for (const y of [6, 34]) {
      addBox('leg', [x, y, 4], [4, 4, 8], '#795c3e');
      addBox('leg-plate', [x, y, 8.15], [8, 8, 0.3], '#343a36');
    }
  }

  addBox('tv-mount', [0, 43.4, 92], [30, 2, 20], '#303633');
  addBox('tv-frame', [0, 42, 92], [126, 3, 70], '#111715');
  addBox('tv-screen', [0, 40.4, 92], [119, 0.6, 63], '#18303a');

  addBox('ps5-bottom', [-62.75, 18.5, 27], [39, 26, 1.2], '#ecece7');
  addBox('ps5-core', [-62.75, 18.5, 31.5], [37.5, 24.5, 7.8], '#343a3d');
  addBox('ps5-top', [-62.75, 18.5, 36], [39, 26, 1.2], '#f5f4ef');
  addBox('ps5-light', [-62.75, 5.35, 31.5], [20, 0.3, 0.5], '#8dd8ef');

  addBox('basket', [62.75, 20, 29.4], [28, 24, 12], '#9b7b53');
  addBox('basket-inner', [62.75, 20, 35.5], [25, 21, 0.5], '#6f5738');

  addBox('power-strip', [0, 35.5, 14], [26, 4, 4], '#e7e5dd');
  for (const x of [-8, -3, 3, 8]) {
    addBox('power-socket', [x, 33.35, 14], [2.5, 0.3, 2], '#4a4f4c');
  }

  const singlePanel = variant !== 'dual-mesh';
  for (const y of singlePanel ? [-2.4] : [-2, -3.6]) {
    const trackLength = singlePanel ? 190 : 130;
    addBox('top-track', [0, y, 49.4], [trackLength, 0.8, 0.8], '#303633');
    addBox('bottom-track', [0, y, 8.6], [trackLength, 0.8, 0.6], '#303633');
  }

  for (const [x, z] of [[-62.75, 43], [0, 43], [62.75, 43], [62.75, 15]]) {
    discs.push({ centerX: x, y: 38.25, centerZ: z, radius: 3.2, color: '#b8b2a8' });
    discs.push({ centerX: x, y: 38.15, centerZ: z, radius: 2.5, color: '#252b27' });
  }

  for (const x of [-62.75, 0, 62.75]) {
    lines.push({
      points: [[x, 38.1, 43], [x, 41.5, 50], [x, 41.5, 56], [x, 40.1, 58]],
      color: '#5b5f5a',
      width: 1.4
    });
  }

  return {
    background,
    boxes,
    doors: getDoorPanels(open, variant, direction),
    discs,
    lines,
    variant,
    direction,
    bounds: { min: [-105, -8, 0], max: [105, 46, 128] }
  };
}
