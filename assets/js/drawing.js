/* The drawing on the home page. The method, the helpers and the department map come from the MAS-AI website
   (src/components/home/stage/field.ts and systems.ts); the world in it is Daena's.
   Colour is a state: gold = a person decides, cyan = Daena at work, green = done, orange = stopped or refused. */
(function () {
'use strict';

const TOPO = {
  core: [0.5812, 0.5906],
  faculties: [[0.5835, 0.5122], [0.624, 0.5539], [0.6243, 0.636], [0.5835, 0.6772], [0.5428, 0.636], [0.5428, 0.5534]],
  departments: [
    [0.5826, 0.4045], [0.6468, 0.4422], [0.6852, 0.5353], [0.686, 0.6527], [0.6467, 0.7471],
    [0.5831, 0.7834], [0.5203, 0.747], [0.4797, 0.6532], [0.4813, 0.5364], [0.5203, 0.4423],
  ],
  rings: [0.155, 0.176],
};
const OPS = 5;
const BOX = { w: 108, h: 40 }; const SHOT_ASPECT = 913 / 1600; const labelWidths = new Map();
if (document.fonts) document.fonts.ready.then(() => labelWidths.clear());

function smooth(e0, e1, x) {
 const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

function bez(p0, p1, p2, p3, t) {
  const u = 1 - t
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y }
}

function prng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function computeView(w, h) {
 const phone = w < 900
  if (phone) {
    // The stage is a short opaque panel on phones (stage.css); the copy slides under it.
    const g = w < 400 ? 16 : 24
    const area = { x: g, y: 8, w: w - 2 * g, h: h - 16 }
    const pw = Math.min(area.w, area.h / SHOT_ASPECT)
    const ph = pw * SHOT_ASPECT
    return { w, h, phone, area, proof: { x: area.x + (area.w - pw) / 2, y: area.y + (area.h - ph) / 2, w: pw, h: ph } }
  }
  // Mirrors .wrap (max 1320, --gutter) and .stage__copy (min(42vw, 560px)) in stage.css.
  const gutter = clamp(9.6 + 0.018 * w, 16, 32)
  const wrapLeft = Math.max(0, (w - 1320) / 2) + gutter
  const copyRight = wrapLeft + Math.min(w * 0.42, 560)
  const area = { x: copyRight + 24, y: 40, w: w - gutter - copyRight - 24, h: h - 80 }
  const pw = Math.min(area.w, 640)
  const ph = pw * SHOT_ASPECT
  return { w, h, phone, area, proof: { x: area.x + (area.w - pw) / 2, y: area.y + (area.h - ph) / 2, w: pw, h: ph } }
}

function topoPoint(v, f) {
  return { x: v.proof.x + f[0] * v.proof.w, y: v.proof.y + f[1] * v.proof.h }
}

function withAlpha(color, a) {
 const m = /^#([0-9a-f]{6})$/i.exec(color.trim())
  if (!m || a >= 1) return color
  const n = parseInt(m[1], 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${clamp(a).toFixed(3)})`
}

function roundRect(ctx, x, y, w, h, r) {
 ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function glyph(ctx, pal, kind, p, w, ink) {
 const h = w * 0.68
  const x = p.x - w / 2, y = p.y - h / 2
  roundRect(ctx, x, y, w, h, Math.min(3, w * 0.15))
  ctx.fillStyle = pal.ground
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.beginPath()
  if (kind === 'lead') {
    ctx.arc(p.x, p.y, w * 0.13, 0, Math.PI * 2)
    ctx.fillStyle = ink
    ctx.fill()
    return
  }
  if (kind === 'message') {
    ctx.moveTo(x + 1.5, y + 1.5)
    ctx.lineTo(p.x, p.y + h * 0.12)
    ctx.lineTo(x + w - 1.5, y + 1.5)
  } else if (kind === 'row') {
    ctx.moveTo(x + w * 0.2, p.y - h * 0.15)
    ctx.lineTo(x + w * 0.8, p.y - h * 0.15)
    ctx.moveTo(x + w * 0.2, p.y + h * 0.18)
    ctx.lineTo(x + w * 0.62, p.y + h * 0.18)
  } else if (kind === 'booking') {
    ctx.moveTo(x, y + h * 0.3)
    ctx.lineTo(x + w, y + h * 0.3)
    ctx.moveTo(p.x + w * 0.12, p.y + h * 0.16)
    ctx.arc(p.x, p.y + h * 0.16, w * 0.12, 0, Math.PI * 2)
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.moveTo(x + w * 0.22, y + h * (0.3 + i * 0.2))
      ctx.lineTo(x + w * (i === 2 ? 0.5 : 0.78), y + h * (0.3 + i * 0.2))
    }
  }
  ctx.stroke()
}

function stationSize(ctx, pal, label, s, phone) {
 const px = phone ? 11 : 12.5
  const font = `600 ${px}px ${pal.sans}`
  const key = `${font}\n${label}`
  let tw = labelWidths.get(key)
  if (tw === undefined) {
    ctx.save()
    ctx.font = font
    tw = ctx.measureText(label).width
    ctx.restore()
    labelWidths.set(key, tw)
  }
  return { w: Math.max(BOX.w * s, tw + 18), h: Math.max(BOX.h * s, px + 12), px }
}

function station(ctx, pal, label, p, s, phone, opts = {}) {
 const { w, h, px } = stationSize(ctx, pal, label, s, phone)
  ctx.save()
  ctx.globalAlpha *= opts.alpha ?? 1
  ctx.font = `600 ${px}px ${pal.sans}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  roundRect(ctx, p.x - w / 2, p.y - h / 2, w, h, 6)
  ctx.fillStyle = pal.panel
  ctx.fill()
  ctx.strokeStyle = opts.stroke ?? pal.line2
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = pal.text
  ctx.fillText(label, p.x, p.y + 0.5)
  if (opts.status && opts.status > 0.01) {
    ctx.globalAlpha *= opts.status
    ctx.beginPath()
    ctx.arc(p.x + w / 2 - 7, p.y - h / 2 + 7, 3, 0, Math.PI * 2)
    ctx.fillStyle = pal.ok
    ctx.fill()
  }
  ctx.restore()
  return { w, h }
}

function check(ctx, x, y, size, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + size * 0.35, y + size * 0.35)
  ctx.lineTo(x + size, y - size * 0.45)
  ctx.stroke()
}

function cloudPath(ctx, x, y, w, h) {
  const b = y + h
  ctx.beginPath()
  ctx.moveTo(x + w * 0.12, b)
  ctx.lineTo(x + w * 0.88, b)
  ctx.bezierCurveTo(x + w * 1.02, b, x + w * 1.03, y + h * 0.42, x + w * 0.85, y + h * 0.4)
  ctx.bezierCurveTo(x + w * 0.86, y + h * 0.02, x + w * 0.57, y - h * 0.06, x + w * 0.5, y + h * 0.17)
  ctx.bezierCurveTo(x + w * 0.41, y - h * 0.02, x + w * 0.15, y + h * 0.08, x + w * 0.17, y + h * 0.42)
  ctx.bezierCurveTo(x - w * 0.02, y + h * 0.44, x - w * 0.03, b, x + w * 0.12, b)
  ctx.closePath()
}

function drawTopology(ctx, v, pal, P) {
  const pt = (f                   ) => topoPoint(v, f)
  const core = pt(TOPO.core)
  const unit = v.proof.w / 960
  ctx.save()
  ctx.globalAlpha = P.topo
  ctx.lineCap = 'round'

  const ringDots        = []
  TOPO.rings.forEach((rf, ri) => {
    const n = ri === 0 ? 38 : 46
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ri * 0.07
      ringDots.push({ x: core.x + Math.cos(a) * rf * v.proof.w, y: core.y + Math.sin(a) * rf * v.proof.w * 0.94 })
    }
  })

  ctx.strokeStyle = withAlpha(pal.text2, 0.16 * P.ring)
  ctx.lineWidth = 0.8
  ctx.beginPath()
  TOPO.departments.forEach((d) => {
    const p = pt(d)
    ringDots
      .map((r) => ({ r, d: Math.hypot(r.x - p.x, r.y - p.y) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4)
      .forEach(({ r }) => {
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(r.x, r.y)
      })
  })
  ctx.stroke()
  ctx.fillStyle = withAlpha(pal.text3, P.ring)
  for (const r of ringDots) {
    ctx.beginPath()
    ctx.arc(r.x, r.y, Math.max(1.2, 2.2 * unit), 0, Math.PI * 2)
    ctx.fill()
  }

  const grow = smooth(0, 0.7, P.grow)
  ctx.strokeStyle = withAlpha(pal.gold, 0.45)
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const f of [...TOPO.faculties, ...TOPO.departments]) {
    const p = pt(f)
    ctx.moveTo(core.x, core.y)
    ctx.lineTo(lerp(core.x, p.x, grow), lerp(core.y, p.y, grow))
  }
  ctx.stroke()

  TOPO.departments.forEach((d, i) => {
    const p = pt(d)
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.max(3.5, (i === OPS ? 8 : 6) * unit), 0, Math.PI * 2)
    ctx.fillStyle = pal.ground
    ctx.fill()
    ctx.strokeStyle = i === OPS ? pal.gold : pal.text2
    ctx.lineWidth = i === OPS ? 1.6 : 1
    ctx.stroke()
  })
  ctx.fillStyle = pal.gold
  for (const f of TOPO.faculties) {
    const p = pt(f)
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.max(2.5, 5 * unit), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(core.x, core.y, Math.max(5, 12 * unit), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function hexNode(ctx, pal, p, r, text) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = pal.panel
  ctx.fill()
  ctx.strokeStyle = pal.gold
  ctx.lineWidth = 1.6
  ctx.stroke()
  label(ctx, pal, text, p, pal.gold, Math.max(9, Math.min(12, r * 0.42)))
}

// ---------------------------------------------------------------- Daena's world

const WORLD = { w: 1000, h: 620 };
const INTRO_END = 7.5;
const YOU = { x: 88, y: 330 };
const DAENA = { x: 390, y: 330, w: 200, h: 124 };
const GATE = { x: 590, y: 268, w: 184, h: 124 };
const ENDS = { send: { x: 925, y: 262, label: 'Send' }, del: { x: 925, y: 398, label: 'Delete' } };
const TOOLS = {
  mail: { x: 165, y: 128, label: 'Email', notes: ['Mara\u2019s message'] },
  files: { x: 322, y: 92, label: 'Files', notes: ['refund-policy.txt', 'orders.csv'] },
  web: { x: 480, y: 92, label: 'Web', idle: 'not needed' },
  cmd: { x: 637, y: 128, label: 'Commands', idle: 'not needed' },
};
const PHONE_X = { mail: 175, files: 395, web: 610 };
const toolIds = (phone) => (phone ? ['mail', 'files', 'web'] : ['mail', 'files', 'web', 'cmd']);
const toolPos = (id, phone) => (phone ? { x: PHONE_X[id], y: 105 } : TOOLS[id]);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Every path in the drawing, as a bezier in world units. */
function path(id, phone) {
  const L = DAENA.x - DAENA.w / 2, R = DAENA.x + DAENA.w / 2, T = DAENA.y - DAENA.h / 2;
  if (id === 'ask') { const a = { x: YOU.x + 30, y: YOU.y }, b = { x: L, y: YOU.y }; return [a, { x: lerp(a.x, b.x, .33), y: a.y }, { x: lerp(a.x, b.x, .66), y: a.y }, b]; }
  if (id === 'hold') { const a = { x: R, y: DAENA.y }, b = { x: GATE.x, y: DAENA.y }; return [a, { x: lerp(a.x, b.x, .33), y: a.y }, { x: lerp(a.x, b.x, .66), y: a.y }, b]; }
  if (id === 'yes') return [{ x: YOU.x, y: YOU.y + 34 }, { x: YOU.x + 20, y: 560 }, { x: GATE.x + GATE.w / 2 - 20, y: 560 }, { x: GATE.x + GATE.w / 2, y: GATE.y + GATE.h }];
  if (id === 'send' || id === 'del') { const a = { x: GATE.x + GATE.w, y: DAENA.y }, b = ENDS[id], m = (a.x + b.x) / 2 - 20; return [a, { x: m, y: a.y }, { x: m, y: b.y }, { x: b.x - 54, y: b.y }]; }
  const ids = toolIds(phone), i = ids.indexOf(id), q = toolPos(id, phone);
  const x = L + DAENA.w * (i + 1) / (ids.length + 1);
  return [{ x, y: T }, { x, y: T - 76 }, { x: q.x, y: q.y + 96 }, { x: q.x, y: q.y + 20 }];
}
const at = (id, phone, t) => { const c = path(id, phone); return bez(c[0], c[1], c[2], c[3], clamp(t)); };

/** Every scroll- and time-driven quantity. Block k of the page is centred at G = k. */
function phases(G, intro = INTRO_END) {
  const alone = smooth(.3, .65, G) * (1 - smooth(4.1, 4.45, G));
  return {
    isolate: smooth(3, 4.5, intro) * (1 - smooth(.08, .4, G)),
    lens: smooth(3, 4, intro) * (1 - smooth(.1, .4, G)),
    loop: smooth(6, 7.3, intro),
    alone, live: 1 - alone,
    ask: smooth(.4, .75, G) * (1 - smooth(1.25, 1.5, G)),
    toDaena: smooth(.95, 1.3, G),
    mail: smooth(1.35, 1.6, G), files: smooth(1.6, 1.86, G), draft: smooth(1.84, 1.98, G),
    notes: 1 - smooth(2.25, 2.5, G),
    toGate: smooth(2.12, 2.5, G),
    card: smooth(2.45, 2.75, G) * (1 - smooth(3.2, 3.5, G)),
    model: smooth(3.35, 3.7, G) * (1 - smooth(4.2, 4.5, G)),
    shrink: smooth(5.1, 5.45, G), grow: smooth(5.2, 5.45, G), ring: smooth(5.35, 5.55, G),
    topo: smooth(5.2, 5.45, G) * (1 - smooth(5.7, 5.9, G)),
    world: 1 - smooth(5.4, 5.55, G), shot: smooth(5.55, 5.8, G),
  };
}

/** Where the camera rests at each block, and how far it is pushed in. */
const SHOTS = [
  { x: 505, y: 325, z: 1 }, { x: 262, y: 300, z: 1.45 }, { x: 400, y: 222, z: 1.22 },
  { x: 700, y: 335, z: 1.5 }, { x: 390, y: 420, z: 1.2 }, { x: 505, y: 325, z: 1 }, { x: 500, y: 310, z: 1 },
];
const PHONE_SHOTS = [
  { x: 505, y: 310, z: 1 }, { x: 250, y: 290, z: 1.9 }, { x: 392, y: 235, z: 1.55 },
  { x: 720, y: 335, z: 1.75 }, { x: 390, y: 425, z: 1.35 }, { x: 505, y: 310, z: 1 }, { x: 500, y: 310, z: 1 },
];
function camera(v, G, P) {
  const shots = v.phone ? PHONE_SHOTS : SHOTS;
  const k = Math.min(shots.length - 2, Math.floor(G)), t = smooth(.15, .85, G - k);
  const a = shots[k], b = shots[k + 1];
  const fit = Math.min(v.area.w / WORLD.w, v.area.h / WORLD.h) * (v.phone ? 1 : .98);
  const cam = { cx: lerp(a.x, b.x, t), cy: lerp(a.y, b.y, t), s: fit * lerp(a.z, b.z, t), ox: v.area.x + v.area.w / 2, oy: v.area.y + v.area.h / 2 };
  if (P.shrink > 0) {
    // Pull back: the whole job becomes one department in Daena's own map.
    const ops = topoPoint(v, TOPO.departments[OPS]);
    cam.s = fit * Math.pow(30 / WORLD.w / fit, P.shrink);
    cam.ox = lerp(cam.ox, ops.x, P.shrink);
    cam.oy = lerp(cam.oy, ops.y, P.shrink);
  }
  return cam;
}
const toScreen = (c, p) => ({ x: c.ox + (p.x - c.cx) * c.s, y: c.oy + (p.y - c.cy) * c.s });

/** Screen point the line from the headline lands on: you, the person who says yes. */
function youPoint(v, G) {
  const cam = camera(v, G, phases(G)), p = toScreen(cam, YOU);
  return { x: p.x, y: p.y, r: Math.max(13, 24 * cam.s) + 5 };
}
function gateRest(v, G) { return toScreen(camera(v, G, phases(G)), { x: GATE.x + GATE.w / 2, y: GATE.y + GATE.h / 2 }); }
function worldRect(v, G) {
  const cam = camera(v, G, phases(G)), a = toScreen(cam, { x: 40, y: 60 }), b = toScreen(cam, { x: 985, y: 560 });
  return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
}

// ---------------------------------------------------------------- the running example

const JOBS = [
  { ask: 'reply to Mara', use: ['mail', 'files'], end: 'send', hold: 'send the reply', yes: 'sent the reply', no: 'kept the reply as a draft' },
  { ask: 'sum up a contract', use: ['files'], yes: 'finished the summary' },
  { ask: 'clear old backups', use: ['files', 'cmd'], end: 'del', hold: 'delete 3 files', yes: 'deleted 3 files', no: 'left the files alone' },
  { ask: 'compare two suppliers', use: ['web', 'web'], yes: 'finished the comparison' },
  { ask: 'send the quote', use: ['files', 'mail'], end: 'send', hold: 'send the quote', yes: 'sent the quote', no: 'kept the quote as a draft' },
];
const TIMES = { ask: 1.3, tool: .85, hold: .8, pass: 1.1, back: 1.2, pulse: 1.9 };

function createSim(n, seed = 11) {
  const rnd = prng(seed);
  return { rnd, clock: 0, wait: 1.4, next: 0, queue: [], pulse: null, events: [], items: Array.from({ length: n }, (_, i) => ({ st: 'wait', s: 0, t: i * 1.15 + rnd() * .5, job: JOBS[0], step: 0 })) };
}
function say(sim, who, what) { sim.events.push({ at: sim.clock, who, what }); if (sim.events.length > 24) sim.events.shift(); }

function stepSim(sim, dt, phone) {
  sim.clock += dt; sim.wait -= dt;
  if (!sim.pulse && sim.queue.length && sim.wait <= 0) sim.pulse = { s: 0, no: sim.rnd() < .2 };
  if (sim.pulse) {
    sim.pulse.s += dt / TIMES.pulse;
    if (sim.pulse.s >= 1) {
      const it = sim.items[sim.queue.shift()];
      it.st = sim.pulse.no ? 'refused' : 'pass'; it.s = 0;
      say(sim, 'you', sim.pulse.no ? 'said no' : 'said yes');
      sim.pulse = null; sim.wait = 1.3;
    }
  }
  sim.items.forEach((it, id) => {
    if (it.st === 'wait') {
      it.t -= dt;
      if (it.t <= 0 && sim.queue.length < 4) { it.job = JOBS[sim.next++ % JOBS.length]; it.step = 0; it.st = 'ask'; it.s = 0; say(sim, 'you', 'asked: ' + it.job.ask); }
    } else if (it.st === 'ask') {
      it.s += dt / TIMES.ask; if (it.s >= 1) { it.st = 'out'; it.s = 0; }
    } else if (it.st === 'out' || it.st === 'in') {
      it.s += dt / TIMES.tool;
      if (it.s < 1) return;
      it.s = 0;
      if (it.st === 'out') { it.st = 'in'; return; }
      it.step++;
      if (it.step < it.job.use.length) it.st = 'out';
      else if (it.job.end) it.st = 'hold';
      else { it.st = 'back'; say(sim, 'Daena', it.job.yes); }
    } else if (it.st === 'hold') {
      it.s += dt / TIMES.hold; if (it.s >= 1) { it.st = 'queue'; sim.queue.push(id); say(sim, 'Daena', 'asks to ' + it.job.hold); }
    } else if (it.st === 'pass' || it.st === 'refused' || it.st === 'back') {
      it.s += dt / TIMES[it.st === 'pass' ? 'pass' : 'back'];
      if (it.s < 1) return;
      if (it.st === 'pass') say(sim, 'Daena', it.job.yes);
      if (it.st === 'refused') say(sim, 'Daena', it.job.no);
      it.st = 'wait'; it.t = .6 + sim.rnd() * 1.6;
    }
  });
}
function warmSim(n, phone) { const sim = createSim(n); for (let i = 0; i < 30 * 14; i++) stepSim(sim, 1 / 30, phone); return sim; }

const slot = (i, phone) => ({ x: GATE.x + (phone ? 40 + (i % 2) * 90 : 22), y: GATE.y + (phone ? 38 + Math.floor(i / 2) * 50 : 24 + i * 26) });

// ---------------------------------------------------------------- drawing

function stroke(ctx, cam, c, from = 0, to = 1) {
  const n = Math.max(2, Math.ceil(30 * (to - from)));
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const p = toScreen(cam, bez(c[0], c[1], c[2], c[3], from + (i / n) * (to - from)));
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
}
function text(ctx, s, x, y, font, color, align = 'left', base = 'middle') {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function chip(ctx, pal, s, right, y, px, mode) {
  ctx.font = `500 ${px}px ${pal.mono}`;
  const w = ctx.measureText(s).width + 12, h = px + 8;
  roundRect(ctx, right - w, y - h / 2, w, h, 4);
  ctx.fillStyle = mode === 'ok' ? pal.ok : pal.panel; ctx.fill();
  ctx.strokeStyle = mode === 'ok' ? pal.ok : mode === 'gold' ? pal.gold : pal.lineUi; ctx.lineWidth = 1; ctx.stroke();
  text(ctx, s, right - w / 2, y + .5, ctx.font, mode === 'ok' ? pal.ground : mode === 'gold' ? pal.gold : pal.text2, 'center');
}

/** One frame of the story at scroll position G. Returns the phases, so the page can move its own layers with it. */
function drawField(ctx, v, pal, sim, G, o = {}) {
  const P = phases(G, o.intro ?? INTRO_END), cam = camera(v, G, P);
  ctx.clearRect(0, 0, v.w, v.h);
  if (P.world > .001) {
    ctx.save(); ctx.globalAlpha = P.world;
    drawWorld(ctx, v, pal, sim, P, cam, G, o);
    ctx.restore();
    if (!v.phone && !o.still) {
      // The drawing never sits behind the words: it fades out before the copy column.
      const x0 = v.area.x - 56, x1 = v.area.x + 30, g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(0, 0, x1, v.h); ctx.restore();
    }
  }
  if (P.topo > .001) drawTopology(ctx, v, pal, P);
  return P;
}

function drawWorld(ctx, v, pal, sim, P, cam, G, o) {
  const phone = v.phone, S = (p) => toScreen(cam, p), px = phone ? 9.5 : 11;
  const mono = `500 ${px}px ${pal.mono}`, sans = (n, w = 600) => `${w} ${n}px ${pal.sans}`;
  const said = o.said || null, saidT = said ? clamp((o.saidT ?? 1)) : 0;
  const itemW = clamp(cam.s * 19, 7, 22);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // How much each part matters at this point of the story.
  const others = 1 - .62 * P.isolate;
  const dim = {
    you: Math.max(.16, 1 - .84 * smooth(1.2, 1.7, G) + .84 * smooth(4.2, 4.6, G)),
    tools: Math.max(.16, others * (1 - .84 * smooth(.35, .7, G)) + .84 * smooth(1.15, 1.45, G) - .84 * smooth(2.2, 2.6, G) + .84 * smooth(4.2, 4.6, G)),
    gate: Math.max(.16, 1 - .84 * smooth(.35, .7, G) + .84 * smooth(2.1, 2.45, G) - .84 * smooth(3.2, 3.6, G) + .84 * smooth(4.2, 4.6, G)),
    daena: others,
  };
  for (const k in dim) dim[k] = clamp(dim[k]);

  // Paths
  const line = (id, color, a, w = 1, dash = [], f = 0, t = 1) => {
    if (a <= .01) return;
    ctx.strokeStyle = withAlpha(color, a); ctx.lineWidth = w; ctx.setLineDash(dash);
    stroke(ctx, cam, path(id, phone), f, t); ctx.setLineDash([]);
  };
  line('ask', pal.text2, .5 * dim.you);
  for (const id of toolIds(phone)) line(id, pal.text2, .32 * dim.tools);
  line('hold', pal.text2, .5 * dim.gate);
  line('send', pal.text2, .45 * dim.gate); line('del', pal.text2, .45 * dim.gate);
  line('yes', pal.gold, .3 * dim.gate * Math.max(dim.you, .3) * (1 - P.model), 1, [4, 5]);
  if (P.loop > 0 && P.live > .01) line('yes', pal.gold, .95 * P.live * Math.min(dim.you, dim.gate), 1.8, [], 0, P.loop);

  // What this one job used, traced as you scroll.
  if (P.alone > .01) {
    line('ask', pal.cyan, P.alone * dim.you, 1.6, [], 0, P.toDaena);
    line('mail', pal.cyan, P.alone * dim.tools * P.notes, 1.6, [], 0, clamp(P.mail * 2));
    line('files', pal.cyan, P.alone * dim.tools * P.notes, 1.6, [], 0, clamp(P.files * 2));
    line('hold', pal.cyan, P.alone * dim.gate, 1.6, [], 0, P.toGate);
  }

  // Names on the lines, wide screens only
  if (!phone) {
    const q = S(at('yes', phone, .5));
    text(ctx, 'your yes, or your no', q.x, q.y + 16, mono, withAlpha(pal.gold, .9 * P.loop * P.live * dim.gate), 'center');
  }

  // Work moving through
  if (P.live > .01) {
    ctx.save(); ctx.globalAlpha *= P.live;
    sim.items.forEach((it, id) => {
      let p = null, ink = pal.cyan, a = 1, kind = 'row';
      if (it.st === 'ask') { p = at('ask', phone, it.s); ink = pal.text2; kind = 'message'; }
      else if (it.st === 'out' || it.st === 'in') { let u = it.job.use[it.step]; if (phone && u === 'cmd') u = 'web'; p = at(u, phone, it.st === 'out' ? it.s : 1 - it.s); a = dim.tools; }
      else if (it.st === 'hold') { p = at('hold', phone, it.s); ink = pal.gold; }
      else if (it.st === 'pass') { p = at(it.job.end, phone, it.s); ink = pal.ok; }
      else if (it.st === 'refused') { p = at('hold', phone, 1 - it.s); ink = pal.friction; }
      else if (it.st === 'back') { p = at('ask', phone, 1 - it.s); ink = pal.ok; }
      if (p) glyph(ctx, pal, kind, S(p), itemW, withAlpha(ink, a));
    });
    if (sim.pulse) {
      const p = S(at('yes', phone, sim.pulse.s));
      ctx.beginPath(); ctx.arc(p.x, p.y, phone ? 3.5 : 4.5, 0, Math.PI * 2); ctx.fillStyle = sim.pulse.no ? pal.friction : pal.gold; ctx.fill();
    }
    ctx.restore();
  }

  // Tools
  for (const id of toolIds(phone)) {
    const t = TOOLS[id], q = S(toolPos(id, phone)), used = id === 'mail' ? P.mail > .5 : id === 'files' ? P.files > .5 : false;
    const on = P.alone > .5 && used && P.notes > .3;
    const a = P.alone > .5 && t.idle ? dim.tools * .6 : dim.tools;
    const box = station(ctx, pal, t.label, q, cam.s, phone, { alpha: a, stroke: on ? pal.cyan : undefined });
    if (P.alone > .01 && G < 3) {
      const show = (t.idle ? smooth(1.75, 1.95, G) : id === 'mail' ? smooth(.4, .6, P.mail) : smooth(.4, .6, P.files)) * P.notes * P.alone;
      const lines = t.idle ? (phone ? [] : [t.idle]) : t.notes;
      lines.forEach((s, i) => text(ctx, s, q.x, q.y - box.h / 2 - 10 - i * (px + 4), mono, withAlpha(t.idle ? pal.text3 : pal.cyan, show), 'center'));
    }
  }

  // Where things leave for good
  for (const id of ['send', 'del']) {
    const e = ENDS[id], done = id === 'send' && said === 'yes' && saidT > .9 && P.card > .2;
    const b = station(ctx, pal, e.label, S(e), cam.s, phone, { alpha: dim.gate, stroke: done ? pal.ok : undefined });
    if (done) text(ctx, 'sent to Mara', S(e).x, S(e).y - b.h / 2 - 11, mono, withAlpha(pal.ok, P.card), 'center');
  }
  if (!phone && P.live > .01) text(ctx, 'can\u2019t be undone', S({ x: 925, y: 330 }).x, S({ x: 925, y: 330 }).y, mono, withAlpha(pal.text3, .9 * P.live * dim.gate), 'center');

  drawYou(ctx, pal, S(YOU), Math.max(13, 24 * cam.s), dim.you, sim.queue.length > 0 && P.live > .5, sans(phone ? 11 : 12.5));
  if (P.ask > .01) drawRequest(ctx, v, pal, S, P, cam, sans, mono, phone);
  if (P.model > .01) drawModels(ctx, v, pal, P, S, cam, o.deploy, mono, px, sans);
  drawDaena(ctx, v, pal, P, S, cam, G, dim.daena, said, sim);
  drawGate(ctx, v, pal, sim, P, S, cam, G, dim.gate, said, saidT, mono, px, sans, itemW, o.lens);

  // The one job's own token
  if (P.alone > .5) {
    let p = null, ink = pal.cyan;
    if (P.toDaena > .01 && P.toDaena < .99) p = at('ask', phone, P.toDaena);
    else if (P.mail > .01 && P.mail < .99) p = at('mail', phone, 1 - Math.abs(P.mail * 2 - 1));
    else if (P.files > .01 && P.files < .99) p = at('files', phone, 1 - Math.abs(P.files * 2 - 1));
    else if (P.toGate > .01 && P.toGate < .99) { p = at('hold', phone, P.toGate); ink = pal.gold; }
    else if (said === 'yes' && saidT < 1 && P.card > .2) { p = at('send', phone, saidT); ink = pal.ok; }
    else if (said === 'no' && saidT < 1 && P.card > .2) { p = at('hold', phone, 1 - saidT); ink = pal.friction; }
    if (p) glyph(ctx, pal, 'message', S(p), Math.max(12, itemW), ink);
  }

  // The lens rests on the gate and follows a mouse
  if (o.lens && P.lens > .01) {
    const l = o.lens;
    ctx.save(); ctx.globalAlpha *= P.lens;
    ctx.strokeStyle = pal.lineUi; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(l.x + Math.cos(a) * (l.r - 7), l.y + Math.sin(a) * (l.r - 7)); ctx.lineTo(l.x + Math.cos(a) * (l.r + 5), l.y + Math.sin(a) * (l.r + 5)); }
    ctx.stroke(); ctx.restore();
  }
}

function drawYou(ctx, pal, p, r, alpha, asked, font) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fillStyle = pal.panel; ctx.fill();
  ctx.strokeStyle = asked ? pal.gold : pal.lineUi; ctx.lineWidth = asked ? 1.8 : 1.2; ctx.stroke();
  ctx.strokeStyle = pal.text; ctx.lineWidth = 1.4; ctx.beginPath();
  ctx.arc(p.x, p.y - r * .24, r * .26, 0, Math.PI * 2);
  ctx.moveTo(p.x - r * .5, p.y + r * .55); ctx.quadraticCurveTo(p.x, p.y + r * .02, p.x + r * .5, p.y + r * .55); ctx.stroke();
  text(ctx, 'You', p.x, p.y - r - 12, font, pal.text, 'center');
  ctx.restore();
}

/** Block 1: the request, in the words a person would use. */
function drawRequest(ctx, v, pal, S, P, cam, sans, mono, phone) {
  const lines = ['Mara wants a refund for order 1042.', 'Check our policy and write back.'];
  const n = phone ? 10.5 : 13.5, pad = phone ? 9 : 14, lh = n * 1.5;
  ctx.save(); ctx.globalAlpha *= P.ask;
  ctx.font = sans(n, 500);
  const w = Math.max(...lines.map((s) => ctx.measureText(s).width)) + pad * 2, h = lh * 2 + pad * 1.6;
  const a = S(YOU), x = Math.min(a.x - 24, v.area.x + v.area.w - w - 4), y = a.y - Math.max(13, 24 * cam.s) - (phone ? 22 : 34) - h + 14 * (1 - P.ask);
  roundRect(ctx, x, y, w, h, 8); ctx.fillStyle = pal.panelHi; ctx.fill(); ctx.strokeStyle = pal.line2; ctx.lineWidth = 1; ctx.stroke();
  lines.forEach((s, i) => text(ctx, s, x + pad, y + pad * .8 + lh * (i + .5), sans(n, 500), pal.text));
  if (!phone) text(ctx, 'with orders.csv and refund-policy.txt', x + 2, y - 14, mono, pal.text3);
  ctx.restore();
}

/** Daena herself: one box, three things she does with every job. */
function drawDaena(ctx, v, pal, P, S, cam, G, alpha, said, sim) {
  const tl = S({ x: DAENA.x - DAENA.w / 2, y: DAENA.y - DAENA.h / 2 }), w = DAENA.w * cam.s, h = DAENA.h * cam.s;
  const n = clamp(Math.round(cam.s * 15), v.phone ? 9 : 11, 14), head = Math.max(17, 30 * cam.s);
  ctx.save(); ctx.globalAlpha *= alpha;
  roundRect(ctx, tl.x, tl.y, w, h, 8); ctx.fillStyle = pal.panel; ctx.fill();
  ctx.beginPath(); ctx.roundRect(tl.x, tl.y, w, head, [8, 8, 0, 0]); ctx.fillStyle = pal.panelHi; ctx.fill();
  text(ctx, 'Daena', tl.x + 10, tl.y + head / 2 + .5, `600 ${n}px ${pal.sans}`, pal.text);
  const live = P.live > .5, work = !live && G < 3.3;
  if (w > 110) text(ctx, live || (P.toDaena > .9 && G < 2.5) ? 'working' : G > 2.4 && work ? (said ? 'done' : 'waiting') : 'ready', tl.x + w - 10, tl.y + head / 2 + .5, `500 ${Math.max(8.5, n - 2.5)}px ${pal.mono}`, live || G < 2.5 ? pal.cyan : G > 2.4 && work && !said ? pal.gold : pal.text3, 'right');
  const rows = [
    ['Reads', live ? null : P.files > .95 ? ['done', 'ok'] : P.toDaena > .95 ? ['now', ''] : ['', '']],
    ['Writes', live ? null : P.draft > .9 ? ['done', 'ok'] : P.files > .95 ? ['now', ''] : ['', '']],
    ['Asks you', live ? (sim.queue.length ? [String(sim.queue.length), 'gold'] : null) : P.toGate > .95 ? (said ? ['answered', 'ok'] : ['waiting', 'gold']) : ['', '']],
  ];
  const rh = (h - head) / 3;
  rows.forEach(([name, c], i) => {
    const y = tl.y + head + rh * (i + .5);
    if (i) { ctx.strokeStyle = pal.line2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tl.x + 8, y - rh / 2); ctx.lineTo(tl.x + w - 8, y - rh / 2); ctx.stroke(); }
    text(ctx, name, tl.x + 10, y + .5, `500 ${n - 1}px ${pal.sans}`, pal.text2);
    if (c && c[0] && rh > 13) chip(ctx, pal, c[0], tl.x + w - 9, y, Math.max(8, n - 3), c[1]);
  });
  roundRect(ctx, tl.x, tl.y, w, h, 8); ctx.strokeStyle = pal.cyan; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.restore();
}

