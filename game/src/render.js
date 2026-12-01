// Everything the player sees: the valley, its creatures and buildings, the
// day-night light, the rain, and the HUD — health, hunger, inventory, the
// crafting list and the threat warning. One canvas, no images, no fonts
// loaded from anywhere: every shape is drawn.
import { FIELD, PALETTE, RECIPES, VITALS } from './config.js';
import { KIND_BUSH, KIND_GRASS, KIND_ROCK, KIND_TREE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INVENTORY_SLOTS = [
  { item: 'wood', label: 'Wood', shape: 'rect', colour: '#a9743f' },
  { item: 'stone', label: 'Stone', shape: 'diamond', colour: '#9a9aa2' },
  { item: 'berry', label: 'Berries', shape: 'circle', colour: '#c0392b' },
  { item: 'fiber', label: 'Fiber', shape: 'triangle', colour: '#c9b458' },
  { item: 'meat', label: 'Meat', shape: 'circle', colour: '#d97b6c' },
];

/** A small drawn icon for an inventory slot: shapes, never emoji, so the HUD
 * reads the same in every browser and font set. */
function drawSlotIcon(ctx, slot, x, y) {
  ctx.fillStyle = slot.colour;
  if (slot.shape === 'rect') ctx.fillRect(x, y - 4, 14, 10);
  else if (slot.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(x + 7, y - 7);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x + 7, y + 7);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  } else if (slot.shape === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(x + 7, y - 7);
    ctx.lineTo(x + 14, y + 6);
    ctx.lineTo(x, y + 6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x + 7, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawBar(ctx, x, y, width, height, fraction, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, width, height, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, fraction)) * (width - 4);
  if (inner > 0) {
    roundRect(ctx, x + 2, y + 2, inner, height - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + height / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + width - 8, y + height / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let rainDrops = [];
  for (let i = 0; i < 90; i += 1) {
    rainDrops.push({ x: Math.random() * FIELD.width, y: Math.random() * FIELD.height, speed: 520 + Math.random() * 180 });
  }

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawGround(state, time) {
    // Rolling grass with dry patches and a dirt clearing at the camp.
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(0, 96, FIELD.width, FIELD.height - 96);
    ctx.fillStyle = PALETTE.grassLight;
    for (let i = 0; i < 46; i += 1) {
      const x = ((i * 173) % FIELD.width) + 20;
      const y = 120 + ((i * 97) % 560);
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(x, y, 46 + (i % 5) * 9, 18 + (i % 3) * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Dirt clearing where the player started the camp.
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath();
    ctx.ellipse(FIELD.width / 2, FIELD.height / 2 + 60, 150, 84, 0, 0, Math.PI * 2);
    ctx.fill();
    // A winding path across the valley.
    ctx.strokeStyle = 'rgba(107, 82, 51, 0.7)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.bezierCurveTo(320, 160, 560, 300, 860, 240);
    ctx.bezierCurveTo(1060, 200, 1180, 330, 1280, 300);
    ctx.stroke();
  }

  function drawResource(resource, time) {
    const sway = Math.sin(time * 1.4 + resource.sway) * 2;
    if (resource.kind === KIND_TREE) {
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(resource.x - 5, resource.y - 8, 10, 34);
      const leaf = resource.stock > 0 ? PALETTE.treeLeaf : PALETTE.treeLeafDark;
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(resource.x + sway, resource.y - 26, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(resource.x - 18 + sway, resource.y - 10, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(resource.x + 18 + sway, resource.y - 10, 20, 0, Math.PI * 2);
      ctx.fill();
      if (resource.stock <= 0) {
        ctx.strokeStyle = '#d8cfae';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(resource.x - 8, resource.y - 34);
        ctx.lineTo(resource.x + 8, resource.y - 52);
        ctx.stroke();
      }
    } else if (resource.kind === KIND_ROCK) {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.ellipse(resource.x, resource.y + 6, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = resource.stock > 0 ? PALETTE.rock : '#7a7a82';
      ctx.beginPath();
      ctx.ellipse(resource.x - 4, resource.y, 22, 16, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(resource.x - 10, resource.y - 6, 8, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (resource.kind === KIND_BUSH) {
      ctx.fillStyle = '#2c5a26';
      ctx.beginPath();
      ctx.arc(resource.x - 12, resource.y, 16, 0, Math.PI * 2);
      ctx.arc(resource.x + 12, resource.y, 16, 0, Math.PI * 2);
      ctx.arc(resource.x, resource.y - 10, 18, 0, Math.PI * 2);
      ctx.fill();
      if (resource.stock > 0) {
        ctx.fillStyle = PALETTE.berry;
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(resource.x - 14 + i * 7, resource.y - 12 + (i % 2) * 8, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (resource.kind === KIND_GRASS) {
      ctx.strokeStyle = resource.stock > 0 ? PALETTE.fiber : '#8a7a42';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(resource.x + i * 6, resource.y + 8);
        ctx.quadraticCurveTo(resource.x + i * 6 + sway, resource.y - 8, resource.x + i * 8 + sway * 2, resource.y - 18);
        ctx.stroke();
      }
    }
  }

  function drawCampfire(fire, time) {
    ctx.fillStyle = '#4a4a52';
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fire.x + Math.cos(angle) * 12, fire.y + Math.sin(angle) * 6, 10, 6, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    const flicker = 1 + Math.sin(time * 9 + fire.flame) * 0.12 + Math.sin(time * 23 + fire.flame) * 0.06;
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 34 * flicker);
    ctx.quadraticCurveTo(fire.x + 16, fire.y - 6, fire.x, fire.y + 4);
    ctx.quadraticCurveTo(fire.x - 16, fire.y - 6, fire.x, fire.y - 34 * flicker);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 24 * flicker);
    ctx.quadraticCurveTo(fire.x + 10, fire.y - 4, fire.x, fire.y + 4);
    ctx.quadraticCurveTo(fire.x - 10, fire.y - 4, fire.x, fire.y - 24 * flicker);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y - 4, 6 * flicker, 0, Math.PI * 2);
    ctx.fill();
    // Warm glow.
    const glow = ctx.createRadialGradient(fire.x, fire.y - 8, 8, fire.x, fire.y - 8, 130);
    glow.addColorStop(0, 'rgba(255, 150, 50, 0.30)');
    glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y - 8, 130, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShelter(shelter) {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(shelter.x - 52, shelter.y + 12);
    ctx.lineTo(shelter.x, shelter.y - 46);
    ctx.lineTo(shelter.x + 52, shelter.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4426';
    ctx.beginPath();
    ctx.moveTo(shelter.x - 18, shelter.y + 12);
    ctx.lineTo(shelter.x, shelter.y - 30);
    ctx.lineTo(shelter.x + 18, shelter.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d2c17';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(shelter.x - 52, shelter.y + 12);
    ctx.lineTo(shelter.x + 52, shelter.y + 12);
    ctx.stroke();
  }

  function drawWolf(wolf, time) {
    const bob = Math.sin(time * 8 + wolf.phase) * 2;
    const body = wolf.flash > 0 ? '#e8e8e8' : PALETTE.wolf;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + bob, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const facing = wolf.x < FIELD.width / 2 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(wolf.x + facing * 22, wolf.y - 8 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + facing * 16, wolf.y - 16 + bob);
    ctx.lineTo(wolf.x + facing * 20, wolf.y - 26 + bob);
    ctx.lineTo(wolf.x + facing * 24, wolf.y - 15 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x - facing * 20, wolf.y - 2 + bob);
    ctx.lineTo(wolf.x - facing * 34, wolf.y - 10 + bob);
    ctx.lineTo(wolf.x - facing * 32, wolf.y + 2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(wolf.x + facing * 25, wolf.y - 9 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Health pips above a wounded wolf.
    if (wolf.health < 3) {
      ctx.fillStyle = PALETTE.danger;
      for (let i = 0; i < wolf.health; i += 1) ctx.fillRect(wolf.x - 14 + i * 10, wolf.y - 34 + bob, 8, 4);
    }
  }

  function drawPlayer(state, time) {
    const player = state.player;
    const walk = Math.sin(time * 10) * 3;
    const flash = player.hurtFlash > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (flash) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak body.
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(player.x - 13, player.y + 16);
    ctx.quadraticCurveTo(player.x - 15, player.y - 6, player.x, player.y - 10);
    ctx.quadraticCurveTo(player.x + 15, player.y - 6, player.x + 13, player.y + 16);
    ctx.closePath();
    ctx.fill();
    // Belt and satchel.
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(player.x - 13, player.y + 2, 26, 4);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(player.x + 6, player.y + 4, 8, 8);
    // Head and hood.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerHood;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 18, 11, Math.PI, 0);
    ctx.quadraticCurveTo(player.x + 11, player.y - 8, player.x + 4, player.y - 12);
    ctx.quadraticCurveTo(player.x, player.y - 16, player.x - 4, player.y - 12);
    ctx.quadraticCurveTo(player.x - 11, player.y - 8, player.x - 11, player.y - 18);
    ctx.fill();
    // Axe in hand, swinging when attacking.
    const swingAngle = player.swing > 0 ? -1.2 + (1 - player.swing / 0.45) * 2.2 : 0.5;
    ctx.save();
    ctx.translate(player.x + player.facing * 12, player.y - 2);
    ctx.rotate(player.facing * swingAngle);
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(player.facing * 4, -20);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(player.facing * 4, -26);
    ctx.lineTo(player.facing * 16, -18);
    ctx.lineTo(player.facing * 4, -14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Torch glow in hand.
    if (player.torchLit) {
      const glow = ctx.createRadialGradient(player.x, player.y - 10, 6, player.x, player.y - 10, 110);
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.35)');
      glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(player.x, player.y - 10, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(player.x - player.facing * 14, player.y - 22, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Gather progress ring.
    if (player.gathering) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(player.x, player.y - 34, 12, -Math.PI / 2, -Math.PI / 2 + (player.gatherProgress / 0.55) * Math.PI * 2);
      ctx.stroke();
    }
    void walk;
  }

  function drawSky(state, time) {
    const t = state.timeOfDay;
    // Sky band above the treeline: sun and moon ride an arc across it.
    const dayGradient = ctx.createLinearGradient(0, 0, 0, 110);
    if (t < 0.45) {
      dayGradient.addColorStop(0, '#7fb2e0');
      dayGradient.addColorStop(1, '#cfe8d8');
    } else if (t < 0.55) {
      dayGradient.addColorStop(0, '#e08a4e');
      dayGradient.addColorStop(1, '#7d5a7d');
    } else {
      dayGradient.addColorStop(0, '#0b1026');
      dayGradient.addColorStop(1, '#1c2340');
    }
    ctx.fillStyle = dayGradient;
    ctx.fillRect(0, 0, FIELD.width, 110);
    // Treeline silhouette.
    ctx.fillStyle = '#1e3d1e';
    ctx.beginPath();
    ctx.moveTo(0, 110);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, 96 - ((x * 37) % 23));
    }
    ctx.lineTo(FIELD.width, 110);
    ctx.closePath();
    ctx.fill();
    // Sun by day, moon by night.
    const arcX = 90 + t * (FIELD.width - 180);
    const arcY = 88 - Math.sin(t * Math.PI) * 62;
    if (t < 0.5) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(arcX, Math.max(18, arcY), 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
      ctx.beginPath();
      ctx.arc(arcX, Math.max(18, arcY), 32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e8e6d2';
      ctx.beginPath();
      ctx.arc(arcX, 34, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b8b49a';
      ctx.beginPath();
      ctx.arc(arcX - 5, 30, 4, 0, Math.PI * 2);
      ctx.arc(arcX + 6, 38, 3, 0, Math.PI * 2);
      ctx.fill();
      // Stars.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 211) % FIELD.width;
        const sy = (i * 67) % 70 + 6;
        ctx.globalAlpha = 0.4 + ((i * 13) % 10) / 16;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawNightOverlay(darknessValue) {
    if (darknessValue <= 0) return;
    ctx.fillStyle = `rgba(8, 10, 34, ${darknessValue * 0.55})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawRain(state, dt) {
    if (!state.raining) return;
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of rainDrops) {
      drop.y += drop.speed * dt;
      drop.x += 40 * dt;
      if (drop.y > FIELD.height) {
        drop.y = -10;
        drop.x = Math.random() * FIELD.width;
      }
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + 14);
    }
    ctx.stroke();
  }

  function drawFloaters(state) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const floater of state.floaters) {
      ctx.globalAlpha = Math.min(1, floater.life);
      ctx.fillStyle = floater.colour;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen, best) {
    const player = state.player;
    // Top-left vitals panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 12, 12, 300, 86, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawBar(ctx, 24, 22, 276, 20, player.health / VITALS.maxHealth, '#e5534b', 'HEALTH', `${Math.ceil(player.health)}`);
    drawBar(ctx, 24, 48, 276, 20, player.hunger / VITALS.maxHunger, '#e8a13c', 'HUNGER', `${Math.ceil(player.hunger)}`);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${state.day}  •  Score ${state.score}  •  Best ${best} days`, 24, 88);

    // Top-right clock: sun/moon, day progress and weather.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width - 212, 12, 200, 54, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    const night = state.timeOfDay >= 0.55 || state.timeOfDay < 0.02;
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(night ? '🌙' : '☀️', FIELD.width - 200, 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(night ? 'NIGHT — wolves hunt' : 'DAY — gather & build', FIELD.width - 168, 32);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    const clock = Math.floor(state.timeOfDay * 24);
    ctx.fillText(`${String(clock).padStart(2, '0')}:00  ${state.raining ? '• 🌧 rain' : '• clear'}`, FIELD.width - 168, 52);

    // Wolf threat banner.
    if (state.wolves.length > 0) {
      ctx.fillStyle = 'rgba(120, 20, 16, 0.85)';
      roundRect(ctx, FIELD.width / 2 - 185, 12, 370, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd9d4';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚠ ${state.wolves.length} WOLF${state.wolves.length > 1 ? 'VES' : ''} NEARBY — reach the fire!`, FIELD.width / 2, 32);
    }

    // Inventory bar along the bottom.
    const slotWidth = 92;
    const barWidth = INVENTORY_SLOTS.length * slotWidth + 16;
    const barX = (FIELD.width - barWidth) / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, barX, FIELD.height - 66, barWidth, 54, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    INVENTORY_SLOTS.forEach((slot, index) => {
      const x = barX + 8 + index * slotWidth;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, x, FIELD.height - 58, slotWidth - 8, 38, 6);
      ctx.fill();
      drawSlotIcon(ctx, slot, x + 5, FIELD.height - 39);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`${slot.label} ×${state.inventory[slot.item]}`, x + 25, FIELD.height - 33);
    });
    // Torch indicator beside the inventory.
    if (player.hasTorch) {
      ctx.fillStyle = player.torchLit ? '#ffd23e' : PALETTE.muted;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(player.torchLit ? '🔥 Torch lit' : 'Torch (unlit)', barX - 12, FIELD.height - 34);
    }

    // Crafting panel on the right.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, FIELD.width - 262, 130, 250, 148, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRAFT  (keys 1–3)', FIELD.width - 250, 152);
    Object.entries(RECIPES).forEach(([kind, recipe], index) => {
      const y = 176 + index * 34;
      const affordable = Object.entries(recipe).every(([item, amount]) => {
        if (item === 'label' || item === 'key' || item === 'blurb') return true;
        return (state.inventory[item] ?? 0) >= amount;
      });
      ctx.fillStyle = affordable ? PALETTE.good : PALETTE.muted;
      ctx.font = 'bold 12px system-ui, sans-serif';
      const cost = Object.entries(recipe)
        .filter(([item]) => !['label', 'key', 'blurb'].includes(item))
        .map(([item, amount]) => `${amount} ${item}`)
        .join(' + ');
      ctx.fillText(`[${recipe.key}] ${recipe.label} — ${cost}`, FIELD.width - 250, y);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(recipe.blurb, FIELD.width - 250, y + 13);
      void kind;
    });

    // Controls hint, bottom-left.
    ctx.fillStyle = 'rgba(16, 20, 14, 0.7)';
    roundRect(ctx, 12, FIELD.height - 66, 250, 54, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD move  •  E / click gather', 22, FIELD.height - 46);
    ctx.fillText('Space attack  •  F eat  •  P pause', 22, FIELD.height - 28);

    // Toast message.
    if (state.messageTimer > 0 && state.message) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      ctx.fillStyle = 'rgba(16, 20, 14, 0.85)';
      const messageWidth = ctx.measureText(state.message).width + 32;
      roundRect(ctx, (FIELD.width - messageWidth) / 2, 108, messageWidth, 30, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 128);
      ctx.globalAlpha = 1;
    }
    void screen;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBERFALL HOLLOW', FIELD.width / 2, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('A tiny survival game: gather by day, build by dusk, survive the wolves by night.', FIELD.width / 2, 262);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Chop wood • Mine stone • Pick berries • Craft a campfire, a torch, a shelter', FIELD.width / 2, 300);
    ctx.fillText('Eat to stay fed — when hunger hits zero, your health drains away.', FIELD.width / 2, 326);
    ctx.fillStyle = '#8fd14f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE or CLICK to begin', FIELD.width / 2, 392);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Best survival: ${best} day${best === 1 ? '' : 's'}   •   WASD move, E gather, Space attack, F eat, 1–3 craft`, FIELD.width / 2, 432);
  }

  function drawGameOver(state, best) {
    ctx.fillStyle = 'rgba(20, 4, 4, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('THE HOLLOW CLAIMS YOU', FIELD.width / 2, 260);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} — score ${state.score} (gathered ${state.gathered}, built ${state.crafts}, wolves down ${state.kills}).`, FIELD.width / 2, 306);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Best: ${best} day${best === 1 ? '' : 's'}.  Press SPACE or CLICK to try again.`, FIELD.width / 2, 340);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or SPACE to carry on.', FIELD.width / 2, 378);
  }

  return {
    draw(state, screen, best, darknessValue, time, dt) {
      drawSky(state, time);
      drawGround(state, time);
      // Draw in depth order: shelters and fires, then resources, wolves, player.
      for (const shelter of state.shelters) drawShelter(shelter);
      for (const fire of state.campfires) drawCampfire(fire, time);
      const sorted = [...state.resources].sort((a, b) => a.y - b.y);
      for (const resource of sorted) drawResource(resource, time);
      for (const wolf of state.wolves) drawWolf(wolf, time);
      drawPlayer(state, time);
      drawFloaters(state);
      drawRain(state, dt);
      drawNightOverlay(darknessValue);
      drawHud(state, screen, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_OVER) drawGameOver(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
