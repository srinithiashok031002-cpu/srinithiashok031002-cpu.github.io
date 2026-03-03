/* ============================================================
   SRINITHI ASHOK PORTFOLIO — Piano Scroll + Mario Notes
   ============================================================ */

'use strict';

// ── MARIO THEME NOTE SEQUENCE ────────────────────────────────
// Super Mario Bros main theme — note by note on scroll
const MARIO_NOTES = [
  // Intro run
  { freq: 659.25, dur: 0.12 }, // E5
  { freq: 659.25, dur: 0.12 }, // E5
  { freq: 0,      dur: 0.06 }, // rest
  { freq: 659.25, dur: 0.12 }, // E5
  { freq: 0,      dur: 0.06 }, // rest
  { freq: 523.25, dur: 0.12 }, // C5
  { freq: 659.25, dur: 0.18 }, // E5
  { freq: 783.99, dur: 0.24 }, // G5 (high)
  { freq: 0,      dur: 0.18 }, // rest
  { freq: 392.00, dur: 0.24 }, // G4 (low)
  // Bridge
  { freq: 0,      dur: 0.18 },
  { freq: 523.25, dur: 0.18 }, // C5
  { freq: 0,      dur: 0.12 },
  { freq: 392.00, dur: 0.18 }, // G4
  { freq: 0,      dur: 0.12 },
  { freq: 329.63, dur: 0.18 }, // E4
  { freq: 0,      dur: 0.12 },
  { freq: 440.00, dur: 0.18 }, // A4
  { freq: 0,      dur: 0.08 },
  { freq: 493.88, dur: 0.18 }, // B4
  { freq: 0,      dur: 0.08 },
  { freq: 466.16, dur: 0.12 }, // Bb4
  { freq: 440.00, dur: 0.18 }, // A4
  // Ascending triplet
  { freq: 392.00, dur: 0.14 }, // G4
  { freq: 659.25, dur: 0.14 }, // E5
  { freq: 783.99, dur: 0.14 }, // G5
  { freq: 880.00, dur: 0.20 }, // A5
  { freq: 698.46, dur: 0.12 }, // F5
  { freq: 783.99, dur: 0.12 }, // G5
  // Resolve
  { freq: 0,      dur: 0.10 },
  { freq: 659.25, dur: 0.18 }, // E5
  { freq: 523.25, dur: 0.12 }, // C5
  { freq: 587.33, dur: 0.12 }, // D5
  { freq: 493.88, dur: 0.18 }, // B4
  // Repeat cycle from C5 bridge
  { freq: 0,      dur: 0.10 },
  { freq: 523.25, dur: 0.12 }, // C5
  { freq: 0,      dur: 0.06 },
  { freq: 392.00, dur: 0.12 }, // G4
  { freq: 0,      dur: 0.06 },
  { freq: 329.63, dur: 0.12 }, // E4
  { freq: 0,      dur: 0.08 },
  { freq: 440.00, dur: 0.12 }, // A4
  { freq: 493.88, dur: 0.12 }, // B4
  { freq: 466.16, dur: 0.10 }, // Bb4
  { freq: 440.00, dur: 0.12 }, // A4
  { freq: 392.00, dur: 0.12 }, // G4
  { freq: 659.25, dur: 0.12 }, // E5
  { freq: 783.99, dur: 0.12 }, // G5
  { freq: 880.00, dur: 0.16 }, // A5
  { freq: 698.46, dur: 0.10 }, // F5
  { freq: 783.99, dur: 0.10 }, // G5
  { freq: 0,      dur: 0.08 },
  { freq: 659.25, dur: 0.14 }, // E5
  { freq: 523.25, dur: 0.10 }, // C5
  { freq: 587.33, dur: 0.10 }, // D5
  { freq: 493.88, dur: 0.14 }, // B4
];

// Piano key layout for the dock — white key frequencies
const WHITE_KEY_FREQS = [
  261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, // C4-B4
  523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, // C5-B5
  1046.50, 1174.66, 1318.51, 1396.91, 1567.98, 1760.00, 1975.53 // C6-B6
];