/** The gate: gold corners around whatever waits for a person. In block 3 it opens into the draft itself. */
function drawGate(ctx, v, pal, sim, P, S, cam, G, alpha, said, saidT, mono, px, sans, itemW, lens) {
  const a = S({ x: GATE.x, y: GATE.y }), w0 = GATE.w * cam.s, h0 = GATE.h * cam.s;
  const phone = v.phone;
  ctx.save(); ctx.globalAlpha *= alpha;
  const n = phone ? 10.5 : 13.5;
  const cw = lerp(w0, Math.max(w0, phone ? 158 : 268), P.card), ch = lerp(h0, Math.max(h0, phone ? 104 : 178), P.card);
  const x = a.x + (w0 - cw) * (phone ? .5 : .25), y = a.y + (h0 - ch) / 2;
  const col = P.card > .5 && said === 'yes' ? pal.ok : P.card > .5 && said === 'no' ? pal.lineUi : pal.gold;
  if (P.card > .01) {
    ctx.save(); ctx.globalAlpha *= P.card;
    roundRect(ctx, x, y, cw, ch, 8); ctx.fillStyle = pal.panel; ctx.fill();
    const head = phone ? 24 : 34, pad = phone ? 9 : 14;
    ctx.beginPath(); ctx.roundRect(x, y, cw, head, [8, 8, 0, 0]); ctx.fillStyle = pal.panelHi; ctx.fill();
    text(ctx, 'Reply to Mara', x + pad, y + head / 2 + .5, sans(n), pal.text);
    const st = said === 'yes' ? 'sent' : said === 'no' ? 'not sent' : 'waiting for you';
    if (!phone) text(ctx, st, x + cw - pad, y + head / 2 + .5, mono, said === 'yes' ? pal.ok : said === 'no' ? pal.friction : pal.gold, 'right');
    const body = phone ? ['Hi Mara, I\u2019m sorry about', 'the lamp. You\u2019ll get the', 'full $84 back.'] : ['Hi Mara,', 'I\u2019m sorry about the lamp. You\u2019ll', 'get the full $84 back, and there\u2019s', 'no need to return it.'];
    const lh = n * 1.55, top = y + head + (ch - head - lh * body.length) / 2;
    body.forEach((s, i) => text(ctx, s, x + pad, top + lh * (i + .5), sans(n, 400), said === 'no' ? pal.text3 : pal.text2));
    roundRect(ctx, x, y, cw, ch, 8); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  // Corners
  const arm = Math.max(9, 20 * cam.s), g = 7 * P.card;
  ctx.strokeStyle = withAlpha(col, 1); ctx.lineWidth = 1.7; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x - g, y - g, 1, 1], [x + cw + g, y - g, -1, 1], [x - g, y + ch + g, 1, -1], [x + cw + g, y + ch + g, -1, -1]]) { ctx.moveTo(cx + dx * arm, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * arm); }
  ctx.stroke();
  if (P.live > .01) {
    const c = sim.queue.length;
    text(ctx, phone ? 'waits for you' : c ? `${c} waiting for your yes` : 'nothing is waiting', a.x, a.y - 11, mono, withAlpha(pal.gold, P.live), 'left');
    sim.queue.slice(0, 4).forEach((id, i) => {
      const p = S(slot(i, phone));
      glyph(ctx, pal, 'message', p, itemW, withAlpha(pal.gold, P.live));
      if (!phone) text(ctx, sim.items[id].job.hold, p.x + itemW / 2 + 8, p.y, mono, withAlpha(lens && P.lens > .5 ? pal.text : pal.text2, P.live));
    });
  }
  ctx.restore();
}

