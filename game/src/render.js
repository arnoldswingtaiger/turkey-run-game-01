// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the sky colour. Flat shapes and canvas text: a farm at
// sunset, a running turkey, a chasing farmer, the oven and the carving knife,
// and the HUD and panels. Text that holds a number is rebuilt only when the
// number changes, so a frame allocates nothing.

import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, TURKEY } from './config.js';
import { farmerX } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 660, top: 118, line: 36, bottom: 78 };
const HEART_SIZE = 22;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const levelLabel = cachedLabel('LV ');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', weight = 700) {
    if (!fonts.has(size + weight)) fonts.set(size + weight, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(size + weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  // --- the farm at sunset ---------------------------------------------------

  function drawSky() {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    circle(1080, 110, 54, PALETTE.sun);
    circle(1080, 110, 70, 'rgba(255, 243, 176, 0.35)');
  }

  function drawCloud(scroll, factor, y, scale, alpha) {
    const x = (((-scroll * factor) % 1500) + 1500) % 1500 - 120;
    context.globalAlpha = alpha;
    ellipse(x, y, 70 * scale, 22 * scale, PALETTE.cloud);
    ellipse(x + 48 * scale, y + 6 * scale, 52 * scale, 18 * scale, PALETTE.cloud);
    ellipse(x - 52 * scale, y + 8 * scale, 44 * scale, 16 * scale, PALETTE.cloud);
    context.globalAlpha = 1;
  }

  function drawHills(scroll) {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wave = Math.sin((x + scroll * 0.25) / 260) * 34 + Math.sin((x + scroll * 0.25) / 97) * 14;
      context.lineTo(x, FIELD.groundY - 96 - wave);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();

    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wave = Math.sin((x + scroll * 0.5) / 190) * 22 + Math.sin((x + scroll * 0.5) / 71) * 10;
      context.lineTo(x, FIELD.groundY - 52 - wave);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawBarn(scroll) {
    // The farmhouse barn drifts past slowly, far behind the action.
    const spacing = 2200;
    let x = ((-scroll * 0.35) % spacing + spacing) % spacing - 300;
    if (x < -320) x += spacing;
    const top = FIELD.groundY - 168;
    context.fillStyle = PALETTE.barn;
    context.fillRect(x, top + 52, 220, 116);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(x - 12, top + 56);
    context.lineTo(x + 110, top - 6);
    context.lineTo(x + 232, top + 56);
    context.closePath();
    context.fill();
    context.fillStyle = '#f7e9c9';
    context.fillRect(x + 88, top + 96, 44, 72);
    context.strokeStyle = '#7c2d22';
    context.lineWidth = 4;
    context.strokeRect(x + 88, top + 96, 44, 72);
    context.beginPath();
    context.moveTo(x + 88, top + 96);
    context.lineTo(x + 132, top + 168);
    context.moveTo(x + 132, top + 96);
    context.lineTo(x + 88, top + 168);
    context.stroke();
  }

  function drawGround(state) {
    rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, PALETTE.ground);
    rect(0, FIELD.groundY, FIELD.width, 10, PALETTE.grass);
    // Grass tufts and pebbles scrolling with the world.
    const spacing = 90;
    const offset = state.scroll % spacing;
    for (let x = -offset; x < FIELD.width; x += spacing) {
      const tuft = ((Math.floor((x + state.scroll) / spacing) * 7919) % 5 + 5) % 5;
      const gx = x + tuft * 11;
      context.strokeStyle = tuft % 2 ? PALETTE.grassLight : PALETTE.grass;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(gx, FIELD.groundY + 12);
      context.lineTo(gx - 5, FIELD.groundY - 2);
      context.moveTo(gx + 4, FIELD.groundY + 12);
      context.lineTo(gx + 8, FIELD.groundY - 3);
      context.stroke();
    }
    // A fence line running along the back of the field.
    const fenceSpacing = 130;
    const fenceOffset = state.scroll % fenceSpacing;
    context.fillStyle = PALETTE.fence;
    for (let x = -fenceOffset; x < FIELD.width; x += fenceSpacing) {
      context.fillRect(x, FIELD.groundY - 58, 8, 58);
    }
    context.fillRect(0, FIELD.groundY - 52, FIELD.width, 6);
    context.fillRect(0, FIELD.groundY - 30, FIELD.width, 6);
  }

  // --- the turkey -----------------------------------------------------------

  function drawTurkey(state) {
    const x = TURKEY.x;
    const ground = FIELD.groundY - state.turkeyY;
    const sliding = state.sliding;
    const bodyY = ground - (sliding ? TURKEY.slideHeight / 2 + 6 : TURKEY.height / 2 + 4);
    const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) context.globalAlpha = 0.35;
    const legSwing = Math.sin(state.runPhase * 2.2) * (state.onGround ? 14 : 6);

    // Tail fan, fanned behind the body.
    const tailColours = PALETTE.turkeyTail;
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      const tx = x - 26 + Math.cos(angle) * 30;
      const ty = bodyY - 8 + Math.sin(angle) * 30;
      context.strokeStyle = tailColours[i % tailColours.length];
      context.lineWidth = 9;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(x - 24, bodyY - 6);
      context.lineTo(tx, ty);
      context.stroke();
    }

    // Legs, scissoring while running, tucked while airborne.
    context.strokeStyle = PALETTE.turkeyLeg;
    context.lineWidth = 5;
    context.lineCap = 'round';
    const hipY = ground - 8;
    context.beginPath();
    context.moveTo(x - 8, hipY - 14);
    context.lineTo(x - 8 + legSwing, ground);
    context.moveTo(x + 10, hipY - 14);
    context.lineTo(x + 10 - legSwing, ground);
    context.stroke();

    // Body and wing.
    ellipse(x, bodyY, 40, sliding ? 17 : 26, PALETTE.turkeyBody);
    const wingY = bodyY + (sliding ? 2 : 4);
    context.save();
    context.translate(x - 4, wingY);
    context.rotate(sliding ? -0.3 : Math.sin(state.runPhase * 2.2) * 0.12);
    ellipse(0, 0, 22, 12, PALETTE.turkeyWing);
    context.restore();

    // Head, beak and wattle at the front.
    const headX = x + 34;
    const headY = bodyY - (sliding ? 8 : 26);
    circle(headX, headY, 15, PALETTE.turkeyHead);
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(headX + 10, headY - 3);
    context.lineTo(headX + 26, headY + 2);
    context.lineTo(headX + 10, headY + 7);
    context.closePath();
    context.fill();
    ellipse(headX + 8, headY + 12, 5, 9, PALETTE.turkeyWattle);
    circle(headX + 5, headY - 4, 2.5, '#22201c');
    context.globalAlpha = 1;
  }

  // --- the farmer -----------------------------------------------------------

  function drawFarmer(state) {
    // Never let him slip fully off the left edge: the chase must stay visible.
    const x = Math.max(24, farmerX(state));
    if (x > FIELD.width + 40) return;
    const ground = FIELD.groundY;
    const phase = state.runPhase * 2.6;
    const legSwing = Math.sin(phase) * 16;
    const bob = Math.abs(Math.sin(phase)) * 4;

    // Legs in overalls.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 4, ground - 52);
    context.lineTo(x - 4 + legSwing, ground);
    context.moveTo(x + 10, ground - 52);
    context.lineTo(x + 10 - legSwing, ground);
    context.stroke();

    // Body: checked shirt, leaning forward into the chase.
    context.save();
    context.translate(x, ground - 78 - bob);
    context.rotate(0.16);
    rect(-16, -22, 34, 44, PALETTE.farmerShirt);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-16, -8);
    context.lineTo(18, -8);
    context.moveTo(-16, 6);
    context.lineTo(18, 6);
    context.stroke();
    context.restore();

    // Head and straw hat.
    circle(x + 8, ground - 108 - bob, 14, PALETTE.farmerSkin);
    ellipse(x + 8, ground - 116 - bob, 26, 6, PALETTE.farmerHat);
    ellipse(x + 8, ground - 120 - bob, 13, 9, PALETTE.farmerHat);
    circle(x + 13, ground - 110 - bob, 2.5, '#22201c');

    // Pitchfork, held out in front.
    context.strokeStyle = '#7a5a30';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 16, ground - 66 - bob);
    context.lineTo(x + 52, ground - 118 - bob);
    context.stroke();
    context.strokeStyle = '#c9ced6';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(x + 52 + i * 6, ground - 118 - bob);
      context.lineTo(x + 58 + i * 6, ground - 134 - bob);
      context.stroke();
    }
  }

  // --- obstacles and pickups --------------------------------------------------

  function drawOven(o) {
    const glow = 0.5 + Math.sin(o.x * 0.05) * 0.2;
    context.globalAlpha = 0.25 + glow * 0.25;
    ellipse(o.x + o.width / 2, FIELD.groundY - 6, o.width / 2 + 18, 14, PALETTE.ovenGlow);
    context.globalAlpha = 1;
    rect(o.x, o.y, o.width, o.height, PALETTE.oven);
    rect(o.x, o.y, o.width, 10, PALETTE.ovenDoor);
    rect(o.x + 14, o.y + 30, o.width - 28, o.height - 44, PALETTE.ovenDoor);
    // Fire licking inside the door window.
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    const fx = o.x + o.width / 2;
    const fy = o.y + o.height - 18;
    context.moveTo(fx - 22, fy);
    context.quadraticCurveTo(fx - 16, fy - 26, fx - 4, fy - 8);
    context.quadraticCurveTo(fx + 2, fy - 30, fx + 10, fy - 10);
    context.quadraticCurveTo(fx + 20, fy - 22, fx + 22, fy);
    context.closePath();
    context.fill();
    circle(fx, o.y + 16, 4, PALETTE.ovenGlow);
  }

  function drawFence(o) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(o.x, o.y, 10, o.height);
    context.fillRect(o.x + o.width - 10, o.y, 10, o.height);
    context.fillRect(o.x, o.y + 8, o.width, 8);
    context.fillRect(o.x, o.y + 38, o.width, 8);
  }

  function drawHay(o) {
    ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, PALETTE.hay);
    context.strokeStyle = '#b98a2e';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 10, o.height / 2 - 10, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 22, o.height / 2 - 20, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawPumpkin(o) {
    ellipse(o.x + o.width / 2, o.y + o.height / 2 + 4, o.width / 2, o.height / 2 - 2, PALETTE.pumpkin);
    context.strokeStyle = '#b34d12';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.ellipse(o.x + o.width / 2 + i * 12, o.y + o.height / 2 + 4, 10, o.height / 2 - 4, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = PALETTE.grass;
    context.fillRect(o.x + o.width / 2 - 3, o.y - 6, 6, 12);
  }

  function drawKnife(o) {
    const top = 0;
    const bladeY = o.drawY ?? o.y;
    // Rope from the top of the screen to the blade.
    context.strokeStyle = PALETTE.knifeRope;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(o.x + o.width / 2, top);
    context.lineTo(o.x + o.width / 2, bladeY);
    context.stroke();
    // Handle, then the blade pointing down.
    rect(o.x + o.width / 2 - 7, bladeY, 14, 34, PALETTE.knifeHandle);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(o.x + 2, bladeY + 34);
    context.lineTo(o.x + o.width - 2, bladeY + 34);
    context.lineTo(o.x + o.width / 2, bladeY + o.height);
    context.closePath();
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(o.x + o.width / 2 - 6, bladeY + 44);
    context.lineTo(o.x + o.width / 2 - 2, bladeY + o.height - 18);
    context.stroke();
  }

  function drawMud(o) {
    ellipse(o.x + o.width / 2, FIELD.groundY - 4, o.width / 2, 9, PALETTE.mud);
    ellipse(o.x + o.width / 2 - 20, FIELD.groundY - 8, 18, 5, '#6b4423');
    ellipse(o.x + o.width / 2 + 26, FIELD.groundY - 7, 14, 4, '#6b4423');
  }

  function drawCorn(p) {
    const bob = Math.sin(p.bob) * 4;
    const x = p.x;
    const y = p.y + bob;
    ellipse(x, y, 11, 17, PALETTE.corn);
    context.strokeStyle = '#d9a521';
    context.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(x + i * 5, y - 12);
      context.lineTo(x + i * 5, y + 12);
      context.stroke();
    }
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(x - 10, y + 8);
    context.lineTo(x - 16, y + 22);
    context.lineTo(x - 2, y + 16);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(x + 10, y + 8);
    context.lineTo(x + 16, y + 22);
    context.lineTo(x + 2, y + 16);
    context.closePath();
    context.fill();
  }

  function drawFeather(p) {
    const bob = Math.sin(p.bob) * 4;
    const x = p.x;
    const y = p.y + bob;
    context.save();
    context.translate(x, y);
    context.rotate(Math.sin(p.bob * 0.7) * 0.3);
    ellipse(0, 0, 8, 20, PALETTE.feather);
    context.strokeStyle = '#b98a2e';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -18);
    context.lineTo(0, 20);
    context.stroke();
    context.restore();
    circle(x, y, 26, 'rgba(255, 217, 77, 0.18)');
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      circle(p.x, p.y, p.size, p.colour);
    }
    context.globalAlpha = 1;
  }

  // --- HUD ----------------------------------------------------------------------

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.beginPath();
    context.moveTo(x, y + 7);
    context.bezierCurveTo(x - 12, y - 4, x - 6, y - 13, x, y - 5);
    context.bezierCurveTo(x + 6, y - 13, x + 12, y - 4, x, y + 7);
    context.closePath();
    context.fill();
  }

  function drawHud(state, best) {
    const barX = 20;
    const barY = 20;
    const barW = 380;
    const barH = 62;
    context.fillStyle = PALETTE.hudPanel;
    context.beginPath();
    context.roundRect(barX, barY, barW, barH, 12);
    context.fill();
    text(scoreLabel(Math.floor(state.score)), barX + 16, barY + 30, 26, PALETTE.hudText);
    text(`DIST ${Math.floor(state.distance)} m`, barX + 16, barY + 56, 16, PALETTE.hudMuted);

    // Progress to the forest: the escape bar.
    const progressX = 420;
    const progressW = 420;
    context.fillStyle = PALETTE.hudPanel;
    context.beginPath();
    context.roundRect(progressX, barY, progressW, barH, 12);
    context.fill();
    text('TO THE FOREST', progressX + 16, barY + 22, 13, PALETTE.hudMuted);
    const ratio = Math.min(1, state.distance / ESCAPE_DISTANCE);
    context.fillStyle = '#4a2f14';
    context.beginPath();
    context.roundRect(progressX + 16, barY + 34, progressW - 32, 12, 6);
    context.fill();
    context.fillStyle = PALETTE.safe;
    context.beginPath();
    context.roundRect(progressX + 16, barY + 34, Math.max(12, (progressW - 32) * ratio), 12, 6);
    context.fill();
    text(`${ESCAPE_DISTANCE - Math.floor(state.distance)} m left`, progressX + progressW - 16, barY + 22, 13, PALETTE.hudText, 'right');

    // Lives and level on the right.
    const rightX = FIELD.width - 20;
    for (let i = 0; i < LIVES; i += 1) {
      drawHeart(rightX - i * 34 - 12, 52, i < state.lives);
    }
    text(levelLabel(state.level), rightX, 30, 18, PALETTE.hudText, 'right');
    text(bestLabel(best), rightX, 96, 14, PALETTE.hudMuted, 'right');

    // The farmer is close: warn the player.
    if (state.farmerGap < 130 && !state.over) {
      const pulse = 0.8 + Math.sin(state.time * 8) * 0.2;
      context.globalAlpha = pulse;
      text('THE FARMER IS RIGHT BEHIND YOU!', FIELD.width / 2, 130, 26, PALETTE.danger, 'center');
      context.globalAlpha = 1;
    }
    if (state.inMud && !state.over) {
      text('STUCK IN THE MUD — KEEP RUNNING!', FIELD.width / 2, 162, 20, PALETTE.hudMuted, 'center');
    }
  }

  // --- screens --------------------------------------------------------------------

  function drawPanel(lines, prompt, promptColour) {
    // Size the panel from its actual lines and centre it, so the first
    // line's cap height never pokes out of the top edge.
    const gap = 16;
    const contentHeight = lines.reduce((sum, line) => sum + line.size + gap, 0) + (prompt ? 64 : 0);
    const height = contentHeight + 52;
    const x = (FIELD.width - PANEL.width) / 2;
    const top = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.titlePanel;
    context.beginPath();
    context.roundRect(x, top, PANEL.width, height, 18);
    context.fill();
    let y = top + 26;
    for (const line of lines) {
      y += line.size;
      text(line.text, FIELD.width / 2, y, line.size, line.colour, 'center');
      y += gap;
    }
    if (prompt) text(prompt, FIELD.width / 2, y + 30, 20, promptColour ?? PALETTE.hudText, 'center');
  }

  function drawTitle(state, best) {
    drawPanel(
      [
        { text: 'GOBBLE DASH', size: 64, colour: '#ffd94d' },
        { text: "The Great Turkey Escape", size: 28, colour: PALETTE.hudText },
        { text: 'Thanksgiving is coming. The farmer is coming faster.', size: 20, colour: PALETTE.hudMuted },
        { text: 'Run 1000 m to the forest. Jump the oven, slide under the knife,', size: 20, colour: PALETTE.hudText },
        { text: 'grab the corn — and do not let him catch you.', size: 20, colour: PALETTE.hudText },
        { text: 'SPACE / CLICK — jump      ↓ — slide      P — pause      M — mute', size: 18, colour: PALETTE.hudMuted },
      ],
      best > 0 ? `Best score ${best} — press SPACE or click to run` : 'Press SPACE or click to run',
    );
  }

  function drawPaused() {
    drawPanel(
      [
        { text: 'PAUSED', size: 48, colour: PALETTE.hudText },
        { text: 'The turkey is catching its breath.', size: 20, colour: PALETTE.hudMuted },
      ],
      'Press P or SPACE to keep running',
    );
  }

  function drawOver(state, best) {
    const escaped = state.overReason === 'escaped';
    const lines = escaped
      ? [
          { text: 'ESCAPED!', size: 56, colour: '#7ba94e' },
          { text: 'You made it to the forest. No Thanksgiving dinner today.', size: 22, colour: PALETTE.hudText },
          { text: `You ran ${Math.floor(state.distance)} m and scored ${Math.floor(state.score)}.`, size: 20, colour: PALETTE.hudMuted },
        ]
      : [
          { text: 'CAUGHT!', size: 56, colour: PALETTE.danger },
          { text: 'The farmer got you. Dinner is served…', size: 22, colour: PALETTE.hudText },
          { text: `You ran ${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m and scored ${Math.floor(state.score)}.`, size: 20, colour: PALETTE.hudMuted },
        ];
    if (Math.floor(state.score) >= best && best > 0) {
      lines.push({ text: 'A new best score!', size: 20, colour: '#ffd94d' });
    }
    drawPanel(lines, 'Press SPACE or click to run again');
  }

  // --- the frame --------------------------------------------------------------------

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.skyTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky();
    drawCloud(state.scroll, 0.12, 90, 1.1, 0.9);
    drawCloud(state.scroll, 0.2, 170, 0.8, 0.75);
    drawCloud(state.scroll, 0.08, 60, 1.4, 0.6);
    drawHills(state.scroll);
    drawBarn(state.scroll);
    drawGround(state);

    for (const obstacle of state.obstacles) {
      if (obstacle.kind === 'oven') drawOven(obstacle);
      else if (obstacle.kind === 'fence') drawFence(obstacle);
      else if (obstacle.kind === 'hay') drawHay(obstacle);
      else if (obstacle.kind === 'pumpkin') drawPumpkin(obstacle);
      else if (obstacle.kind === 'knife') drawKnife(obstacle);
      else if (obstacle.kind === 'mud') drawMud(obstacle);
    }
    for (const pickup of state.pickups) {
      if (pickup.kind === 'feather') drawFeather(pickup);
      else drawCorn(pickup);
    }
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, best);
      drawOver(state, best);
    } else {
      drawHud(state, best);
    }
  }

  return { draw, resize };
}
