/* ============================================================
   SRINITHI A PORTFOLIO — Piano Scroll + Mario Notes
   Fixed: audio unlock, scroll detection, correct content
   ============================================================ */

'use strict';

// ── MARIO THEME NOTE SEQUENCE ─────────────────────────────────
// Only actual notes (no silent rests) — plays note on every scroll tick
const MARIO_MELODY = [
  659.25, // E5
  659.25, // E5
  659.25, // E5
  523.25, // C5
  659.25, // E5
  783.99, // G5
  392.00, // G4
  523.25, // C5
  392.00, // G4
  329.63, // E4
  440.00, // A4
  493.88, // B4
  466.16, // Bb4
  440.00, // A4
  392.00, // G4
  659.25, // E5
  783.99, // G5
  880.00, // A5
  698.46, // F5
  783.99, // G5
  659.25, // E5
  523.25, // C5
  587.33, // D5
  493.88, // B4
  // repeat cycle
  523.25, // C5
  392.00, // G4
  329.63, // E4
  440.00, // A4
  493.88, // B4
  466.16, // Bb4
  440.00, // A4
  392.00, // G4
  659.25, // E5
  783.99, // G5
  880.00, // A5
  698.46, // F5
  783.99, // G5
  659.25, // E5
  523.25, // C5
  587.33, // D5
  493.88, // B4
];

// Map note freq to keyboard key name for display
const NOTE_NAMES = {
  329.63: 'E4', 349.23: 'F4', 392.00: 'G4', 440.00: 'A4',
  466.16: 'Bb4', 493.88: 'B4', 523.25: 'C5', 587.33: 'D5',
  659.25: 'E5', 698.46: 'F5', 739.99: 'F#5', 783.99: 'G5',
  880.00: 'A5', 987.77: 'B5',
};

// White key frequencies for the dock (3 octaves: C4–B6)
const WHITE_KEY_FREQS = [
  261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, // C4-B4
  523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, // C5-B5
  1046.50,1174.66,1318.51,1396.91,1567.98,1760.00,1975.53, // C6-B6
];

// ── AUDIO ENGINE ──────────────────────────────────────────────
let audioCtx = null;
let masterGain = null;
let audioEnabled = false;

function initAudio() {
  if (audioCtx) return true;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.4;
    masterGain.connect(audioCtx.destination);
    return true;
  } catch (e) {
    console.warn('AudioContext failed:', e);
    return false;
  }
}

function resumeAudio() {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playNote(freq, duration) {
  if (!audioCtx || !audioEnabled) return;
  resumeAudio();

  const now = audioCtx.currentTime;
  const dur = duration || 0.5;

  // Piano-like tone: triangle (body) + sine (harmonic)
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc1.type = 'triangle';
  osc1.frequency.value = freq;
  osc2.type = 'sine';
  osc2.frequency.value = freq * 2;

  filter.type = 'lowpass';
  filter.frequency.value = 4000;
  filter.Q.value = 0.3;

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(masterGain);

  // Piano envelope: sharp attack, fast decay, slow release
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(0.9, now + 0.008);
  gainNode.gain.exponentialRampToValueAtTime(0.25, now + 0.1);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + dur);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + dur + 0.02);
  osc2.stop(now + dur + 0.02);
}

// ── SOUND OVERLAY ─────────────────────────────────────────────
const soundOverlay = document.getElementById('soundOverlay');
const enableSoundBtn = document.getElementById('enableSoundBtn');
const skipSoundBtn = document.getElementById('skipSoundBtn');

function dismissOverlay(withSound) {
  if (soundOverlay) {
    soundOverlay.style.opacity = '0';
    soundOverlay.style.transition = 'opacity 0.4s ease';
    setTimeout(() => soundOverlay.classList.add('hidden'), 400);
  }
  if (withSound) {
    initAudio();
    audioEnabled = true;
    resumeAudio();
    // Play a welcome arpeggio
    const welcome = [523.25, 659.25, 783.99, 1046.50];
    welcome.forEach((f, i) => setTimeout(() => playNote(f, 0.4), i * 120));
  }
}

if (enableSoundBtn) enableSoundBtn.addEventListener('click', () => dismissOverlay(true));
if (skipSoundBtn) skipSoundBtn.addEventListener('click', () => dismissOverlay(false));

