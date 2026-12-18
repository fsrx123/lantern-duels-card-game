// effects.js — feel and polish: WebAudio blips (no files), floating
// combat numbers, screen shake, card flight and the win flourish.

let audioCtx = null;
function audio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// One oscillator note with a soft envelope.
function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, when = 0) {
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function playSound(kind) {
  switch (kind) {
    case 'play':   tone(520, 0.1, 'triangle'); tone(780, 0.14, 'triangle', 0.06, 0.05); break;
    case 'hit':    tone(140, 0.18, 'sawtooth', 0.1); tone(90, 0.22, 'square', 0.05, 0.02); break;
    case 'shield': tone(340, 0.16, 'sine'); tone(510, 0.2, 'sine', 0.05, 0.06); break;
    case 'heal':   tone(440, 0.16, 'sine'); tone(554, 0.16, 'sine', 0.06, 0.09); tone(659, 0.24, 'sine', 0.06, 0.18); break;
    case 'draw':   tone(880, 0.07, 'triangle', 0.04); break;
    case 'kindle': tone(220, 0.2, 'sawtooth', 0.05); tone(660, 0.16, 'triangle', 0.07, 0.08); break;
    case 'resonate': tone(1046, 0.2, 'sine', 0.07); tone(1568, 0.28, 'sine', 0.05, 0.07); break;
    case 'win':    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.09, i * 0.13)); break;
    case 'lose':   [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.08, i * 0.16)); break;
    case 'turn':   tone(392, 0.12, 'triangle', 0.05); break;
  }
}

// A number that floats up from an element and fades: "-7", "+5 shield".
export function floatText(anchor, text, cls = '') {
  if (!anchor) return;
  const layer = document.getElementById('fx');
  const stage = document.getElementById('stage');
  const a = anchor.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  const el = document.createElement('div');
  el.className = 'float-text ' + cls;
  el.textContent = text;
  el.style.left = ((a.left - s.left + a.width / 2) / scale) + 'px';
  el.style.top = ((a.top - s.top) / scale) + 'px';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}

export function flashHit(el) {
  if (!el) return;
  el.classList.remove('hit-flash');
  void el.offsetWidth;
  el.classList.add('hit-flash');
}

// Clone a card element and fly it from its hand slot to the arena slot.
export function flyCard(cardEl, targetEl, done) {
  const stage = document.getElementById('stage');
  const layer = document.getElementById('fx');
  const s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  const from = cardEl.getBoundingClientRect();
  const to = targetEl.getBoundingClientRect();
  const clone = cardEl.cloneNode(true);
  clone.classList.add('flying-card');
  clone.style.left = ((from.left - s.left) / scale) + 'px';
  clone.style.top = ((from.top - s.top) / scale) + 'px';
  clone.style.width = (from.width / scale) + 'px';
  clone.style.height = (from.height / scale) + 'px';
  layer.appendChild(clone);
  cardEl.style.visibility = 'hidden';
  requestAnimationFrame(() => {
    clone.style.transform =
      `translate(${(to.left - from.left) / scale}px, ${(to.top - from.top) / scale}px) ` +
      `scale(${to.width / from.width}) rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)`;
    clone.style.opacity = '0.96';
  });
  setTimeout(() => { clone.remove(); if (done) done(); }, 430);
}

// The win flourish: paper lanterns rising with warm light. In shot mode
// they are placed frozen mid-rise so the screenshot shows the moment.
export function lanternFlourish(container, frozen = false, opts = {}) {
  container.innerHTML = '';
  const hues = ['#ffb03a', '#ff8a3c', '#ffc93c', '#ff6b4a', '#ffd27a'];
  const count = opts.count ?? 30;
  for (let i = 0; i < count; i++) {
    const l = document.createElement('div');
    l.className = 'rising-lantern';
    const size = 13 + Math.random() * 24;
    l.style.width = size + 'px';
    l.style.height = size * 1.25 + 'px';
    l.style.left = (Math.random() * 96) + '%';
    l.style.background = `radial-gradient(circle at 50% 42%, #fff6d8, ${hues[i % hues.length]} 62%, rgba(0,0,0,0.25))`;
    if (frozen) {
      l.style.bottom = (Math.random() * 80) + '%';
      l.style.opacity = String((opts.dim ? 0.16 : 0.5) + Math.random() * (opts.dim ? 0.2 : 0.45));
    } else {
      l.style.bottom = '-60px';
      l.style.animationDelay = (Math.random() * 1.6) + 's';
      l.style.animationDuration = (3.2 + Math.random() * 2.6) + 's';
    }
    container.appendChild(l);
  }
}
