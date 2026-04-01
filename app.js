/* ============================================================
   CYCLE WORLD — app.js
   Isometric discipline tracker
   ============================================================ */

'use strict';

// ── DISTRICTS CONFIG ────────────────────────────────────────
const DISTRICTS = [
  {
    hours: 12,
    name: 'Foundation',
    color:      '#4a9eff',
    colorTop:   '#5aadff',
    colorLeft:  '#2a6aaa',
    colorRight: '#1a5090',
    colorDark:  '#0d2040',
    mapX: 350, mapY: 380,
  },
  {
    hours: 24,
    name: 'Control',
    color:      '#4aff9e',
    colorTop:   '#5affae',
    colorLeft:  '#2a8a5a',
    colorRight: '#1a6a40',
    colorDark:  '#0d2018',
    mapX: 530, mapY: 270,
  },
  {
    hours: 48,
    name: 'Endurance',
    color:      '#ffa04a',
    colorTop:   '#ffb05a',
    colorLeft:  '#aa6a2a',
    colorRight: '#8a5010',
    colorDark:  '#201408',
    mapX: 170, mapY: 270,
  },
  {
    hours: 72,
    name: 'Threshold',
    color:      '#b04aff',
    colorTop:   '#c05aff',
    colorLeft:  '#7a2aaa',
    colorRight: '#601090',
    colorDark:  '#180d28',
    mapX: 530, mapY: 160,
  },
  {
    hours: 144,
    name: 'Apex',
    color:      '#ff4a4a',
    colorTop:   '#ff5a5a',
    colorLeft:  '#aa2a2a',
    colorRight: '#901010',
    colorDark:  '#200808',
    mapX: 350, mapY: 80,
  },
];

const TILE_W  = 64;   // isometric tile width (diamond)
const TILE_H  = 32;   // isometric tile height (diamond)
const TILE_Z  = 14;   // pixels per vertical unit

// ── STATE ───────────────────────────────────────────────────
let state = {
  districts: {},        // { [hours]: { cycles: number } }
  activeDistrict: null, // hours of currently active cycle (or null)
  activeStartTime: null // timestamp (ms) when cycle was started
};

// ── PERSISTENCE ─────────────────────────────────────────────
function loadState() {
  try {
    const raw = localStorage.getItem('cycleworld_v1');
    if (raw) Object.assign(state, JSON.parse(raw));
  } catch (_) { /* ignore corrupt data */ }
  // Ensure every district key exists
  for (const d of DISTRICTS) {
    if (!state.districts[d.hours]) state.districts[d.hours] = { cycles: 0 };
  }
}

function saveState() {
  try {
    localStorage.setItem('cycleworld_v1', JSON.stringify(state));
  } catch (_) { /* storage unavailable */ }
}

// ── PROGRESSION LOGIC ───────────────────────────────────────
function getRank(cycles) {
  if (cycles >= 9) return 'Ninth Seal';
  if (cycles >= 6) return 'Sixth Path';
  if (cycles >= 3) return 'Third Gate';
  if (cycles >= 1) return 'Unproven';
  return null;
}

// 0 = empty, 1 = faint flicker, 2 = gate, 3 = path/expanded, 4 = landmark
function structureLevel(cycles) {
  if (cycles >= 9) return 4;
  if (cycles >= 6) return 3;
  if (cycles >= 3) return 2;
  if (cycles >= 1) return 1;
  return 0;
}

function getIdentityString() {
  let best = null, bestCycles = 0, bestHours = 0;
  for (const d of DISTRICTS) {
    const c = state.districts[d.hours]?.cycles || 0;
    if (c >= 3 && (c > bestCycles || (c === bestCycles && d.hours > bestHours))) {
      best = d; bestCycles = c; bestHours = d.hours;
    }
  }
  if (!best) return null;
  return `I hold the ${getRank(bestCycles)} of ${bestHours} hours`;
}

function cyclesOf(hours) {
  return state.districts[hours]?.cycles || 0;
}