/** Block 4: where the thinking happens. Three shapes, one for each way of bringing a model. */
function drawModels(ctx, v, pal, P, S, cam, d, mono, px, sans) {
  const phone = v.phone, r = Math.max(17, 34 * cam.s);
  const box = (x0, y0, x1, y1, name) => {
    const a = S({ x: x0, y: y0 }), b = S({ x: x1, y: y1 });
    roundRect(ctx, a.x, a.y, b.x - a.x, b.y - a.y, 12); ctx.strokeStyle = pal.lineUi; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, name, a.x + 2, a.y - 11, mono, pal.text2);
  };
  const link = (y0, y1, color) => { const a = S({ x: DAENA.x, y: y0 }), b = S({ x: DAENA.x, y: y1 }); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const cloud = (y0, y1, name) => {
    const a = S({ x: 270, y: y0 }), b = S({ x: 510, y: y1 });
    ctx.save(); cloudPath(ctx, a.x, a.y, b.x - a.x, b.y - a.y); ctx.strokeStyle = pal.cyan; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.restore();
    text(ctx, name, (a.x + b.x) / 2, b.y + 14, mono, pal.cyan, 'center');
  };
  const top = DAENA.y + DAENA.h / 2;
  const one = (mode, a) => {
    if (a <= .01) return;
    ctx.save(); ctx.globalAlpha *= a * P.model;
    if (mode === 'local') {
      box(262, 246, 518, 590, 'your computer'); link(top, 480, pal.cyan);
      hexNode(ctx, pal, S({ x: DAENA.x, y: 510 }), r, 'model');
      if (!phone) text(ctx, 'nothing leaves for a model', S({ x: DAENA.x, y: 568 }).x, S({ x: DAENA.x, y: 568 }).y, mono, pal.text3, 'center');
    } else if (mode === 'key') {
      box(262, 246, 518, 414, 'your computer'); link(top, 520, pal.cyan);
      const k = S({ x: DAENA.x, y: 440 }); text(ctx, 'your key', k.x + 12, k.y, mono, pal.gold);
      cloud(470, 598, 'the provider you pick'); hexNode(ctx, pal, S({ x: DAENA.x, y: 546 }), r * .92, 'model');
    } else {
      box(262, 246, 518, 478, 'your computer'); link(top, 560, pal.cyan);
      station(ctx, pal, 'Claude Code', S({ x: DAENA.x, y: 446 }), cam.s, phone, { stroke: pal.gold });
      cloud(506, 612, 'on the plan you already pay for'); hexNode(ctx, pal, S({ x: DAENA.x, y: 572 }), r * .84, 'model');
    }
    ctx.restore();
  };
  const D = d || { mode: 'local', from: 'local', t: 1 };
  one(D.from, D.from === D.mode ? 0 : 1 - D.t); one(D.mode, D.from === D.mode ? 1 : D.t);
}

