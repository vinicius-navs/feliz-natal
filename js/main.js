(() => {
'use strict';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];

/* ================= Conteúdo ================= */
const MEMORIES = [
  { src: 'fotos/foto1.jpg', text: 'Quem diria que, entre tantas pessoas no mundo, eu teria a sorte de encontrar você?' },
  { src: 'fotos/foto2.jpg', text: 'Uma das minhas coisas favoritas na vida é poder rir ao seu lado.' },
  { src: 'fotos/foto3.jpg', text: 'Qualquer lugar se torna especial quando estou com você.' },
  { src: 'fotos/foto4.jpg', text: 'Seus abraços continuam sendo o meu lugar favorito no mundo.' },
  { src: 'fotos/foto5.jpg', text: 'Que a gente ainda tenha muitos momentos para guardar nessa árvore.' }
];

const LETTER = [
  'Meu amor,',
  'Neste Natal, eu poderia pedir muitas coisas, mas a verdade é que a vida já me deu um dos presentes mais especiais que eu poderia receber. Você.',
  'Obrigado por cada sorriso, cada abraço, cada conversa e até pelos nossos momentos mais bobos. São essas pequenas coisas que tornam meus dias muito mais felizes.',
  'Eu espero que esse seja apenas mais um dos muitos Natais que ainda vamos passar juntos. Quero continuar criando memórias, realizando sonhos e dividindo a vida com você.',
  'Talvez eu nem sempre consiga demonstrar o quanto você significa para mim, mas quero que saiba que sou muito feliz por ter você ao meu lado.',
  'Eu te amo muito.',
  'Feliz Natal, minha princesa.'
];

const PHRASES = [
  'Seu verdadeiro presente está mais perto do que você imagina...',
  'Mas, para encontrá-lo, você vai precisar seguir uma pista.',
  'Preparada?'
];

// a pista fica codificada para não aparecer no código-fonte em texto puro
const SECRET = 'YWJyYSBhIG1vY2hpbGEgYXp1bA==';

/* ================= Música ================= */
const audio = $('#music');
const musicBtn = $('#musicBtn');
const BASE_VOL = 0.8;
let started = false, userPaused = false, fadeRaf = 0, volTarget = BASE_VOL;

function setVol(v) { try { audio.volume = Math.max(0, Math.min(1, v)); } catch (e) {} }
function fadeTo(target, ms) {
  volTarget = target;
  cancelAnimationFrame(fadeRaf);
  const from = audio.volume, t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms);
    setVol(from + (target - from) * (k * k * (3 - 2 * k)));
    if (k < 1) fadeRaf = requestAnimationFrame(step);
  };
  fadeRaf = requestAnimationFrame(step);
}
function startMusic() {
  if (started) return;
  started = true;
  musicBtn.hidden = false;
  setVol(0);
  const p = audio.play();
  if (p && p.catch) p.catch(() => { userPaused = true; musicBtn.classList.add('muted'); });
  fadeTo(BASE_VOL, 3500);
}
musicBtn.addEventListener('click', e => {
  e.stopPropagation();
  if (audio.paused) {
    userPaused = false;
    setVol(0);
    audio.play().catch(() => {});
    fadeTo(volTarget, 1200);
    musicBtn.classList.remove('muted');
  } else {
    userPaused = true;
    audio.pause();
    musicBtn.classList.add('muted');
  }
});
document.addEventListener('visibilitychange', () => {
  if (!started) return;
  if (document.hidden) audio.pause();
  else if (!userPaused) audio.play().catch(() => {});
});

/* ================= Canvas: céu, neve, poeira dourada, efeitos ================= */
const bg = $('#bg'), bctx = bg.getContext('2d');
const fxc = $('#fx'), fctx = fxc.getContext('2d');
let W = 0, H = 0, DPR = 1;