// Which white key index maps to each Mario note frequency
function freqToKeyIndex(freq) {
  if (!freq) return -1;
  let closest = 0;
  let minDist = Infinity;
  WHITE_KEY_FREQS.forEach((f, i) => {
    const d = Math.abs(f - freq);
    if (d < minDist) { minDist = d; closest = i; }
  });
  return closest;
}

// ── AUDIO ENGINE ──────────────────────────────────────────────
class PianoAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this._ready = false;
  }

  init() {
    if (this._ready) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.35;
      this.masterGain.connect(this.ctx.destination);
      this._ready = true;
    } catch(e) { console.warn('Audio not available', e); }
  }

  playNote(freq, duration = 0.4) {
    if (!this._ready || !freq || freq === 0) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const now = this.ctx.currentTime;

    // Primary oscillator (triangle — piano-ish)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'triangle';
    osc1.frequency.value = freq;

    osc2.type = 'sine';
    osc2.frequency.value = freq * 2; // one octave up for brightness

    filter.type = 'lowpass';
    filter.frequency.value = 3000;
    filter.Q.value = 0.5;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    // Piano envelope: quick attack, exponential decay
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.8, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.3, now + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  // Click on piano key directly
  playFreq(freq) {
    this.init();
    this.playNote(freq, 0.8);
  }
}

const audio = new PianoAudio();

// ── PIANO DOCK BUILD ───────────────────────────────────────────
const pianoStage = document.getElementById('pianoStage');
const pianoDock  = document.getElementById('pianoDock');
const notePop    = document.getElementById('notePop');
const pianoLabel = document.getElementById('pianoLabel');

const NUM_WHITE = 21; // 3 octaves
const BLACK_POSITIONS = [1, 2, 4, 5, 6]; // positions after each white key in octave
// In one octave (7 white keys), black keys are after index 0,1,3,4,5 (C,D,F,G,A)

let dockWhiteKeys = [];
let dockBlackKeys = [];

function buildPianoDock() {
  pianoStage.innerHTML = '';
  dockWhiteKeys = [];
  dockBlackKeys = [];

  const stageWidth = window.innerWidth;
  const whiteW = Math.max(22, Math.floor(stageWidth / NUM_WHITE));
  const blackW = Math.round(whiteW * 0.62);

  // Create white keys
  const whiteContainer = document.createElement('div');
  whiteContainer.style.cssText = `display:flex; position:relative; width:100%; height:68px;`;
  pianoStage.appendChild(whiteContainer);

  for (let i = 0; i < NUM_WHITE; i++) {
    const key = document.createElement('div');
    key.className = 'dock-white-key';
    key.style.width = whiteW + 'px';
    key.dataset.keyIndex = i;
    key.dataset.freq = WHITE_KEY_FREQS[i] || 523.25;
    key.addEventListener('click', () => {
      audio.init();
      audio.playFreq(parseFloat(key.dataset.freq));
      activateDockKey(i, 'white');
    });
    whiteContainer.appendChild(key);
    dockWhiteKeys.push(key);
  }

  // Overlay black keys
  // Pattern per octave: after white key 0,1,  skip 2,  then 3,4,5,  skip 6
  const octaveBlackPattern = [0, 1, 3, 4, 5]; // which white key positions get a black key after them
  for (let oct = 0; oct < 3; oct++) {
    for (let bp of octaveBlackPattern) {
      const whiteIdx = oct * 7 + bp;
      if (whiteIdx >= NUM_WHITE - 1) continue;
      const whiteEl = dockWhiteKeys[whiteIdx];
      if (!whiteEl) continue;
      const bKey = document.createElement('div');
      bKey.className = 'dock-black-key';
      bKey.style.width = blackW + 'px';
      const leftPx = whiteEl.offsetLeft + whiteW - Math.round(blackW / 2);
      bKey.style.left = leftPx + 'px';
      bKey.dataset.octave = oct;
      bKey.dataset.pos = bp;
      bKey.addEventListener('click', () => {
        audio.init();
        audio.playFreq(WHITE_KEY_FREQS[whiteIdx] * 1.06); // approx semitone up
      });
      whiteContainer.appendChild(bKey);
      dockBlackKeys.push({ el: bKey, whiteIdx });
    }
  }
}

