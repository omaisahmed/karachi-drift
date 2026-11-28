export type ParticleKind = "smoke" | "flame" | "spark" | "gold" | "dust";

export interface Particle {
  alive: boolean;
  kind: ParticleKind;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number;
  maxLife: number;
  size0: number;
  size1: number;
  r: number; g: number; b: number;
  gravity: number;
  drag: number;
}

/** Fixed-size CPU particle pool. Rendered by <Effects/> with two instanced meshes. */
export class ParticlePool {
  readonly list: Particle[] = [];
  private cursor = 0;
  /** 0..1 – lower quality spawns fewer particles */
  density = 1;

  constructor(readonly capacity: number) {
    for (let i = 0; i < capacity; i++) {
      this.list.push({
        alive: false, kind: "smoke", x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1, size0: 1, size1: 1, r: 1, g: 1, b: 1, gravity: 0, drag: 0,
      });
    }
  }

  spawn(
    kind: ParticleKind,
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, size0: number, size1: number,
    r: number, g: number, b: number,
    gravity = 0, drag = 0,
  ) {
    // find a free slot starting from the cursor; overwrite the oldest otherwise
    for (let i = 0; i < this.capacity; i++) {
      const idx = (this.cursor + i) % this.capacity;
      const p = this.list[idx];
      if (!p.alive) {
        this.cursor = (idx + 1) % this.capacity;
        this.fill(p, kind, x, y, z, vx, vy, vz, life, size0, size1, r, g, b, gravity, drag);
        return;
      }
    }
    const p = this.list[this.cursor];
    this.cursor = (this.cursor + 1) % this.capacity;
    this.fill(p, kind, x, y, z, vx, vy, vz, life, size0, size1, r, g, b, gravity, drag);
  }

  private fill(
    p: Particle, kind: ParticleKind,
    x: number, y: number, z: number, vx: number, vy: number, vz: number,
    life: number, size0: number, size1: number, r: number, g: number, b: number,
    gravity: number, drag: number,
  ) {
    p.alive = true;
    p.kind = kind;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.maxLife = life;
    p.size0 = size0; p.size1 = size1;
    p.r = r; p.g = g; p.b = b;
    p.gravity = gravity; p.drag = drag;
  }

  update(dt: number) {
    for (const p of this.list) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.gravity * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02 && p.kind === "spark") {
        p.y = 0.02;
        p.vy = Math.abs(p.vy) * 0.3;
      }
    }
  }

  clear() {
    for (const p of this.list) p.alive = false;
  }
}