function sprite(r, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g;
  x.fillRect(0, 0, r * 2, r * 2);
  return c;
}
const SNOW = sprite(32, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
const GOLD = sprite(32, [[0, 'rgba(255,244,210,1)'], [.25, 'rgba(243,210,130,.85)'], [1, 'rgba(214,170,80,0)']]);

let stars = [], flakes = [], dust = [];
const newFlake = init => {
  const z = Math.random();
  return { x: Math.random() * W, y: init ? Math.random() * H : -12, r: .8 + z * 2.6, vy: .22 + z * .85, vx: rand(-.2, .2), p: Math.random() * 6.28, a: .3 + z * .55 };
};
const newDust = init => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 12, r: rand(1.5, 4), vy: -rand(.12, .42), p: Math.random() * 6.28, s: rand(.6, 1.6) });

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  for (const c of [bg, fxc]) {
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    c.style.width = W + 'px'; c.style.height = H + 'px';
  }
  bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const area = W * H;
  stars = Array.from({ length: Math.round(Math.min(170, area / 4800)) }, () => ({
    x: Math.random() * W, y: Math.random() * H * .72, r: rand(.3, 1.2), p: Math.random() * 6.28, s: rand(.4, 1.8)
  }));
  const nf = Math.round(Math.min(150, area / 6500));
  while (flakes.length < nf) flakes.push(newFlake(true));
  flakes.length = nf;
  const nd = Math.round(Math.min(42, area / 24000));
  while (dust.length < nd) dust.push(newDust(true));
  dust.length = nd;
  buildLights();
}

/* partículas de efeito */
const parts = [];
let finale = false;
const C_GOLD = ['#f3dc9a', '#e5c06b', '#d6b25e', '#fff1c9'];
const C_CONF = ['#d6b25e', '#f3dc9a', '#8e1b33', '#b3263f', '#fbf3e4', '#2a6a49'];
const C_HEART = ['#c2324d', '#e0566e', '#d6b25e', '#f3dc9a', '#a3182f'];

function burst(x, y, o = {}) {
  const { n = 60, spread = Math.PI * 2, dir = -Math.PI / 2, speed = [2, 7], types = ['spark', 'star', 'confetti'], gravity = .07 } = o;
  for (let i = 0; i < n && parts.length < 700; i++) {
    const ang = dir + (Math.random() - .5) * spread, sp = rand(speed[0], speed[1]), type = pick(types);
    parts.push({
      type, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rand(70, 140),
      size: type === 'confetti' ? rand(5, 9) : type === 'star' ? rand(4, 9) : rand(7, 18),
      rot: Math.random() * 6.28, vr: rand(-.2, .2),
      g: type === 'confetti' ? gravity * 1.3 : gravity * .45, drag: type === 'confetti' ? .975 : .962,
      color: type === 'confetti' ? pick(C_CONF) : pick(C_GOLD)
    });
  }
}
function addHeart() {
  parts.push({ type: 'heart', x: rand(W * .06, W * .94), y: H + 16, vx: rand(-.2, .2), vy: -rand(.55, 1.25), life: 0, max: rand(420, 700),
    size: rand(6, 13), rot: rand(-.3, .3), vr: 0, g: 0, drag: 1, p: Math.random() * 6.28, color: pick(C_HEART) });
}
function addSparkle() {
  parts.push({ type: Math.random() < .5 ? 'star' : 'spark', x: rand(0, W), y: rand(0, H), vx: rand(-.15, .15), vy: -rand(.05, .35), life: 0, max: rand(90, 180),
    size: rand(3, 9), rot: Math.random() * 6.28, vr: rand(-.03, .03), g: 0, drag: 1, color: pick(C_GOLD) });
}
function star4(c, s) {
  c.beginPath(); c.moveTo(0, -s);
  c.quadraticCurveTo(0, 0, s, 0); c.quadraticCurveTo(0, 0, 0, s);
  c.quadraticCurveTo(0, 0, -s, 0); c.quadraticCurveTo(0, 0, 0, -s); c.fill();
}
function heartPath(c, s) {
  c.beginPath(); c.moveTo(0, s * .9);
  c.bezierCurveTo(-s * 1.25, s * .05, -s * .7, -s * .95, 0, -s * .35);
  c.bezierCurveTo(s * .7, -s * .95, s * 1.25, s * .05, 0, s * .9); c.fill();
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(50, t - last) / 16.67; last = t;

  // fundo
  bctx.clearRect(0, 0, W, H);
  bctx.fillStyle = '#fff8e6';
  for (const s of stars) {
    bctx.globalAlpha = .2 + .7 * Math.abs(Math.sin(s.p + t * .001 * s.s));
    bctx.beginPath(); bctx.arc(s.x, s.y, s.r, 0, 6.283); bctx.fill();
  }
  bctx.globalCompositeOperation = 'lighter';
  for (const d of dust) {
    d.y += d.vy * dt; d.x += Math.sin(d.p + t * .0006) * .25 * dt;
    if (d.y < -12) Object.assign(d, newDust(false));
    bctx.globalAlpha = .2 + .45 * Math.abs(Math.sin(d.p + t * .0015 * d.s));
    const s = d.r * 4; bctx.drawImage(GOLD, d.x - s / 2, d.y - s / 2, s, s);
  }
  bctx.globalCompositeOperation = 'source-over';
  for (const f of flakes) {
    f.y += f.vy * dt; f.x += (f.vx + Math.sin(f.p + t * .0008) * .35) * dt;
    if (f.y > H + 12) Object.assign(f, newFlake(false));
    if (f.x > W + 12) f.x = -12; else if (f.x < -12) f.x = W + 12;
    bctx.globalAlpha = f.a;
    const s = f.r * 3; bctx.drawImage(SNOW, f.x - s / 2, f.y - s / 2, s, s);
  }
  bctx.globalAlpha = 1;

  // efeitos
  fctx.clearRect(0, 0, W, H);
  if (finale) {
    if (Math.random() < .07 * dt) addHeart();
    if (Math.random() < .3 * dt) addSparkle();
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life += dt;
    if (p.life > p.max) { parts.splice(i, 1); continue; }
    p.vx *= Math.pow(p.drag, dt);
    p.vy = p.vy * Math.pow(p.drag, dt) + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const k = p.life / p.max;
    const a = k < .1 ? k / .1 : 1 - Math.max(0, (k - .6) / .4);
    fctx.save();
    fctx.translate(p.x, p.y);
    fctx.globalAlpha = a;
    if (p.type === 'spark') {
      fctx.globalCompositeOperation = 'lighter';
      const s = p.size * (1 - k * .5); fctx.drawImage(GOLD, -s / 2, -s / 2, s, s);
    } else if (p.type === 'star') {
      fctx.globalCompositeOperation = 'lighter';
      fctx.rotate(p.rot); fctx.fillStyle = p.color; star4(fctx, p.size * (1 - k * .4));
      const s = p.size * 3; fctx.globalAlpha = a * .5; fctx.drawImage(GOLD, -s / 2, -s / 2, s, s);
    } else if (p.type === 'confetti') {
      fctx.rotate(p.rot); fctx.scale(1, Math.cos(p.life * .16 + p.rot));
      fctx.fillStyle = p.color; fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.type === 'heart') {
      p.x += Math.sin(p.life * .03 + p.p) * .35 * dt;
      fctx.rotate(p.rot + Math.sin(p.life * .03 + p.p) * .18);
      fctx.shadowColor = 'rgba(255,190,150,.6)'; fctx.shadowBlur = 10;
      fctx.fillStyle = p.color; heartPath(fctx, p.size);
    }
    fctx.restore();
  }
  requestAnimationFrame(frame);
}

