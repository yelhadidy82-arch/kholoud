/* =========================================================
   CONFIG — change the name here, nowhere else
   ========================================================= */
const PERSON_NAME = "Khaloud";

/* =========================================================
   SCREEN MANAGEMENT
   ========================================================= */
const screens = {
  welcome:  document.getElementById('screen-welcome'),
  proposal: document.getElementById('screen-proposal'),
  success:  document.getElementById('screen-success'),
  final:    document.getElementById('screen-final'),
};

function goToScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

/* =========================================================
   TYPING ANIMATION — "Hi, {name} ❤️"
   ========================================================= */
function typeText(el, text, speed, onDone) {
  let i = 0;
  el.textContent = '';
  const timer = setInterval(() => {
    el.textContent += text.charAt(i);
    i++;
    if (i >= text.length) {
      clearInterval(timer);
      if (onDone) onDone();
    }
  }, speed);
}

window.addEventListener('DOMContentLoaded', () => {
  const typedEl = document.getElementById('typed-text');
  const subtitle = document.getElementById('welcome-subtitle');
  subtitle.style.animationPlayState = 'paused';
  subtitle.style.opacity = '0';

  typeText(typedEl, `Hi, ${PERSON_NAME} \u2764\uFE0F`, 90, () => {
    // reveal the subtitle once typing finishes
    setTimeout(() => {
      subtitle.style.opacity = '';
      subtitle.style.animationPlayState = 'running';
    }, 300);
  });
});

/* Skip button -> proposal screen */
document.getElementById('skip-btn').addEventListener('click', () => {
  goToScreen('proposal');
});

/* =========================================================
   FLOATING HEARTS BACKGROUND (canvas)
   ========================================================= */
const heartsCanvas = document.getElementById('hearts-canvas');
const hctx = heartsCanvas.getContext('2d');
let hearts = [];

function resizeHeartsCanvas() {
  heartsCanvas.width = window.innerWidth;
  heartsCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeHeartsCanvas);
resizeHeartsCanvas();

function makeHeart(initial) {
  return {
    x: Math.random() * heartsCanvas.width,
    y: initial ? Math.random() * heartsCanvas.height : heartsCanvas.height + 30,
    size: 10 + Math.random() * 22,
    speed: 0.4 + Math.random() * 1.1,
    sway: Math.random() * 2 * Math.PI,
    swaySpeed: 0.01 + Math.random() * 0.02,
    opacity: 0.15 + Math.random() * 0.35,
    hue: Math.random() > 0.5 ? '#ff6f91' : '#e6294f',
  };
}

const HEART_COUNT = 26;
for (let i = 0; i < HEART_COUNT; i++) hearts.push(makeHeart(true));

function drawHeart(ctx, x, y, size, color, opacity) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(0, 2, -6, -6, -12, -2);
  ctx.bezierCurveTo(-18, 3, -12, 12, 0, 20);
  ctx.bezierCurveTo(12, 12, 18, 3, 12, -2);
  ctx.bezierCurveTo(6, -6, 0, 2, 0, 6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function animateHearts() {
  hctx.clearRect(0, 0, heartsCanvas.width, heartsCanvas.height);
  hearts.forEach(h => {
    h.y -= h.speed;
    h.sway += h.swaySpeed;
    const dx = Math.sin(h.sway) * 0.6;
    h.x += dx;
    if (h.y < -30) Object.assign(h, makeHeart(false));
    drawHeart(hctx, h.x, h.y, h.size, h.hue, h.opacity);
  });
  requestAnimationFrame(animateHearts);
}
animateHearts();

/* =========================================================
   SPARKLE EFFECT — follows pointer, gently throttled
   ========================================================= */
const sparkleLayer = document.getElementById('sparkle-layer');
let lastSparkle = 0;

function spawnSparkle(x, y) {
  const now = performance.now();
  if (now - lastSparkle < 60) return; // throttle
  lastSparkle = now;
  const s = document.createElement('div');
  s.className = 'sparkle';
  const offsetX = (Math.random() - 0.5) * 16;
  const offsetY = (Math.random() - 0.5) * 16;
  s.style.left = `${x + offsetX}px`;
  s.style.top = `${y + offsetY}px`;
  sparkleLayer.appendChild(s);
  setTimeout(() => s.remove(), 950);
}

window.addEventListener('pointermove', (e) => spawnSparkle(e.clientX, e.clientY));

/* =========================================================
   BACKGROUND MUSIC — generative ambient pad via Web Audio API
   (fully offline, no external audio file needed)
   ========================================================= */
let audioCtx = null;
let musicNodes = null;
let musicPlaying = false;

function buildMusic() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.05; // soft, ambient volume
  masterGain.connect(audioCtx.destination);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(masterGain);

  // Two gently detuned oscillators make a warm, slowly shifting pad
  const freqs = [261.63, 329.63]; // C4, E4 — soft major third
  const oscillators = freqs.map((f, idx) => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    osc.detune.value = idx === 0 ? -4 : 4;
    osc.connect(filter);
    return osc;
  });

  // Slow LFO on filter cutoff for a breathing, romantic shimmer
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 250;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  oscillators.forEach(o => o.start());
  lfo.start();

  musicNodes = { masterGain, oscillators, lfo };
}