// ── PIANO DOCK ────────────────────────────────────────────────
const pianoStage = document.getElementById('pianoStage');
const pianoDock  = document.getElementById('pianoDock');
const notePop    = document.getElementById('notePop');
const pianoLabel = document.getElementById('pianoLabel');

let dockWhiteEls = [];

function buildPianoDock() {
  if (!pianoStage) return;
  pianoStage.innerHTML = '';
  dockWhiteEls = [];

  const W = window.innerWidth;
  const numW = 21;
  const wW = Math.max(20, Math.floor(W / numW));
  const bW = Math.round(wW * 0.6);

  const wrap = document.createElement('div');
  wrap.style.cssText = `
    position: relative; display: flex; height: 68px;
    width: ${numW * wW}px; margin: 0 auto;
  `;
  pianoStage.appendChild(wrap);

  // White keys
  for (let i = 0; i < numW; i++) {
    const k = document.createElement('div');
    k.className = 'dock-white-key';
    k.style.width = wW + 'px';
    k.dataset.freq = WHITE_KEY_FREQS[i] || 523.25;
    k.title = Object.values(NOTE_NAMES)[i % Object.keys(NOTE_NAMES).length] || '';
    k.addEventListener('click', () => {
      if (!audioEnabled) { dismissOverlay(true); return; }
      playNote(parseFloat(k.dataset.freq), 0.8);
      flashWhiteKey(i);
    });
    wrap.appendChild(k);
    dockWhiteEls.push(k);
  }

  // Black keys — placed after white keys 0,1, skip 2, then 3,4,5, skip 6 in each octave
  const blackSlots = [0, 1, 3, 4, 5]; // positions in 7-key octave that get a black key after them
  for (let oct = 0; oct < 3; oct++) {
    for (const bp of blackSlots) {
      const wi = oct * 7 + bp;
      if (wi >= numW - 1) continue;
      const wEl = dockWhiteEls[wi];
      if (!wEl) continue;
      const bk = document.createElement('div');
      bk.className = 'dock-black-key';
      bk.style.width = bW + 'px';
      bk.style.left = (wEl.offsetLeft + wW - bW / 2) + 'px';
      wrap.appendChild(bk);
    }
  }
}

function flashWhiteKey(idx) {
  const k = dockWhiteEls[idx];
  if (!k) return;
  k.classList.add('active');
  setTimeout(() => k.classList.remove('active'), 450);

  // Show note popup
  if (notePop) {
    const chars = ['♩','♪','♫','♬'];
    notePop.textContent = chars[Math.floor(Math.random() * chars.length)];
    notePop.classList.remove('pop');
    void notePop.offsetWidth; // force reflow
    notePop.classList.add('pop');
  }

  // Floating note in field
  spawnNoteParticle();
}

function freqToKeyIndex(freq) {
  let best = 0, minD = Infinity;
  WHITE_KEY_FREQS.forEach((f, i) => {
    const d = Math.abs(f - freq);
    if (d < minD) { minD = d; best = i; }
  });
  return best;
}

// ── HERO PIANO RIBBON ─────────────────────────────────────────
function buildHeroPianoRibbon() {
  const ribbon = document.getElementById('heroPianoRibbon');
  if (!ribbon) return;
  ribbon.innerHTML = '';

  const vw = window.innerWidth;
  const kW = Math.max(26, Math.floor(vw / 30));
  const bW = Math.round(kW * 0.62);
  const count = Math.ceil(vw / kW) + 4;

  const wrap = document.createElement('div');
  wrap.style.cssText = `
    position: relative; display: flex; align-items: flex-start;
    width: ${(count + 2) * kW}px; margin-left: -${kW}px;
  `;

  for (let i = 0; i < count; i++) {
    const wk = document.createElement('div');
    wk.className = 'ribbon-white-key';
    wk.style.setProperty('--k', i);
    wk.style.width = kW + 'px';
    wrap.appendChild(wk);
  }

  ribbon.appendChild(wrap);

  // Reposition black keys after white keys are laid out
  const whites = wrap.querySelectorAll('.ribbon-white-key');
  whites.forEach((wk, i) => {
    const pos = i % 7;
    if ([0, 1, 3, 4, 5].includes(pos)) {
      const bk = document.createElement('div');
      bk.className = 'ribbon-black-key';
      bk.style.setProperty('--k', i);
      bk.style.width = bW + 'px';
      bk.style.position = 'absolute';
      bk.style.left = (wk.offsetLeft + kW - bW / 2) + 'px';
      wrap.appendChild(bk);
    }
  });
}

