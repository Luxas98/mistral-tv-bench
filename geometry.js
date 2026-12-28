export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function rotatePoint(point, yaw, pitch) {
  const [x, y, z] = point;
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const x1 = x * cosYaw - y * sinYaw;
  const y1 = x * sinYaw + y * cosYaw;
  const y2 = y1 * cosPitch - z * sinPitch;
  const z2 = y1 * sinPitch + z * cosPitch;
  return [x1, y2, z2];
}

export function projectPoint(point, view) {
  const target = view.target ?? [0, 0, 0];
  const rotated = rotatePoint(
    [point[0] - target[0], point[1] - target[1], point[2] - target[2]],
    view.yaw,
    view.pitch
  );
  const scale = view.scale ?? 1;
  return {
    x: (view.offsetX ?? 0) + rotated[0] * scale,
    y: (view.offsetY ?? 0) - rotated[2] * scale,
    depth: rotated[1]
  };
}

export function getBoxFaces(box) {
  const [cx, cy, cz] = box.center;
  const [width, depth, height] = box.size;
  const x0 = cx - width / 2;
  const x1 = cx + width / 2;
  const y0 = cy - depth / 2;
  const y1 = cy + depth / 2;
  const z0 = cz - height / 2;
  const z1 = cz + height / 2;
  const vertices = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1]
  ];
  const definitions = [
    { normal: [0, 0, -1], indices: [0, 3, 2, 1] },
    { normal: [0, 0, 1], indices: [4, 5, 6, 7] },
    { normal: [0, -1, 0], indices: [0, 1, 5, 4] },
    { normal: [1, 0, 0], indices: [1, 2, 6, 5] },
    { normal: [0, 1, 0], indices: [2, 3, 7, 6] },
    { normal: [-1, 0, 0], indices: [3, 0, 4, 7] }
  ];
  return definitions.map((face) => ({
    normal: face.normal,
    vertices: face.indices.map((index) => vertices[index])
  }));
}

export function roundedRectPoints(door, segments = 6) {
  const radius = Math.max(0, Math.min(door.radius, door.width / 2, door.height / 2));
  const left = door.centerX - door.width / 2;
  const right = door.centerX + door.width / 2;
  const bottom = door.centerZ - door.height / 2;
  const top = door.centerZ + door.height / 2;
  if (radius === 0) {
    return [
      [right, door.y, top],
      [left, door.y, top],
      [left, door.y, bottom],
      [right, door.y, bottom]
    ];
  }
  const corners = [
    { x: right - radius, z: top - radius, start: 0 },
    { x: left + radius, z: top - radius, start: 90 },
    { x: left + radius, z: bottom + radius, start: 180 },
    { x: right - radius, z: bottom + radius, start: 270 }
  ];
  const points = [];
  for (const corner of corners) {
    for (let index = 0; index <= segments; index += 1) {
      const angle = (corner.start + (index * 90) / segments) * (Math.PI / 180);
      points.push([
        corner.x + Math.cos(angle) * radius,
        door.y,
        corner.z + Math.sin(angle) * radius
      ]);
    }
  }
  return points;
}

export function circlePoints(disc, segments = 32) {
  const points = [];
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    points.push([
      disc.centerX + Math.cos(angle) * disc.radius,
      disc.y,
      disc.centerZ + Math.sin(angle) * disc.radius
    ]);
  }
  return points;
}