const musicBtn = document.getElementById('music-toggle');
musicBtn.addEventListener('click', () => {
  if (!audioCtx) buildMusic();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  musicPlaying = !musicPlaying;
  musicNodes.masterGain.gain.linearRampToValueAtTime(
    musicPlaying ? 0.05 : 0,
    audioCtx.currentTime + 0.6
  );
  musicBtn.classList.toggle('muted', !musicPlaying);
  document.getElementById('music-icon').textContent = musicPlaying ? '♪' : '✕';
});

/* =========================================================
   THE UNCATCHABLE "NO" BUTTON
   ========================================================= */
const arena = document.getElementById('button-arena');
const noBtn = document.getElementById('no-btn');
const yesBtn = document.getElementById('yes-btn');
const cuteMessage = document.getElementById('cute-message');

const CUTE_MESSAGES = [
  "Are you sure? 🥺",
  "Give me another chance ❤️",
  "You can't escape 😆",
  "Pretty please? 🌸",
  "My heart says yes... 💕",
];
let dodgeCount = 0;
const DODGE_THRESHOLD = 90; // px, how close counts as "getting close"
let lastDodgeTime = 0;

function moveNoButton() {
  const arenaRect = arena.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();

  const maxX = arenaRect.width - btnRect.width;
  const maxY = arenaRect.height - btnRect.height;

  const newLeft = Math.max(10, Math.random() * maxX);
  const newTop = Math.max(10, Math.random() * maxY);

  noBtn.style.left = `${newLeft + btnRect.width / 2}px`;
  noBtn.style.top = `${newTop + btnRect.height / 2}px`;

  // playful little wobble on top of the position move
  noBtn.style.transform = `translate(-50%, -50%) rotate(${(Math.random() - 0.5) * 30}deg)`;
  setTimeout(() => {
    noBtn.style.transform = 'translate(-50%, -50%) rotate(0deg)';
  }, 380);

  dodgeCount++;
  if (dodgeCount % 3 === 0) {
    cuteMessage.textContent = CUTE_MESSAGES[(dodgeCount / 3 - 1) % CUTE_MESSAGES.length];
  }
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

function checkProximity(clientX, clientY) {
  const now = performance.now();
  if (now - lastDodgeTime < 250) return; // avoid retriggering every frame
  const rect = noBtn.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  if (distance(clientX, clientY, cx, cy) < DODGE_THRESHOLD) {
    lastDodgeTime = now;
    moveNoButton();
  }
}

window.addEventListener('pointermove', (e) => {
  if (screens.proposal.classList.contains('active')) {
    checkProximity(e.clientX, e.clientY);
  }
});

// Touch devices: check proximity as the finger moves, and also on touchstart
window.addEventListener('touchmove', (e) => {
  if (!screens.proposal.classList.contains('active')) return;
  const t = e.touches[0];
  if (t) checkProximity(t.clientX, t.clientY);
}, { passive: true });

noBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  moveNoButton();
}, { passive: false });

// Belt and suspenders: NO is never actually clickable
noBtn.addEventListener('click', (e) => {
  e.preventDefault();
  moveNoButton();
});

/* =========================================================
   YES BUTTON — success screen + heart burst
   ========================================================= */
yesBtn.addEventListener('click', () => {
  goToScreen('success');
  burstHearts();
  // reveal the booking flow shortly after the celebratory message
  setTimeout(() => {
    document.getElementById('booking-flow').classList.remove('hidden');
    buildCalendar();
  }, 1600);
});

