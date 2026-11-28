const MIN_SLIP = 0.12;
const GRACE = 0.55;
const MIN_BANK = 60;

export interface DriftEnd {
  score: number;
}

export class DriftSystem {
  /** score of the drift in progress */
  current = 0;
  /** banked drift score for the whole run */
  total = 0;
  active = false;
  private idle = 0;

  reset() {
    this.current = 0;
    this.total = 0;
    this.active = false;
    this.idle = 0;
  }

  /** Called when a collision ruins the drift. */
  cancel() {
    this.current = 0;
    this.active = false;
    this.idle = 0;
  }

  /** @returns a DriftEnd when a drift finishes and is banked */
  update(dt: number, slip: number, speed: number, wantDrift: boolean): DriftEnd | null {
    const sliding = wantDrift && Math.abs(slip) > MIN_SLIP && speed > 12;
    this.active = sliding;
    if (sliding) {
      this.current += Math.abs(slip) * speed * dt * 10;
      this.idle = 0;
      return null;
    }
    if (this.current > 0) {
      this.idle += dt;
      if (this.idle > GRACE) {
        const score = Math.floor(this.current);
        this.current = 0;
        this.idle = 0;
        if (score >= MIN_BANK) {
          this.total += score;
          return { score };
        }
      }
    }
    return null;
  }
}
