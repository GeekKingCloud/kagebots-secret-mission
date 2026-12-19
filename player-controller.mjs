import {approach, bodyBox, moveBody, wallContact} from './geometry.mjs';

export const BODY = Object.freeze({w:18, h:42});
export const FEEL = Object.freeze({
  run:240, groundAccel:4200, brake:4800, airAccel:2600,
  jump:430, doubleJump:390, jumpCut:175, riseGravity:1350, fallGravity:1900,
  apexGravity:900, apexBand:45, terminal:720, coyote:.10, buffer:.14,
  wallClimb:140, wallSlide:75, wallKick:280, wallJump:410, kickLock:.14, wallCoyote:.10,
  dashSpeed:760, dashTime:.20, dashCooldown:.50, dashIframes:.20,
});
export class PlayerController {
  constructor(spawn) {
    Object.assign(this, spawn, {vx:0, vy:0, on:false, wall:0, coyote:0, wallSide:0, wallCoyote:0,
      buffer:0, airJumps:1, dash:0, dashCD:0, dashInv:0, inv:0,
      kick:0, flip:0, hurt:0, hp:4, ammo:4, pose:'idle', events:[]});
  }
  get box() { return bodyBox(this, BODY); }
  update(i, level, dt) {
    this.events = [];
    // Fractional residue must not grant an extra tick of protection or grace.
    for (const key of ['coyote','wallCoyote','buffer','dashCD','dashInv','inv','kick','flip','hurt'])
      this[key] = this[key]-dt < 1e-9 ? 0 : this[key]-dt;
    if (this.on || this.hurt || this.kick || !this.wallCoyote) {
      this.wallCoyote = 0; this.wallSide = 0;
    }
    if (this.on) this.coyote = FEEL.coyote;
    if (i.jumpPressed) this.buffer = FEEL.buffer;
    const direction = Number(!!i.right)-Number(!!i.left);
    const wasWall = this.wall;
    this.wall = this.kick > 0 ? 0 : wallContact(this, BODY, level);
    if (this.wall) this.airJumps = 1;
    if (direction && !this.dash && !this.kick && !this.hurt) this.face = direction;

    // Ground dash cancels sword in combat; jump cancels dash, hurt cancels both.
    // A wall/air press is deliberately NOT buffered into a later ground dash.
    if (i.dashPressed && this.on && !this.dashCD && !this.hurt) {
      this.dash = FEEL.dashTime;
      this.dashCD = FEEL.dashCooldown;
      this.dashInv = FEEL.dashIframes;
      this.vy = 0;
      this.events.push('dash');
    }
    if (this.buffer && !this.hurt && (this.wall || this.wallCoyote || this.coyote || this.airJumps)) {
      this.jump();
    }
    if (!i.jump && this.vy < -FEEL.jumpCut) this.vy = -FEEL.jumpCut;

    if (this.dash > 0) {
      this.vx = this.face*FEEL.dashSpeed;
      this.vy = 0;
    } else if (!this.kick && !this.hurt) {
      this.vx = approach(this.vx, direction*FEEL.run,
        (this.on ? direction ? FEEL.groundAccel : FEEL.brake : FEEL.airAccel)*dt);
    }
    if (!this.dash) {
      // Neutral contact grips; climb still moves, steering away and hurt still release.
      if (this.wall && !this.hurt && (i.climb || direction !== -this.wall)) {
        this.vy = i.climb ? -FEEL.wallClimb : i.slide ? FEEL.wallSlide : 0;
      } else {
        const gravity = this.vy < 0 ? FEEL.riseGravity : FEEL.fallGravity;
        const apex = i.jump && Math.abs(this.vy) < FEEL.apexBand;
        this.vy = Math.min(FEEL.terminal, this.vy+(apex ? FEEL.apexGravity : gravity)*dt);
        if (this.wall) this.vy = Math.min(this.vy, FEEL.wallSlide);
      }
    }
    const burst = this.dash > 0;
    const dashDt = burst ? Math.min(this.dash, dt) : dt;
    const collision = moveBody(this, BODY, level, this.vx*dashDt, this.vy*dt);
    this.on = collision.hitY === 1;
    if (collision.hitY) this.vy = 0;
    if (collision.hitX) { this.vx = 0; this.dash = 0; this.dashInv = 0; }
    else this.dash = Math.max(0, this.dash-dt);
    if (this.dash < 1e-9) {
      // End the burst at running speed so the next direction can brake or turn.
      if (burst && !collision.hitX) this.vx = this.face*FEEL.run;
      this.dash = 0;
    }
    this.wall = this.on || this.kick ? 0 : wallContact(this, BODY, level);
    // Remember only real, usable airborne contact. Grace never grips or recharges
    // itself, and a deliberate kick cannot seed another jump during separation.
    if (this.on || this.hurt || this.kick) {
      this.wallCoyote = 0; this.wallSide = 0;
    } else if (this.wall) {
      this.wallCoyote = FEEL.wallCoyote; this.wallSide = this.wall;
    }
    if (this.wall && this.vx*this.wall > 0 && !this.hurt) {
      // Finish the last fraction of a pixel inside wallContact's approach margin.
      moveBody(this, BODY, level, this.wall*1.1, 0);
      this.vx = 0;
    }
    if (this.wall && !wasWall) this.events.push('wall-contact');
    if (this.on) {
      this.airJumps = 1; this.flip = 0;
      // A buffered press is fulfilled on the actual landing tick.
      if (this.buffer && !this.hurt) this.jump();
    }
    this.pose = this.hurt ? 'hurt' : this.dash ? 'dash' : this.kick ? 'wall-jump' :
      this.wall ? i.climb ? 'wall-climb' : 'wall-hold' : this.flip ? 'frontflip' :
      !this.on ? this.vy < 0 ? 'jump-rise' : 'fall' : Math.abs(this.vx)>8 ? 'run-low' : 'idle';
  }
  jump() {
    const wall = this.wall || (this.wallCoyote ? this.wallSide : 0);
    const double = !wall && !this.coyote && !this.on;
    if (wall) {
      this.vx = -wall*FEEL.wallKick; this.vy = -FEEL.wallJump;
      this.face = -wall; this.kick = FEEL.kickLock;
    } else {
      this.vy = -(double ? FEEL.doubleJump : FEEL.jump);
      if (double) { this.airJumps = 0; this.flip = .42; }
    }
    this.buffer = 0; this.coyote = 0; this.on = false; this.wall = 0;
    this.wallCoyote = 0; this.wallSide = 0;
    if (this.dash && !wall) this.vx = this.face*FEEL.run;
    this.dash = 0; this.dashInv = 0;
    this.events.push(double ? 'doublejump' : 'jump');
  }
}