// ── FOOTER PIANO ──────────────────────────────────────────────
function buildFooterPiano() {
  const fp = document.getElementById('footerPiano');
  if (!fp) return;
  fp.innerHTML = '';
  const count = Math.floor(window.innerWidth / 10);
  for (let i = 0; i < count; i++) {
    const k = document.createElement('div');
    const isBlack = [1, 2, 4, 5, 6].includes(i % 7);
    k.className = isBlack ? 'footer-black-key' : 'footer-white-key';
    k.addEventListener('click', () => {
      if (!audioEnabled) { dismissOverlay(true); return; }
      const noteFreqs = MARIO_MELODY;
      playNote(noteFreqs[i % noteFreqs.length], 0.6);
    });
    fp.appendChild(k);
  }
}

// ── SCROLL → MARIO NOTE ENGINE ────────────────────────────────
let marioIdx = 0;
let lastScrollY = window.scrollY;
let pixelBank = 0;
const PIXELS_PER_NOTE = 60; // how many scroll pixels trigger one note

function onScroll() {
  const sy = window.scrollY;
  const delta = sy - lastScrollY;
  lastScrollY = sy;

  // Show/hide piano dock
  if (pianoDock) pianoDock.classList.toggle('visible', sy > 180);

  // Nav scrolled style
  const nav = document.getElementById('nav');
  if (nav) nav.classList.toggle('scrolled', sy > 60);

  // Hero bg rotation
  rotateHeroBg(sy);

  // Accumulate pixels — only trigger on downward scroll
  if (delta > 0) {
    pixelBank += delta;
    while (pixelBank >= PIXELS_PER_NOTE) {
      pixelBank -= PIXELS_PER_NOTE;
      fireMarioNote();
    }
  }

  // Update label
  const totalH = document.documentElement.scrollHeight - window.innerHeight;
  const pct = totalH > 0 ? Math.round((sy / totalH) * 100) : 0;
  const freq = MARIO_MELODY[marioIdx % MARIO_MELODY.length];
  const noteName = NOTE_NAMES[freq] || '♪';
  if (pianoLabel) {
    pianoLabel.textContent = audioEnabled
      ? `♪ ${noteName} — ${pct}% ♪`
      : `♪ SCROLL TO PLAY ♪`;
  }
}

function fireMarioNote() {
  const freq = MARIO_MELODY[marioIdx % MARIO_MELODY.length];
  marioIdx++;

  // Visual: flash piano key
  const keyIdx = freqToKeyIndex(freq);
  flashWhiteKey(keyIdx);

  // Also light up the hero ribbon
  const ribbonKeys = document.querySelectorAll('.ribbon-white-key');
  if (ribbonKeys.length > 0) {
    const ri = keyIdx % ribbonKeys.length;
    ribbonKeys.forEach(k => k.classList.remove('lit'));
    ribbonKeys[ri]?.classList.add('lit');
    setTimeout(() => ribbonKeys[ri]?.classList.remove('lit'), 400);
  }

  // Audio (only if enabled)
  if (audioEnabled) {
    playNote(freq, 0.35);
  }
}

// ── HERO BG ROTATION ──────────────────────────────────────────
function rotateHeroBg(scrollY) {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const heroH = hero.offsetHeight;
  const imgs = document.querySelectorAll('.hero-bg-img');
  if (imgs.length === 0) return;
  const idx = Math.min(Math.floor((scrollY / heroH) * imgs.length), imgs.length - 1);
  imgs.forEach((img, i) => img.classList.toggle('active', i === idx));
}

// ── FLOATING NOTE PARTICLES ────────────────────────────────────
const NOTE_CHARS = ['♩','♪','♫','♬','𝄞'];

