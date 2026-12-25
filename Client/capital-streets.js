import { Vector3 } from "three";

// Sample the built city once. A cell is occupied when low masonry, furniture or
// a trunk crosses the avatar's clearance. Roofs do not close the street below.
export function capitalStreets(stage) {
  const unit = 0.4,
    x0 = -76,
    z0 = -23,
    cols = 381,
    rows = 189;
  const count = cols * rows;
  const solid = new Uint8Array(count);
  const heights = new Float32Array(count).fill(0.026);
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  stage.updateMatrixWorld(true);
  stage.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material.transparent) return;
    for (let parent = mesh; parent; parent = parent.parent)
      if (parent.userData.cityWalker) return;
    const {
      index,
      attributes: { position },
    } = mesh.geometry;
    const n = index ? index.count : position.count;
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(
        mesh.matrixWorld,
      );
      b.fromBufferAttribute(
        position,
        index ? index.getX(i + 1) : i + 1,
      ).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(
        position,
        index ? index.getX(i + 2) : i + 2,
      ).applyMatrix4(mesh.matrixWorld);
      const top = Math.max(a.y, b.y, c.y),
        base = Math.min(a.y, b.y, c.y);
      if (base > 1.35 || top < 0.025) continue;
      const wall = top > 0.2;
      if (!wall && top - base > 0.001) continue;
      const pad = wall ? 0.31 : 0;
      const left = Math.max(
        0,
        Math.ceil((Math.min(a.x, b.x, c.x) - pad - x0) / unit),
      );
      const right = Math.min(
        cols - 1,
        Math.floor((Math.max(a.x, b.x, c.x) + pad - x0) / unit),
      );
      const near = Math.max(
        0,
        Math.ceil((Math.min(a.z, b.z, c.z) - pad - z0) / unit),
      );
      const far = Math.min(
        rows - 1,
        Math.floor((Math.max(a.z, b.z, c.z) + pad - z0) / unit),
      );
      for (let row = near; row <= far; row++) {
        const start = row * cols + left,
          end = row * cols + right;
        if (left > right) continue;
        if (wall) solid.fill(1, start, end + 1);
        else
          for (let j = start; j <= end; j++)
            heights[j] = Math.max(heights[j], top);
      }
    }
  });
  function cell(x, z) {
    const col = Math.round((x - x0) / unit),
      row = Math.round((z - z0) / unit);
    return col < 0 || col >= cols || row < 0 || row >= rows
      ? -1
      : row * cols + col;
  }
  function open(x, z) {
    const i = cell(x, z);
    return (
      i >= 0 &&
      !solid[i] &&
      !(
        Math.abs(z + 8.08) < 0.7 &&
        Math.abs(x) < 7.9 &&
        Math.min(Math.abs(x), Math.abs(x - 5.1), Math.abs(x + 5.1)) > 0.4
      )
    );
  }
  const coords = (i) => [
    x0 + (i % cols) * unit,
    z0 + Math.floor(i / cols) * unit,
  ];
  const prev = new Int32Array(count),
    queue = new Int32Array(count);
  function route(x, z, tx, tz) {
    if (!open(tx, tz)) return [];
    const src = cell(x, z),
      dst = cell(tx, tz);
    if (src < 0) return [];
    prev.fill(-1);
    prev[src] = src;
    queue[0] = src;
    let tail = 1;
    for (let head = 0; head < tail && prev[dst] < 0; head++) {
      const i = queue[head];
      for (const j of [i - cols, i + cols, i - 1, i + 1]) {
        if (
          j < 0 ||
          j >= count ||
          prev[j] >= 0 ||
          Math.abs((j % cols) - (i % cols)) > 1 ||
          !open(...coords(j))
        )
          continue;
        prev[j] = i;
        queue[tail++] = j;
      }
    }
    if (prev[dst] < 0) return [];
    const path = [];
    let lastDir = 0;
    for (let j = dst; j !== src; j = prev[j]) {
      const dir = j - prev[j];
      if (dir !== lastDir) path.push(coords(j));
      lastDir = dir;
    }
    return [...path.reverse(), [tx, tz]];
  }
  return { open, route, height: (x, z) => heights[cell(x, z)] ?? 0.03 };
}