function activateDockKey(whiteIdx, _type) {
  // Deactivate all
  dockWhiteKeys.forEach(k => k.classList.remove('active'));

  // Activate the target
  const key = dockWhiteKeys[whiteIdx];
  if (key) {
    key.classList.add('active');
    setTimeout(() => key.classList.remove('active'), 500);
  }

  // Trigger note popup
  if (notePop) {
    notePop.classList.remove('pop');
    void notePop.offsetWidth;
    notePop.classList.add('pop');
    const noteChar = ['♩','♪','♫','♬'][Math.floor(Math.random() * 4)];
    notePop.textContent = noteChar;
  }
}

// ── HERO PIANO RIBBON ──────────────────────────────────────────
function buildHeroPianoRibbon() {
  const ribbon = document.getElementById('heroPianoRibbon');
  if (!ribbon) return;
  ribbon.innerHTML = '';

  const viewW = window.innerWidth;
  const keyW = Math.max(28, Math.floor(viewW / 32));
  const numKeys = Math.ceil(viewW / keyW) + 2;
  const octavePattern = [1, 0, 1, 0, 1, 1, 0]; // 1=white, 0=between (black key slot)
  const blackPatternIdx = [1, 3, 6, 8, 10]; // semitone positions

  const container = document.createElement('div');
  container.style.cssText = `
    position:relative; display:flex; align-items:flex-start;
    width:${viewW + keyW * 2}px; height:130px;
    margin-left:-${keyW}px;
  `;

  let wIdx = 0;
  for (let i = 0; i < numKeys; i++) {
    const wKey = document.createElement('div');
    wKey.className = 'ribbon-white-key';
    wKey.style.setProperty('--k', i);
    wKey.style.width = keyW + 'px';
    container.appendChild(wKey);

    // Place black key after certain white keys (positions 0,1,3,4,5 in octave)
    const posInOctave = i % 7;
    if ([0, 1, 3, 4, 5].includes(posInOctave)) {
      const bKey = document.createElement('div');
      bKey.className = 'ribbon-black-key';
      bKey.style.setProperty('--k', i);
      bKey.style.width = Math.round(keyW * 0.62) + 'px';
      bKey.style.left = (i * keyW + keyW - Math.round(keyW * 0.62 / 2) - keyW) + 'px';
      // We'll position them with JS after append
      container.appendChild(bKey);
    }
    wIdx++;
  }

  ribbon.appendChild(container);

  // Re-position black keys correctly
  const allWhiteRibbon = container.querySelectorAll('.ribbon-white-key');
  const allBlackRibbon = container.querySelectorAll('.ribbon-black-key');
  let bKeyIdx = 0;

  allWhiteRibbon.forEach((wk, i) => {
    const posInOctave = i % 7;
    if ([0, 1, 3, 4, 5].includes(posInOctave)) {
      const bk = allBlackRibbon[bKeyIdx++];
      if (bk) {
        bk.style.position = 'absolute';
        bk.style.left = (wk.offsetLeft + keyW - Math.round(keyW * 0.31)) + 'px';
      }
    }
  });
}

// Store ribbon keys for animation
let ribbonWhiteKeys = [];
let ribbonBlackKeys = [];

// ── FOOTER PIANO ───────────────────────────────────────────────
function buildFooterPiano() {
  const fp = document.querySelector('.footer-piano');
  if (!fp) return;
  fp.innerHTML = '';
  const count = Math.floor(window.innerWidth / 12);
  for (let i = 0; i < count; i++) {
    const key = document.createElement('div');
    const isBlack = [1, 2, 4, 5, 6].includes(i % 7);
    key.className = isBlack ? 'footer-black-key' : 'footer-white-key';
    key.addEventListener('click', () => {
      audio.init();
      const noteIdx = i % MARIO_NOTES.length;
      const freq = MARIO_NOTES.filter(n => n.freq > 0)[noteIdx % 24].freq;
      audio.playFreq(freq);
    });
    fp.appendChild(key);
  }
}

