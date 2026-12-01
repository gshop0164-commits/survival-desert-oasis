// Everything the eye sees: the desert, the oasis, the traveller, the scorpions, the storm, and
// the HUD — health, hunger and thirst bars, the day dial, the inventory and the build bar — all
// drawn on one canvas in the same sandy palette, plus the title, pause, game-over and win screens.
import { BUILDINGS, DAY_LENGTH, DAYS_TO_WIN, FIELD, FONT, NIGHT_END, NIGHT_START, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const INV_LABELS = [
  ['wood', 'Kayu'], ['stone', 'Batu'], ['fiber', 'Serat'],
  ['cactus', 'Kaktus'], ['dates', 'Kurma'], ['water', 'Air'],
];

function barColor(value) {
  if (value > 50) return PALETTE.good;
  if (value > 25) return '#f2c94c';
  return PALETTE.danger;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0, w: 0, h: 0 };

  // The dunes never move: paint them once to an offscreen canvas and blit it each frame.
  const ground = document.createElement('canvas');
  ground.width = FIELD.width;
  ground.height = FIELD.height;
  paintGround(ground.getContext('2d'));

  function paintGround(g) {
    g.fillStyle = PALETTE.sand;
    g.fillRect(0, 0, FIELD.width, FIELD.height);
    // Soft dune bands.
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle = i % 2 === 0 ? PALETTE.sandLight : PALETTE.sandDark;
      g.globalAlpha = 0.25;
      g.beginPath();
      const y = 60 + i * 74;
      g.moveTo(0, y);
      for (let x = 0; x <= FIELD.width; x += 80) g.quadraticCurveTo(x + 40, y - 26, x + 80, y);
      g.lineTo(FIELD.width, y + 46);
      g.lineTo(0, y + 46);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
    // Speckles and pebbles.
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let i = 0; i < 900; i += 1) {
      g.fillStyle = rnd() > 0.5 ? PALETTE.sandDark : PALETTE.sandLight;
      g.globalAlpha = 0.25 + rnd() * 0.3;
      g.beginPath();
      g.arc(rnd() * FIELD.width, rnd() * FIELD.height, 1 + rnd() * 2.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // Dry bones and a broken cart wheel, for mood.
    g.strokeStyle = '#f5ecd2';
    g.lineWidth = 3;
    g.beginPath(); g.arc(180, 560, 16, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(180, 560); g.lineTo(180, 576); g.moveTo(164, 560); g.lineTo(196, 560); g.stroke();
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    view = { scale: scale * dpr, ox: (w - FIELD.width * scale) / 2 * dpr, oy: (h - FIELD.height * scale) / 2 * dpr, w, h, dpr };
  }
  window.addEventListener('resize', resize);
  resize();

  function toField(clientX, clientY) {
    return { x: (clientX * view.dpr - view.ox) / view.scale, y: (clientY * view.dpr - view.oy) / view.scale };
  }

  function dayLight(fraction) {
    // Returns {darkness 0..1, tint} for the time of day.
    if (fraction >= NIGHT_START && fraction < NIGHT_END) return { darkness: 0.55, tint: PALETTE.night };
    if (fraction >= 0.55 && fraction < NIGHT_START) return { darkness: 0.18, tint: PALETTE.dusk };
    if (fraction >= NIGHT_END) return { darkness: 0.22, tint: PALETTE.dusk };
    if (fraction >= 0.40 && fraction < 0.55) return { darkness: 0, tint: '#ffd27a' };
    return { darkness: 0, tint: null };
  }

  function drawPalm(x, y, grown) {
    ctx.strokeStyle = PALETTE.palmTrunk;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 26, x + 2, y - 48); ctx.stroke();
    if (!grown) return;
    ctx.fillStyle = PALETTE.palmLeaf;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.ellipse(x + 2 + Math.cos(a) * 20, y - 50 + Math.sin(a) * 10, 22, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.arc(x + 8, y - 34, 4, 0, Math.PI * 2); ctx.arc(x - 4, y - 30, 4, 0, Math.PI * 2); ctx.fill();
  }

  function drawCactus(x, y) {
    ctx.fillStyle = PALETTE.cactus;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 30, 14, 34, 7);
    ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 20, y - 22, 9, 16, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 11, y - 26, 9, 18, 4); ctx.fill();
    ctx.fillStyle = '#ff7eb6';
    ctx.beginPath(); ctx.arc(x, y - 32, 4, 0, Math.PI * 2); ctx.fill();
  }

  function drawScorpion(s, time) {
    const wiggle = Math.sin(time * 10 + s.x) * 3;
    ctx.save();
    ctx.translate(s.x, s.y + wiggle * 0.3);
    ctx.fillStyle = PALETTE.scorpion;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-14, 0, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.scorpion;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(-6, i * 5); ctx.lineTo(-20, i * 9 + wiggle); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, i * 5); ctx.lineTo(20, i * 9 - wiggle); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.quadraticCurveTo(28, -12, 24, -20); ctx.stroke();
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath(); ctx.arc(24, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, time) {
    const bob = p.moving ? Math.sin(time * 12) * 2 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.4);
    if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.4;
    // Shadow.
    ctx.fillStyle = 'rgba(60, 35, 10, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, 14, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Cloak.
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(-11, 14); ctx.lineTo(-8, -8); ctx.quadraticCurveTo(0, -14, 8, -8); ctx.lineTo(11, 14);
    ctx.quadraticCurveTo(0, 18, -11, 14);
    ctx.fill();
    // Head + wide desert hat.
    ctx.fillStyle = '#d9a06a';
    ctx.beginPath(); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerHat;
    ctx.beginPath(); ctx.ellipse(0, -16, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -18, 6, Math.PI, 0); ctx.fill();
    // Walking stick.
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12 * p.facing, 12); ctx.lineTo(14 * p.facing, -10); ctx.stroke();
    ctx.restore();
  }

  function drawWorld(world, time) {
    const st = world.state;
    ctx.drawImage(ground, 0, 0);
    const o = world.oasis;
    // Oasis water with a shimmer.
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, o.rx - 16, o.ry - 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(o.x - 20, o.y - 6, 60, 18, -0.15, 0.3, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(o.x + 30, o.y + 14, 44, 12, 0.1, 0.6, 1.6); ctx.stroke();
    // Sand ring around the water.
    ctx.strokeStyle = PALETTE.sandLight;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, o.rx + 4, o.ry + 4, 0, 0, Math.PI * 2); ctx.stroke();

    // Resources, sorted so nearer things draw over farther ones.
    const drawables = [];
    for (const r of st.resources) drawables.push({ y: r.y, draw: () => drawResource(r) });
    for (const b of st.buildings) drawables.push({ y: b.y, draw: () => drawBuilding(b) });
    for (const s of st.scorpions) drawables.push({ y: s.y, draw: () => drawScorpion(s, time) });
    drawables.push({ y: st.player.y, draw: () => drawPlayer(st.player, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Torch glow at night.
    const p = st.player;
    if (p.torches > 0) {
      const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 170);
      g.addColorStop(0, 'rgba(255, 179, 71, 0.35)');
      g.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 170, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawResource(r) {
    if (r.amount <= 0) {
      // A stump / picked-over mark so the player knows it regrows.
      ctx.fillStyle = 'rgba(90, 60, 25, 0.5)';
      ctx.beginPath(); ctx.ellipse(r.x, r.y + 4, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (r.kind === 'palm') drawPalm(r.x, r.y, true);
    else if (r.kind === 'cactus') drawCactus(r.x, r.y);
    else if (r.kind === 'bush') {
      ctx.fillStyle = PALETTE.bush;
      ctx.beginPath(); ctx.arc(r.x - 8, r.y - 4, 11, 0, Math.PI * 2); ctx.arc(r.x + 8, r.y - 4, 11, 0, Math.PI * 2); ctx.arc(r.x, r.y - 12, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6e4f22';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r.x, r.y - 8); ctx.lineTo(r.x - 14, r.y - 20); ctx.moveTo(r.x, r.y - 8); ctx.lineTo(r.x + 12, r.y - 22); ctx.stroke();
    } else if (r.kind === 'rock') {
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a89f8d';
      ctx.beginPath(); ctx.ellipse(r.x - 4, r.y - 4, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    } else if (r.kind === 'pond') {
      // Ripples on the water where you scoop a drink.
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y - 6, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(r.x, r.y + 4, 9, 3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawBuilding(b) {
    if (b.kind === 'tent') {
      ctx.fillStyle = PALETTE.tent;
      ctx.beginPath(); ctx.moveTo(b.x - 34, b.y + 12); ctx.lineTo(b.x, b.y - 30); ctx.lineTo(b.x + 34, b.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a3d1e';
      ctx.beginPath(); ctx.moveTo(b.x - 10, b.y + 12); ctx.lineTo(b.x, b.y - 8); ctx.lineTo(b.x + 10, b.y + 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e2f16';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 30); ctx.lineTo(b.x, b.y - 42); ctx.stroke();
    } else if (b.kind === 'well') {
      ctx.fillStyle = '#9a8d7a';
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.waterDeep;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(b.x - 18, b.y + 4); ctx.lineTo(b.x - 18, b.y - 26); ctx.moveTo(b.x + 18, b.y + 4); ctx.lineTo(b.x + 18, b.y - 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x - 22, b.y - 26); ctx.lineTo(b.x + 22, b.y - 26); ctx.stroke();
    }
  }

  function drawStorm() {
    ctx.fillStyle = 'rgba(214, 164, 92, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.strokeStyle = 'rgba(120, 80, 30, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 173 + performance.now() / 6) % (FIELD.width + 200)) - 100;
      const y = (i * 97) % FIELD.height;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y + 8); ctx.stroke();
    }
  }

  function drawBar(x, y, w, label, value, icon) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
    ctx.fillStyle = barColor(value);
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * value / 100), 14, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${label} ${Math.round(value)}`, x + 8, y + 10);
  }

  function drawHud(world) {
    const st = world.state;
    const p = st.player;
    // Top panel.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.roundRect(12, 10, FIELD.width - 24, 52, 12); ctx.fill();
    drawBar(24, 20, 200, 'Sehat', p.hp, '❤');
    drawBar(24, 40, 200, 'Lapar', p.hunger, '🍖');
    drawBar(236, 20, 200, 'Haus', p.thirst, '💧');
    // Day dial: sun/moon arc across the day.
    const f = world.dayFraction();
    const dialX = 470;
    const dialY = 36;
    ctx.strokeStyle = '#d8c49a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dialX, dialY + 8, 22, Math.PI, 0); ctx.stroke();
    const angle = Math.PI + f * Math.PI;
    const sunX = dialX + Math.cos(angle) * 22;
    const sunY = dialY + 8 - Math.sin(angle) * 22;
    ctx.fillStyle = world.isNight() ? '#e8ecff' : '#ffd94d';
    ctx.beginPath(); ctx.arc(sunX, sunY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Hari ${st.day} / ${DAYS_TO_WIN}`, dialX + 34, dialY - 4);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(world.isNight() ? '🌙 Malam — waspada kalajengking' : world.isHeat() ? '☀️ Terik siang — cari naungan!' : '☀️ Siang', dialX + 34, dialY + 13);
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`Skor ${st.score}`, FIELD.width - 24, 28);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Hari bertahan: ${st.daysSurvived}  •  Terkumpul: ${st.gathered}  •  Dibangun: ${st.built}`, FIELD.width - 24, 48);

    // Inventory bar.
    const slotW = 86;
    const invX = (FIELD.width - slotW * INV_LABELS.length) / 2;
    const invY = FIELD.height - 58;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.roundRect(invX - 10, invY - 8, slotW * INV_LABELS.length + 20, 56, 12); ctx.fill();
    INV_LABELS.forEach(([key, label], i) => {
      const x = invX + i * slotW;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(x, invY, slotW - 8, 40, 8); ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(p.inv[key]), x + (slotW - 8) / 2, invY + 15);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.fillText(label, x + (slotW - 8) / 2, invY + 31);
    });

    // Build + use bar.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('E kumpulkan  •  1 Tenda (3 kayu)  •  2 Sumur (3 batu+1 kayu)  •  3 Obor (1 kayu+1 serat)  •  4 makan kurma  •  5 makan kaktus  •  6 minum  •  P jeda', FIELD.width / 2, FIELD.height - 66);

    // Message toast.
    if (st.messageTimer > 0 && st.message) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      const w = ctx.measureText(st.message).width + 28;
      ctx.beginPath(); ctx.roundRect((FIELD.width - w) / 2, 74, w, 30, 15); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(st.message, FIELD.width / 2, 90);
    }
    // Storm warning banner.
    if (st.storm.active) {
      ctx.fillStyle = 'rgba(120, 50, 10, 0.8)';
      ctx.beginPath(); ctx.roundRect(FIELD.width / 2 - 130, 112, 260, 30, 15); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('⛈ BADAI PASIR — berlindung!', FIELD.width / 2, 128);
    }
  }

  function drawPanel(title, lines, accent, dim = 0.72) {
    const w = 560;
    const h = 130 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = `rgba(20, 12, 6, ${dim})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = 'bold 34px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, FIELD.width / 2, y + 46);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px ' + FONT;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, y + 92 + i * 30));
  }

  function draw(screen, world, best) {
    const st = world.state;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2b1d12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    const time = performance.now() / 1000;
    drawWorld(world, time);
    // Day / night light over the world.
    const light = dayLight(world.dayFraction());
    if (light.darkness > 0) {
      ctx.fillStyle = light.tint;
      ctx.globalAlpha = light.darkness;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    } else if (light.tint) {
      ctx.fillStyle = light.tint;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }
    if (st.storm.active) drawStorm();
    if (screen === SCREEN_TITLE) {
      drawHud(world);
      drawPanel('🏜️  OASIS GURUN', [
        'Bertahan 3 hari di gurun pasir.',
        'Kumpulkan kaktus, kurma & air — bangun tenda, sumur, obor.',
        'Waspada kalajengking di malam hari, badai pasir & terik siang.',
        'WASD / klik untuk bergerak  •  E kumpulkan  •  1/2/3 bangun',
        'Tekan ENTER untuk mulai',
      ], '#e8b64c', 0.45);
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '14px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(`Skor terbaik: ${best}`, FIELD.width / 2, FIELD.height / 2 + 150);
      }
    } else if (screen === SCREEN_PAUSED) {
      drawHud(world);
      drawPanel('⏸  JEDA', ['Istirahat sejenak di bawah palem.', 'Tekan P / Esc untuk lanjut'], '#d8c49a');
    } else if (screen === SCREEN_OVER) {
      drawHud(world);
      drawPanel('💀  GURUN MENELANMU', [
        `Kamu ${st.cause}.`,
        `Bertahan ${st.daysSurvived} hari  •  Skor ${st.score}  •  Terbaik ${Math.max(best, st.score)}`,
        'Tekan ENTER untuk mencoba lagi',
      ], PALETTE.danger);
    } else if (screen === SCREEN_WIN) {
      drawHud(world);
      drawPanel('🌅  KAMU BERTAHAN!', [
        `Tiga hari di gurun — oasis kini rumahmu.`,
        `Skor ${st.score}  •  Terkumpul ${st.gathered}  •  Dibangun ${st.built}`,
        'Tekan ENTER untuk bermain lagi',
      ], PALETTE.good);
    } else {
      drawHud(world);
    }
  }

  return { draw, toField };
}