/* ================= Luzes de Natal (topo) ================= */
function buildLights() {
  const svg = $('#lights');
  const w = W, h = 90;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', w); svg.setAttribute('height', h);
  const cols = ['#ffd27a', '#ff5468', '#7be3a4', '#fff2d2', '#ffb84d'];
  let out = '<defs><filter id="lb" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>';
  const strand = (y0, sag, offset, scale, op) => {
    const swags = Math.max(2, Math.round(w / 190)), sw = w / swags;
    let path = '', bulbs = '';
    for (let i = -1; i <= swags; i++) {
      const x0 = i * sw + offset, x1 = x0 + sw, cx = (x0 + x1) / 2, cy = y0 + sag * 2;
      path += `M${x0.toFixed(1)},${y0} Q${cx.toFixed(1)},${cy} ${x1.toFixed(1)},${y0} `;
      for (let j = 1; j < 5; j++) {
        const tt = j / 5;
        const x = (1 - tt) ** 2 * x0 + 2 * (1 - tt) * tt * cx + tt * tt * x1;
        const y = (1 - tt) ** 2 * y0 + 2 * (1 - tt) * tt * cy + tt * tt * y0;
        if (x < -20 || x > w + 20) continue;
        const c = pick(cols);
        bulbs += `<g class="bulb" style="--d:${rand(1.8, 4.6).toFixed(2)}s;--dl:${(-rand(0, 5)).toFixed(2)}s" transform="translate(${x.toFixed(1)},${(y + 1).toFixed(1)}) scale(${scale})">` +
          `<circle r="9" cy="7" fill="${c}" opacity=".6" filter="url(#lb)"/>` +
          `<rect x="-1.8" y="-1" width="3.6" height="3.4" rx=".8" fill="#2a3a2c"/>` +
          `<ellipse cy="7" rx="3" ry="4.6" fill="${c}"/>` +
          `<ellipse cx="-1" cy="5.4" rx=".9" ry="1.6" fill="#fff" opacity=".75"/></g>`;
      }
    }
    return `<path d="${path}" fill="none" stroke="#1c2b22" stroke-width="1.3" opacity="${op}"/>` + bulbs;
  };
  out += strand(-4, 13, (W / Math.max(2, Math.round(w / 190))) / 2, .78, .8);
  out += strand(-2, 21, 0, 1, 1);
  svg.innerHTML = out;
}