// ── SCROLL MARIO ENGINE ────────────────────────────────────────
let marioNoteIdx = 0;
let lastScrollY = 0;
let scrollAccum = 0;
const SCROLL_PER_NOTE = 80; // pixels to scroll before playing next note
let audioUnlocked = false;

function onScroll() {
  const scrollY = window.scrollY;
  const delta = scrollY - lastScrollY;
  lastScrollY = scrollY;

  // Show/hide piano dock
  if (scrollY > 200) {
    pianoDock.classList.add('visible');
  } else {
    pianoDock.classList.remove('visible');
  }

  // Nav scroll class
  const nav = document.getElementById('nav');
  if (nav) {
    nav.classList.toggle('scrolled', scrollY > 60);
  }

  // Scroll down detection for note trigger
  if (delta > 0) {
    scrollAccum += delta;
    if (scrollAccum >= SCROLL_PER_NOTE) {
      scrollAccum = 0;
      triggerNextMarioNote();
    }
  }

  // Update label
  const totalScrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = (scrollY / totalScrollable * 100).toFixed(0);
  if (pianoLabel) {
    const noteNames = ['C','D','E','F','G','A','B'];
    const noteName = noteNames[marioNoteIdx % 7];
    pianoLabel.textContent = `♪ ${noteName} — ${progress}% ♪`;
  }

  // Hero bg image switcher
  heroBgScroll(scrollY);
}

function triggerNextMarioNote() {
  if (!audioUnlocked) return;

  const note = MARIO_NOTES[marioNoteIdx % MARIO_NOTES.length];
  marioNoteIdx++;

  if (note.freq > 0) {
    audio.playNote(note.freq, note.dur + 0.15);

    // Highlight corresponding dock key
    const keyIdx = freqToKeyIndex(note.freq);
    if (keyIdx >= 0) {
      activateDockKey(keyIdx, 'white');

      // Also light up hero ribbon
      const ribbonKeys = document.querySelectorAll('.ribbon-white-key');
      const mappedIdx = keyIdx % ribbonKeys.length;
      ribbonKeys.forEach(k => k.classList.remove('lit'));
      const targetKey = ribbonKeys[mappedIdx];
      if (targetKey) {
        targetKey.classList.add('lit');
        setTimeout(() => targetKey.classList.remove('lit'), 400);
      }
    }

    // Spawn a floating note in DOM
    spawnFloatingNote();
  }
}

// ── HERO BG ROTATION ─────────────────────────────────────────
function heroBgScroll(scrollY) {
  const imgs = document.querySelectorAll('.hero-bg-img');
  if (imgs.length === 0) return;
  const heroH = document.querySelector('.hero')?.offsetHeight || window.innerHeight;
  const idx = Math.min(Math.floor((scrollY / heroH) * imgs.length), imgs.length - 1);
  imgs.forEach((img, i) => img.classList.toggle('active', i === idx));
}

// ── FLOATING NOTES ────────────────────────────────────────────
const noteChars = ['♩','♪','♫','♬','𝄞','𝄢'];

function spawnFloatingNote() {
  const pf = document.getElementById('particleField');
  if (!pf) return;

  const note = document.createElement('div');
  note.className = 'particle';
  note.textContent = noteChars[Math.floor(Math.random() * noteChars.length)];
  note.style.left = (Math.random() * 95) + '%';
  note.style.bottom = '90px';
  note.style.fontSize = (12 + Math.random() * 16) + 'px';
  note.style.opacity = '0';
  note.style.animationDelay = '0s';
  note.style.animationDuration = (5 + Math.random() * 5) + 's';
  note.style.color = Math.random() > 0.5 ? 'var(--gold)' : 'rgba(212,168,71,0.5)';
  pf.appendChild(note);

  setTimeout(() => note.remove(), 10000);
}

