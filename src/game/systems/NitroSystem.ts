export class NitroSystem {
  /** 0..1 tank level */
  level = 1;
  /** cannot activate until the tank recovers to RESUME_AT */
  locked = false;
  active = false;
  private static RESUME_AT = 0.22;

  reset() {
    this.level = 1;
    this.locked = false;
    this.active = false;
  }

  /** @returns true on the frame the tank runs dry */
  update(dt: number, wantNitro: boolean, duration: number, drifting: boolean): boolean {
    let emptied = false;
    this.active = wantNitro && !this.locked && this.level > 0;
    if (this.active) {
      this.level -= dt / duration;
      if (this.level <= 0) {
        this.level = 0;
        this.locked = true;
        this.active = false;
        emptied = true;
      }
    } else {
      // slow passive recharge, faster while drifting
      this.level = Math.min(1, this.level + (drifting ? 0.07 : 0.014) * dt);
      if (this.locked && this.level >= NitroSystem.RESUME_AT) this.locked = false;
    }
    return emptied;
  }

  add(amount: number) {
    this.level = Math.min(1, this.level + amount);
    if (this.locked && this.level >= NitroSystem.RESUME_AT) this.locked = false;
  }
}