/* ================= Cenário da etapa 1 ================= */
function pine(x, base, h, fill, lights) {
  let s = `<rect x="${x - h * .03}" y="${base - h * .12}" width="${h * .06}" height="${h * .12}" fill="#1a120d"/>`;
  for (let i = 0; i < 4; i++) {
    const ya = base - h + i * h * .17, yb = ya + h * .36 + i * h * .02, hw = h * (.13 + i * .075);
    s += `<path d="M${x},${ya} L${x - hw},${yb} Q${x - hw * .5},${yb - h * .05} ${x},${yb - h * .025} Q${x + hw * .5},${yb - h * .05} ${x + hw},${yb} Z" fill="${fill}"/>`;
    s += `<path d="M${x - hw * .92},${yb - h * .01} Q${x - hw * .5},${yb - h * .055} ${x},${yb - h * .03}" fill="none" stroke="rgba(225,235,245,.22)" stroke-width="${h * .012}"/>`;
    if (lights) {
      for (let k = 0; k < 3 + i; k++) {
        const lx = x - hw * .75 + (hw * 1.5) * (k + .5) / (3 + i) + rand(-2, 2);
        const ly = yb - h * .045 - Math.abs(lx - x) * .02 + rand(-2, 1);
        const c = pick(['#ffd27a', '#fff2d2', '#ff6a78', '#ffcf7a']);
        s += `<g class="tl" style="--d:${rand(1.6, 4).toFixed(2)}s;--dl:${(-rand(0, 4)).toFixed(2)}s"><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3.2" fill="${c}" opacity=".35"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.15" fill="${c}"/></g>`;
      }
    }
  }
  return s;
}
function buildScenery() {
  let h = `<defs>
    <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2c37"/><stop offset="1" stop-color="#0b1217"/></linearGradient>
    <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40525f"/><stop offset=".5" stop-color="#202d37"/><stop offset="1" stop-color="#0d1419"/></linearGradient>
  </defs>`;
  h += '<path d="M0,152 Q60,128 130,142 T260,132 T400,140 V240 H0 Z" fill="url(#h1)"/>';
  for (let x = 6; x < 400; x += rand(14, 26)) {
    const base = 146 + Math.sin(x * .03) * 5;
    h += pine(x, base, rand(26, 52), '#0a1712', false);
  }
  h += '<path d="M0,196 Q90,170 190,186 T400,180 V240 H0 Z" fill="url(#h2)"/>';
  const near = [[28, 206, 118], [74, 196, 78], [332, 200, 124], [382, 190, 88], [6, 214, 70]];
  for (const [x, b, ht] of near) h += pine(x, b, ht, '#0e271d', true);
  for (let i = 0; i < 26; i++) {
    h += `<circle class="tl" style="--d:${rand(2, 5).toFixed(2)}s;--dl:${(-rand(0, 5)).toFixed(2)}s" cx="${rand(0, 400).toFixed(1)}" cy="${rand(188, 236).toFixed(1)}" r="${rand(.4, .9).toFixed(2)}" fill="#eaf2ff"/>`;
  }
  $('#scenery').innerHTML = h;
}

