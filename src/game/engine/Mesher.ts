import * as THREE from "three";

type RGB = readonly [number, number, number];

/**
 * Low-level, allocation-free triangle writer.
 * Writes non-indexed, vertex-coloured triangles into preallocated buffers so
 * a whole chunk of road / buildings / props renders as a few draw calls.
 * Normals are intentionally omitted: materials use flatShading.
 */
export class Mesher {
  readonly capacity: number;
  readonly position: Float32Array;
  readonly color: Float32Array;
  readonly uv: Float32Array | null;
  readonly geometry = new THREE.BufferGeometry();
  count = 0;
  full = false;

  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private uvAttr: THREE.BufferAttribute | null = null;
  private bounds = new THREE.Box3();
  private sphere = new THREE.Sphere();
  private minX = Infinity;
  private minY = Infinity;
  private minZ = Infinity;
  private maxX = -Infinity;
  private maxY = -Infinity;
  private maxZ = -Infinity;

  constructor(capacity: number, withUV = false) {
    this.capacity = capacity;
    this.position = new Float32Array(capacity * 3);
    this.color = new Float32Array(capacity * 3);
    this.posAttr = new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute("position", this.posAttr);
    this.geometry.setAttribute("color", this.colAttr);
    if (withUV) {
      this.uv = new Float32Array(capacity * 2);
      this.uvAttr = new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage);
      this.geometry.setAttribute("uv", this.uvAttr);
    } else {
      this.uv = null;
    }
    this.geometry.setDrawRange(0, 0);
    this.geometry.boundingBox = this.bounds;
    this.geometry.boundingSphere = this.sphere;
  }

  reset() {
    this.count = 0;
    this.full = false;
    this.minX = this.minY = this.minZ = Infinity;
    this.maxX = this.maxY = this.maxZ = -Infinity;
  }

  has(n: number) {
    return this.count + n <= this.capacity;
  }

  private v(x: number, y: number, z: number, r: number, g: number, b: number, u: number, w: number) {
    const i = this.count++;
    const p = i * 3;
    this.position[p] = x;
    this.position[p + 1] = y;
    this.position[p + 2] = z;
    this.color[p] = r;
    this.color[p + 1] = g;
    this.color[p + 2] = b;
    if (this.uv) {
      this.uv[i * 2] = u;
      this.uv[i * 2 + 1] = w;
    }
    if (x < this.minX) this.minX = x;
    if (y < this.minY) this.minY = y;
    if (z < this.minZ) this.minZ = z;
    if (x > this.maxX) this.maxX = x;
    if (y > this.maxY) this.maxY = y;
    if (z > this.maxZ) this.maxZ = z;
  }

  tri(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    r: number, g: number, b: number,
  ) {
    if (this.count + 3 > this.capacity) {
      this.full = true;
      return;
    }
    this.v(ax, ay, az, r, g, b, 0, 0);
    this.v(bx, by, bz, r, g, b, 1, 0);
    this.v(cx, cy, cz, r, g, b, 1, 1);
  }

  /** a,b = bottom edge; c,d = top edge (CCW). k0 / k1 = brightness at bottom / top. */
  quad(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    r: number, g: number, b: number,
    k0 = 1, k1 = 1, u1 = 1, v1 = 1,
  ) {
    if (this.count + 6 > this.capacity) {
      this.full = true;
      return;
    }
    const r0 = r * k0, g0 = g * k0, b0 = b * k0;
    const r1 = r * k1, g1 = g * k1, b1 = b * k1;
    this.v(ax, ay, az, r0, g0, b0, 0, 0);
    this.v(bx, by, bz, r0, g0, b0, u1, 0);
    this.v(cx, cy, cz, r1, g1, b1, u1, v1);
    this.v(ax, ay, az, r0, g0, b0, 0, 0);
    this.v(cx, cy, cz, r1, g1, b1, u1, v1);
    this.v(dx, dy, dz, r1, g1, b1, 0, v1);
  }

  /** Quad with explicit uv rectangle (for atlas lookups). */
  quadAtlas(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    r: number, g: number, b: number,
    u0: number, v0: number, u1: number, v1: number,
  ) {
    if (this.count + 6 > this.capacity) {
      this.full = true;
      return;
    }
    this.v(ax, ay, az, r, g, b, u0, v0);
    this.v(bx, by, bz, r, g, b, u1, v0);
    this.v(cx, cy, cz, r, g, b, u1, v1);
    this.v(ax, ay, az, r, g, b, u0, v0);
    this.v(cx, cy, cz, r, g, b, u1, v1);
    this.v(dx, dy, dz, r, g, b, u0, v1);
  }

  /** Vertical wall between two ground points. */
  wall(
    ax: number, az: number, bx: number, bz: number,
    y0: number, y1: number,
    r: number, g: number, b: number,
    nu = 1, nv = 1, k0 = 0.78, k1 = 1,
  ) {
    this.quad(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az, r, g, b, k0, k1, nu, nv);
  }

  /**
   * Yawed box. Walls go to this mesher, the roof to `roof` (or this).
   * `by` is the base height. Windows tile via uv repeat when this mesher has uvs.
   */
  box(
    cx: number, by: number, cz: number,
    w: number, h: number, d: number,
    yaw: number,
    r: number, g: number, b: number,
    roof?: Mesher | null,
    tile = 3.4,
    roofColor?: RGB,
  ) {
    if (this.count + 24 > this.capacity) {
      this.full = true;
      return;
    }
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const hw = w / 2;
    const hd = d / 2;
    // corners (x' = x c + z s ; z' = -x s + z c)
    const x0 = cx + -hw * c + -hd * s, z0 = cz + hw * s + -hd * c;
    const x1 = cx + hw * c + -hd * s, z1 = cz + -hw * s + -hd * c;
    const x2 = cx + hw * c + hd * s, z2 = cz + -hw * s + hd * c;
    const x3 = cx + -hw * c + hd * s, z3 = cz + hw * s + hd * c;
    const y1 = by + h;
    const nvv = Math.max(1, Math.round(h / tile));
    const nuw = Math.max(1, Math.round(w / tile));
    const nud = Math.max(1, Math.round(d / tile));
    this.wall(x0, z0, x1, z1, by, y1, r, g, b, nuw, nvv);
    this.wall(x1, z1, x2, z2, by, y1, r, g, b, nud, nvv);
    this.wall(x2, z2, x3, z3, by, y1, r, g, b, nuw, nvv);
    this.wall(x3, z3, x0, z0, by, y1, r, g, b, nud, nvv);
    const rm = roof ?? this;
    const rc = roofColor ?? [r * 0.9, g * 0.9, b * 0.9];
    rm.quad(x0, y1, z0, x1, y1, z1, x2, y1, z2, x3, y1, z3, rc[0], rc[1], rc[2]);
  }

  /** Vertical frustum (cone if r1 = 0). */
  cyl(
    cx: number, by: number, cz: number,
    r0: number, r1: number, h: number,
    seg: number,
    r: number, g: number, b: number,
    k0 = 0.8, k1 = 1,
  ) {
    const y1 = by + h;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const ax = cx + Math.cos(a0) * r0, az = cz + Math.sin(a0) * r0;
      const bx = cx + Math.cos(a1) * r0, bz = cz + Math.sin(a1) * r0;
      const dx = cx + Math.cos(a0) * r1, dz = cz + Math.sin(a0) * r1;
      const ex = cx + Math.cos(a1) * r1, ez = cz + Math.sin(a1) * r1;
      if (r1 <= 0.0001) {
        this.tri(ax, by, az, bx, by, bz, cx, y1, cz, r * k0, g * k0, b * k0);
      } else {
        this.quad(ax, by, az, bx, by, bz, ex, y1, ez, dx, y1, dz, r, g, b, k0, k1);
      }
      if (r1 > 0.0001) this.tri(dx, y1, dz, ex, y1, ez, cx, y1, cz, r * k1, g * k1, b * k1);
    }
  }

  /** Cylinder with its axis along X (wheels). Both caps. */
  cylX(
    cx: number, cy: number, cz: number,
    radius: number, len: number,
    seg: number,
    r: number, g: number, b: number,
  ) {
    const x0 = cx - len / 2;
    const x1 = cx + len / 2;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const y0a = cy + Math.cos(a0) * radius, z0a = cz + Math.sin(a0) * radius;
      const y0b = cy + Math.cos(a1) * radius, z0b = cz + Math.sin(a1) * radius;
      this.quad(x0, y0a, z0a, x0, y0b, z0b, x1, y0b, z0b, x1, y0a, z0a, r, g, b, 0.9, 1);
      this.tri(x1, cy, cz, x1, y0a, z0a, x1, y0b, z0b, r * 1.15, g * 1.15, b * 1.15);
      this.tri(x0, cy, cz, x0, y0b, z0b, x0, y0a, z0a, r * 0.9, g * 0.9, b * 0.9);
    }
  }

  /**
   * Prism extruded along X from a side profile of [z, y, halfWidth] points.
   * Used for car bodies: the profile gives the silhouette.
   */
  prism(pts: ReadonlyArray<readonly [number, number, number]>, xOffset: number, r: number, g: number, b: number) {
    const n = pts.length;
    const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const t of tris) {
      const a = pts[t[0]], bb = pts[t[1]], c = pts[t[2]];
      this.tri(xOffset + a[2], a[1], a[0], xOffset + bb[2], bb[1], bb[0], xOffset + c[2], c[1], c[0], r, g, b);
      this.tri(xOffset - a[2], a[1], a[0], xOffset - c[2], c[1], c[0], xOffset - bb[2], bb[1], bb[0], r, g, b);
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % n];
      this.quad(
        xOffset - p[2], p[1], p[0],
        xOffset + p[2], p[1], p[0],
        xOffset + q[2], q[1], q[0],
        xOffset - q[2], q[1], q[0],
        r, g, b, 0.92, 1,
      );
    }
  }

  /** Ellipsoid dome (upper half). */
  dome(
    cx: number, by: number, cz: number,
    rx: number, ry: number, rz: number,
    seg: number, rings: number,
    r: number, g: number, b: number,
  ) {
    for (let j = 0; j < rings; j++) {
      const t0 = (j / rings) * (Math.PI / 2);
      const t1 = ((j + 1) / rings) * (Math.PI / 2);
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const k0 = 0.82 + 0.18 * s0;
      const k1 = 0.82 + 0.18 * s1;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        const ax = cx + Math.cos(a0) * rx * c0, az = cz + Math.sin(a0) * rz * c0, ay = by + ry * s0;
        const bx = cx + Math.cos(a1) * rx * c0, bz = cz + Math.sin(a1) * rz * c0;
        const dx = cx + Math.cos(a0) * rx * c1, dz = cz + Math.sin(a0) * rz * c1, dy = by + ry * s1;
        const ex = cx + Math.cos(a1) * rx * c1, ez = cz + Math.sin(a1) * rz * c1;
        if (j === rings - 1) {
          this.tri(ax, ay, az, bx, ay, bz, cx, dy, cz, r * k1, g * k1, b * k1);
        } else {
          this.quad(ax, ay, az, bx, ay, bz, ex, dy, ez, dx, dy, dz, r, g, b, k0, k1);
        }
      }
    }
  }

  commit() {
    this.geometry.setDrawRange(0, this.count);
    this.posAttr.clearUpdateRanges();
    this.colAttr.clearUpdateRanges();
    if (this.count > 0) {
      this.posAttr.addUpdateRange(0, this.count * 3);
      this.colAttr.addUpdateRange(0, this.count * 3);
    }
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    if (this.uvAttr) {
      this.uvAttr.clearUpdateRanges();
      if (this.count > 0) this.uvAttr.addUpdateRange(0, this.count * 2);
      this.uvAttr.needsUpdate = true;
    }
    if (this.count > 0) {
      this.bounds.min.set(this.minX, this.minY, this.minZ);
      this.bounds.max.set(this.maxX, this.maxY, this.maxZ);
      this.bounds.getBoundingSphere(this.sphere);
    } else {
      this.bounds.makeEmpty();
      this.sphere.center.set(0, -9999, 0);
      this.sphere.radius = 0;
    }
  }

  /** Copy the used part into a standalone static geometry. */
  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.position.slice(0, this.count * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.color.slice(0, this.count * 3), 3));
    if (this.uv) g.setAttribute("uv", new THREE.BufferAttribute(this.uv.slice(0, this.count * 2), 2));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }

  dispose() {
    this.geometry.dispose();
  }
}
