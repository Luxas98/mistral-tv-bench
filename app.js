import {
  circlePoints,
  clamp,
  getBoxFaces,
  projectPoint,
  rotatePoint,
  roundedRectPoints
} from './geometry.js';
import { buildModel } from './model.js';

const byId = (id) => document.getElementById(id);
const canvas = byId('bench-canvas');
const canvasWrap = byId('canvas-wrap');
const context = canvas.getContext('2d');
const doorRange = byId('door-range');
const doorValue = byId('door-value');
const toggleDoors = byId('toggle-doors');
const autoRotateInput = byId('auto-rotate');
const directionControl = byId('direction-control');
const variantDescription = byId('variant-description');
const doorHeading = byId('door-heading');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const degrees = (value) => value * (Math.PI / 180);
const light = [-0.4, -0.7, 1];
const lightLength = Math.hypot(...light);
const normalizedLight = light.map((value) => value / lightLength);
const pointers = new Map();
const presets = {
  iso: { yaw: degrees(-32), pitch: degrees(24) },
  front: { yaw: 0, pitch: 0 },
  side: { yaw: degrees(-90), pitch: degrees(18) }
};
const variantInfo = {
  'dual-mesh': {
    single: false,
    description: 'Two 33 × 40 cm wire-mesh panels on bypass tracks.'
  },
  'single-mesh': {
    single: true,
    description: 'One 64 × 40 cm wire-mesh panel. Opening it parks the panel over the selected side bay.'
  },
  'kerf-mesh': {
    single: true,
    description: 'An expanded kerf-cut wood lattice with fine diamond strands and a solid one-piece border. Strength and stretch require a physical prototype.'
  },
  'hand-drilled': {
    single: true,
    description: 'A one-piece wooden concept with fifteen 60 mm holes arranged for a hand-drilling study.'
  }
};
const view = {
  yaw: presets.iso.yaw,
  pitch: presets.iso.pitch,
  target: [0, 20, 55],
  zoom: 1,
  baseScale: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  center: { x: 0, y: 0 },
  width: 0,
  height: 0,
  dpr: 1
};
let doorTarget = 0.35;
let doorCurrent = doorTarget;
let autoRotate = false;
let frameRequested = false;
let lastFrame = performance.now();
let pinchDistance = 0;
let variant = 'dual-mesh';
let direction = 'right';

function appendPath(points) {
  points.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  context.closePath();
}

function tracePath(points) {
  context.beginPath();
  appendPath(points);
}

function traceCompoundPath(outer, holes) {
  context.beginPath();
  appendPath(outer);
  holes.forEach(appendPath);
}