// ---------------------------------------------------------------- what she does, one tool at a time

const TOOL_W = { x: 560, y: 96, w: 400, h: 428 };
/** The same Daena and the same window, with what is inside the window changing. */
function drawTool(ctx, view, pal, from, to, blend, time) {
  const phone = view.phone, pad = phone ? 8 : 18, s = Math.min((view.w - pad * 2) / 1000, (view.h - pad * 2) / 620);
  const cam = { s, cx: 500, cy: 310, ox: view.w / 2, oy: view.h / 2 }, S = (p) => toScreen(cam, p), e = smooth(0, 1, blend);
  const px = phone ? 9.5 : 12, mono = `500 ${px}px ${pal.mono}`;
  ctx.clearRect(0, 0, view.w, view.h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const you = { x: 74, y: 310 }, me = { x: 318, y: 310 }, seg = (a, b, color, w = 1, dash = []) => { const p = S(a), q = S(b); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.setLineDash([]); };
  seg(you, me, withAlpha(pal.text2, .5)); seg(me, { x: TOOL_W.x, y: 310 }, pal.cyan, 1.5);
  const u = (time * .28) % 1, go = u < .5 ? u * 2 : 2 - u * 2;
  glyph(ctx, pal, u < .5 ? 'message' : 'row', S({ x: lerp(me.x + 60, TOOL_W.x, go), y: 310 }), clamp(s * 22, 9, 20), pal.cyan);
  drawYou(ctx, pal, S(you), Math.max(12, 26 * s), 1, false, `600 ${phone ? 10.5 : 12.5}px ${pal.sans}`);
  station(ctx, pal, 'Daena', S(me), s * 1.1, phone, { stroke: pal.cyan });
  const a = S(TOOL_W), w = TOOL_W.w * s, h = TOOL_W.h * s, head = Math.max(16, 38 * s);
  roundRect(ctx, a.x, a.y, w, h, 10); ctx.fillStyle = pal.panel; ctx.fill();
  ctx.beginPath(); ctx.roundRect(a.x, a.y, w, head, [10, 10, 0, 0]); ctx.fillStyle = pal.panelHi; ctx.fill();
  const box = { x: a.x, y: a.y + head, w, h: h - head, head, s };
  const show = (k, al) => { if (al <= .01) return; ctx.save(); ctx.globalAlpha *= al; TOOLS_IN[k](ctx, pal, box, time, px, mono, phone); ctx.restore(); };
  if (from !== to && e < 1) show(from, 1 - e);
  show(to, e);
  roundRect(ctx, a.x, a.y, w, h, 10); ctx.strokeStyle = pal.line2; ctx.lineWidth = 1.2; ctx.stroke();
}
const title = (ctx, pal, b, s, px) => text(ctx, s, b.x + 12, b.y - b.head / 2 + .5, `600 ${px + 1}px ${pal.sans}`, pal.text);
const rowsAt = (b, n, i) => b.y + b.h * (i + .5) / n;
const TOOLS_IN = {
  files(ctx, pal, b, t, px, mono, phone) {
    title(ctx, pal, b, 'src/signup.py', px);
    const L = ['def clean(email):', '    # one person, one account', '-   return email.strip()', '+   return email.strip().lower()', '', 'def signup(form):', '    email = clean(form.email)'];
    L.forEach((s, i) => {
      const y = rowsAt(b, 7, i), m = s[0];
      if (m === '-' || m === '+') { ctx.fillStyle = withAlpha(m === '+' ? pal.ok : pal.friction, .14); ctx.fillRect(b.x, y - b.h / 14, b.w, b.h / 7); }
      const max = Math.floor((b.w - 20) / (px * .6)); text(ctx, s.length > max ? s.slice(0, max - 1) + '\u2026' : s, b.x + 12, y, mono, m === '+' ? pal.ok : m === '-' ? pal.friction : pal.text2);
    });
  },
  web(ctx, pal, b, t, px, mono, phone) {
    title(ctx, pal, b, 'Three pages, read', px);
    const now = Math.floor(t * .8) % 4;
    for (let i = 0; i < 3; i++) {
      const y = b.y + b.h * (.06 + i * .31), h = b.h * .27, read = i < now;
      roundRect(ctx, b.x + 12, y, b.w - 24, h, 6); ctx.strokeStyle = i === now ? pal.cyan : pal.line2; ctx.lineWidth = 1.2; ctx.fillStyle = pal.raised; ctx.fill(); ctx.stroke();
      [.62, .8, .5].forEach((k, j) => { roundRect(ctx, b.x + 24, y + h * (.24 + j * .24), (b.w - 100 * Math.max(.55, b.s)) * k, 5, 3); ctx.fillStyle = withAlpha(j ? pal.text3 : pal.text2, j ? .45 : .8); ctx.fill(); });
      if (read) check(ctx, b.x + b.w - 34, y + h / 2, 11, pal.ok);
    }
  },
  commands(ctx, pal, b, t, px, mono, phone) {
    title(ctx, pal, b, 'pytest', px);
    const n = Math.min(6, Math.floor((t * 1.4) % 9)), L = ['tests/test_cart.py', 'tests/test_login.py', 'tests/test_orders.py', 'tests/test_signup.py', 'tests/test_stock.py'];
    text(ctx, '$ pytest -q', b.x + 12, rowsAt(b, 7, 0), mono, pal.text);
    L.slice(0, n).forEach((s, i) => { const y = rowsAt(b, 7, i + 1); text(ctx, s, b.x + 12, y, mono, pal.text2); check(ctx, b.x + b.w - 26, y, 9, pal.ok); });
    if (n < 6) { text(ctx, 'running', b.x + b.w - 12, b.y - b.head / 2 + .5, mono, pal.cyan, 'right'); } else text(ctx, 'all passed', b.x + 12, rowsAt(b, 7, 6), mono, pal.ok);
  },
  council(ctx, pal, b, t, px, mono) {
    title(ctx, pal, b, 'One question, three models', px);
    const c = { x: b.x + b.w * .5, y: b.y + b.h * .8 }, r = Math.max(14, 34 * b.s);
    [.2, .5, .8].forEach((k, i) => {
      const p = { x: b.x + b.w * k, y: b.y + b.h * .26 };
      ctx.strokeStyle = withAlpha(pal.cyan, .8); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(p.x, p.y + r); ctx.lineTo(c.x + (k - .5) * 40 * b.s, c.y - 16); ctx.stroke();
      const u = (t * .4 + i * .13) % 1; glyph(ctx, pal, 'row', { x: lerp(p.x, c.x + (k - .5) * 40 * b.s, u), y: lerp(p.y + r, c.y - 16, u) }, clamp(b.s * 20, 8, 16), withAlpha(pal.cyan, Math.min(1, (1 - u) * 6, u * 6)));
      hexNode(ctx, pal, p, r, 'model');
    });
    station(ctx, pal, 'One answer', c, b.s, px < 10, { stroke: pal.gold });
  },
  skills(ctx, pal, b, t, px, mono) {
    title(ctx, pal, b, 'About 200 skills', px);
    const L = ['review a contract', 'audit a page', 'plan a campaign', 'debug a test', 'write a proposal'], on = Math.floor(t * .7) % L.length;
    text(ctx, '/', b.x + 14, rowsAt(b, 6, 0), `600 ${px + 5}px ${pal.mono}`, pal.gold);
    if (t % 1 < .55) { ctx.fillStyle = pal.gold; ctx.fillRect(b.x + 28, rowsAt(b, 6, 0) - px * .6, 1.6, px * 1.3); }
    L.forEach((s, i) => {
      const y = rowsAt(b, 6, i + 1), h = b.h / 6 * .82;
      if (i === on) { roundRect(ctx, b.x + 8, y - h / 2, b.w - 16, h, 6); ctx.fillStyle = pal.goldWash; ctx.fill(); ctx.strokeStyle = pal.gold; ctx.lineWidth = 1; ctx.stroke(); }
      text(ctx, s, b.x + 20, y, `500 ${px + 1}px ${pal.sans}`, i === on ? pal.text : pal.text2);
    });
  },
  memory(ctx, pal, b, t, px, mono) {
    title(ctx, pal, b, 'What she keeps', px);
    const L = [['Immutable', 'stays'], ['Core', 'stays'], ['Long-term', 'stays'], ['Short-term', '24 hours'], ['Working', '30 minutes']], u = (t * .16) % 1, lvl = 4 - Math.floor(u * 5);
    L.forEach(([a, k], i) => {
      const y = rowsAt(b, 5, i), h = b.h / 5 * .74;
      roundRect(ctx, b.x + 12, y - h / 2, b.w - 24, h, 6); ctx.fillStyle = pal.raised; ctx.fill(); ctx.strokeStyle = i === lvl ? pal.cyan : pal.line2; ctx.lineWidth = i === lvl ? 1.5 : 1; ctx.stroke();
      text(ctx, a, b.x + 24, y, `600 ${px + 1}px ${pal.sans}`, i === lvl ? pal.text : pal.text2); text(ctx, k, b.x + b.w - 24, y, mono, pal.text3, 'right');
    });
  },
};

window.DaenaDraw = { INTRO_END, clamp, lerp, smooth, computeView, drawField, drawTool, stepSim, warmSim, youPoint, gateRest, worldRect };
})();