/* ================= Árvore da etapa 2 ================= */
const CX = 150;
const halfW = y => 8 + (y - 40) * .43;
const ORN = [
  { x: 150, y: 112, c: 'wine' }, { x: 106, y: 194, c: 'gold' }, { x: 197, y: 220, c: 'green' },
  { x: 120, y: 292, c: 'pearl' }, { x: 201, y: 324, c: 'wine2' }
];
function tierPath(yt, yb, hw, n) {
  let d = `M${CX},${yt} Q${CX - hw * .32},${yt + (yb - yt) * .58} ${CX - hw},${yb}`;
  const seg = 2 * hw / n;
  for (let i = 0; i < n; i++) {
    const x0 = CX - hw + i * seg;
    d += ` Q${(x0 + seg / 2).toFixed(1)},${yb + 8} ${(x0 + seg).toFixed(1)},${yb}`;
  }
  return d + ` Q${CX + hw * .32},${yt + (yb - yt) * .58} ${CX},${yt} Z`;
}
function buildTree() {
  const grad = (id, a, b, c) => `<radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  let s = `<defs>
    <linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#081a12"/><stop offset=".45" stop-color="#1f5039"/><stop offset=".62" stop-color="#153d2b"/><stop offset="1" stop-color="#06140d"/></linearGradient>
    <linearGradient id="tk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#24150c"/><stop offset=".5" stop-color="#4a2c18"/><stop offset="1" stop-color="#1c0f08"/></linearGradient>
    <radialGradient id="floorGlow"><stop offset="0" stop-color="rgba(255,205,120,.45)"/><stop offset="1" stop-color="rgba(255,205,120,0)"/></radialGradient>
    <radialGradient id="ornGlow"><stop offset="0" stop-color="rgba(255,236,180,.95)"/><stop offset=".4" stop-color="rgba(243,210,130,.45)"/><stop offset="1" stop-color="rgba(214,170,80,0)"/></radialGradient>
    <radialGradient id="ornLit" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="rgba(255,248,220,.9)"/><stop offset="1" stop-color="rgba(255,220,150,0)"/></radialGradient>
    <radialGradient id="starGlow"><stop offset="0" stop-color="rgba(255,244,200,1)"/><stop offset=".35" stop-color="rgba(243,210,130,.6)"/><stop offset="1" stop-color="rgba(214,170,80,0)"/></radialGradient>
    <filter id="tlb" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2"/></filter>
    ${grad('orn-wine', '#ef6a80', '#a3182f', '#3f0712')}
    ${grad('orn-wine2', '#e65a70', '#8e1b33', '#33060f')}
    ${grad('orn-gold', '#fff3c8', '#d6a94c', '#6a4812')}
    ${grad('orn-green', '#8fd3a8', '#1f5a3c', '#082016')}
    ${grad('orn-pearl', '#ffffff', '#e9dcc8', '#8f7e64')}
  </defs>`;
  s += '<ellipse cx="150" cy="402" rx="135" ry="16" fill="url(#floorGlow)"/>';
  s += '<path d="M141 362 L139 402 Q150 406 161 402 L159 362 Z" fill="url(#tk)"/>';
  const tiers = [[40, 118, 46, 4], [78, 180, 75, 5], [126, 246, 103, 6], [180, 312, 129, 7], [240, 374, 151, 8]];
  for (let i = tiers.length - 1; i >= 0; i--) {
    const [yt, yb, hw, n] = tiers[i];
    s += `<path d="${tierPath(yt, yb + 5, hw + 3, n)}" fill="#020a06" opacity=".55" transform="translate(0,3)"/>`;
    s += `<path d="${tierPath(yt, yb, hw, n)}" fill="url(#tg)"/>`;
    s += `<path d="${tierPath(yt, yb, hw, n)}" fill="none" stroke="rgba(160,220,180,.10)" stroke-width="1"/>`;
  }
  // festões dourados
  [[104, 1], [166, -1], [232, 1], [296, -1], [350, 1]].forEach(([y, dir]) => {
    const hw = halfW(y - 8) * .86, y1 = y - 8 * dir, y2 = y + 8 * dir;
    s += `<path d="M${CX - hw},${y1} Q${CX},${y + 16} ${CX + hw},${y2}" fill="none" stroke="#e2c070" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 5.6" opacity=".9"/>`;
  });
  // luzinhas
  const cols = ['#ffe2a0', '#fff4d6', '#ffc36b', '#ff6a78', '#ffd27a'];
  let placed = 0, guard = 0;
  while (placed < 58 && guard++ < 800) {
    const y = rand(58, 366), x = CX + rand(-1, 1) * halfW(y) * .86;
    if (ORN.some(o => Math.hypot(o.x - x, o.y - y) < 22)) continue;
    const c = pick(cols);
    s += `<g class="tlight" style="--on:${(1.4 + (366 - y) / 366 * 1.4 + rand(0, .4)).toFixed(2)}s"><g style="--d:${rand(1.8, 4.5).toFixed(2)}s;--dl:${(-rand(0, 5)).toFixed(2)}s">` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${c}" opacity=".7" filter="url(#tlb)"/>` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7" fill="${c}"/></g></g>`;
    placed++;
  }
  // enfeites
  ORN.forEach((o, i) => {
    s += `<g class="orn" data-i="${i}" transform="translate(${o.x},${o.y})"><g class="orn-in" style="animation-delay:${(2 + i * .22).toFixed(2)}s"><g class="swing" style="animation-delay:${(-i * .8).toFixed(1)}s">
      <circle class="glow" r="34" fill="url(#ornGlow)"/>
      <line x1="0" y1="-34" x2="0" y2="-18" stroke="#d6b25e" stroke-width=".8"/>
      <rect x="-4.2" y="-20" width="8.4" height="5.4" rx="1.3" fill="url(#goldV)"/>
      <circle class="halo" r="18" fill="none" stroke="#f3dc9a" stroke-width="1.2"/>
      <circle r="15" fill="url(#orn-${o.c})"/>
      <path d="M-14.6,1 Q0,8 14.6,1" fill="none" stroke="#f3dc9a" stroke-width="1.1" opacity=".8"/>
      <path d="M-14,-4.5 Q0,2.5 14,-4.5" fill="none" stroke="#f3dc9a" stroke-width=".6" opacity=".55"/>
      <circle cx="0" cy="4.6" r="1.2" fill="#fff3cf" opacity=".85"/>
      <ellipse cx="-5.2" cy="-6.4" rx="4.2" ry="2.6" fill="#fff" opacity=".55" transform="rotate(-32 -5.2 -6.4)"/>
      <circle class="core" r="15" fill="url(#ornLit)"/>
      <circle r="26" fill="#000" fill-opacity="0" style="pointer-events:all"/>
    </g></g></g>`;
  });
  // estrela
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 9 : 22, a = -Math.PI / 2 + k * Math.PI / 5;
    pts.push(`${(CX + Math.cos(a) * r).toFixed(1)},${(34 + Math.sin(a) * r).toFixed(1)}`);
  }
  let rays = '';
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, r1 = 26, r2 = k % 2 ? 48 : 66;
    rays += `<line x1="${(CX + Math.cos(a) * r1).toFixed(1)}" y1="${(34 + Math.sin(a) * r1).toFixed(1)}" x2="${(CX + Math.cos(a) * r2).toFixed(1)}" y2="${(34 + Math.sin(a) * r2).toFixed(1)}" stroke="#f7e2a4" stroke-width="${k % 2 ? 1 : 1.6}" stroke-linecap="round" opacity=".7"/>`;
  }
  s += `<g class="star" id="star">
    <g class="rays">${rays}</g>
    <circle class="star-glow" cx="${CX}" cy="34" r="40" fill="url(#starGlow)"/>
    <polygon class="star-shape" points="${pts.join(' ')}" fill="url(#goldV)" stroke="#fff3cf" stroke-width=".8"/>
    <circle cx="${CX}" cy="34" r="40" fill="#000" fill-opacity="0" style="pointer-events:all"/>
  </g>`;
  $('#tree').innerHTML = s;
}

