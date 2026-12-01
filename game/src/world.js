// The valley itself: resources to gather, things to build, wolves that hunt
// at night, and the day-night clock that decides what is safe. One fixed
// step advances everything; nothing here touches the screen or the keyboard.
import { DAY_LENGTH, FIELD, PLAYER, RECIPES, VITALS, WOLF, WORLD } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_GATHERED = 4;
export const EVENT_CRAFTED = 8;
export const EVENT_WOLF_DOWN = 16;
export const EVENT_DAY = 32;
export const EVENT_ATE = 64;

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';

const YIELD = {
  [KIND_TREE]: { item: 'wood', amount: 1, stock: WORLD.treeWood, label: 'Wood' },
  [KIND_ROCK]: { item: 'stone', amount: 1, stock: WORLD.rockStone, label: 'Stone' },
  [KIND_BUSH]: { item: 'berry', amount: 1, stock: WORLD.bushBerries, label: 'Berries' },
  [KIND_GRASS]: { item: 'fiber', amount: 1, stock: WORLD.grassFiber, label: 'Fiber' },
};

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function scatter(random, count, margin) {
  const spots = [];
  for (let i = 0; i < count; i += 1) {
    spots.push({
      x: random.range(margin, FIELD.width - margin),
      y: random.range(110, FIELD.height - margin),
      sway: random.range(0, Math.PI * 2),
    });
  }
  return spots;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    const resources = [];
    for (const spot of scatter(random, WORLD.trees, 60)) {
      resources.push({ kind: KIND_TREE, ...spot, stock: WORLD.treeWood, maxStock: WORLD.treeWood, regrow: 0 });
    }
    for (const spot of scatter(random, WORLD.rocks, 60)) {
      resources.push({ kind: KIND_ROCK, ...spot, stock: WORLD.rockStone, maxStock: WORLD.rockStone, regrow: 0 });
    }
    for (const spot of scatter(random, WORLD.bushes, 60)) {
      resources.push({ kind: KIND_BUSH, ...spot, stock: WORLD.bushBerries, maxStock: WORLD.bushBerries, regrow: 0 });
    }
    for (const spot of scatter(random, WORLD.grass, 60)) {
      resources.push({ kind: KIND_GRASS, ...spot, stock: WORLD.grassFiber, maxStock: WORLD.grassFiber, regrow: 0 });
    }
    return {
      time: 0,
      day: 1,
      timeOfDay: 0.06,
      raining: false,
      rainTimer: random.range(20, 40),
      player: {
        x: FIELD.width / 2,
        y: FIELD.height / 2 + 60,
        facing: 1,
        health: VITALS.maxHealth,
        hunger: VITALS.maxHunger,
        hasTorch: false,
        torchLit: false,
        swing: 0,
        swingAngle: 0,
        hurtFlash: 0,
        gatherProgress: 0,
        gathering: null,
      },
      inventory: { wood: 0, stone: 0, berry: 2, fiber: 0, meat: 0 },
      resources,
      campfires: [],
      shelters: [],
      wolves: [],
      floaters: [],
      kills: 0,
      crafts: 0,
      gathered: 0,
      score: 0,
      message: '',
      messageTimer: 0,
      nightSpawned: false,
    };
  }

  function say(text) {
    state.message = text;
    state.messageTimer = 3.2;
  }

  function addFloater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, life: 1.1 });
  }

  function nearestResource() {
    let best = null;
    let bestDistance = Infinity;
    for (const resource of state.resources) {
      if (resource.stock <= 0) continue;
      const d = distance(state.player, resource);
      if (d < bestDistance) {
        bestDistance = d;
        best = resource;
      }
    }
    return best === null ? null : { resource: best, distance: bestDistance };
  }

  function nearestWolf() {
    let best = null;
    let bestDistance = Infinity;
    for (const wolf of state.wolves) {
      const d = distance(state.player, wolf);
      if (d < bestDistance) {
        bestDistance = d;
        best = wolf;
      }
    }
    return best === null ? null : { wolf: best, distance: bestDistance };
  }

  function nearFire() {
    for (const fire of state.campfires) {
      if (distance(state.player, fire) < 150) return true;
    }
    return false;
  }

  function nearShelter() {
    for (const shelter of state.shelters) {
      if (distance(state.player, shelter) < 130) return true;
    }
    return false;
  }

  function isNight() {
    return state.timeOfDay >= 0.55 || state.timeOfDay < 0.02;
  }

  function darkness() {
    // 0 in bright daylight, 1 at deep night; dawn and dusk sit between.
    const t = state.timeOfDay;
    if (t < 0.45) return 0;
    if (t < 0.55) return (t - 0.45) / 0.1;
    if (t < 0.95) return 1;
    return 1 - (t - 0.95) / 0.05;
  }

  function canAfford(recipe) {
    return Object.entries(recipe).every(([item, amount]) => {
      if (item === 'label' || item === 'key' || item === 'blurb') return true;
      return (state.inventory[item] ?? 0) >= amount;
    });
  }

  function tryCraft(kind) {
    const recipe = RECIPES[kind];
    if (!recipe || !canAfford(recipe)) {
      say(kind ? `Need ${recipe.wood} wood${recipe.stone ? ` + ${recipe.stone} stone` : ''}${recipe.fiber ? ` + ${recipe.fiber} fiber` : ''} for a ${recipe.label}.` : '');
      return 0;
    }
    for (const [item, amount] of Object.entries(recipe)) {
      if (item === 'label' || item === 'key' || item === 'blurb') continue;
      state.inventory[item] -= amount;
    }
    const player = state.player;
    if (kind === 'campfire') {
      state.campfires.push({ x: player.x + player.facing * 44, y: player.y + 26, flame: random.next() * 6 });
    } else if (kind === 'shelter') {
      state.shelters.push({ x: player.x + player.facing * 60, y: player.y + 30 });
    } else if (kind === 'torch') {
      player.hasTorch = true;
      player.torchLit = true;
    }
    state.crafts += 1;
    state.score += 10;
    addFloater(player.x, player.y - 30, `${recipe.label} built!`, '#ffd23e');
    say(`${recipe.label} built — ${recipe.blurb}.`);
    return EVENT_CRAFTED;
  }

  function eat() {
    const player = state.player;
    if (state.inventory.meat > 0) {
      state.inventory.meat -= 1;
      player.hunger = Math.min(VITALS.maxHunger, player.hunger + VITALS.meatHunger);
      player.health = Math.min(VITALS.maxHealth, player.health + VITALS.meatHealth);
      addFloater(player.x, player.y - 30, '+32 food', '#8fd14f');
      say('Ate cooked meat. Warm and filling.');
      return EVENT_ATE;
    }
    if (state.inventory.berry > 0) {
      state.inventory.berry -= 1;
      player.hunger = Math.min(VITALS.maxHunger, player.hunger + VITALS.berryHunger);
      player.health = Math.min(VITALS.maxHealth, player.health + VITALS.berryHealth);
      addFloater(player.x, player.y - 30, '+18 food', '#8fd14f');
      return EVENT_ATE;
    }
    say('Nothing to eat — gather berries or hunt a wolf.');
    return 0;
  }

  function gather(dt) {
    const player = state.player;
    const found = nearestResource();
    if (!found || found.distance > PLAYER.gatherRange) {
      player.gathering = null;
      player.gatherProgress = 0;
      return 0;
    }
    const resource = found.resource;
    player.gathering = resource;
    player.gatherProgress += dt;
    if (player.gatherProgress < PLAYER.gatherTime) return 0;
    player.gatherProgress = 0;
    player.gathering = null;
    const crop = YIELD[resource.kind];
    resource.stock -= 1;
    if (resource.stock <= 0) resource.regrow = WORLD.regrowSeconds;
    state.inventory[crop.item] += crop.amount;
    state.gathered += 1;
    state.score += 1;
    addFloater(resource.x, resource.y - 26, `+1 ${crop.label}`, '#f2ead8');
    return EVENT_GATHERED;
  }

  function attack() {
    const player = state.player;
    if (player.swing > 0) return 0;
    player.swing = PLAYER.attackCooldown;
    player.swingAngle = Math.atan2(0, player.facing);
    const found = nearestWolf();
    if (!found || found.distance > PLAYER.attackRange + WOLF.radius) return 0;
    const wolf = found.wolf;
    wolf.health -= 1;
    wolf.flash = 0.25;
    const push = 26;
    const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    wolf.x += Math.cos(angle) * push;
    wolf.y += Math.sin(angle) * push;
    if (wolf.health <= 0) {
      state.wolves = state.wolves.filter((other) => other !== wolf);
      state.kills += 1;
      state.score += 15;
      state.inventory.meat += 2;
      addFloater(wolf.x, wolf.y - 20, 'Wolf down! +2 meat', '#ffd23e');
      say('Wolf down — +2 meat. Eat it when hunger bites (F).');
      return EVENT_WOLF_DOWN;
    }
    return 0;
  }

  function spawnWolves(count) {
    for (let i = 0; i < count; i += 1) {
      const edge = random.pick(['left', 'right', 'top']);
      const wolf = {
        x: edge === 'left' ? 30 : edge === 'right' ? FIELD.width - 30 : random.range(80, FIELD.width - 80),
        y: edge === 'top' ? 120 : random.range(140, FIELD.height - 60),
        health: WOLF.health,
        biteTimer: 0,
        flash: 0,
        phase: random.range(0, Math.PI * 2),
      };
      state.wolves.push(wolf);
    }
  }

  function stepWolves(dt) {
    const player = state.player;
    for (const wolf of state.wolves) {
      wolf.flash = Math.max(0, wolf.flash - dt);
      wolf.biteTimer = Math.max(0, wolf.biteTimer - dt);
      const d = distance(player, wolf);
      let fleeing = false;
      for (const fire of state.campfires) {
        if (distance(wolf, fire) < WOLF.fearRadius) fleeing = true;
      }
      if (player.torchLit && d < 110) fleeing = true;
      const speed = (isNight() ? WOLF.nightSpeed : WOLF.speed) * (fleeing ? 1.25 : 1);
      const angle = Math.atan2(player.y - wolf.y, player.x - wolf.x) + (fleeing ? Math.PI : 0);
      wolf.x += Math.cos(angle) * speed * dt;
      wolf.y += Math.sin(angle) * speed * dt;
      wolf.x = Math.max(20, Math.min(FIELD.width - 20, wolf.x));
      wolf.y = Math.max(100, Math.min(FIELD.height - 20, wolf.y));
      if (!fleeing && d < PLAYER.radius + WOLF.radius + 4 && wolf.biteTimer <= 0) {
        wolf.biteTimer = WOLF.biteCooldown;
        player.health -= VITALS.wolfBite;
        player.hurtFlash = 0.5;
        addFloater(player.x, player.y - 30, `-${VITALS.wolfBite} HP`, '#ff5a4e');
        say('A wolf bit you! Get to the campfire or fight back (Space).');
        state.lastHit = true;
      }
    }
    // Wolves that fled far off the field edge melt back into the dark.
    state.wolves = state.wolves.filter((wolf) => wolf.x > 8 && wolf.x < FIELD.width - 8);
  }

  function step(dt, moveX, moveY, action) {
    let events = 0;
    const player = state.player;
    state.time += dt;
    state.timeOfDay = (state.timeOfDay + dt / DAY_LENGTH) % 1;
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    player.swing = Math.max(0, player.swing - dt);

    // Weather: rain comes and goes in slow waves.
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.raining = !state.raining;
      state.rainTimer = state.raining ? random.range(12, 22) : random.range(25, 45);
      if (state.raining) say('Rain rolls in — hunger drains faster. Stay near fire.');
    }

    // A new day dawns.
    if (state.timeOfDay < dt / DAY_LENGTH) {
      state.day += 1;
      state.score += 25;
      state.nightSpawned = false;
      say(`Day ${state.day} dawns — you survived the night! (+25)`);
      events |= EVENT_DAY;
    }

    // Night falls: wolves come out of the treeline.
    if (isNight() && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnWolves(WOLF.spawnAtNight + Math.min(2, state.day - 1));
      say('Night falls — wolves are hunting. Light a fire!');
    }
    if (!isNight()) state.nightSpawned = false;

    // Movement.
    const length = Math.hypot(moveX, moveY);
    if (length > 0) {
      player.x += (moveX / length) * PLAYER.speed * dt;
      player.y += (moveY / length) * PLAYER.speed * dt;
      if (Math.abs(moveX) > 0.1) player.facing = moveX > 0 ? 1 : -1;
    }
    player.x = Math.max(24, Math.min(FIELD.width - 24, player.x));
    player.y = Math.max(104, Math.min(FIELD.height - 24, player.y));

    // Actions.
    if (action === 'gather') events |= gather(dt);
    else {
      player.gathering = null;
      player.gatherProgress = 0;
    }
    if (action === 'attack') events |= attack();
    if (action === 'eat') events |= eat();
    if (action === 'craft-fire') events |= tryCraft('campfire');
    if (action === 'craft-torch') events |= tryCraft('torch');
    if (action === 'craft-shelter') events |= tryCraft('shelter');

    // Hunger, starvation and mending.
    player.hunger = Math.max(0, player.hunger - (state.raining ? VITALS.hungerPerSecondRain : VITALS.hungerPerSecond) * dt);
    if (player.hunger <= 0) {
      player.health -= VITALS.starveDamagePerSecond * dt;
    } else if (nearFire()) {
      player.health = Math.min(VITALS.maxHealth, player.health + VITALS.fireHealPerSecond * dt);
    } else if (nearShelter()) {
      player.health = Math.min(VITALS.maxHealth, player.health + VITALS.shelterHealPerSecond * dt);
    }

    // Regrowing resources.
    for (const resource of state.resources) {
      if (resource.stock <= 0) {
        resource.regrow -= dt;
        if (resource.regrow <= 0) resource.stock = resource.maxStock;
      }
    }

    stepWolves(dt);
    if (state.lastHit) {
      state.lastHit = false;
      events |= EVENT_HIT;
    }

    for (const floater of state.floaters) {
      floater.life -= dt;
      floater.y -= 22 * dt;
    }
    state.floaters = state.floaters.filter((floater) => floater.life > 0);

    if (player.health <= 0) {
      player.health = 0;
      events |= EVENT_OVER;
    }
    return events;
  }

  return {
    state,
    step,
    reset() {
      const fresh = freshState();
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, fresh);
    },
    isNight,
    darkness,
    nearestResource,
    nearestWolf,
    nearFire,
    nearShelter,
    canAfford,
  };
}