// Ambient particle spawn
function spawnAmbientParticles() {
  const pf = document.getElementById('particleField');
  if (!pf) return;
  const note = document.createElement('div');
  note.className = 'particle';
  note.textContent = noteChars[Math.floor(Math.random() * noteChars.length)];
  note.style.left = (Math.random() * 100) + 'vw';
  note.style.bottom = (Math.random() * 20) + '%';
  note.style.animationDelay = (Math.random() * 4) + 's';
  note.style.animationDuration = (7 + Math.random() * 8) + 's';
  note.style.fontSize = (10 + Math.random() * 12) + 'px';
  note.style.opacity = '0';
  pf.appendChild(note);
  setTimeout(() => note.remove(), 15000);
}
setInterval(spawnAmbientParticles, 1800);

// ── CURSOR ───────────────────────────────────────────────────
const cursorNote = document.getElementById('cursorNote');
let mouseX = 0, mouseY = 0;
let cursorX = 0, cursorY = 0;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

function animateCursor() {
  cursorX += (mouseX - cursorX) * 0.12;
  cursorY += (mouseY - cursorY) * 0.12;
  if (cursorNote) {
    cursorNote.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
  }
  requestAnimationFrame(animateCursor);
}
animateCursor();

// Change cursor note on click
document.addEventListener('click', () => {
  if (cursorNote) {
    const chars = ['♩','♪','♫','♬'];
    cursorNote.textContent = chars[Math.floor(Math.random() * chars.length)];
  }
});

// ── SKILLS PIANO INTERACTION ──────────────────────────────────
document.querySelectorAll('.skill-key').forEach(key => {
  key.addEventListener('click', () => {
    audio.init();
    audioUnlocked = true;
    const skill = key.dataset.skill;
    const skillFreqs = {
      'React.js': 659.25, 'TypeScript': 698.46, 'Next.js': 783.99,
      'Tailwind': 880.00, 'HTML5': 587.33, 'CSS3': 523.25,
      'Figma': 493.88, 'Redux': 440.00,
      'Node.js': 523.25, 'Python': 587.33, 'Express': 659.25,
      'FastAPI': 698.46, 'REST API': 783.99, 'GraphQL': 880.00,
      'WebRTC': 740.00, 'Socket.io': 659.25,
      'MongoDB': 392.00, 'PostgreSQL': 440.00, 'MySQL': 493.88,
      'Redis': 523.25, 'Docker': 587.33, 'AWS': 659.25,
      'Git': 698.46, 'Linux': 783.99,
    };
    const freq = skillFreqs[skill] || 523.25;
    audio.playFreq(freq);
    key.classList.add('pressed');
    setTimeout(() => key.classList.remove('pressed'), 300);
  });

  key.addEventListener('mouseenter', () => {
    if (!audioUnlocked) return;
    // subtle hover sound at lower volume — optional
  });
});

// ── INTERSECTION OBSERVER — Section Reveals ───────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      // Trigger stat counting if it's a stat card
      if (entry.target.classList.contains('stat-card')) {
        animateStat(entry.target);
      }
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('[data-reveal], [data-reveal="left"], [data-reveal="right"]').forEach(el => {
  observer.observe(el);
});

// Observe stat cards
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateStat(entry.target);
      statObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-card').forEach(el => statObserver.observe(el));

function animateStat(card) {
  const target = parseInt(card.dataset.count, 10);
  const numEl = card.querySelector('.stat-num');
  if (!numEl || numEl._animated) return;
  numEl._animated = true;
  let current = 0;
  const duration = 1400;
  const step = duration / target;
  const inc = Math.ceil(target / 60);
  const interval = setInterval(() => {
    current = Math.min(current + inc, target);
    numEl.textContent = current;
    if (current >= target) clearInterval(interval);
  }, step * inc);
}

// Observe exp cards for their own animation
const expObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      expObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });
document.querySelectorAll('.exp-card').forEach(el => expObserver.observe(el));