/* ================= Navegação entre cenas ================= */
let current = $('#s1');
function goTo(sel) {
  const next = $(sel);
  current.classList.remove('active');
  next.classList.add('active');
  current = next;
}
function centerOf(el) {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

/* ================= ETAPA 1 ================= */
const envelope = $('#envelope'), openBtn = $('#openBtn');
let s1Done = false;
async function openEnvelope() {
  if (s1Done) return;
  s1Done = true;
  startMusic();
  preloadPhotos();
  openBtn.classList.add('gone');
  envelope.classList.add('breaking');
  await sleep(650);
  envelope.classList.add('open');
  await sleep(950);
  const r = envelope.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height * .25, { n: 80, speed: [2, 7.5], types: ['spark', 'star', 'spark'] });
  burst(r.left + r.width / 2, r.top + r.height * .25, { n: 30, speed: [1, 3], types: ['spark'] });
  await sleep(1900);
  document.body.classList.add('past1');
  goTo('#s2');
}
openBtn.addEventListener('click', openEnvelope);
envelope.addEventListener('click', openEnvelope);

function preloadPhotos() {
  MEMORIES.forEach(m => { const i = new Image(); i.src = m.src; });
}

/* ================= ETAPA 2 ================= */
const modal = $('#modal'), polImg = $('#polImg'), polCap = $('#polCap');
const progress = [...document.querySelectorAll('#progress i')];
const opened = new Set();
let modalOpen = false, modalReadyAt = 0, treeDone = false, starUsed = false;

