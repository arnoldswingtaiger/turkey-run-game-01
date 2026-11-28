// The simulation: a turkey that runs on its own, a farmer closing in from
// behind, and a farm full of ovens, knives, fences and mud to get past.
// The world scrolls left at the current speed; the turkey stays at a fixed
// screen x and only jumps or slides. Distance is measured in metres; at
// 1000 m the turkey reaches the forest and escapes.

import {
  ESCAPE_DISTANCE,
  FARMER_CATCH_GAP,
  FARMER_CORN_PUSH,
  FARMER_HIT_GAIN,
  FARMER_MAX_GAP,
  FARMER_START_GAP,
  FIELD,
  LIVES,
  OBSTACLES,
  PICKUP,
  PX_PER_METRE,
  SPAWN,
  SPEED,
  TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_MUD = 32;

export const KIND_OVEN = 'oven';
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE = 'knife';
export const KIND_MUD = 'mud';

const SPAWN_TABLE = Object.entries(OBSTACLES).flatMap(([kind, def]) =>
  Array.from({ length: def.weight }, () => kind),
);

/** The turkey's vertical box, shorter while sliding. */
function turkeyBox(state) {
  const height = state.sliding ? TURKEY.slideHeight : TURKEY.height;
  return {
    x: TURKEY.x,
    y: FIELD.groundY - state.turkeyY - height,
    width: TURKEY.width,
    height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    level: 1,
    speed: SPEED.start,
    turkeyY: 0,
    turkeyVy: 0,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    invulnerable: 0,
    farmerGap: FARMER_START_GAP,
    inMud: false,
    over: false,
    overReason: null,
    obstacles: [],
    pickups: [],
    particles: [],
    scroll: 0,
    runPhase: 0,
  };

  let obstacleTimer = 1.1;
  let cornTimer = 2.2;
  let stepCount = 0;

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = SPEED.start;
    state.turkeyY = 0;
    state.turkeyVy = 0;
    state.onGround = true;
    state.sliding = false;
    state.slideTimer = 0;
    state.invulnerable = 0;
    state.farmerGap = FARMER_START_GAP;
    state.inMud = false;
    state.over = false;
    state.overReason = null;
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.scroll = 0;
    state.runPhase = 0;
    obstacleTimer = 1.1;
    cornTimer = 2.2;
    stepCount = 0;
  }

  function burst(x, y, colour, count, spread) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-spread, spread),
        vy: random.range(-spread * 1.4, -spread * 0.2),
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        size: random.range(3, 7),
        colour,
      });
    }
  }

  function spawnObstacle() {
    const kind = random.pick(SPAWN_TABLE);
    const def = OBSTACLES[kind];
    const obstacle = {
      kind,
      x: FIELD.width + 60,
      width: def.width,
      height: def.height,
      passed: false,
      scored: false,
      // Knives sway on their rope as they travel.
      sway: random.range(0, Math.PI * 2),
      swaySpeed: random.range(2.2, 3.4),
    };
    if (kind === KIND_KNIFE) {
      // The blade hangs from the top; its lowest swing dips to head height
      // when the turkey stands, and clears a sliding turkey.
      obstacle.y = FIELD.groundY - 60 - def.height;
    } else if (kind === KIND_MUD) {
      obstacle.y = FIELD.groundY - def.height;
    } else {
      obstacle.y = FIELD.groundY - def.height;
    }
    state.obstacles.push(obstacle);
  }

  function spawnCornArc() {
    const kind = random.next() < SPAWN.featherChance ? 'feather' : 'corn';
    const baseX = FIELD.width + 60;
    if (kind === 'feather') {
      state.pickups.push({
        kind,
        x: baseX,
        y: FIELD.groundY - 190,
        size: PICKUP.feather.size,
        taken: false,
        bob: random.range(0, Math.PI * 2),
      });
      return;
    }
    // Three cobs in a little arc, high enough to be worth a jump.
    const high = random.next() < 0.5;
    for (let i = 0; i < 3; i += 1) {
      state.pickups.push({
        kind,
        x: baseX + i * 56,
        y: high ? FIELD.groundY - 200 + Math.abs(i - 1) * 34 : FIELD.groundY - 46,
        size: PICKUP.corn.size,
        taken: false,
        bob: random.range(0, Math.PI * 2),
      });
    }
  }

  function currentSpeed() {
    return Math.min(SPEED.max, SPEED.start + state.distance * SPEED.perMetre);
  }

  /** Advance the world one fixed step. `actions` is a bitmask (1 jump, 2 slide). */
  function step(dt, actions, attract) {
    stepCount += 1;
    state.time += dt;
    let events = EVENT_NONE;

    const speed = attract ? 200 : currentSpeed();
    state.speed = speed;
    state.level = Math.min(6, Math.floor(state.distance / 200) + 1);
    state.runPhase += dt * (speed / 60);

    // --- the turkey -------------------------------------------------------
    if (!attract) {
      if (actions & 1 && state.onGround && !state.sliding) {
        state.turkeyVy = TURKEY.jumpVelocity;
        state.onGround = false;
      }
      if (actions & 2 && state.onGround) {
        state.sliding = true;
        state.slideTimer = TURKEY.slideTime;
      }
      if (state.sliding) {
        state.slideTimer -= dt;
        if (state.slideTimer <= 0) state.sliding = false;
      }
      if (!state.onGround) {
        state.turkeyVy -= TURKEY.gravity * dt;
        state.turkeyY += state.turkeyVy * dt;
        if (state.turkeyY <= 0) {
          state.turkeyY = 0;
          state.turkeyVy = 0;
          state.onGround = true;
          burst(TURKEY.x + 20, FIELD.groundY, '#c9a86a', 5, 60);
        }
      }
      if (state.invulnerable > 0) state.invulnerable -= dt;
    }

    // --- scrolling, distance and score ------------------------------------
    const mudSlow = state.inMud && !attract ? SPEED.mud : 1;
    const travelled = speed * mudSlow * dt;
    state.scroll += travelled;
    if (!attract) {
      state.distance += travelled / PX_PER_METRE;
      state.score += travelled / PX_PER_METRE * 0.5;
    }

    // --- the farmer ---------------------------------------------------------
    if (!attract) {
      if (state.inMud) state.farmerGap -= 90 * dt;
      if (state.farmerGap <= FARMER_CATCH_GAP) {
        state.over = true;
        state.overReason = 'caught';
        return EVENT_OVER;
      }
    }

    // --- spawning -----------------------------------------------------------
    if (!attract) {
      obstacleTimer -= dt;
      if (obstacleTimer <= 0) {
        spawnObstacle();
        const t = Math.min(1, state.distance / ESCAPE_DISTANCE);
        obstacleTimer = SPAWN.intervalStart + (SPAWN.intervalEnd - SPAWN.intervalStart) * t;
        obstacleTimer *= random.range(0.85, 1.2);
      }
      cornTimer -= dt;
      if (cornTimer <= 0) {
        spawnCornArc();
        cornTimer = SPAWN.cornInterval * random.range(0.8, 1.3);
      }
    }

    // --- obstacles ----------------------------------------------------------
    const box = turkeyBox(state);
    state.inMud = false;
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = state.obstacles[i];
      obstacle.x -= travelled;
      obstacle.sway += obstacle.swaySpeed * dt;
      if (obstacle.kind === KIND_KNIFE) {
        // The blade swings on its rope: up to 26 px either way.
        obstacle.drawY = obstacle.y + Math.sin(obstacle.sway) * 26;
      }
      if (obstacle.x + obstacle.width < -40) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (attract) continue;
      const obstacleBox = {
        x: obstacle.x + 6,
        y: obstacle.kind === KIND_KNIFE ? obstacle.drawY : obstacle.y,
        width: obstacle.width - 12,
        height: obstacle.height,
      };
      if (obstacle.kind === KIND_MUD) {
        if (boxesOverlap(box, { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height })) {
          state.inMud = true;
          events |= EVENT_MUD;
        }
        continue;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        if (!obstacle.scored) {
          obstacle.scored = true;
          state.score += OBSTACLES[obstacle.kind].clearPoints;
        }
      }
      if (state.invulnerable <= 0 && boxesOverlap(box, obstacleBox)) {
        state.lives -= 1;
        state.invulnerable = TURKEY.invulnerable;
        state.farmerGap = Math.max(FARMER_CATCH_GAP + 4, state.farmerGap - FARMER_HIT_GAIN);
        state.sliding = false;
        burst(TURKEY.x + 40, box.y + 20, '#e8a33c', 14, 160);
        burst(TURKEY.x + 40, box.y + 20, '#ffffff', 8, 120);
        events |= EVENT_HIT;
        // A hit knocks the obstacle aside so it cannot hit twice.
        state.obstacles.splice(i, 1);
        if (state.lives <= 0) {
          state.over = true;
          state.overReason = 'caught';
          return events | EVENT_OVER;
        }
      }
    }

    // --- pickups ------------------------------------------------------------
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pickup = state.pickups[i];
      pickup.x -= travelled;
      pickup.bob += dt * 4;
      if (pickup.x < -60) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (attract) continue;
      const pickupBox = {
        x: pickup.x - pickup.size / 2,
        y: pickup.y - pickup.size / 2 + Math.sin(pickup.bob) * 4,
        width: pickup.size,
        height: pickup.size,
      };
      if (!pickup.taken && boxesOverlap(box, pickupBox)) {
        pickup.taken = true;
        state.pickups.splice(i, 1);
        if (pickup.kind === 'feather') {
          state.score += PICKUP.feather.points;
          state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap + 40);
          burst(pickup.x, pickup.y, '#ffd94d', 12, 140);
          events |= EVENT_FEATHER;
        } else {
          state.score += PICKUP.corn.points;
          state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap + FARMER_CORN_PUSH);
          burst(pickup.x, pickup.y, '#f2c94c', 8, 100);
          events |= EVENT_PICKUP;
        }
      }
    }

    // --- particles ----------------------------------------------------------
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // --- escape ---------------------------------------------------------------
    if (!attract && state.distance >= ESCAPE_DISTANCE) {
      state.over = true;
      state.overReason = 'escaped';
      state.score += 200;
      return events | EVENT_OVER | EVENT_ESCAPED;
    }

    return events;
  }

  reset();
  return { state, step, reset };
}

/** The farmer's screen x, from the gap behind the turkey. */
export function farmerX(state) {
  return TURKEY.x - state.farmerGap;
}
