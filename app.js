(() => {
  'use strict';

  /* =====================================================================
     Game content. Every prompt here is original to this app: the card
     text itself stays on the physical cards.
     ===================================================================== */

  const THEMES = {
    ocean: { name: 'Ocean', icon: '🌊', color: '#0b7fc9' },
    space: { name: 'Space', icon: '🚀', color: '#5a3fd0' },
    nature: { name: 'Nature', icon: '🌿', color: '#2a9648' },
    tech: { name: 'Tech', icon: '🤖', color: '#0e8f96' },
    summer: { name: 'Summer', icon: '☀️', color: '#e85d26' },
  };
  const THEME_IDS = Object.keys(THEMES);
  const MAX_PLAYERS = THEME_IDS.length;

  const DEFAULT_PLAYERS = [
    { id: 'p1', name: 'Grammy', kid: false, pack: 'ocean' },
    { id: 'p2', name: 'Aiden', kid: true, pack: 'space' },
    { id: 'p3', name: 'Ethan', kid: true, pack: 'nature' },
    { id: 'p4', name: 'Rob', kid: false, pack: 'tech' },
    { id: 'p5', name: 'Lindsey', kid: false, pack: 'summer' },
  ];

  const GAMES = {
    rotation: {
      name: 'Pack Rotation',
      icon: '🔄',
      decks: ['create'],
      blurb: 'Pass every pack one seat, then build a Create card from a theme that is new to you.',
      steps: ['pass', 'draw', 'build', 'show', 'awards', 'check'],
    },
    same: {
      name: 'Same Card, Different Bricks',
      icon: '🧩',
      decks: ['create'],
      blurb: 'One card is read aloud and everyone builds it from their own pack.',
      steps: ['reader', 'build', 'show', 'awards', 'check'],
    },
    guess: {
      name: 'Guess the Build',
      icon: '🕵️',
      decks: ['create'],
      blurb: 'Draw in secret, build, then the table guesses what you made.',
      steps: ['draw', 'build', 'guess', 'awards', 'check'],
    },
    boost: {
      name: 'Boost Showdown',
      icon: '⚡',
      decks: ['boost'],
      blurb: 'Everyone takes a Boost card. Grown-ups get a handicap.',
      steps: ['draw', 'handicap', 'build', 'show', 'awards', 'check'],
    },
    story: {
      name: 'Twist Story Circle',
      icon: '📖',
      decks: ['create', 'twist'],
      blurb: 'A quick build, then your Twist cards chain into one family story.',
      steps: ['draw', 'build', 'story', 'awards', 'check'],
    },
  };

  const STEP_LABEL = {
    pass: 'Pass',
    draw: 'Draw',
    reader: 'Reader',
    handicap: 'Deal',
    build: 'Build',
    show: 'Show',
    guess: 'Guess',
    story: 'Story',
    awards: 'Awards',
    check: 'Tidy',
  };

  const HANDICAPS = [
    { text: 'Build with your wrong hand only' },
    { text: 'One hand behind your back' },
    { text: 'No talking until the timer ends' },
    { text: 'Stand up the whole time' },
    { text: 'No thumbs: tuck them in' },
    { text: 'Narrate everything you do like a sports commentator' },
    { text: 'Your biggest piece must be in the build' },
    { text: 'Hands on your head for the first 30 seconds', wait: 30, during: 'hands on your head' },
    { text: 'Eyes closed for the first 30 seconds', wait: 30, during: 'eyes closed' },
  ];

  const AWARDS = [
    'Funniest build',
    'Cleverest use of one piece',
    'Wildest idea',
    'Most likely to really work',
    'Best name for a build',
    'Tiniest masterpiece',
    'Most colorful',
    'Biggest surprise',
    'Would buy it in a shop',
    'Best sound effects',
    'Bravest attempt',
    'Best show-and-tell',
  ];
  const STORY_AWARDS = [
    'Best plot twist',
    'Funniest moment',
    'Best character voice',
    'Greatest rescue',
    'Most dramatic pause',
    'Best ending',
  ];

  const SHOW_PROMPTS = [
    'What is it called?',
    'What does your favorite piece do?',
    'Who would use it?',
    'What would you add with one more brick?',
    'What sound does it make?',
    'What was the hardest part?',
  ];

  const STORY_SPARKS = [
    'It was an ordinary evening, until the bricks started to wiggle…',
    'Deep in the back of the toy cupboard, something beeped…',
    'At exactly midnight, every build on the table woke up…',
    'A tiny voice from inside the box whispered that it had been waiting all year…',
    'The map had one rule: do not open it until everyone is at the table…',
    'Nobody noticed the little door under the table until tonight…',
  ];

  const SPARE_TITLES = [
    'Golden Brick for Big Imagination',
    'Never-Give-Up Medal',
    'Most Daring Designer',
    'Best Team Spirit',
    'Master of Tiny Details',
  ];

  /* =====================================================================
     State
     ===================================================================== */

  const KEY = 'brick-night-v1';
  const clone = (x) => JSON.parse(JSON.stringify(x));

  const blank = () => ({
    v: 1,
    players: clone(DEFAULT_PLAYERS),
    settings: { buildMin: 5, handicaps: true, bonus: false, sound: true },
    rounds: [],
    built: {},
    readers: {},
    nightStart: 0,
    view: 'home',
    cur: null,
  });

  let S = load();
  let photos = [];
  let openPhoto = null;

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && raw.v === 1 && Array.isArray(raw.players) && raw.players.length) {
        return Object.assign(blank(), raw);
      }
    } catch (e) { /* fall through to a fresh state */ }
    return blank();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) { /* storage full or blocked: keep playing in memory */ }
  }

  /* =====================================================================
     Helpers
     ===================================================================== */

  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const P = (id) => S.players.find((p) => p.id === id);
  const nm = (id) => { const p = P(id); return p ? esc(p.name) : 'Someone'; };
  const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const chip = (t) => {
    const th = THEMES[t];
    return th ? `<span class="chip" style="--c:${th.color}">${th.icon} ${th.name}</span>` : '';
  };
  const deck = (d) => `<span class="deck ${d}">${d}</span>`;
  const dots = (pid) => {
    const done = S.built[pid] || [];
    return `<span class="dots" aria-label="${done.length} of ${THEME_IDS.length} themes built">${
      THEME_IDS.map((t) => `<i class="${done.includes(t) ? 'on' : ''}" style="--c:${THEMES[t].color}"></i>`).join('')
    }</span>`;
  };

  function toast(msg) {
    const old = $('.toast');
    if (old) old.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  function ask(msg, yes, fn) {
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true"><p>${esc(msg)}</p>
      <div class="row"><button class="btn" data-m="no">Cancel</button>
      <button class="btn danger" data-m="yes">${esc(yes)}</button></div></div>`;
    d.addEventListener('click', (e) => {
      const m = e.target.dataset.m;
      if (m || e.target === d) {
        d.remove();
        if (m === 'yes') fn();
      }
    });
    document.body.appendChild(d);
  }

  function confetti() {
    if (reduced()) return;
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#ffd400', '#6db4f2', '#f7a9c4', '#2fb457', '#e85d26', '#5a3fd0'];
    for (let i = 0; i < 46; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + '%';
      c.style.background = pick(colors);
      c.style.animationDelay = Math.random() * 0.7 + 's';
      c.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4200);
  }

  /* ---------- sound, vibration, screen wake ---------- */

  let actx = null;
  let master = null;
  let noiseBuf = null;
  let wake = null;

  // All sounds are synthesized, so there are no audio files to load.
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      const comp = actx.createDynamicsCompressor();
      master = actx.createGain();
      master.gain.value = 1.25;
      master.connect(comp);
      comp.connect(actx.destination);
    }
    if (actx.state === 'suspended') {
      const p = actx.resume();
      if (p && p.catch) p.catch(() => {});
    }
    return actx;
  }

  // One pitched voice with a soft attack and a natural fade.
  function tone(o) {
    const t0 = actx.currentTime + (o.at || 0);
    const dur = o.dur || 0.2;
    const osc = actx.createOscillator();
    const g = actx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  // A burst of filtered noise: clicks, whooshes and shutters.
  function noise(o) {
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = actx.currentTime + (o.at || 0);
    const dur = o.dur || 0.1;
    const src = actx.createBufferSource();
    const fl = actx.createBiquadFilter();
    const g = actx.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    fl.type = o.kind || 'bandpass';
    fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f || 2000, t0);
    if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t0 + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  // A struck bell: the note plus two quieter, shorter overtones.
  function bell(f, at, dur, vol) {
    tone({ f, at, dur, vol });
    tone({ f: f * 2, at, dur: dur * 0.6, vol: vol * 0.35 });
    tone({ f: f * 3.01, at, dur: dur * 0.3, vol: vol * 0.15 });
  }

  // A brassy note for fanfares.
  function brass(f, at, dur, vol) {
    tone({ f, at, dur, vol, type: 'triangle', attack: 0.02 });
    tone({ f, at, dur, vol: vol * 0.22, type: 'sawtooth', attack: 0.02 });
  }

  const SFX = {
    // quiet tap for ordinary buttons
    tap() { tone({ f: 540, to: 400, type: 'triangle', dur: 0.05, vol: 0.06 }); },
    // bubbly pop for choices
    pop() { tone({ f: 320, to: 680, dur: 0.09, vol: 0.2 }); },
    // two bricks snapping together
    snap() {
      noise({ f: 1900, q: 2, dur: 0.035, vol: 0.3 });
      tone({ f: 230, to: 150, type: 'triangle', dur: 0.06, vol: 0.25 });
      noise({ f: 3400, q: 2, dur: 0.03, vol: 0.22, at: 0.055 });
    },
    unsnap() { tone({ f: 420, to: 250, type: 'triangle', dur: 0.08, vol: 0.14 }); },
    // packs sliding across the table
    whoosh() { noise({ f: 350, to: 3200, q: 0.8, dur: 0.42, vol: 0.5, attack: 0.12 }); },
    // cards being dealt
    deal() {
      [0, 0.08, 0.16].forEach((at) => noise({ f: 2600, to: 6000, dur: 0.07, vol: 0.34, at }));
    },
    // ready, set, go
    start() {
      bell(392, 0, 0.3, 0.2);
      bell(523, 0.14, 0.3, 0.2);
      bell(784, 0.28, 0.6, 0.24);
    },
    // one minute and thirty seconds left
    warn() {
      bell(880, 0, 0.35, 0.18);
      bell(660, 0.17, 0.5, 0.18);
    },
    // woodblock countdown that climbs in the last five seconds
    tick(left) {
      const f = left <= 5 ? 900 + (6 - left) * 110 : 780;
      tone({ f, dur: 0.06, vol: 0.24 });
      tone({ f: f * 2.4, dur: 0.03, vol: 0.08 });
    },
    // a handicap ends: referee whistle
    go() {
      tone({ f: 1500, to: 2100, dur: 0.12, vol: 0.2 });
      tone({ f: 2100, dur: 0.38, vol: 0.26, at: 0.12 });
      noise({ f: 2400, q: 3, dur: 0.4, vol: 0.06 });
    },
    // time is up: a ringing bell, then a gong
    timeup() {
      for (let i = 0; i < 6; i++) bell(i % 2 ? 880 : 1175, i * 0.13, 0.3, 0.24);
      bell(196, 0.8, 1.4, 0.3);
      tone({ f: 98, at: 0.8, dur: 1.2, vol: 0.25 });
    },
    // the award wheel clicking round
    ratchet() {
      tone({ f: 1000 + Math.random() * 500, type: 'triangle', dur: 0.03, vol: 0.1 });
      noise({ f: 3200, q: 2, dur: 0.02, vol: 0.08 });
    },
    // the wheel lands
    land() {
      [523, 659, 784].forEach((f, i) => bell(f, i * 0.07, 0.6, 0.18));
    },
    // award fanfare
    fanfare() {
      brass(392, 0, 0.14, 0.24);
      brass(523, 0.13, 0.14, 0.24);
      brass(659, 0.26, 0.14, 0.24);
      brass(784, 0.39, 0.8, 0.28);
      brass(659, 0.39, 0.8, 0.14);
      brass(523, 0.39, 0.8, 0.14);
      [1568, 2093, 2637, 3136].forEach((f, i) => bell(f, 0.5 + i * 0.11, 0.5, 0.05));
    },
    // a correct guess
    ding() {
      bell(1319, 0, 0.6, 0.22);
      bell(1760, 0.09, 0.7, 0.16);
    },
    // nobody guessed it
    womp() {
      tone({ f: 311, to: 277, type: 'triangle', dur: 0.26, vol: 0.2, attack: 0.03 });
      tone({ f: 262, to: 175, type: 'triangle', dur: 0.5, vol: 0.2, attack: 0.03, at: 0.27 });
    },
    // the story ends
    chime() {
      [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.15, 1, 0.14));
    },
    // camera shutter
    shutter() {
      noise({ f: 5000, kind: 'highpass', dur: 0.04, vol: 0.2 });
      noise({ f: 3500, kind: 'highpass', dur: 0.07, vol: 0.2, at: 0.09 });
      tone({ f: 180, dur: 0.04, vol: 0.12, at: 0.09 });
    },
    // the round is finished
    done() {
      [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.09, 0.45, 0.18));
    },
  };

  function sfx(name, arg) {
    if (!S.settings.sound || !SFX[name]) return;
    try {
      if (audio()) SFX[name](arg);
    } catch (e) { /* no audio available */ }
  }

  // Browsers only allow sound after a touch, so wake the audio on the first one.
  document.addEventListener('pointerdown', () => {
    if (S.settings.sound) {
      try { audio(); } catch (e) { /* no audio available */ }
    }
  }, { passive: true });

  function buzz(pattern) {
    if (S.settings.sound && navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (e) { /* ignore */ }
    }
  }

  async function keepAwake(on) {
    try {
      if (on && navigator.wakeLock && !wake) {
        wake = await navigator.wakeLock.request('screen');
        wake.addEventListener('release', () => { wake = null; });
      } else if (!on && wake) {
        await wake.release();
        wake = null;
      }
    } catch (e) { /* wake lock unsupported or denied */ }
  }

  /* =====================================================================
     Photo gallery (IndexedDB, stays on this device)
     ===================================================================== */

  const db = (() => {
    let opening = null;
    const open = () => opening || (opening = new Promise((res, rej) => {
      const r = indexedDB.open('brick-night', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const tx = (mode, fn) => open().then((d) => new Promise((res, rej) => {
      const t = d.transaction('photos', mode);
      const q = fn(t.objectStore('photos'));
      t.oncomplete = () => res(q.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    }));
    return {
      all: () => tx('readonly', (s) => s.getAll()),
      put: (x) => tx('readwrite', (s) => s.put(x)),
      del: (id) => tx('readwrite', (s) => s.delete(id)),
    };
  })();

  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1100 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k);
        cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        res(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('unreadable image')); };
      img.src = url;
    });
  }

  const cam = $('#cam');
  let camCtx = null;

  cam.addEventListener('change', async () => {
    const file = cam.files[0];
    cam.value = '';
    if (!file || !camCtx) return;
    try {
      const url = await shrink(file);
      const ph = Object.assign({ id: 'ph' + Date.now(), url, at: Date.now(), title: '' }, camCtx);
      await db.put(ph);
      photos.unshift(ph);
      sfx('shutter');
      toast('Saved to the gallery');
      render();
    } catch (e) {
      toast('Could not save that photo');
    }
  });

  function snap(pid) {
    const p = P(pid);
    const c = S.cur;
    if (!p || !c) return;
    camCtx = { pid, name: p.name, theme: p.pack, game: c.game, n: c.n };
    cam.click();
  }

  // Round numbers restart each night, so only count photos from the last few hours.
  const hasShot = (pid, n) => photos.some((ph) => (
    ph.pid === pid && ph.n === n && Date.now() - ph.at < 6 * 3600 * 1000
  ));

  /* =====================================================================
     Export: hand files to the share sheet, or download them
     ===================================================================== */

  const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'build';

  function photoFile(ph, i) {
    const bin = atob(ph.url.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    const name = `${slug(ph.title || ph.name)}-${ph.theme}-round-${ph.n}${i ? '-' + i : ''}.jpg`;
    return new File([bytes], name, { type: 'image/jpeg' });
  }

  function download(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function deliver(files, title) {
    if (!files.length) return;
    if (navigator.canShare && navigator.canShare({ files })) {
      try {
        await navigator.share({ files, title });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // the share sheet was closed
      }
    }
    files.forEach((f, i) => setTimeout(() => download(f), i * 400));
    toast(files.length > 1 ? `Downloading ${files.length} files` : 'Downloading');
  }

  const tonightPhotos = () => photos.filter((ph) => ph.at >= (S.nightStart || 0)).sort((a, b) => a.at - b.at);

  function recapHtml() {
    const st = stats();
    const tt = titles(st);
    const when = new Date(S.nightStart || Date.now()).toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric',
    });
    const list = (ids) => {
      const n = ids.map(nm);
      return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || '';
    };
    const shots = tonightPhotos();
    const people = S.players.map((p) => {
      const x = st[p.id];
      const bits = x.awards.map((a) => '🏆 ' + esc(a));
      if (x.stars) bits.push(`⭐ ${x.stars} guessing star${x.stars === 1 ? '' : 's'}`);
      bits.push(`${x.themes} of ${THEME_IDS.length} themes built`);
      return `<div class="card"><h3>${esc(p.name)}</h3><p class="t">${tt[p.id] || ''}</p><p>${bits.join('<br>')}</p></div>`;
    }).join('');
    const rounds = S.rounds.map((r) => {
      const g = GAMES[r.game];
      const packs = S.players.filter((p) => r.packs[p.id])
        .map((p) => `${esc(p.name)} ${THEMES[r.packs[p.id]].name}`).join(', ');
      const stars = r.stars
        ? Object.entries(r.stars).filter(([k]) => P(k)).map(([k, v]) => `${nm(k)} ${v}`).join(', ')
        : '';
      return `<li><b>${g ? g.name : 'Round'}</b>
        ${r.award ? `<br>🏆 ${esc(r.award.category)}: ${list(r.award.winners.filter(P))}` : ''}
        ${stars ? `<br>⭐ ${stars}` : ''}
        <br><span class="m">${packs}</span></li>`;
    }).join('');
    const builds = shots.map((ph) => `<figure><img src="${ph.url}" alt="">
      <figcaption><b>${esc(ph.title || ph.name + '\'s build')}</b><br>${esc(ph.name)} · ${THEMES[ph.theme] ? THEMES[ph.theme].name : ''} · ${GAMES[ph.game] ? GAMES[ph.game].name : ''}</figcaption></figure>`).join('');
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Brick Night, ${when}</title>
<style>
body{margin:0 auto;max-width:860px;padding:24px 16px 48px;background:#fff6dc;color:#1d1d24;font:17px/1.45 ui-rounded,"Segoe UI",system-ui,sans-serif}
h1{margin:0;font-size:2.4rem}h2{margin:32px 0 12px}h3{margin:0;font-size:1.25rem}p{margin:6px 0}
.d,.m{color:#645f57}.m{font-size:.9rem}.t{font-weight:800;color:#645f57}
.cards,.g{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.card,figure,li{background:#fff;border:3px solid #1d1d24;border-radius:16px;box-shadow:0 5px 0 #1d1d24}
.card{padding:14px}ol{padding:0;list-style:none;counter-reset:r;display:grid;gap:14px}
li{padding:12px 14px;counter-increment:r}li::before{content:"Round " counter(r);display:block;color:#645f57;font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
figure{margin:0;overflow:hidden}img{display:block;width:100%;border-bottom:3px solid #1d1d24}figcaption{padding:10px 12px;font-size:.92rem}
</style></head><body>
<h1>Brick Night</h1>
<p class="d">${when} · ${S.rounds.length} round${S.rounds.length === 1 ? '' : 's'} · ${shots.length} photo${shots.length === 1 ? '' : 's'}</p>
<h2>Trophies</h2><div class="cards">${people}</div>
<h2>Rounds</h2><ol>${rounds}</ol>
${shots.length ? `<h2>Builds</h2><div class="g">${builds}</div>` : ''}
</body></html>`;
  }

  function recapFile() {
    const d = new Date(S.nightStart || Date.now());
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return new File([recapHtml()], `brick-night-${stamp}.html`, { type: 'text/html' });
  }

  /* =====================================================================
     Round engine
     ===================================================================== */

  const newTimer = (sec) => ({ dur: sec, left: sec, endsAt: 0, state: 'ready' });
  const timeLeft = (t) => (
    t.state === 'run' ? Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000)) : t.left
  );

  function pickReader() {
    const counts = S.players.map((p) => S.readers[p.id] || 0);
    const min = Math.min(...counts);
    return pick(S.players.filter((p) => (S.readers[p.id] || 0) === min)).id;
  }

  function dealHandicaps() {
    const pool = shuffle(HANDICAPS);
    const out = {};
    S.players.filter((p) => !p.kid).forEach((p, i) => { out[p.id] = pool[i % pool.length]; });
    return out;
  }

  function setupStory(c) {
    c.d.story = { order: shuffle(S.players.map((p) => p.id)), spark: pick(STORY_SPARKS) };
  }

  function startGame(id) {
    const g = GAMES[id];
    if (!g) return;
    if (!S.nightStart) {
      S.nightStart = S.rounds.length ? S.rounds[0].at - 6 * 3600 * 1000 : Date.now();
    }
    let steps = [...g.steps];
    const mixed = S.players.some((p) => p.kid) && S.players.some((p) => !p.kid);
    if (id === 'boost' && !(S.settings.handicaps && mixed)) {
      steps = steps.filter((s) => s !== 'handicap');
    }
    const mins = id === 'story' ? Math.min(3, S.settings.buildMin) : S.settings.buildMin;
    const c = {
      game: id,
      steps,
      i: 0,
      idx: 0,
      n: S.rounds.length + 1,
      order: shuffle(S.players.map((p) => p.id)),
      timer: newTimer(mins * 60),
      d: {},
      award: null,
    };
    if (id === 'same') c.d.reader = pickReader();
    if (id === 'boost' && steps.includes('handicap')) c.d.handicaps = dealHandicaps();
    if (id === 'story') setupStory(c);
    S.cur = c;
    S.view = 'round';
  }

  function nextStep() {
    const c = S.cur;
    if (!c) return;
    c.i += 1;
    c.idx = 0;
    if (c.i >= c.steps.length) return finishRound();
    const step = c.steps[c.i];
    if (step === 'awards') {
      c.award = { phase: 'spin', category: '', voter: 0, votes: {}, picks: [], winners: [] };
    }
    if (step === 'check') c.d.checks = {};
    if (step === 'guess') c.d.guess = {};
    if (step === 'handicap') sfx('deal');
  }

  function markBuilt() {
    S.players.forEach((p) => {
      const list = S.built[p.id] || (S.built[p.id] = []);
      if (!list.includes(p.pack)) list.push(p.pack);
    });
  }

  function finishRound() {
    const c = S.cur;
    markBuilt();
    if (c.game === 'same' && c.d.reader) {
      S.readers[c.d.reader] = (S.readers[c.d.reader] || 0) + 1;
    }
    S.rounds.push({
      n: c.n,
      game: c.game,
      at: Date.now(),
      packs: Object.fromEntries(S.players.map((p) => [p.id, p.pack])),
      award: c.award && c.award.winners.length
        ? { category: c.award.category, winners: c.award.winners }
        : null,
      stars: c.d.stars || null,
    });
    S.cur = null;
    S.view = 'home';
    keepAwake(false);
  }

  function rotatePacks() {
    const packs = S.players.map((p) => p.pack);
    S.players.forEach((p, i) => {
      p.pack = packs[(i - 1 + packs.length) % packs.length];
    });
  }

  function usedCategories() {
    return S.rounds.map((r) => r.award && r.award.category).filter(Boolean);
  }

  function categoryPool() {
    const all = S.cur && S.cur.steps.includes('story') ? STORY_AWARDS.concat(AWARDS) : AWARDS;
    const used = usedCategories();
    const fresh = all.filter((a) => !used.includes(a));
    return fresh.length ? fresh : all;
  }

  function tally(a) {
    const count = {};
    Object.values(a.votes).forEach((v) => { count[v] = (count[v] || 0) + 1; });
    const top = Math.max(0, ...Object.values(count));
    a.count = count;
    a.winners = top ? Object.keys(count).filter((k) => count[k] === top) : [];
  }

  function scoreGuesses(c) {
    const stars = {};
    Object.entries(c.d.guess).forEach(([builder, guesser]) => {
      if (guesser && guesser !== 'none') {
        stars[guesser] = (stars[guesser] || 0) + 1;
        stars[builder] = (stars[builder] || 0) + 1;
      }
    });
    c.d.stars = stars;
  }

  /* ---------- timer ---------- */

  let tick = null;
  let lastSec = -1;

  function startTick() {
    stopTick();
    lastSec = -1;
    tick = setInterval(onTick, 250);
    onTick();
  }

  function stopTick() {
    if (tick) clearInterval(tick);
    tick = null;
  }

  function waitNote(c, left) {
    const hs = c.d.handicaps;
    if (!hs || !c.steps.includes('handicap')) return '';
    const elapsed = c.timer.dur - left;
    const parts = [];
    Object.entries(hs).forEach(([pid, h]) => {
      if (!h.wait || !P(pid)) return;
      if (elapsed < h.wait) parts.push(`${nm(pid)}: ${h.during} for ${h.wait - elapsed}s`);
      else if (elapsed < h.wait + 4) parts.push(`${nm(pid)}: GO!`);
    });
    return parts.join(' · ');
  }

  function onTick() {
    const c = S.cur;
    if (!c || c.steps[c.i] !== 'build' || c.timer.state !== 'run') return stopTick();
    const t = c.timer;
    const left = timeLeft(t);
    const clock = $('#clock');
    if (clock) {
      clock.textContent = fmt(left);
      clock.classList.toggle('hot', left <= 10);
      $('#bar').style.width = Math.max(0, (100 * left) / t.dur) + '%';
      $('#tnote').innerHTML = waitNote(c, left);
    }
    if (left !== lastSec) {
      lastSec = left;
      const elapsed = t.dur - left;
      const hs = c.steps.includes('handicap') ? Object.values(c.d.handicaps || {}) : [];
      if (hs.some((h) => h.wait === elapsed)) sfx('go');
      if (left === 60 || left === 30) sfx('warn');
      else if (left > 0 && left <= 10) sfx('tick', left);
    }
    if (left <= 0) {
      t.state = 'done';
      t.left = 0;
      stopTick();
      sfx('timeup');
      buzz([300, 120, 300]);
      keepAwake(false);
      save();
      render();
    }
  }

  /* =====================================================================
     Views
     ===================================================================== */

  function rosterRows() {
    return S.players.map((p) => `<li>
      <span class="who">${esc(p.name)}</span>
      ${dots(p.id)}
      ${chip(p.pack)}
    </li>`).join('');
  }

  function vHome() {
    const played = S.rounds.length;
    const count = {};
    S.rounds.forEach((r) => { count[r.game] = (count[r.game] || 0) + 1; });
    return `
    <header class="hero">
      <div class="studs" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <h1>Brick Night</h1>
      <p>${played ? `${played} round${played === 1 ? '' : 's'} played. Pick the next game.` : 'One pack each. Pick a game to start.'}</p>
    </header>

    <section class="panel">
      <div class="panel-head">
        <h2>Who has which pack</h2>
        <button class="link" data-act="view" data-arg="setup">Edit</button>
      </div>
      <ul class="roster">${rosterRows()}</ul>
      <p class="hint">The dots fill in as each builder completes a theme tonight.</p>
    </section>

    <h2 class="sec">Pick a game</h2>
    <div class="games">
      ${Object.entries(GAMES).map(([id, g]) => `
        <button class="game" data-act="start" data-arg="${id}">
          <span class="ico" aria-hidden="true">${g.icon}</span>
          <b>${g.name}</b>
          <span class="blurb">${g.blurb}</span>
          <span class="meta">${g.decks.map(deck).join(' ')}${count[id] ? `<span>played ×${count[id]}</span>` : ''}</span>
        </button>`).join('')}
    </div>

    <nav class="tiles">
      <button class="btn" data-act="view" data-arg="gallery">📷 Gallery${photos.length ? ` (${photos.length})` : ''}</button>
      <button class="btn yellow" data-act="view" data-arg="trophies">🏆 Trophies</button>
    </nav>

    <footer>
      A fan-made helper for family game night. LEGO® is a trademark of the LEGO Group,
      which does not sponsor, authorize or endorse this site.
    </footer>`;
  }

  /* ---------- setup ---------- */

  function vSetup() {
    const s = S.settings;
    const toggle = (key, label, sub) => `
      <div class="setting">
        <span>${label}<small>${sub}</small></span>
        <button class="mini ${s[key] ? 'on' : ''}" data-act="toggle" data-arg="${key}" aria-pressed="${s[key]}">${s[key] ? 'On' : 'Off'}</button>
      </div>`;
    return `
    <header class="rhead">
      <button class="x" data-act="view" data-arg="home" aria-label="Back">←</button>
      <div><h1>Players and packs</h1></div>
    </header>

    <section class="panel">
      <p class="hint" style="margin-top:0">Listed in seating order. Packs pass down the list, and the last builder hands theirs to the first.</p>
      <ul class="edit">
        ${S.players.map((p, i) => `<li>
          <input class="name" data-field="name" data-id="${p.id}" value="${esc(p.name)}" maxlength="14" aria-label="Builder name">
          <select data-field="pack" data-id="${p.id}" aria-label="Pack for ${esc(p.name)}">
            ${THEME_IDS.map((t) => `<option value="${t}" ${t === p.pack ? 'selected' : ''}>${THEMES[t].icon} ${THEMES[t].name}</option>`).join('')}
          </select>
          <span class="ctl">
            <button class="mini ${p.kid ? 'kid' : ''}" data-act="kid" data-arg="${p.id}">${p.kid ? 'Kid' : 'Grown-up'}</button>
            <button class="mini" data-act="up" data-arg="${p.id}" aria-label="Move ${esc(p.name)} up" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button class="mini" data-act="down" data-arg="${p.id}" aria-label="Move ${esc(p.name)} down" ${i === S.players.length - 1 ? 'disabled' : ''}>↓</button>
            <button class="mini" data-act="remove" data-arg="${p.id}" aria-label="Remove ${esc(p.name)}" ${S.players.length <= 2 ? 'disabled' : ''}>✕</button>
          </span>
        </li>`).join('')}
      </ul>
      <div class="row" style="margin-top:8px">
        <button class="btn" data-act="shuffle-packs">🎲 Shuffle packs</button>
        ${S.players.length < MAX_PLAYERS ? '<button class="btn" data-act="add">＋ Add builder</button>' : ''}
      </div>
    </section>

    <section class="panel">
      <h2>Settings</h2>
      <div class="setting" style="border-top:0">
        <span>Build time<small>Minutes on the clock each round</small></span>
        <span class="seg">${[2, 3, 5, 8, 10].map((m) => `<button class="mini ${s.buildMin === m ? 'on' : ''}" data-act="mins" data-arg="${m}">${m}</button>`).join('')}</span>
      </div>
      ${toggle('handicaps', 'Grown-up handicaps', 'Used in Boost Showdown')}
      ${toggle('bonus', 'Feeling brave', 'Remind builders about their Bonus card')}
      ${toggle('sound', 'Sound effects', 'Chimes, countdown ticks and fanfares')}
    </section>

    <div class="stack">
      <button class="btn go wide" data-act="view" data-arg="home">Done</button>
    </div>`;
  }

  /* ---------- round ---------- */

  function vRound() {
    const c = S.cur;
    const g = GAMES[c.game];
    const step = c.steps[c.i];
    return `
    <header class="rhead">
      <button class="x" data-act="quit" aria-label="Quit this round">✕</button>
      <div><span class="rnum">Round ${c.n}</span><h1>${g.icon} ${g.name}</h1></div>
    </header>
    <ol class="steps">
      ${c.steps.map((s, i) => `<li class="${i < c.i ? 'done' : i === c.i ? 'now' : ''}">${STEP_LABEL[s]}</li>`).join('')}
    </ol>
    <main class="stage">${STEP[step](c, g)}</main>`;
  }

  const STEP = {
    pass() {
      const ps = S.players;
      return `
      <h2 class="big">Pass the packs</h2>
      <p class="lead">Close your box, then hand it to the next builder.</p>
      <ul class="list">
        ${ps.map((p, i) => `<li>
          <span class="grow"><b>${esc(p.name)}</b></span>
          ${chip(p.pack)} <span class="arrow">→</span> <b>${esc(ps[(i + 1) % ps.length].name)}</b>
        </li>`).join('')}
      </ul>
      <div class="stack">
        <button class="btn go wide" data-act="passed">Packs passed</button>
        <button class="link" data-act="next">Keep the packs where they are</button>
      </div>`;
    },

    draw(c) {
      const d = c.game === 'boost' ? 'boost' : 'create';
      const line = {
        rotation: 'Take the top card from the pack in front of you and read it out.',
        guess: 'Keep it secret. Read it to yourself, then hide it face down.',
        boost: 'Take the top Boost card from your own pack and read it out.',
        story: 'Take the top card from your own pack. This is a quick build, so keep it simple.',
      }[c.game];
      return `
      <h2 class="big">Everyone draw a ${deck(d)} card</h2>
      <p class="lead">${line}</p>
      <ul class="roster">${rosterRows()}</ul>
      ${S.settings.bonus ? '<p class="note">Feeling brave? Check the Bonus card in your pack and play this card its way.</p>' : ''}
      <div class="stack">
        <button class="btn go wide" data-act="next">Cards drawn</button>
      </div>`;
    },

    reader(c) {
      const p = P(c.d.reader) || S.players[0];
      return `
      <p class="eyebrow">This round's Reader</p>
      <h2 class="huge">${esc(p.name)}</h2>
      <p style="margin-top:10px">${chip(p.pack)}</p>
      <p class="lead">${esc(p.name)}, draw a ${deck('create')} card from your pack and read it out loud.
        Everyone builds that same idea with their own bricks.</p>
      ${S.settings.bonus ? '<p class="note">Feeling brave? The Reader can add their Bonus card for everyone.</p>' : ''}
      <div class="stack">
        <button class="btn go wide" data-act="next">Card read</button>
        <button class="link" data-act="reroll-reader">Pick someone else</button>
      </div>`;
    },

    handicap(c) {
      const hs = c.d.handicaps || {};
      return `
      <h2 class="big">Grown-up handicaps</h2>
      <p class="lead">Kids build at full power.</p>
      <ul class="list">
        ${S.players.map((p) => `<li><span class="grow"><b>${esc(p.name)}</b>
          <small>${hs[p.id] ? esc(hs[p.id].text) : 'Full power, no handicap'}</small></span>
          <span aria-hidden="true">${hs[p.id] ? '🪢' : '💪'}</span></li>`).join('')}
      </ul>
      <div class="stack">
        <button class="btn go wide" data-act="next">Ready to build</button>
        <button class="link" data-act="redeal">Deal again</button>
      </div>`;
    },

    build(c) {
      const t = c.timer;
      const left = timeLeft(t);
      const task = {
        rotation: 'Build what your card says, using only the pack in front of you.',
        same: 'Everyone builds the Reader\'s card, using only their own pack.',
        guess: 'Build your secret card. No hints!',
        boost: 'Build your Boost card. Grown-ups, stick to your handicap.',
        story: 'Quick build. You will use it in the story.',
      }[c.game];
      let controls;
      if (t.state === 'ready') {
        controls = '<button class="btn go wide" data-act="t-start">Start building</button>';
      } else if (t.state === 'done') {
        controls = '<button class="btn go wide" data-act="next">Hands off the bricks. Next</button>';
      } else {
        controls = `
          <button class="btn yellow wide" data-act="${t.state === 'run' ? 't-pause' : 't-resume'}">${t.state === 'run' ? 'Pause' : 'Resume'}</button>
          <div class="row">
            <button class="btn" data-act="t-add">+1 minute</button>
            <button class="btn" data-act="t-done">Everyone is done</button>
          </div>`;
      }
      const hs = c.steps.includes('handicap') ? c.d.handicaps || {} : {};
      const hList = Object.keys(hs).filter(P);
      return `
      <p class="eyebrow">${t.state === 'done' ? 'Time is up' : t.state === 'pause' ? 'Paused' : 'Build time'}</p>
      <div class="clock ${left <= 10 && t.state !== 'ready' ? 'hot' : ''}" id="clock" role="timer">${fmt(left)}</div>
      <div class="bar"><i id="bar" style="width:${(100 * left) / t.dur}%"></i></div>
      <p class="tnote" id="tnote" aria-live="polite">${t.state === 'run' ? waitNote(c, left) : ''}</p>
      <p class="lead" style="margin-top:0">${task}</p>
      ${hList.length ? `<ul class="list">${hList.map((pid) => `<li><span class="grow"><b>${nm(pid)}</b><small>${esc(hs[pid].text)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="stack">${controls}</div>`;
    },

    show(c) {
      const pid = c.order[c.idx];
      const p = P(pid);
      const last = c.idx >= c.order.length - 1;
      if (!p) return '<div class="stack"><button class="btn go wide" data-act="show-next">Next builder</button></div>';
      const shot = hasShot(pid, c.n);
      return `
      <p class="eyebrow">Show and tell · ${c.idx + 1} of ${c.order.length}</p>
      <h2 class="huge">${esc(p.name)}</h2>
      <p style="margin-top:10px">${chip(p.pack)}</p>
      <p class="lead">Hold up your build and tell us about it.</p>
      <p class="note">Ask ${esc(p.name)}: ${SHOW_PROMPTS[(c.n + c.idx) % SHOW_PROMPTS.length]}</p>
      <div class="stack">
        <button class="btn wide" data-act="snap" data-arg="${pid}">📷 ${shot ? 'Photo saved. Take another' : 'Snap a photo'}</button>
        ${last
          ? `<button class="btn go wide" data-act="next">On to the awards</button>
             ${c.steps.includes('story') ? '' : '<button class="btn wide" data-act="add-story">📖 Add a Twist story first</button>'}`
          : `<button class="btn go wide" data-act="show-next">Next builder</button>`}
      </div>`;
    },

    guess(c) {
      if (c.idx >= c.order.length) {
        const stars = c.d.stars || {};
        return `
        <h2 class="big">Guessing stars</h2>
        <p class="lead">One star for a correct guess, and one for a build that got guessed.</p>
        <ul class="list">
          ${S.players.map((p) => `<li><span class="grow"><b>${esc(p.name)}</b></span>
            <span>${stars[p.id] ? '⭐'.repeat(stars[p.id]) : '–'}</span></li>`).join('')}
        </ul>
        <div class="stack"><button class="btn go wide" data-act="next">On to the awards</button></div>`;
      }
      const pid = c.order[c.idx];
      const p = P(pid);
      if (!p) return '<div class="stack"><button class="btn go wide" data-act="guessed" data-arg="none">Next builder</button></div>';
      return `
      <p class="eyebrow">Guess the build · ${c.idx + 1} of ${c.order.length}</p>
      <h2 class="huge">${esc(p.name)}</h2>
      <p style="margin-top:10px">${chip(p.pack)}</p>
      <p class="lead">${esc(p.name)}, hold up your build. Everyone else, shout your guesses!</p>
      <p class="eyebrow" style="margin-top:18px">Who guessed it first?</p>
      <div class="votes">
        ${S.players.filter((o) => o.id !== pid).map((o) => `<button class="btn" data-act="guessed" data-arg="${o.id}">${esc(o.name)}</button>`).join('')}
      </div>
      <div class="stack">
        <button class="btn wide" data-act="guessed" data-arg="none">Nobody got it</button>
        <button class="btn wide" data-act="snap" data-arg="${pid}">📷 ${hasShot(pid, c.n) ? 'Photo saved. Take another' : 'Snap a photo'}</button>
      </div>`;
    },

    story(c) {
      const st = c.d.story;
      const order = st.order.filter(P);
      if (c.idx >= order.length) {
        return `
        <div class="trophy" aria-hidden="true">📖</div>
        <h2 class="big">The end!</h2>
        <p class="lead">Give the storytellers a round of applause.</p>
        <div class="stack"><button class="btn go wide" data-act="next">On to the awards</button></div>`;
      }
      const pid = order[c.idx];
      const p = P(pid);
      const first = c.idx === 0;
      const last = c.idx === order.length - 1;
      const prev = first ? '' : nm(order[c.idx - 1]);
      const how = first
        ? `Start the story with the line below. Then draw a ${deck('twist')} card from your pack and answer it with your build.`
        : last
          ? `Pick up where ${prev} stopped. Draw a ${deck('twist')} card, then bring every build together for the big ending.`
          : `Pick up exactly where ${prev} stopped. Draw a ${deck('twist')} card from your pack. Your build has to fix it, or make it worse!`;
      return `
      <p class="eyebrow">Storyteller ${c.idx + 1} of ${order.length}</p>
      <h2 class="huge">${esc(p.name)}</h2>
      <p style="margin-top:10px">${chip(p.pack)}</p>
      <p class="lead">${how}</p>
      ${first ? `<p class="note">“${st.spark}”</p>` : ''}
      <div class="stack">
        <button class="btn go wide" data-act="story-next">${last ? 'And they all… The end' : 'Next storyteller'}</button>
      </div>`;
    },

    awards(c) {
      const a = c.award;
      const voters = S.players;
      if (a.phase === 'spin') {
        return `
        <h2 class="big">Award time</h2>
        <p class="lead">Spin to find out what tonight's judges are looking for.</p>
        <div class="slot" id="slot">?</div>
        <div class="stack">
          <button class="btn go wide" data-act="spin" id="spinbtn">Spin the award</button>
          <button class="link" data-act="skip-awards">Skip the award this round</button>
        </div>`;
      }
      if (a.phase === 'picked') {
        return `
        <p class="eyebrow">This round's award</p>
        <div class="slot">${esc(a.category)}</div>
        <p class="lead">You can't vote for yourself.</p>
        <div class="stack">
          <button class="btn go wide" data-act="ballot">Secret vote: pass the screen</button>
          <button class="btn wide" data-act="quick">Quick vote: everyone points</button>
          <button class="link" data-act="respin">Spin again</button>
        </div>`;
      }
      if (a.phase === 'pass') {
        const v = voters[a.voter];
        return `
        <p class="eyebrow">Secret vote · ${a.voter + 1} of ${voters.length}</p>
        <h2 class="big">Pass the screen to</h2>
        <h2 class="huge">${esc(v.name)}</h2>
        <p class="lead">No peeking, everyone else.</p>
        <div class="stack"><button class="btn go wide" data-act="im-here">I'm ${esc(v.name)}</button></div>`;
      }
      if (a.phase === 'vote') {
        const v = voters[a.voter];
        return `
        <p class="eyebrow">${esc(v.name)}, who wins?</p>
        <div class="slot">${esc(a.category)}</div>
        <div class="votes">
          ${voters.filter((o) => o.id !== v.id).map((o) => `<button class="btn" data-act="vote" data-arg="${o.id}">${esc(o.name)}</button>`).join('')}
        </div>`;
      }
      if (a.phase === 'quick') {
        return `
        <p class="eyebrow">Quick vote</p>
        <div class="slot">${esc(a.category)}</div>
        <p class="lead">On three, everyone point at the winner. Tap whoever got the most fingers. Ties can share.</p>
        <div class="votes">
          ${voters.map((o) => `<button class="btn ${a.picks.includes(o.id) ? 'picked' : ''}" data-act="pickwin" data-arg="${o.id}" aria-pressed="${a.picks.includes(o.id)}">${esc(o.name)}</button>`).join('')}
        </div>
        <div class="stack"><button class="btn go wide" data-act="award-it" ${a.picks.length ? '' : 'disabled'}>Award it</button></div>`;
      }
      // reveal
      const names = a.winners.map(nm);
      const who = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      return `
      <div class="trophy" aria-hidden="true">🏆</div>
      <p class="eyebrow">${esc(a.category)}</p>
      <h2 class="huge">${who}</h2>
      ${names.length > 1 ? '<p class="lead">A tie! You share this one.</p>' : ''}
      ${a.count ? `<ul class="list">${voters.filter((p) => a.count[p.id]).map((p) => `<li><span class="grow"><b>${esc(p.name)}</b></span><span>${a.count[p.id]} vote${a.count[p.id] === 1 ? '' : 's'}</span></li>`).join('')}</ul>` : ''}
      <div class="stack"><button class="btn go wide" data-act="next">Time to tidy up</button></div>`;
    },

    check(c) {
      const checks = c.d.checks || {};
      const all = S.players.every((p) => checks[p.id]);
      return `
      <h2 class="big">Pack check</h2>
      <p class="lead">Take your build apart. Count 25 pieces back into your own box, then put the cards on top.</p>
      <ul class="list">
        ${S.players.map((p) => `<li>
          <span class="grow"><b>${esc(p.name)}</b><small>${chip(p.pack)}</small></span>
          <button class="check ${checks[p.id] ? 'on' : ''}" data-act="check" data-arg="${p.id}" aria-pressed="${!!checks[p.id]}">${checks[p.id] ? '✓ 25 back in' : 'Tap when 25'}</button>
        </li>`).join('')}
      </ul>
      <div class="stack">
        <button class="btn go wide" data-act="finish" ${all ? '' : 'disabled'}>Finish the round</button>
      </div>`;
    },
  };

  /* ---------- gallery ---------- */

  function photoCaption(ph) {
    const th = THEMES[ph.theme];
    const g = GAMES[ph.game];
    return `${esc(ph.title || ph.name + '\'s build')}<small>${esc(ph.name)} · ${th ? th.name : ''} · ${g ? g.name : ''}</small>`;
  }

  function vGallery() {
    const ph = openPhoto && photos.find((x) => x.id === openPhoto);
    return `
    <header class="rhead">
      <button class="x" data-act="view" data-arg="home" aria-label="Back">←</button>
      <div><h1>Gallery</h1><span class="rnum">${photos.length} build${photos.length === 1 ? '' : 's'} on this device</span></div>
    </header>
    ${photos.length ? `<div class="stack" style="margin-top:16px">
      <button class="btn wide" data-act="save-all">⬇ Save all ${photos.length} photo${photos.length === 1 ? '' : 's'}</button>
    </div>
    <div class="grid">
      ${photos.map((x) => `<button class="shot" data-act="open-photo" data-arg="${x.id}">
        <img src="${x.url}" alt="${esc(x.name)}'s ${THEMES[x.theme] ? THEMES[x.theme].name : ''} build" loading="lazy">
        <span>${photoCaption(x)}</span>
      </button>`).join('')}
    </div>` : `<p class="empty">No photos yet. During show and tell, tap “Snap a photo” to save a build here.</p>`}
    ${photos.length ? '<p class="hint">Photos live only in this browser. Save them to keep a copy in your camera roll or files.</p>' : ''}
    ${ph ? `<div class="modal" data-act="close-photo">
      <div class="box">
        <img src="${ph.url}" alt="">
        <p class="cap">${esc(ph.name)} · ${THEMES[ph.theme] ? THEMES[ph.theme].name : ''} · ${GAMES[ph.game] ? GAMES[ph.game].name : ''} · ${new Date(ph.at).toLocaleDateString()}</p>
        <input class="title" data-field="photo-title" data-id="${ph.id}" value="${esc(ph.title || '')}" maxlength="40" placeholder="Name this build" aria-label="Name this build">
        <div class="row">
          <button class="btn danger" data-act="del-photo" data-arg="${ph.id}">Delete</button>
          <button class="btn yellow" data-act="save-photo" data-arg="${ph.id}">⬇ Save</button>
          <button class="btn go" data-act="close-photo" data-arg="x">Done</button>
        </div>
      </div>
    </div>` : ''}`;
  }

  /* ---------- trophies ---------- */

  function stats() {
    const st = {};
    S.players.forEach((p) => { st[p.id] = { awards: [], stars: 0, themes: (S.built[p.id] || []).length }; });
    S.rounds.forEach((r) => {
      if (r.award) r.award.winners.forEach((w) => { if (st[w]) st[w].awards.push(r.award.category); });
      if (r.stars) Object.entries(r.stars).forEach(([k, v]) => { if (st[k]) st[k].stars += v; });
    });
    return st;
  }

  function titles(st) {
    const out = {};
    const free = () => S.players.filter((p) => !out[p.id]);
    const best = (key, label, least) => {
      const pool = free();
      if (!pool.length) return;
      const val = (p) => (key === 'awards' ? st[p.id].awards.length : st[p.id][key]);
      const top = Math.max(...pool.map(val));
      if (top >= least) out[pool.find((p) => val(p) === top).id] = label;
    };
    best('awards', 'Champion Builder', 1);
    best('stars', 'Eagle-Eyed Guesser', 1);
    best('themes', 'World Explorer', 3);
    free().forEach((p) => {
      out[p.id] = SPARE_TITLES[S.players.indexOf(p) % SPARE_TITLES.length];
    });
    return out;
  }

  function vTrophies() {
    const st = stats();
    const tt = S.rounds.length ? titles(st) : {};
    return `
    <header class="rhead">
      <button class="x" data-act="view" data-arg="home" aria-label="Back">←</button>
      <div><h1>Trophies</h1><span class="rnum">${S.rounds.length} round${S.rounds.length === 1 ? '' : 's'} tonight</span></div>
    </header>
    ${S.rounds.length ? '' : '<p class="empty">Play a round to start earning trophies.</p>'}
    ${S.players.map((p) => {
      const s = st[p.id];
      return `<section class="panel tcard">
        <div class="panel-head"><h3>${esc(p.name)}</h3>${dots(p.id)}</div>
        ${tt[p.id] ? `<p class="title">🎖 ${tt[p.id]}</p>` : ''}
        <div class="pills">
          ${s.awards.map((a) => `<span class="pill">🏆 ${esc(a)}</span>`).join('')}
          ${s.stars ? `<span class="pill star">⭐ ${s.stars} guessing star${s.stars === 1 ? '' : 's'}</span>` : ''}
          ${s.themes ? `<span class="pill star">${s.themes} of ${THEME_IDS.length} themes built</span>` : ''}
        </div>
      </section>`;
    }).join('')}
    <div class="stack">
      <button class="btn go wide" data-act="view" data-arg="home">Back to the games</button>
      ${S.rounds.length ? `<button class="btn yellow wide" data-act="save-recap">⬇ Save tonight's recap</button>
        <button class="btn wide" data-act="new-night">Start a fresh night</button>` : ''}
    </div>
    ${S.rounds.length ? '<p class="hint">The recap is one file with tonight\'s trophies, rounds and photos. Save it before starting a fresh night.</p>' : ''}`;
  }

  /* =====================================================================
     Render and events
     ===================================================================== */

  let lastScreen = '';

  function render() {
    if (S.cur) S.view = 'round';
    else if (S.view === 'round') S.view = 'home';
    const views = { home: vHome, setup: vSetup, round: vRound, gallery: vGallery, trophies: vTrophies };
    app.innerHTML = (views[S.view] || vHome)();
    const screen = S.view + (S.cur ? ':' + S.cur.i + ':' + S.cur.idx + ':' + (S.cur.award ? S.cur.award.phase + S.cur.award.voter : '') : '');
    if (screen !== lastScreen) {
      window.scrollTo(0, 0);
      lastScreen = screen;
    }
    if (S.cur && S.cur.steps[S.cur.i] === 'build' && S.cur.timer.state === 'run' && !tick) startTick();
  }

  function spin() {
    const a = S.cur.award;
    const pool = categoryPool();
    const final = pick(pool);
    const live = () => S.cur && S.cur.award === a;
    const land = () => {
      if (!live()) return;
      a.category = final;
      a.phase = 'picked';
      sfx('land');
      save();
      render();
    };
    if (reduced()) return land();
    const btn = $('#spinbtn');
    if (btn) btn.disabled = true;
    const total = 22;
    let n = 0;
    const step = () => {
      if (!live()) return;
      n += 1;
      const slot = $('#slot');
      if (slot) slot.textContent = pick(pool);
      sfx('ratchet');
      if (n >= total) return setTimeout(land, 280);
      setTimeout(step, 45 + Math.pow(n / total, 2.4) * 230);
    };
    step();
  }

  const ACT = {
    view(arg) {
      S.view = arg;
      openPhoto = null;
    },
    start(arg) { startGame(arg); },
    quit() {
      ask('Quit this round? Nothing from it will be saved.', 'Quit round', () => {
        stopTick();
        keepAwake(false);
        S.cur = null;
        S.view = 'home';
        save();
        render();
      });
      return false;
    },
    next() { nextStep(); },
    passed() {
      rotatePacks();
      nextStep();
    },
    'reroll-reader'() {
      const others = S.players.filter((p) => p.id !== S.cur.d.reader);
      S.cur.d.reader = pick(others).id;
    },
    redeal() { S.cur.d.handicaps = dealHandicaps(); },

    't-start'() {
      const t = S.cur.timer;
      t.state = 'run';
      t.endsAt = Date.now() + t.left * 1000;
      keepAwake(true);
      startTick();
    },
    't-pause'() {
      const t = S.cur.timer;
      t.left = timeLeft(t);
      t.state = 'pause';
      stopTick();
    },
    't-resume'() { ACT['t-start'](); },
    't-add'() {
      const t = S.cur.timer;
      t.dur += 60;
      if (t.state === 'run') t.endsAt += 60000;
      else t.left += 60;
    },
    't-done'() {
      const t = S.cur.timer;
      t.left = 0;
      t.state = 'done';
      stopTick();
      keepAwake(false);
      nextStep();
    },

    'show-next'() { S.cur.idx += 1; },
    'add-story'() {
      const c = S.cur;
      c.steps.splice(c.i + 1, 0, 'story');
      setupStory(c);
      nextStep();
    },
    snap(arg) {
      snap(arg);
      return false;
    },
    guessed(arg) {
      const c = S.cur;
      c.d.guess[c.order[c.idx]] = arg;
      sfx(arg === 'none' ? 'womp' : 'ding');
      c.idx += 1;
      if (c.idx >= c.order.length) scoreGuesses(c);
    },
    'story-next'() {
      const c = S.cur;
      c.idx += 1;
      sfx(c.idx >= c.d.story.order.filter(P).length ? 'chime' : 'tap');
    },

    spin() {
      spin();
      return false;
    },
    respin() {
      S.cur.award.phase = 'spin';
      render();
      spin();
      return false;
    },
    'skip-awards'() {
      S.cur.award.winners = [];
      nextStep();
    },
    ballot() {
      const a = S.cur.award;
      a.phase = 'pass';
      a.voter = 0;
      a.votes = {};
    },
    'im-here'() { S.cur.award.phase = 'vote'; },
    vote(arg) {
      const a = S.cur.award;
      a.votes[S.players[a.voter].id] = arg;
      a.voter += 1;
      if (a.voter >= S.players.length) {
        tally(a);
        a.phase = 'reveal';
        confetti();
        sfx('fanfare');
      } else {
        a.phase = 'pass';
        sfx('pop');
      }
    },
    quick() {
      const a = S.cur.award;
      a.phase = 'quick';
      a.picks = [];
    },
    pickwin(arg) {
      const a = S.cur.award;
      a.picks = a.picks.includes(arg) ? a.picks.filter((x) => x !== arg) : a.picks.concat(arg);
    },
    'award-it'() {
      const a = S.cur.award;
      a.winners = S.players.map((p) => p.id).filter((id) => a.picks.includes(id));
      a.count = null;
      a.phase = 'reveal';
      confetti();
      sfx('fanfare');
    },

    check(arg) {
      const ch = S.cur.d.checks;
      ch[arg] = !ch[arg];
      sfx(ch[arg] ? 'snap' : 'unsnap');
    },
    finish() { finishRound(); },

    // setup
    kid(arg) { const p = P(arg); p.kid = !p.kid; },
    up(arg) { move(arg, -1); },
    down(arg) { move(arg, 1); },
    remove(arg) {
      if (S.players.length > 2) S.players = S.players.filter((p) => p.id !== arg);
    },
    add() {
      if (S.players.length >= MAX_PLAYERS) return;
      const free = THEME_IDS.find((t) => !S.players.some((p) => p.pack === t));
      const id = 'p' + Date.now();
      S.players.push({ id, name: 'Builder ' + (S.players.length + 1), kid: false, pack: free });
    },
    'shuffle-packs'() {
      const packs = shuffle(S.players.map((p) => p.pack));
      S.players.forEach((p, i) => { p.pack = packs[i]; });
    },
    mins(arg) { S.settings.buildMin = Number(arg); },
    toggle(arg) {
      S.settings[arg] = !S.settings[arg];
      if (arg === 'sound' && S.settings.sound) sfx('fanfare'); // a sample, so you can hear it is on
      else sfx('tap');
    },

    // gallery and trophies
    'open-photo'(arg) { openPhoto = arg; },
    'close-photo'() { openPhoto = null; },
    'del-photo'(arg) {
      ask('Delete this photo? This cannot be undone.', 'Delete', () => {
        db.del(arg).then(() => {
          photos = photos.filter((x) => x.id !== arg);
          openPhoto = null;
          render();
        }).catch(() => toast('Could not delete that photo'));
      });
      return false;
    },
    'save-photo'(arg) {
      const ph = photos.find((x) => x.id === arg);
      if (ph) deliver([photoFile(ph, 0)], ph.title || ph.name + '\'s build');
      return false;
    },
    'save-all'() {
      deliver(photos.map((ph, i) => photoFile(ph, i + 1)), 'Brick Night builds');
      return false;
    },
    'save-recap'() {
      deliver([recapFile()], 'Brick Night recap');
      return false;
    },
    'new-night'() {
      ask('Start a fresh night? Tonight\'s trophies and theme dots reset. Photos and players stay.', 'Start fresh', () => {
        S.rounds = [];
        S.built = {};
        S.readers = {};
        S.nightStart = 0;
        S.view = 'home';
        save();
        render();
      });
      return false;
    },
  };

  // Sounds for buttons. Anything not listed gets a quiet tap; null means the
  // action plays its own sound.
  const ACT_SOUND = {
    start: 'pop',
    passed: 'whoosh',
    redeal: 'deal',
    'reroll-reader': 'deal',
    'shuffle-packs': 'deal',
    't-start': 'start',
    't-resume': 'start',
    't-done': 'done',
    finish: 'done',
    ballot: 'pop',
    quick: 'pop',
    'im-here': 'pop',
    pickwin: 'pop',
    spin: null,
    respin: null,
    vote: null,
    'award-it': null,
    guessed: null,
    check: null,
    'story-next': null,
    toggle: null,
    snap: null,
  };

  function move(id, by) {
    const i = S.players.findIndex((p) => p.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= S.players.length) return;
    [S.players[i], S.players[j]] = [S.players[j], S.players[i]];
  }

  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    // A click inside the photo box should not close the photo.
    if (el.classList.contains('modal') && e.target !== el) return;
    const act = el.dataset.act;
    const fn = ACT[act];
    if (!fn) return;
    if (!(act in ACT_SOUND)) sfx('tap');
    else if (ACT_SOUND[act]) sfx(ACT_SOUND[act]);
    if (fn(el.dataset.arg) === false) return;
    save();
    render();
  });

  app.addEventListener('change', (e) => {
    const el = e.target;
    const field = el.dataset.field;
    if (!field) return;
    if (field === 'photo-title') {
      const ph = photos.find((x) => x.id === el.dataset.id);
      if (ph) {
        ph.title = el.value.trim();
        db.put(ph).catch(() => toast('Could not save that name'));
      }
      return;
    }
    const p = P(el.dataset.id);
    if (!p) return;
    if (field === 'name') {
      p.name = el.value.trim() || p.name;
    } else if (field === 'pack') {
      const other = S.players.find((o) => o !== p && o.pack === el.value);
      if (other) other.pack = p.pack;
      p.pack = el.value;
    }
    save();
    render();
  });

  document.addEventListener('visibilitychange', () => {
    const c = S.cur;
    if (document.visibilityState === 'visible' && c && c.steps[c.i] === 'build' && c.timer.state === 'run') {
      keepAwake(true);
      startTick();
    }
  });

  render();
  db.all().then((all) => {
    photos = all.sort((a, b) => b.at - a.at);
    render();
  }).catch(() => { /* gallery unavailable in this browser */ });
})();