// ── CANVAS SETUP ────────────────────────────────────────────
const canvas = document.getElementById('world-canvas');
const ctx    = canvas.getContext('2d');
let   rafId  = null;

// ── ISO DRAWING HELPERS ─────────────────────────────────────

/**
 * Draw the flat diamond "ground tile" face centred at (cx, cy).
 * The top vertex of the diamond is at (cx, cy).
 */
function drawFlatTile(cx, cy, color, alpha) {
  const hw = TILE_W / 2, hh = TILE_H / 2;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(cx,      cy);
  ctx.lineTo(cx + hw, cy + hh);
  ctx.lineTo(cx,      cy + TILE_H);
  ctx.lineTo(cx - hw, cy + hh);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * Draw an isometric box of height `h` units centred at (cx, cy).
 * `cx, cy` is the top vertex of the base diamond.
 */
function drawBox(cx, cy, h, topC, leftC, rightC, alpha, glow) {
  const hw   = TILE_W / 2, hh = TILE_H / 2;
  const boxH = h * TILE_Z;

  ctx.globalAlpha = alpha;
  if (glow > 0) { ctx.shadowBlur = 22 * glow; ctx.shadowColor = topC; }

  // Right face (front-right)
  ctx.beginPath();
  ctx.moveTo(cx + hw,      cy + hh);
  ctx.lineTo(cx,           cy + TILE_H);
  ctx.lineTo(cx,           cy + TILE_H - boxH);
  ctx.lineTo(cx + hw,      cy + hh - boxH);
  ctx.closePath();
  ctx.fillStyle = rightC;
  ctx.fill();

  // Left face (front-left)
  ctx.beginPath();
  ctx.moveTo(cx - hw,      cy + hh);
  ctx.lineTo(cx,           cy + TILE_H);
  ctx.lineTo(cx,           cy + TILE_H - boxH);
  ctx.lineTo(cx - hw,      cy + hh - boxH);
  ctx.closePath();
  ctx.fillStyle = leftC;
  ctx.fill();

  // Top face
  ctx.beginPath();
  ctx.moveTo(cx,           cy - boxH);
  ctx.lineTo(cx + hw,      cy + hh - boxH);
  ctx.lineTo(cx,           cy + TILE_H - boxH);
  ctx.lineTo(cx - hw,      cy + hh - boxH);
  ctx.closePath();
  ctx.fillStyle = topC;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function darken(hex, amt) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  const f = (v) => Math.max(0, Math.round(v * (1 - amt))).toString(16).padStart(2,'0');
  return '#' + f(r) + f(g) + f(b);
}

// ── DISTRICT RENDERING ───────────────────────────────────────
function drawDistrict(d, cycles, isActive, ts) {
  const { mapX: cx, mapY: cy, color, colorTop, colorLeft, colorRight, colorDark, name, hours } = d;
  const level = structureLevel(cycles);
  const pulse = isActive ? (Math.sin(ts * 0.0025) * 0.5 + 0.5) : 0;

  // ── 3x3 ground tiles ──
  for (let dc = -1; dc <= 1; dc++) {
    for (let dr = -1; dr <= 1; dr++) {
      const tx = cx + (dc - dr) * (TILE_W / 2);
      const ty = cy + (dc + dr) * (TILE_H / 2);
      let tileColor = level === 0 ? '#0a0a15' : colorDark;
      let tileAlpha = 0.9;
      if (level === 0) {
        tileAlpha = 0.4 + 0.12 * Math.sin(ts * 0.0008 + dc * 0.7 + dr * 1.3);
      }
      drawFlatTile(tx, ty, tileColor, tileAlpha);
    }
  }

  // ── District label ──
  ctx.globalAlpha = level === 0 ? 0.28 : 0.65;
  ctx.fillStyle   = color;
  ctx.font        = 'bold 10px "Segoe UI",system-ui';
  ctx.textAlign   = 'center';
  ctx.fillText(name.toUpperCase(), cx, cy + TILE_H + 14);
  ctx.font        = '9px "Segoe UI",system-ui';
  ctx.fillStyle   = '#ccccee';
  ctx.fillText(`${hours}h`, cx, cy + TILE_H + 24);
  ctx.globalAlpha = 1;

  if (level === 0) {
    // Faint fog shimmer over empty district
    if (isActive) {
      const gr = ctx.createRadialGradient(cx, cy + TILE_H / 2, 0, cx, cy + TILE_H / 2, TILE_W);
      gr.addColorStop(0, `rgba(${hexR(color)},${hexG(color)},${hexB(color)},${0.12 * pulse})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(cx, cy + TILE_H / 2, TILE_W, TILE_H, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // ── Structures ──
  const sa = (level <= 1) ? (0.4 + 0.35 * Math.sin(ts * 0.0018)) : 1;
  const glow = isActive ? pulse : (level >= 2 ? 0.25 : 0);

  if (level === 1) {
    // Faint single block
    drawBox(cx, cy, 1.2, darken(colorTop, 0.1), darken(colorLeft, 0.1), darken(colorRight, 0.1), sa, glow * 0.5);
  }
  else if (level === 2) {
    // Third Gate — centre pillar + two flanking posts
    drawBox(cx, cy, 2.4, colorTop, colorLeft, colorRight, 1, glow);
    const fl = cx + (TILE_W / 2), fy = cy + (TILE_H / 2);
    const fr = cx - (TILE_W / 2);
    drawBox(fl, fy, 1.5, darken(colorTop, 0.25), darken(colorLeft, 0.25), darken(colorRight, 0.25), 0.85, 0);
    drawBox(fr, fy, 1.5, darken(colorTop, 0.25), darken(colorLeft, 0.25), darken(colorRight, 0.25), 0.85, 0);
  }
  else if (level === 3) {
    // Sixth Path — connecting path tiles + taller tower
    const paths = [{dc:0,dr:-1},{dc:1,dr:0},{dc:-1,dr:0},{dc:0,dr:1}];
    for (const p of paths) {
      const px = cx + (p.dc - p.dr) * (TILE_W / 2);
      const py = cy + (p.dc + p.dr) * (TILE_H / 2);
      drawBox(px, py, 0.4, darken(colorTop, 0.4), darken(colorLeft, 0.4), darken(colorRight, 0.4), 0.8, 0);
    }
    drawBox(cx, cy, 3.2, colorTop, colorLeft, colorRight, 1, glow);
  }
  else if (level === 4) {
    // Ninth Seal — full claimed district + landmark + spire
    // Surrounding blocks
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (dc === 0 && dr === 0) continue;
        const bx = cx + (dc - dr) * (TILE_W / 2);
        const by = cy + (dc + dr) * (TILE_H / 2);
        const bh = (Math.abs(dc) + Math.abs(dr) === 1) ? 1.2 : 0.7;
        drawBox(bx, by, bh, darken(colorTop, 0.3), darken(colorLeft, 0.3), darken(colorRight, 0.3), 0.9, 0);
      }
    }
    // Central landmark
    drawBox(cx, cy, 4.5, colorTop, colorLeft, colorRight, 1, 0.45);
    // Spire
    const spireBase = cy - 4.5 * TILE_Z;
    ctx.globalAlpha = 0.92;
    ctx.shadowBlur   = 18;
    ctx.shadowColor  = color;
    ctx.beginPath();
    ctx.moveTo(cx,      spireBase - 22);
    ctx.lineTo(cx + 9,  spireBase);
    ctx.lineTo(cx - 9,  spireBase);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // ── Rank label above structure ──
  if (cycles >= 3) {
    const topY = cy - structureLabelY(level);
    ctx.globalAlpha = 0.85;
    ctx.shadowBlur  = 10;
    ctx.shadowColor = color;
    ctx.fillStyle   = color;
    ctx.font        = 'bold 9px "Segoe UI",system-ui';
    ctx.textAlign   = 'center';
    ctx.fillText(getRank(cycles).toUpperCase(), cx, topY);
    ctx.shadowBlur  = 0;
    ctx.globalAlpha = 1;
  }
}

function structureLabelY(level) {
  const bases = [0, 20, 42, 60, 90];
  return bases[level] || 0;
}

// ── HEX HELPERS ─────────────────────────────────────────────
function hexR(hex) { return parseInt(hex.slice(1,3),16); }
function hexG(hex) { return parseInt(hex.slice(3,5),16); }
function hexB(hex) { return parseInt(hex.slice(5,7),16); }

// ── WORLD DRAW LOOP ─────────────────────────────────────────
function drawWorld(ts) {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Background fill
  ctx.fillStyle = '#030308';
  ctx.fillRect(0, 0, W, H);

  // Subtle ISO grid lines
  ctx.strokeStyle = 'rgba(20,20,40,0.7)';
  ctx.lineWidth = 0.5;
  const step = TILE_W / 2;
  for (let i = -20; i < 40; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step + H * 0.5, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step - H * 0.5, H);
    ctx.stroke();
  }

  // Faint connection lines between districts when any cycle has been done
  const totalCycles = DISTRICTS.reduce((s, d) => s + cyclesOf(d.hours), 0);
  if (totalCycles > 0) {
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#5858ff';
    ctx.lineWidth   = 1;
    ctx.setLineDash([4, 10]);
    for (let i = 0; i < DISTRICTS.length; i++) {
      for (let j = i + 1; j < DISTRICTS.length; j++) {
        const a = DISTRICTS[i], b = DISTRICTS[j];
        ctx.beginPath();
        ctx.moveTo(a.mapX, a.mapY + TILE_H);
        ctx.lineTo(b.mapX, b.mapY + TILE_H);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Draw districts back-to-front (sort by mapY ascending so back ones render first)
  const sorted = [...DISTRICTS].sort((a, b) => a.mapY - b.mapY);
  for (const d of sorted) {
    drawDistrict(d, cyclesOf(d.hours), state.activeDistrict === d.hours, ts);
  }
}

function startRenderLoop() {
  function frame(ts) {
    drawWorld(ts);
    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);
}

// ── UI HELPERS ───────────────────────────────────────────────
function pad(n) { return String(Math.floor(n)).padStart(2, '0'); }

function formatElapsed(ms) {
  const s = Math.floor(ms / 1000);
  return `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
}

function formatHoursTarget(hours) {
  return `${pad(hours)}:00:00`;
}

// ── UI UPDATE ───────────────────────────────────────────────
function updateIdentityDisplay() {
  const s = getIdentityString();
  const el = document.getElementById('identity-text');
  el.textContent = s || 'Begin your first cycle to establish identity.';
  el.style.color  = s ? '#e0e0f0' : '';
}

function updateActiveCyclePanel() {
  const selPanel    = document.getElementById('trial-selection');
  const activePanel = document.getElementById('active-cycle-panel');

  if (!state.activeDistrict) {
    activePanel.classList.add('hidden');
    selPanel.classList.remove('hidden');
    return;
  }

  activePanel.classList.remove('hidden');
  selPanel.classList.add('hidden');

  const d       = DISTRICTS.find(x => x.hours === state.activeDistrict);
  const elapsed = Date.now() - state.activeStartTime;
  const target  = state.activeDistrict * 3600 * 1000;
  const pct     = Math.min(1, elapsed / target);
  const done    = elapsed >= target;

  document.getElementById('active-district-name').innerHTML =
    `<span style="color:${d.color}">${d.name} District</span> &mdash; ${d.hours}h Trial`;

  const timerEl = document.getElementById('timer-display');
  timerEl.textContent = formatElapsed(elapsed);
  timerEl.style.color  = done ? d.color : '#e0e0f0';

  document.getElementById('timer-target').textContent =
    done ? `Target ${formatHoursTarget(d.hours)} reached — ready to complete!`
         : `Target: ${formatHoursTarget(d.hours)}`;

  document.getElementById('progress-bar').style.width      = `${(pct * 100).toFixed(3)}%`;
  document.getElementById('progress-bar').style.background = d.color;

  const completeBtn = document.getElementById('complete-cycle-btn');
  completeBtn.disabled = !done;

  document.getElementById('completion-note').textContent = done
    ? 'Duration complete. Confirm completion to build your world.'
    : `${formatElapsed(target - elapsed)} remaining`;
}

function updateTrialButtons() {
  document.querySelectorAll('.trial-btn').forEach(btn => {
    const h = parseInt(btn.dataset.hours, 10);
    const c = cyclesOf(h);
    const cycleEl = document.getElementById(`cycles-${h}`);
    if (cycleEl) cycleEl.textContent = `${c} cycle${c !== 1 ? 's' : ''}`;

    btn.classList.toggle('running', state.activeDistrict === h);
    btn.disabled = state.activeDistrict !== null;
  });
}

function updateProgressionPanel() {
  const container = document.getElementById('district-progress-list');
  container.innerHTML = '';

  for (const d of DISTRICTS) {
    const c    = cyclesOf(d.hours);
    const rank = getRank(c);
    const next = c < 3 ? 3 : c < 6 ? 6 : c < 9 ? 9 : 9;
    const pct  = c >= 9 ? 1 : c / next;

    const item = document.createElement('div');
    item.className = 'dp-item';
    item.innerHTML = `
      <div class="dp-header">
        <span class="dp-name" style="color:${d.color}">${d.name} (${d.hours}h)</span>
        <span class="dp-rank">${rank || '—'}</span>
      </div>
      <div class="dp-bar-wrap">
        <div class="dp-bar-fill" style="width:${(pct*100).toFixed(1)}%;background:${d.color}"></div>
      </div>
      <span class="dp-cycles">${c} cycle${c !== 1 ? 's' : ''}${c < 9 ? ` · next milestone at ${next}` : ' · Ninth Seal achieved'}</span>
    `;
    container.appendChild(item);
  }
}

function updateUI() {
  updateIdentityDisplay();
  updateActiveCyclePanel();
  updateTrialButtons();
  updateProgressionPanel();
}

// ── CYCLE LOGIC ──────────────────────────────────────────────
function startCycle(hours) {
  if (state.activeDistrict !== null) return;
  state.activeDistrict  = hours;
  state.activeStartTime = Date.now();
  saveState();
  updateUI();
}

function completeCycle() {
  if (!state.activeDistrict) return;
  const elapsed = Date.now() - state.activeStartTime;
  const target  = state.activeDistrict * 3600 * 1000;
  if (elapsed < target) return;                    // guard: not yet done

  state.districts[state.activeDistrict].cycles++;
  state.activeDistrict  = null;
  state.activeStartTime = null;
  saveState();
  updateUI();
}

function abandonCycle() {
  if (!state.activeDistrict) return;
  state.activeDistrict  = null;
  state.activeStartTime = null;
  saveState();
  updateUI();
}

// ── TIMER TICK ───────────────────────────────────────────────
function startTimerTick() {
  setInterval(() => {
    if (state.activeDistrict !== null) updateActiveCyclePanel();
  }, 1000);
}

// ── EVENT LISTENERS ──────────────────────────────────────────
function setupEvents() {
  document.querySelectorAll('.trial-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const h = parseInt(btn.dataset.hours, 10);
      if (state.activeDistrict === null) startCycle(h);
    });
  });

  document.getElementById('complete-cycle-btn').addEventListener('click', completeCycle);

  document.getElementById('abandon-cycle-btn').addEventListener('click', () => {
    if (window.confirm('Abandon this cycle? Only the current in-progress cycle will be lost — all completed cycles and structures remain.')) abandonCycle();
  });
}

// ── INIT ─────────────────────────────────────────────────────
function init() {
  loadState();
  setupEvents();
  updateUI();
  startRenderLoop();
  startTimerTick();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
