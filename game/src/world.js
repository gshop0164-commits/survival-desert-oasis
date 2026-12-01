// The desert itself: the world state, and the one step that advances it. Everything the game
// is — day and night, hunger and thirst, gathering, building, scorpions and sandstorms — lives
// here, in plain data the renderer only paints.
import {
  BUILDINGS, CONSUME, DAY_LENGTH, DAYS_TO_WIN, FIELD, HEAT_WINDOW, NEEDS,
  NIGHT_END, NIGHT_START, PLAYER, RESOURCES, SCORPION, STORM,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_GATHER = 8;
export const EVENT_BUILD = 16;
export const EVENT_STORM = 32;

const OASIS = { x: 920, y: 300, rx: 150, ry: 78 };

/** Indonesian names for the inventory keys, for messages. */
const INV_NAME = { wood: 'kayu', stone: 'batu', fiber: 'serat', cactus: 'kaktus', dates: 'kurma', water: 'air' };

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Lay out the desert from the seed: the oasis, its palms, and scattered cacti, bushes and rocks. */
function scatterResources(random) {
  const list = [];
  const put = (kind, x, y) => list.push({ kind, x, y, amount: 1, regrow: 0 });
  // Date palms ring the oasis.
  for (let i = 0; i < 5; i += 1) {
    const angle = random.range(0, Math.PI * 2);
    put('palm', OASIS.x + Math.cos(angle) * random.range(165, 210), OASIS.y + Math.sin(angle) * random.range(95, 130));
  }
  const scatter = (kind, count, minX, maxX, minY, maxY) => {
    for (let i = 0; i < count; i += 1) {
      const x = random.range(minX, maxX);
      const y = random.range(minY, maxY);
      if (distance(x, y, OASIS.x, OASIS.y) < 190) continue;
      put(kind, x, y);
    }
  };
  scatter('cactus', 9, 60, 1220, 90, 660);
  scatter('bush', 10, 60, 1220, 90, 660);
  scatter('rock', 8, 60, 1220, 90, 660);
  // The pond itself is one gatherable spot at the water's edge.
  put('pond', OASIS.x - 40, OASIS.y + 30);
  return list;
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    player: {
      x: 420, y: 380, hp: 100, hunger: 100, thirst: 100,
      inv: { wood: 0, stone: 0, cactus: 0, dates: 0, water: 0, fiber: 0 },
      torches: 0, gatherTimer: 0, invuln: 0, facing: 1, moving: false,
    },
    resources: scatterResources(random),
    buildings: [],
    scorpions: [],
    storm: { active: false, t: 0, nextIn: random.range(STORM.minGap, STORM.maxGap) },
    scorpionTimer: 6,
    score: 0,
    gathered: 0,
    built: 0,
    daysSurvived: 0,
    over: false,
    won: false,
    cause: '',
    message: 'Selamat datang di gurun. Cari air di oasis!',
    messageTimer: 0,
  };

  function dayFraction() {
    return (state.time % DAY_LENGTH) / DAY_LENGTH;
  }

  function isNight() {
    const f = dayFraction();
    return f >= NIGHT_START && f < NIGHT_END;
  }

  function isHeat() {
    const f = dayFraction();
    return f >= HEAT_WINDOW.start && f < HEAT_WINDOW.end;
  }

  function inWater(x, y) {
    const dx = (x - OASIS.x) / OASIS.rx;
    const dy = (y - OASIS.y) / OASIS.ry;
    return dx * dx + dy * dy < 1;
  }

  /** Shade: under a tent, a palm, or standing in the oasis water. */
  function inShade(x, y) {
    for (const b of state.buildings) {
      if (b.kind === 'tent' && distance(x, y, b.x, b.y) < 90) return true;
    }
    for (const r of state.resources) {
      if (r.kind === 'palm' && r.amount > 0 && distance(x, y, r.x, r.y) < 70) return true;
    }
    return inWater(x, y);
  }

  function nearWell(x, y) {
    return state.buildings.some((b) => b.kind === 'well' && distance(x, y, b.x, b.y) < 110);
  }

  function say(text) {
    state.message = text;
    state.messageTimer = 4;
  }

  function nearestResource(kind) {
    const p = state.player;
    let best = null;
    let bestD = Infinity;
    for (const r of state.resources) {
      if (r.amount <= 0) continue;
      if (kind && r.kind !== kind) continue;
      const d = distance(p.x, p.y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best === null ? null : { resource: best, dist: bestD };
  }

  function gather() {
    const p = state.player;
    if (p.gatherTimer > 0) return 0;
    const found = nearestResource(null);
    if (found === null || found.dist > PLAYER.gatherRange + 14) return 0;
    const r = found.resource;
    const spec = RESOURCES[r.kind];
    r.amount = 0;
    r.regrow = spec.regrow;
    for (const [key, n] of Object.entries(spec.yield)) p.inv[key] += n;
    p.gatherTimer = PLAYER.gatherCooldown;
    state.gathered += 1;
    state.score += 5;
    const gained = Object.entries(spec.yield).map(([k, n]) => `+${n} ${INV_NAME[k] ?? k}`).join(', ');
    say(`${spec.label} dikumpulkan: ${gained}`);
    return EVENT_GATHER;
  }

  function canAfford(cost) {
    return Object.entries(cost).every(([k, n]) => state.player.inv[k] >= n);
  }

  function build(kind) {
    const p = state.player;
    const spec = BUILDINGS[kind];
    if (!spec) return 0;
    if (!canAfford(spec.cost)) {
      const need = Object.entries(spec.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
      say(`Butuh ${need} untuk ${spec.label}`);
      return 0;
    }
    for (const [k, n] of Object.entries(spec.cost)) p.inv[k] -= n;
    if (kind === 'torch') {
      p.torches += 1;
      say('Obor dinyalakan — kalajengking menjauh dari cahaya');
    } else {
      state.buildings.push({ kind, x: p.x + 34 * p.facing, y: p.y + 10 });
      say(`${spec.label} dibangun! ${spec.hint}`);
    }
    state.built += 1;
    state.score += 20;
    return EVENT_BUILD;
  }

  function consume(kind) {
    const p = state.player;
    const spec = CONSUME[kind];
    if (!spec || p.inv[kind] <= 0) return 0;
    p.inv[kind] -= 1;
    p.hunger = Math.min(100, p.hunger + spec.hunger);
    p.thirst = Math.min(100, p.thirst + spec.thirst);
    say(spec.label);
    return EVENT_GATHER;
  }

  function spawnScorpion() {
    const p = state.player;
    const angle = random.range(0, Math.PI * 2);
    const edge = 60;
    const x = Math.max(edge, Math.min(FIELD.width - edge, p.x + Math.cos(angle) * 420));
    const y = Math.max(edge, Math.min(FIELD.height - edge, p.y + Math.sin(angle) * 300));
    state.scorpions.push({ x, y, speed: SCORPION.speed, stingTimer: 0 });
  }

  function reset() {
    const fresh = createWorld(random);
    // Replace every field of the live state with the fresh one (in place, so the renderer's
    // reference to state stays valid).
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh.state);
  }

  /**
   * Advance the world one fixed step. `move` is {x, y} in -1..1, `actions` carries the keys
   * pressed this step: gather, build ('tent'|'well'|'torch'), eat ('dates'|'cactus'), drink.
   * Returns a bitmask of EVENT_* flags.
   */
  function step(dt, move, actions) {
    if (state.over || state.won) return 0;
    let events = 0;
    const p = state.player;
    state.time += dt;
    const dayNow = Math.floor(state.time / DAY_LENGTH) + 1;
    if (dayNow !== state.day) {
      state.day = dayNow;
      state.daysSurvived = dayNow - 1;
      state.score += 50;
      say(`Hari ${dayNow} — kamu bertahan semalam lagi!`);
      if (state.daysSurvived >= DAYS_TO_WIN) {
        state.won = true;
        return events | EVENT_WIN;
      }
    }

    // --- movement (mouse target overrides keys when set) ---
    let mx = move.x;
    let my = move.y;
    if (actions.target) {
      const dx = actions.target.x - p.x;
      const dy = actions.target.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) { mx = dx / d; my = dy / d; } else { mx = 0; my = 0; actions.target = null; }
    }
    const speed = inWater(p.x, p.y) ? PLAYER.wadeSpeed : PLAYER.speed;
    p.x = Math.max(20, Math.min(FIELD.width - 20, p.x + mx * speed * dt));
    p.y = Math.max(20, Math.min(FIELD.height - 20, p.y + my * speed * dt));
    p.moving = mx !== 0 || my !== 0;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;

    // --- needs: hunger and thirst drain; heat and storm make it worse ---
    const heat = isHeat();
    const stormOn = state.storm.active;
    let hungerRate = NEEDS.hungerDrain;
    let thirstRate = NEEDS.thirstDrain;
    if (heat && !inShade(p.x, p.y)) { hungerRate *= NEEDS.heatMultiplier; thirstRate *= NEEDS.heatMultiplier; }
    if (stormOn) thirstRate *= NEEDS.stormThirstMultiplier;
    p.hunger = Math.max(0, p.hunger - hungerRate * dt);
    p.thirst = Math.max(0, p.thirst - thirstRate * dt);
    if (p.hunger <= 0 || p.thirst <= 0) {
      p.hp -= NEEDS.starveDamage * dt;
      if (p.hunger <= 0 && p.thirst <= 0) say('Lapar DAN haus — cari makan dan minum!');
    }
    if (heat && !inShade(p.x, p.y)) {
      p.hp -= NEEDS.heatDamage * dt;
      if (state.messageTimer <= 0) say('Panas terik! Cari naungan tenda / palem / oasis.');
    }
    if (p.hunger > 70 && p.thirst > 70 && p.hp > 0 && p.hp < 100) {
      p.hp = Math.min(100, p.hp + NEEDS.regenRate * dt);
    }
    if (p.gatherTimer > 0) p.gatherTimer -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // --- resources grow back ---
    for (const r of state.resources) {
      if (r.amount <= 0) {
        r.regrow -= dt;
        if (r.regrow <= 0) r.amount = 1;
      }
    }

    // --- a well gives free water while you stand by it ---
    if (nearWell(p.x, p.y) && p.thirst < 100) {
      p.thirst = Math.min(100, p.thirst + 12 * dt);
    }

    // --- actions ---
    if (actions.gather) events |= gather();
    if (actions.build) events |= build(actions.build);
    if (actions.eat) events |= consume(actions.eat);
    if (actions.drink) events |= consume('water');

    // --- sandstorm: arrives, shoves you, then passes ---
    const storm = state.storm;
    if (!storm.active) {
      storm.nextIn -= dt;
      if (storm.nextIn <= 0) {
        storm.active = true;
        storm.t = STORM.duration;
        storm.dir = random.range(0, Math.PI * 2);
        say('BADAI PASIR! Berlindung di tenda!');
        events |= EVENT_STORM;
      }
    } else {
      storm.t -= dt;
      p.x = Math.max(20, Math.min(FIELD.width - 20, p.x + Math.cos(storm.dir) * STORM.push * dt));
      p.y = Math.max(20, Math.min(FIELD.height - 20, p.y + Math.sin(storm.dir) * STORM.push * dt));
      if (storm.t <= 0) {
        storm.active = false;
        storm.nextIn = random.range(STORM.minGap, STORM.maxGap);
        say('Badai reda. Periksa bekalmu.');
      }
    }

    // --- scorpions hunt at night; torchlight keeps them at bay ---
    if (isNight()) {
      state.scorpionTimer -= dt;
      if (state.scorpionTimer <= 0) {
        state.scorpionTimer = SCORPION.spawnInterval;
        if (state.scorpions.length < SCORPION.maxAlive) spawnScorpion();
      }
    }
    const torchRadius = p.torches > 0 ? 150 : 0;
    for (let i = state.scorpions.length - 1; i >= 0; i -= 1) {
      const s = state.scorpions[i];
      const d = distance(s.x, s.y, p.x, p.y);
      const flee = torchRadius > 0 && d < torchRadius;
      const dir = flee ? -1 : 1;
      const dx = (p.x - s.x) / (d || 1);
      const dy = (p.y - s.y) / (d || 1);
      s.x += dx * dir * s.speed * dt;
      s.y += dy * dir * s.speed * dt;
      if (s.stingTimer > 0) s.stingTimer -= dt;
      if (!flee && d < PLAYER.radius + SCORPION.radius && p.invuln <= 0 && s.stingTimer <= 0) {
        p.hp -= SCORPION.damage;
        p.invuln = PLAYER.invulnerable;
        s.stingTimer = 1.5;
        say('Aduh! Kalajengking menyengat! (-12 HP)');
        events |= EVENT_HIT;
      }
      if (!isNight() && d > 700) state.scorpions.splice(i, 1);
    }

    if (p.hp <= 0) {
      p.hp = 0;
      state.over = true;
      state.cause = p.thirst <= 0 ? 'mati kehausan di gurun' : p.hunger <= 0 ? 'mati kelaparan' : 'gurun menelanmu';
      return events | EVENT_OVER;
    }
    return events;
  }

  return {
    state, reset, step, dayFraction, isNight, isHeat, inWater, inShade, nearestResource,
    oasis: OASIS,
  };
}