function spawnNoteParticle() {
  const pf = document.getElementById('particleField');
  if (!pf) return;
  const el = document.createElement('div');
  el.className = 'particle';
  el.textContent = NOTE_CHARS[Math.floor(Math.random() * NOTE_CHARS.length)];
  el.style.left = Math.random() * 96 + '%';
  el.style.bottom = '95px';
  el.style.fontSize = (12 + Math.random() * 14) + 'px';
  el.style.color = Math.random() > 0.4 ? 'var(--gold)' : 'rgba(212,168,71,0.4)';
  el.style.animationDuration = (5 + Math.random() * 5) + 's';
  el.style.animationDelay = '0s';
  pf.appendChild(el);
  setTimeout(() => el.remove(), 11000);
}

// Ambient background particles
function spawnAmbient() {
  const pf = document.getElementById('particleField');
  if (!pf) return;
  const el = document.createElement('div');
  el.className = 'particle';
  el.textContent = NOTE_CHARS[Math.floor(Math.random() * NOTE_CHARS.length)];
  el.style.left = Math.random() * 100 + 'vw';
  el.style.bottom = Math.random() * 15 + '%';
  el.style.animationDelay = Math.random() * 4 + 's';
  el.style.animationDuration = (7 + Math.random() * 8) + 's';
  el.style.fontSize = (9 + Math.random() * 10) + 'px';
  pf.appendChild(el);
  setTimeout(() => el.remove(), 15000);
}
setInterval(spawnAmbient, 2500);

// ── CUSTOM CURSOR ─────────────────────────────────────────────
const cursorNote = document.getElementById('cursorNote');
let mx = 0, my = 0, cx = 0, cy = 0;
document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
(function animCursor() {
  cx += (mx - cx) * 0.14;
  cy += (my - cy) * 0.14;
  if (cursorNote) {
    cursorNote.style.transform = `translate(${cx}px, ${cy}px)`;
  }
  requestAnimationFrame(animCursor);
})();
document.addEventListener('click', () => {
  if (cursorNote) {
    cursorNote.textContent = NOTE_CHARS[Math.floor(Math.random() * NOTE_CHARS.length)];
  }
});

// ── INTERSECTION OBSERVER — Reveal ────────────────────────────
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('[data-reveal], [data-reveal="left"], [data-reveal="right"]')
  .forEach(el => revealObserver.observe(el));

// ── STAT COUNTERS ─────────────────────────────────────────────
const statObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateStat(entry.target);
      statObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.4 });
document.querySelectorAll('.stat-card').forEach(el => statObserver.observe(el));

function animateStat(card) {
  const target = parseInt(card.dataset.count, 10);
  const numEl = card.querySelector('.stat-num');
  if (!numEl || numEl._done) return;
  numEl._done = true;
  let cur = 0;
  const inc = Math.max(1, Math.ceil(target / 50));
  const iv = setInterval(() => {
    cur = Math.min(cur + inc, target);
    numEl.textContent = cur;
    if (cur >= target) clearInterval(iv);
  }, 30);
}

// ── EXP CARDS ─────────────────────────────────────────────────
const expObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      expObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.exp-card').forEach(el => expObserver.observe(el));

// ── ACHIEVEMENT CARDS ──────────────────────────────────────────
const achObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      achObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.ach-card').forEach(el => achObserver.observe(el));

// ── SKILL KEYS ANIMATION ───────────────────────────────────────
const skillsObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const keys = entry.target.querySelectorAll('.skill-key');
      keys.forEach((k, i) => {
        k.style.opacity = '0';
        k.style.transform = 'translateY(35px)';
        setTimeout(() => {
          k.style.transition = `opacity 0.4s ease ${i * 0.045}s, transform 0.4s ease ${i * 0.045}s`;
          k.style.opacity = '1';
          k.style.transform = 'translateY(0)';
        }, 80);
      });
      skillsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });
document.querySelectorAll('.skill-keys').forEach(el => skillsObserver.observe(el));