function drawPolygon(points, fill, stroke = null, lineWidth = 1) {
  tracePath(points);
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawCompoundPolygon(outer, holes, fill, stroke = null, lineWidth = 1) {
  traceCompoundPath(outer, holes);
  context.fillStyle = fill;
  context.fill('evenodd');
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function shadeColor(hex, normal) {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const dot = normal.reduce((sum, component, index) => sum + component * normalizedLight[index], 0);
  const factor = 0.7 + 0.3 * Math.max(0, dot);
  const channel = (input) => Math.round(clamp(input * factor, 0, 255));
  return `rgb(${channel(red)}, ${channel(green)}, ${channel(blue)})`;
}

function getBoxItems(boxes) {
  const items = [];
  for (const box of boxes) {
    for (const face of getBoxFaces(box)) {
      const normalDepth = rotatePoint(face.normal, view.yaw, view.pitch)[1];
      if (normalDepth >= 0) continue;
      const points = face.vertices.map((vertex) => projectPoint(vertex, view));
      const depth = points.reduce((sum, point) => sum + point.depth, 0) / points.length;
      items.push({
        depth,
        draw: () => drawPolygon(
          points,
          shadeColor(box.color, face.normal),
          'rgba(45, 38, 28, 0.16)',
          0.65
        )
      });
    }
  }
  return items;
}

function drawShadow() {
  const points = [];
  for (let index = 0; index < 48; index += 1) {
    const angle = (index / 48) * Math.PI * 2;
    points.push(projectPoint([
      Math.cos(angle) * 102,
      18 + Math.sin(angle) * 34,
      0.05
    ], view));
  }
  drawPolygon(points, 'rgba(32, 28, 22, 0.14)');
}

function getCutoutPaths(door, y) {
  return door.cutouts.map((cutout) => {
    const shape = {
      centerX: door.centerX + cutout.x,
      y,
      centerZ: door.centerZ + cutout.z,
      radius: cutout.radius
    };
    const points = cutout.shape === 'circle'
      ? circlePoints(shape, 24)
      : roundedRectPoints({ ...shape, width: cutout.width, height: cutout.height }, 4);
    return points.map((point) => projectPoint(point, view));
  });
}

function drawHandle(door) {
  const handleX = door.centerX + door.handleSide * (door.width / 2 - door.frame - 1.2);
  const handleStart = projectPoint([handleX, door.y - 0.5, door.centerZ - 5], view);
  const handleEnd = projectPoint([handleX, door.y - 0.5, door.centerZ + 5], view);
  context.beginPath();
  context.moveTo(handleStart.x, handleStart.y);
  context.lineTo(handleEnd.x, handleEnd.y);
  context.strokeStyle = '#c8c3b8';
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.stroke();
}

function drawDoorFrame(door, frontHoles, backHoles) {
  const outerFront = roundedRectPoints(door).map((point) => projectPoint(point, view));
  const outerBack = roundedRectPoints({ ...door, y: door.y + door.depth })
    .map((point) => projectPoint(point, view));
  drawCompoundPolygon(outerBack, backHoles, '#8a6742');
  for (let index = 0; index < outerFront.length; index += 1) {
    const next = (index + 1) % outerFront.length;
    drawPolygon(
      [outerBack[index], outerBack[next], outerFront[next], outerFront[index]],
      '#96704a'
    );
  }
  drawCompoundPolygon(outerFront, frontHoles, door.color, 'rgba(83, 55, 31, 0.65)', 0.8);
}

function drawPerforatedDoor(door) {
  drawDoorFrame(
    door,
    getCutoutPaths(door, door.y - 0.02),
    getCutoutPaths(door, door.y + door.depth)
  );
  drawHandle(door);
}

function getKerfOpeningPath(door, y) {
  const opening = door.kerf.opening;
  return roundedRectPoints({
    centerX: door.centerX + opening.x,
    y,
    centerZ: door.centerZ + opening.z,
    width: opening.width,
    height: opening.height,
    radius: opening.radius
  }, 6).map((point) => projectPoint(point, view));
}

function drawKerfDoor(door) {
  const frontOpening = getKerfOpeningPath(door, door.y - 0.02);
  const backOpening = getKerfOpeningPath(door, door.y + door.depth);
  drawDoorFrame(door, [frontOpening], [backOpening]);
  context.save();
  tracePath(frontOpening);
  context.clip();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const diamond of door.kerf.diamonds) {
    const centerX = door.centerX + diamond.x;
    const centerZ = door.centerZ + diamond.z;
    const y = door.y - 0.08;
    const points = [
      [centerX, y, centerZ + diamond.rz],
      [centerX + diamond.rx, y, centerZ],
      [centerX, y, centerZ - diamond.rz],
      [centerX - diamond.rx, y, centerZ]
    ].map((point) => projectPoint(point, view));
    tracePath(points);
    context.strokeStyle = '#8a6742';
    context.lineWidth = clamp(view.scale * door.kerf.strandWidth * 1.5, 1.2, 5);
    context.stroke();
    context.strokeStyle = door.color;
    context.lineWidth = clamp(view.scale * door.kerf.strandWidth, 0.8, 3);
    context.stroke();
  }
  context.restore();
  drawHandle(door);
}

function drawWireDoor(door) {
  const front = roundedRectPoints(door).map((point) => projectPoint(point, view));
  const back = roundedRectPoints({ ...door, y: door.y + door.depth })
    .map((point) => projectPoint(point, view));
  drawPolygon(back, '#171c19');
  for (let index = 0; index < front.length; index += 1) {
    const next = (index + 1) % front.length;
    drawPolygon([back[index], back[next], front[next], front[index]], '#1d231f');
  }
  drawPolygon(front, door.color, 'rgba(255, 255, 255, 0.2)', 0.8);

  const innerDoor = {
    ...door,
    y: door.y - 0.03,
    width: door.width - door.frame * 2,
    height: door.height - door.frame * 2,
    radius: Math.max(0.8, door.radius - door.frame)
  };
  const inner = roundedRectPoints(innerDoor).map((point) => projectPoint(point, view));
  tracePath(inner);
  context.fillStyle = 'rgba(15, 22, 18, 0.32)';
  context.fill();
  context.save();
  tracePath(inner);
  context.clip();
  context.strokeStyle = 'rgba(226, 234, 227, 0.32)';
  context.lineWidth = 0.55;
  const halfWidth = innerDoor.width / 2;
  const halfHeight = innerDoor.height / 2;
  for (let x = -halfWidth + door.meshSpacing; x < halfWidth; x += door.meshSpacing) {
    const start = projectPoint([door.centerX + x, door.y - 0.05, door.centerZ - halfHeight], view);
    const end = projectPoint([door.centerX + x, door.y - 0.05, door.centerZ + halfHeight], view);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  for (let z = -halfHeight + door.meshSpacing; z < halfHeight; z += door.meshSpacing) {
    const start = projectPoint([door.centerX - halfWidth, door.y - 0.05, door.centerZ + z], view);
    const end = projectPoint([door.centerX + halfWidth, door.y - 0.05, door.centerZ + z], view);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  context.restore();
  tracePath(inner);
  context.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  context.lineWidth = 1;
  context.stroke();

  drawHandle(door);
}

function drawDoor(door) {
  if (door.kerf) drawKerfDoor(door);
  else if (door.cutouts) drawPerforatedDoor(door);
  else drawWireDoor(door);
}

function drawDisc(disc) {
  const points = circlePoints(disc).map((point) => projectPoint(point, view));
  drawPolygon(points, disc.color, 'rgba(0, 0, 0, 0.2)', 0.6);
}

function drawLine(line) {
  const points = line.points.map((point) => projectPoint(point, view));
  context.beginPath();
  points.forEach((point, index) => {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
  context.strokeStyle = line.color;
  context.lineWidth = line.width;
  context.lineCap = 'round';
  context.stroke();
}

function render() {
  if (!view.width || !view.height) return;
  context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  context.clearRect(0, 0, view.width, view.height);
  const gradient = context.createLinearGradient(0, 0, 0, view.height);
  gradient.addColorStop(0, '#f7f5f0');
  gradient.addColorStop(1, '#e9e5dc');
  context.fillStyle = gradient;
  context.fillRect(0, 0, view.width, view.height);
  context.lineJoin = 'round';

  const model = buildModel(doorCurrent, { variant, direction });
  const backgroundItems = getBoxItems(model.background);
  backgroundItems.sort((a, b) => b.depth - a.depth);
  backgroundItems.forEach((item) => item.draw());
  drawShadow();

  const items = getBoxItems(model.boxes);
  for (const door of model.doors) {
    const center = projectPoint([door.centerX, door.y, door.centerZ], view);
    items.push({ depth: center.depth, draw: () => drawDoor(door) });
  }
  for (const disc of model.discs) {
    const center = projectPoint([disc.centerX, disc.y, disc.centerZ], view);
    items.push({ depth: center.depth, draw: () => drawDisc(disc) });
  }
  for (const line of model.lines) {
    const center = projectPoint(line.points[0], view);
    items.push({ depth: center.depth, draw: () => drawLine(line) });
  }
  items.sort((a, b) => b.depth - a.depth);
  items.forEach((item) => item.draw());
}

function requestRender() {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(frame);
}

function frame(time) {
  const delta = Math.min(64, time - lastFrame);
  lastFrame = time;
  frameRequested = false;
  let animating = false;
  if (autoRotate && !reducedMotion) {
    view.yaw += delta * 0.00025;
    animating = true;
  }
  const difference = doorTarget - doorCurrent;
  if (Math.abs(difference) > 0.0001) {
    doorCurrent = reducedMotion
      ? doorTarget
      : doorCurrent + difference * Math.min(1, delta * 0.009);
    animating = true;
  } else {
    doorCurrent = doorTarget;
  }
  render();
  if (animating) requestRender();
}

function updateViewScale() {
  view.scale = view.baseScale * view.zoom;
  view.offsetX = view.width / 2 - view.center.x * view.scale;
  view.offsetY = view.height / 2 - view.center.y * view.scale;
}

function fitView() {
  if (!view.width || !view.height) return;
  const { min, max } = buildModel(0, { variant, direction }).bounds;
  const projected = [];
  for (const x of [min[0], max[0]]) {
    for (const y of [min[1], max[1]]) {
      for (const z of [min[2], max[2]]) {
        projected.push(projectPoint([x, y, z], {
          ...view,
          scale: 1,
          offsetX: 0,
          offsetY: 0
        }));
      }
    }
  }
  const xs = projected.map((point) => point.x);
  const ys = projected.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  view.baseScale = Math.min(
    (view.width - 42) / (maxX - minX),
    (view.height - 42) / (maxY - minY)
  );
  view.center = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  updateViewScale();
}

function resize() {
  const bounds = canvasWrap.getBoundingClientRect();
  view.width = Math.round(bounds.width);
  view.height = Math.round(bounds.height);
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(view.width * view.dpr);
  canvas.height = Math.round(view.height * view.dpr);
  fitView();
  requestRender();
}

function setZoom(value) {
  view.zoom = clamp(value, 0.65, 2.4);
  updateViewScale();
  requestRender();
}

function setPreset(name) {
  view.yaw = presets[name].yaw;
  view.pitch = presets[name].pitch;
  view.zoom = 1;
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === name);
  });
  fitView();
  requestRender();
}

function getVariantDescription() {
  const info = variantInfo[variant];
  return info.single
    ? `${info.description} Slide direction: ${direction}.`
    : info.description;
}

function updateVariantUi() {
  const info = variantInfo[variant];
  document.querySelectorAll('[data-variant]').forEach((button) => {
    button.classList.toggle('active', button.dataset.variant === variant);
  });
  document.querySelectorAll('[data-direction]').forEach((button) => {
    button.classList.toggle('active', button.dataset.direction === direction);
  });
  directionControl.hidden = !info.single;
  variantDescription.textContent = getVariantDescription();
  canvas.setAttribute('aria-label', `${getVariantDescription()} Drag to rotate, scroll or pinch to zoom.`);
}

function setVariant(nextVariant) {
  if (!variantInfo[nextVariant]) return;
  variant = nextVariant;
  updateVariantUi();
  updateDoorUi();
  fitView();
  requestRender();
}

function setDirection(nextDirection) {
  if (!['left', 'right'].includes(nextDirection) || nextDirection === direction) return;
  direction = nextDirection;
  updateVariantUi();
  setDoorTarget(0);
}

function updateDoorUi() {
  const percentage = Math.round(doorTarget * 100);
  const single = variantInfo[variant].single;
  doorRange.value = String(percentage);
  doorValue.value = `${percentage}%`;
  doorValue.textContent = `${percentage}%`;
  toggleDoors.textContent = `${doorTarget > 0.5 ? 'Close' : 'Open'} ${single ? 'door' : 'doors'}`;
  doorHeading.textContent = single ? 'Door panel' : 'Mesh doors';
}

function setDoorTarget(value) {
  doorTarget = clamp(value, 0, 1);
  if (reducedMotion) doorCurrent = doorTarget;
  updateDoorUi();
  requestRender();
}

function getPinchDistance() {
  const [first, second] = [...pointers.values()];
  return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
}

doorRange.addEventListener('input', (event) => {
  setDoorTarget(Number(event.target.value) / 100);
});

toggleDoors.addEventListener('click', () => {
  setDoorTarget(doorTarget > 0.5 ? 0 : 1);
});

byId('reset-view').addEventListener('click', () => setPreset('iso'));
byId('zoom-in').addEventListener('click', () => setZoom(view.zoom * 1.15));
byId('zoom-out').addEventListener('click', () => setZoom(view.zoom / 1.15));
autoRotateInput.addEventListener('change', (event) => {
  autoRotate = event.target.checked && !reducedMotion;
  event.target.checked = autoRotate;
  lastFrame = performance.now();
  requestRender();
});

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => setPreset(button.dataset.view));
});