function burstHearts() {
  for (let i = 0; i < 18; i++) {
    setTimeout(() => {
      const h = document.createElement('div');
      h.textContent = '❤️';
      h.style.position = 'fixed';
      h.style.left = `${45 + Math.random() * 10}%`;
      h.style.top = '55%';
      h.style.fontSize = `${16 + Math.random() * 20}px`;
      h.style.zIndex = 10;
      h.style.pointerEvents = 'none';
      h.style.transition = 'transform 1400ms ease-out, opacity 1400ms ease-out';
      document.body.appendChild(h);
      requestAnimationFrame(() => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 100 + Math.random() * 200;
        h.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist - 120}px) rotate(${(Math.random()-0.5)*180}deg)`;
        h.style.opacity = '0';
      });
      setTimeout(() => h.remove(), 1500);
    }, i * 60);
  }
}

/* =========================================================
   CALENDAR — simple, dependency-free month view
   ========================================================= */
let calViewDate = new Date();
calViewDate.setDate(1);
let selectedDate = null;
let selectedTime = null;

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const WEEKDAY_NAMES = ["Su","Mo","Tu","We","Th","Fr","Sa"];

function isPastDay(year, month, day) {
  const today = new Date();
  today.setHours(0,0,0,0);
  const d = new Date(year, month, day);
  return d < today;
}

function buildCalendar() {
  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();

  document.getElementById('cal-month-label').textContent = `${MONTH_NAMES[month]} ${year}`;

  const weekdaysEl = document.getElementById('cal-weekdays');
  weekdaysEl.innerHTML = '';
  WEEKDAY_NAMES.forEach(w => {
    const span = document.createElement('span');
    span.textContent = w;
    weekdaysEl.appendChild(span);
  });

  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstWeekday; i++) {
    const empty = document.createElement('button');
    empty.className = 'cal-day empty';
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const btn = document.createElement('button');
    btn.className = 'cal-day';
    btn.textContent = day;
    const past = isPastDay(year, month, day);
    if (past) {
      btn.classList.add('disabled');
      btn.disabled = true;
    } else {
      btn.addEventListener('click', () => selectDay(year, month, day, btn));
    }
    if (selectedDate && selectedDate.getFullYear() === year && selectedDate.getMonth() === month && selectedDate.getDate() === day) {
      btn.classList.add('selected');
    }
    grid.appendChild(btn);
  }
}

function selectDay(year, month, day, btnEl) {
  document.querySelectorAll('.cal-day.selected').forEach(el => el.classList.remove('selected'));
  btnEl.classList.add('selected');
  selectedDate = new Date(year, month, day);

  document.getElementById('step-time').classList.remove('hidden');
  buildTimeSlots();
}

document.getElementById('cal-prev').addEventListener('click', () => {
  calViewDate.setMonth(calViewDate.getMonth() - 1);
  buildCalendar();
});
document.getElementById('cal-next').addEventListener('click', () => {
  calViewDate.setMonth(calViewDate.getMonth() + 1);
  buildCalendar();
});

/* =========================================================
   TIME SLOTS
   ========================================================= */
const TIME_SLOTS = ["4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM"];

function buildTimeSlots() {
  const grid = document.getElementById('time-grid');
  grid.innerHTML = '';
  TIME_SLOTS.forEach(time => {
    const btn = document.createElement('button');
    btn.className = 'time-slot';
    btn.textContent = time;
    if (time === selectedTime) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      selectedTime = time;
      document.querySelectorAll('.time-slot.selected').forEach(el => el.classList.remove('selected'));
      btn.classList.add('selected');
      document.getElementById('step-confirm').classList.remove('hidden');
    });
    grid.appendChild(btn);
  });
}

/* =========================================================
   CONFIRM BOOKING -> FINAL CELEBRATION SCREEN
   ========================================================= */
document.getElementById('confirm-btn').addEventListener('click', () => {
  if (!selectedDate || !selectedTime) return;

  const dateLabel = selectedDate.toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
  document.getElementById('summary-date').textContent = dateLabel;
  document.getElementById('summary-time').textContent = selectedTime;

  goToScreen('final');
  launchConfetti();
});

/* =========================================================
   CONFETTI CELEBRATION (canvas-based, offline)
   ========================================================= */
const confettiCanvas = document.getElementById('confetti-canvas');
const cctx = confettiCanvas.getContext('2d');
let confettiPieces = [];
let confettiRunning = false;

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfettiCanvas);
resizeConfettiCanvas();

const CONFETTI_COLORS = ['#ff6f91', '#e6294f', '#ffb6c9', '#ffffff', '#ff8fa3'];

function launchConfetti() {
  confettiPieces = [];
  for (let i = 0; i < 140; i++) {
    confettiPieces.push({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * confettiCanvas.height * 0.5,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      speed: 2 + Math.random() * 3,
      drift: (Math.random() - 0.5) * 2,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      isHeart: Math.random() < 0.25,
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    animateConfetti();
  }
  // stop spawning influence after a while, but let pieces fall off screen
  setTimeout(() => { confettiRunning = false; }, 6000);
}

function animateConfetti() {
  cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces.forEach(p => {
    p.y += p.speed;
    p.x += p.drift;
    p.rotation += p.rotationSpeed;
    cctx.save();
    cctx.translate(p.x, p.y);
    cctx.rotate(p.rotation);
    if (p.isHeart) {
      drawHeart(cctx, 0, 0, p.w * 1.6, p.color, 0.9);
    } else {
      cctx.fillStyle = p.color;
      cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    cctx.restore();
  });
  confettiPieces = confettiPieces.filter(p => p.y < confettiCanvas.height + 40);
  if (confettiPieces.length > 0 || confettiRunning) {
    requestAnimationFrame(animateConfetti);
  } else {
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}