// ── SKILLS PIANO SCROLL-IN ANIMATION ─────────────────────────
const skillsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const keys = entry.target.querySelectorAll('.skill-key');
      keys.forEach((key, i) => {
        key.style.opacity = '0';
        key.style.transform = 'translateY(40px)';
        setTimeout(() => {
          key.style.transition = `opacity 0.4s ease ${i * 0.04}s, transform 0.4s ease ${i * 0.04}s`;
          key.style.opacity = '1';
          key.style.transform = 'translateY(0)';
        }, 100);
      });
      skillsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });
document.querySelectorAll('.skill-keys').forEach(el => skillsObserver.observe(el));

// ── AUDIO UNLOCK on first interaction ────────────────────────
function unlockAudio() {
  if (!audioUnlocked) {
    audio.init();
    audioUnlocked = true;
    // Play a soft welcome note
    audio.playNote(523.25, 0.3);
    setTimeout(() => audio.playNote(659.25, 0.3), 200);
    setTimeout(() => audio.playNote(783.99, 0.5), 400);
  }
}
document.addEventListener('click', unlockAudio, { once: false });
document.addEventListener('touchstart', unlockAudio, { once: false });
document.addEventListener('keydown', (e) => {
  if (e.key === ' ') { e.preventDefault(); unlockAudio(); }
});

// ── SCROLL EVENT ─────────────────────────────────────────────
window.addEventListener('scroll', onScroll, { passive: true });

// ── CONTACT FORM ─────────────────────────────────────────────
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    audio.init();
    // Play a little victory fanfare
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, i) => {
      setTimeout(() => audio.playNote(freq, 0.4), i * 150);
    });
    const btn = contactForm.querySelector('.btn-send span');
    if (btn) {
      const original = btn.textContent;
      btn.textContent = 'Message Sent ♪';
      setTimeout(() => btn.textContent = original, 3000);
    }
    contactForm.reset();
  });
}

// ── NAV BURGER ───────────────────────────────────────────────
const navBurger = document.getElementById('navBurger');
const navList = document.querySelector('.nav-list');
if (navBurger && navList) {
  navBurger.addEventListener('click', () => {
    navList.style.display = navList.style.display === 'flex' ? 'none' : 'flex';
    navList.style.flexDirection = 'column';
    navList.style.position = 'absolute';
    navList.style.top = '70px';
    navList.style.right = '5%';
    navList.style.background = 'rgba(5,5,8,0.98)';
    navList.style.padding = '20px';
    navList.style.borderRadius = '12px';
    navList.style.border = '1px solid rgba(212,168,71,0.2)';
    navList.style.zIndex = '900';
  });
  // Close on link click
  navList.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => { navList.style.display = 'none'; });
  });
}

// ── SMOOTH SCROLL for nav links ───────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// ── PHOTO STRIP PARALLAX ──────────────────────────────────────
const photoItems = document.querySelectorAll('.photo-item img');
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  photoItems.forEach((img, i) => {
    const rate = (i % 2 === 0 ? 0.05 : -0.05);
    img.style.transform = `scale(1.06) translateY(${scrollY * rate}px)`;
  });
}, { passive: true });

// ── INIT ─────────────────────────────────────────────────────
function init() {
  buildPianoDock();
  buildHeroPianoRibbon();
  buildFooterPiano();

  // Rebuild on resize
  window.addEventListener('resize', () => {
    buildPianoDock();
    buildHeroPianoRibbon();
    buildFooterPiano();
  });

  // Initial scroll check
  onScroll();

  // Hero name entrance — letter by letter (already CSS animated)
  // Skill keys initial state
  document.querySelectorAll('.skill-key').forEach(k => {
    k.style.opacity = '0';
    k.style.transform = 'translateY(30px)';
  });

  console.log('%c🎹 Srinithi Portfolio Loaded — Scroll to play Mario theme!',
    'color: #D4A847; font-size: 16px; font-weight: bold;');
  console.log('%c♪ Click anywhere to unlock audio ♪', 'color: #888899;');
}

document.addEventListener('DOMContentLoaded', init);