function openMemory(i, g) {
  if (modalOpen || current.id !== 's2') return;
  modalOpen = true;
  const m = MEMORIES[i];
  polImg.src = m.src;
  polCap.textContent = m.text;
  g.classList.add('lit');
  const [x, y] = centerOf(g.querySelector('.core'));
  burst(x, y, { n: 28, speed: [1, 4], types: ['spark', 'star'] });
  if (!opened.has(i)) {
    opened.add(i);
    progress[opened.size - 1].classList.add('on');
  }
  setTimeout(() => {
    modal.classList.remove('show');
    void modal.offsetWidth;
    modal.classList.add('show');
    modalReadyAt = performance.now() + 1300;
  }, 380);
}
function closeMemory() {
  if (!modalOpen || performance.now() < modalReadyAt) return;
  modal.classList.remove('show');
  setTimeout(() => {
    modalOpen = false;
    if (opened.size === MEMORIES.length && !treeDone) completeTree();
  }, 700);
}
$('#closeBtn').addEventListener('click', e => { e.stopPropagation(); closeMemory(); });
modal.addEventListener('click', closeMemory);

function completeTree() {
  treeDone = true;
  const star = $('#star');
  star.classList.add('complete');
  $('#s2head').classList.add('done');
  const [x, y] = centerOf(star.querySelector('.star-shape'));
  burst(x, y, { n: 70, speed: [1.5, 6], types: ['spark', 'star'] });
  setTimeout(() => burst(x, y, { n: 40, speed: [1, 4], types: ['spark', 'star'] }), 900);
}

/* ================= ETAPA 3 ================= */
const letterText = $('#letterText'), letterScroll = $('#letterScroll'), pen = $('#pen'), letterEnd = $('#letterEnd');
const chars = [];
function buildLetter() {
  LETTER.forEach((para, pi) => {
    const p = document.createElement('p');
    if (pi === 0) p.className = 'first';
    if (pi === LETTER.length - 1) p.className = 'last';
    for (const ch of para) {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = ch;
      p.appendChild(s);
      chars.push(s);
    }
    if (p.lastChild) p.lastChild.dataset.end = '1';
    letterText.appendChild(p);
  });
}
let fast = false, writing = false, letterStarted = false;
letterScroll.addEventListener('click', () => { if (writing) fast = true; });
function follow(s) {
  const sr = letterScroll.getBoundingClientRect(), r = s.getBoundingClientRect();
  const rel = r.top - sr.top;
  if (rel > sr.height * .68) letterScroll.scrollTo({ top: letterScroll.scrollTop + rel - sr.height * .4, behavior: 'smooth' });
}
async function writeLetter() {
  if (letterStarted) return;
  letterStarted = true;
  writing = true;
  pen.classList.add('on');
  for (let i = 0; i < chars.length; i++) {
    const s = chars[i];
    s.classList.add('on');
    pen.style.transform = `translate(${s.offsetLeft + s.offsetWidth}px,${s.offsetTop + s.offsetHeight * .72}px)`;
    if (i % 3 === 0) follow(s);
    const ch = s.textContent;
    let d = 38;
    if (ch === ' ') d = 24;
    else if (ch === ',') d = 240;
    else if ('.?!'.includes(ch)) d = 560;
    if (s.dataset.end) d = 900;
    await sleep(fast ? d / 6 : d);
  }
  writing = false;
  pen.classList.remove('on');
  await sleep(500);
  letterEnd.classList.add('show');
  setTimeout(() => letterScroll.scrollTo({ top: letterScroll.scrollHeight, behavior: 'smooth' }), 300);
}

/* ================= ETAPAS 4 e 5 ================= */
const gift = $('#gift'), giftHit = $('#giftHit'), beam = $('#beam'), cardWrap = $('#cardWrap'), card = $('#card');
const phrase = $('#phrase'), revealBtn = $('#revealBtn'), tease = $('#tease');
let giftOpened = false, revealed = false, s4Ready = false;