document.querySelectorAll('[data-variant]').forEach((button) => {
  button.addEventListener('click', () => setVariant(button.dataset.variant));
});

document.querySelectorAll('[data-direction]').forEach((button) => {
  button.addEventListener('click', () => setDirection(button.dataset.direction));
});

canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2) pinchDistance = getPinchDistance();
  canvas.focus();
});

canvas.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) return;
  const previous = pointers.get(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2) {
    const distance = getPinchDistance();
    if (pinchDistance > 0 && distance > 0) setZoom(view.zoom * (distance / pinchDistance));
    pinchDistance = distance;
    return;
  }
  view.yaw += (event.clientX - previous.x) * 0.008;
  view.pitch = clamp(view.pitch + (event.clientY - previous.y) * 0.006, 0.04, 1.25);
  requestRender();
});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  pinchDistance = pointers.size === 2 ? getPinchDistance() : 0;
}

canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  setZoom(view.zoom * Math.exp(-event.deltaY * 0.001));
}, { passive: false });

canvas.addEventListener('keydown', (event) => {
  const rotations = {
    ArrowLeft: () => { view.yaw -= 0.08; },
    ArrowRight: () => { view.yaw += 0.08; },
    ArrowUp: () => { view.pitch = clamp(view.pitch - 0.06, 0.04, 1.25); },
    ArrowDown: () => { view.pitch = clamp(view.pitch + 0.06, 0.04, 1.25); }
  };
  if (rotations[event.key]) {
    event.preventDefault();
    rotations[event.key]();
    requestRender();
  } else if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    setZoom(view.zoom * 1.1);
  } else if (event.key === '-') {
    event.preventDefault();
    setZoom(view.zoom / 1.1);
  } else if (event.key === '0') {
    event.preventDefault();
    setPreset('iso');
  }
});

new ResizeObserver(resize).observe(canvasWrap);
updateVariantUi();
updateDoorUi();
resize();
setPreset('iso');