// Skill keys — click to play note
const SKILL_NOTE_MAP = {
  'Keyboard': 523.25, 'Piano': 659.25, 'Acoustic Guitar': 392.00,
  'Ukulele': 440.00, 'Electronic Keyboard': 783.99, 'Sight Reading': 587.33,
  'TCL Syllabus': 523.25, 'RSL Syllabus': 587.33, 'Music Theory': 659.25,
  'Ear Training': 698.46, 'Music Transcription': 783.99, 'Pedagogy': 880.00,
  'FL Studio': 523.25, 'Avid Sibelius': 587.33, 'MuseScore': 659.25,
  'Adobe CC': 698.46, 'Music Production': 783.99, 'Arrangement': 880.00,
};
document.querySelectorAll('.skill-key').forEach(key => {
  key.addEventListener('click', () => {
    const skill = key.dataset.skill;
    const freq = SKILL_NOTE_MAP[skill] || 523.25;
    if (!audioEnabled) { dismissOverlay(true); return; }
    playNote(freq, 0.7);
    key.classList.add('pressed');
    setTimeout(() => key.classList.remove('pressed'), 280);
  });
});

// ── NAV BURGER ────────────────────────────────────────────────
const navBurger = document.getElementById('navBurger');
const navList = document.getElementById('navList');
if (navBurger && navList) {
  navBurger.addEventListener('click', () => {
    const isOpen = navList.dataset.open === '1';
    navList.dataset.open = isOpen ? '0' : '1';
    Object.assign(navList.style, isOpen ? {
      display: '', position: '', top: '', right: '',
      background: '', padding: '', borderRadius: '', border: '', zIndex: ''
    } : {
      display: 'flex', flexDirection: 'column', position: 'absolute',
      top: '70px', right: '5%',
      background: 'rgba(5,5,8,0.97)', padding: '20px 28px',
      borderRadius: '14px', border: '1px solid rgba(212,168,71,0.2)',
      zIndex: '900', gap: '16px',
    });
  });
  navList.querySelectorAll('.nav-link').forEach(a =>
    a.addEventListener('click', () => {
      navList.dataset.open = '0';
      Object.assign(navList.style, {
        display: '', position: '', top: '', right: '',
        background: '', padding: '', borderRadius: '', border: '', zIndex: ''
      });
    })
  );
}

// ── SMOOTH SCROLL ─────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

// ── CONTACT FORM ──────────────────────────────────────────────
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', e => {
    e.preventDefault();
    // Open the visitor's email app with the message pre-filled, addressed to Srinithi
    const name = contactForm.querySelector('input[type="text"]').value.trim();
    const email = contactForm.querySelector('input[type="email"]').value.trim();
    const msg = contactForm.querySelector('textarea').value.trim();
    const subject = `Message from ${name} via your website`;
    const body = `${msg}\n\n— ${name} (${email})`;
    window.location.href = 'mailto:srinithiashok031002@gmail.com'
      + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
    if (audioEnabled) {
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) =>
        setTimeout(() => playNote(f, 0.35), i * 130)
      );
    }
    const btnSpan = contactForm.querySelector('.btn-send span');
    if (btnSpan) {
      const orig = btnSpan.textContent;
      btnSpan.textContent = 'Opening your email app ♪';
      setTimeout(() => (btnSpan.textContent = orig), 3000);
    }
    contactForm.reset();
  });
}

// ── PHOTO PARALLAX ────────────────────────────────────────────
const photoImgs = document.querySelectorAll('.photo-item img');
window.addEventListener('scroll', () => {
  photoImgs.forEach((img, i) => {
    const rate = i % 2 === 0 ? 0.04 : -0.04;
    img.style.transform = `scale(1.06) translateY(${window.scrollY * rate}px)`;
  });
}, { passive: true });

// ── INIT ──────────────────────────────────────────────────────
function init() {
  buildPianoDock();
  buildHeroPianoRibbon();
  buildFooterPiano();

  // Init skill key opacity
  document.querySelectorAll('.skill-key').forEach(k => {
    k.style.opacity = '0';
    k.style.transform = 'translateY(30px)';
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    buildPianoDock();
    buildHeroPianoRibbon();
    buildFooterPiano();
  });

  // Initial call
  lastScrollY = window.scrollY;
  onScroll();

  console.log('%c🎹 Srinithi A Portfolio — Piano scroll ready!', 'color:#D4A847;font-size:14px;font-weight:bold');
  console.log('%cClick "Enable Sound" to play Mario theme note-by-note as you scroll ↓', 'color:#888899');
}

document.addEventListener('DOMContentLoaded', init);