async function openGift() {
  if (giftOpened || !s4Ready) return;
  giftOpened = true;
  giftHit.classList.add('off');
  tease.classList.add('out');
  gift.classList.add('untie');
  await sleep(1150);
  gift.classList.add('open');
  await sleep(450);
  beam.classList.add('on');
  const r = giftHit.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height * .34;
  burst(x, y, { n: 100, spread: Math.PI * .95, speed: [3.5, 10], types: ['spark', 'star', 'confetti', 'confetti'] });
  burst(x, y, { n: 45, speed: [1, 4.5], types: ['spark', 'star'] });
  setTimeout(() => burst(x, y, { n: 50, spread: Math.PI * .7, speed: [3, 8], types: ['confetti', 'star'] }), 500);
  await sleep(650);
  cardWrap.classList.add('rise');
  await sleep(2300);

  // ETAPA 5: suspense
  $('#s4').classList.add('finale');
  document.body.classList.add('dim2');
  beam.classList.remove('on');
  gift.classList.add('away');
  $('#giftShadow').style.opacity = 0;
  cardWrap.classList.add('center');
  fadeTo(BASE_VOL * .32, 4500);
  await sleep(2600);
  for (let i = 0; i < PHRASES.length; i++) {
    phrase.textContent = PHRASES[i];
    phrase.classList.add('show');
    if (i < PHRASES.length - 1) {
      await sleep(4300);
      phrase.classList.remove('show');
      await sleep(1300);
    }
  }
  await sleep(1400);
  revealBtn.classList.add('show');
}

async function reveal() {
  if (revealed || !revealBtn.classList.contains('show')) return;
  revealed = true;
  revealBtn.classList.remove('show');
  phrase.classList.remove('show');
  await sleep(1100);
  phrase.remove();
  revealBtn.remove();

  const clue = $('#clue');
  const text = decodeURIComponent(escape(atob(SECRET)));
  let li = 0;
  const words = text.split(' ');
  const lines = words.length > 2 ? [words.slice(0, 2), words.slice(2)] : [words];
  lines.forEach(lw => {
    const line = document.createElement('span');
    line.className = 'line';
    lw.forEach((word, wi) => {
      const w = document.createElement('span');
      w.className = 'w';
      for (const ch of word) {
        const l = document.createElement('span');
        l.className = 'l';
        l.style.setProperty('--i', li++);
        l.textContent = ch;
        w.appendChild(l);
      }
      line.appendChild(w);
      if (wi < lw.length - 1) { line.appendChild(document.createTextNode(' ')); li++; }
    });
    clue.appendChild(line);
  });

  cardWrap.classList.add('final');
  card.classList.add('flip');
  await sleep(2500);
  cardWrap.classList.add('revealed');
  // explosão ao redor do cartão, sem cobrir a pista
  const cr = card.getBoundingClientRect();
  const edge = [[cr.left, cr.top, -2.4], [cr.right, cr.top, -.7], [cr.left, cr.bottom, 2.4], [cr.right, cr.bottom, .7],
    [cr.left + cr.width / 2, cr.top, -Math.PI / 2], [cr.left + cr.width / 2, cr.bottom, Math.PI / 2]];
  edge.forEach(([x, y, dir]) => burst(x, y, { n: 22, dir, spread: 1.6, speed: [2, 7], types: ['spark', 'star', 'spark'] }));
  setTimeout(() => edge.forEach(([x, y, dir]) => burst(x, y, { n: 12, dir, spread: 1.4, speed: [2, 6], types: ['confetti', 'star'] })), 700);
  finale = true;
  fadeTo(BASE_VOL * .7, 6000);
}

giftHit.addEventListener('click', openGift);
revealBtn.addEventListener('click', reveal);

/* ================= Ligações ================= */
function init() {
  resize();
  buildScenery();
  buildTree();
  buildLetter();

  document.querySelectorAll('.orn').forEach(g => {
    g.addEventListener('click', e => { e.stopPropagation(); openMemory(+g.dataset.i, g); });
  });
  $('#star').addEventListener('click', async () => {
    if (!treeDone || starUsed || modalOpen) return;
    starUsed = true;
    const [x, y] = centerOf($('#star .star-shape'));
    burst(x, y, { n: 110, speed: [2, 9], types: ['spark', 'star', 'star'] });
    await sleep(700);
    goTo('#s3');
    setTimeout(writeLetter, 3200);
  });
  $('#moreBtn').addEventListener('click', () => {
    if (writing || current.id !== 's3') return;
    goTo('#s4');
    document.body.classList.add('dim');
    setTimeout(() => { s4Ready = true; }, 2600);
  });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  requestAnimationFrame(frame);
}
init();
})();
