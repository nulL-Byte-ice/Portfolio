'use strict';
// Page behaviour. Works with or without 3D. The 3D scene (scene.js) only mirrors this state.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add('js');
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

  const lab = window.lab = { key: 0b00101010, clues: new Set(), exploded: false, skill: '' };

  const toast = $('#toast');
  let timer;
  lab.toast = (text) => {
    toast.textContent = text; toast.classList.add('show');
    clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('show'), 3200);
  };

  /* Navigation */
  const menu = $('#menu-btn'), nav = $('#nav');
  menu.hidden = false;
  const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', () => setMenu(false));
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.top')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  const links = $$('#nav a');
  const projectIds = ['cryptopals', 'osint', 'reversing'];
  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const id = projectIds.includes(en.target.id) ? 'cryptopals' : en.target.id;
    links.forEach((a) => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-50% 0px -49% 0px' });
  $$('.station').forEach((s) => spy.observe(s));

  /* XOR demo */
  const bin = (n) => n.toString(2).padStart(8, '0');
  const bitsBox = $('.bits');
  const bitButtons = Array.from({ length: 8 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => lab.flip(i));
    bitsBox.append(b);
    return b;
  });
  function drawXor() {
    bitButtons.forEach((b, i) => {
      const on = (lab.key >> (7 - i)) & 1;
      b.textContent = on; b.setAttribute('aria-pressed', Boolean(on));
      b.setAttribute('aria-label', `Key bit ${i + 1}: ${on}`);
    });
    const c = 65 ^ lab.key;
    $('#xor-result').textContent = `A ${bin(65)} ⊕ key = ${bin(c)}\nXOR with the key again: ${bin(c ^ lab.key)} = A`;
    emit('lab:xor');
  }
  lab.flip = (i) => { lab.key ^= 1 << (7 - i); drawXor(); };
  drawXor();

  /* Base64 puzzle */
  const parts = ['bG9v', 'ayBj', 'bG9z', 'ZXI='];
  const clueButtons = parts.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn small';
    b.addEventListener('click', () => lab.find(i));
    $('#clues').append(b);
    return b;
  });
  function drawClues() {
    clueButtons.forEach((b, i) => {
      const found = lab.clues.has(i);
      b.textContent = found ? parts[i] : `Pin ${i + 1}`; b.setAttribute('aria-pressed', found);
    });
    const done = lab.clues.size === parts.length;
    $('#clue-result').textContent = done ? `${parts.join('')}\ndecodes to "${atob(parts.join(''))}"` : `${lab.clues.size} of 4 found`;
    emit('lab:clues');
  }
  lab.find = (i) => { lab.clues.add(i); drawClues(); };
  drawClues();

  /* Executable layers */
  const layersBtn = $('#layers-btn');
  lab.explode = () => {
    lab.exploded = !lab.exploded;
    $('#layers').hidden = !lab.exploded;
    layersBtn.setAttribute('aria-expanded', lab.exploded);
    layersBtn.textContent = lab.exploded ? 'Close the layers' : 'Separate the layers';
  };
  layersBtn.addEventListener('click', lab.explode);

  /* Skills */
  lab.pick = (name) => {
    lab.skill = name;
    $$('[data-skill]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.skill === name));
    emit('lab:skill');
  };
  $$('[data-skill]').forEach((b) => b.addEventListener('click', () => lab.pick(b.dataset.skill)));
  $$('[data-cipher]').forEach((b) => b.addEventListener('click', () => emit('lab:cipher', b.dataset.cipher)));

  /* 3D or simple view */
  const params = new URLSearchParams(location.search);
  let saved = null;
  try { saved = localStorage.getItem('view'); } catch {}
  function capable() {
    const c = document.createElement('canvas');
    if (!c.getContext('webgl2', { failIfMajorPerformanceCaveat: true })) return false;
    return !(navigator.connection?.saveData || navigator.deviceMemory <= 2 ||
      matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  const forced = params.get('3d');
  const want3d = forced !== null ? forced === '1' : saved ? saved === '3d' : capable();
  lab.forced = forced === '1' || saved === '3d';

  const modeBtn = $('#mode-btn');
  modeBtn.hidden = false;
  const label = () => { modeBtn.textContent = root.classList.contains('three') ? 'Simple view' : '3D view'; };
  lab.simple = (message) => {
    root.classList.remove('three'); emit('lab:stop'); label();
    if (message) lab.toast(message);
  };
  function load() {
    if (lab.start) { lab.start(); label(); return; }
    const s = document.createElement('script');
    s.src = 'scene.js';
    s.onload = label;
    s.onerror = () => lab.simple('3D could not load, so this is the simple view.');
    document.body.append(s);
  }
  modeBtn.addEventListener('click', () => {
    const to3d = !root.classList.contains('three');
    try { localStorage.setItem('view', to3d ? '3d' : 'simple'); } catch {}
    if (to3d) { lab.forced = true; load(); } else lab.simple();
  });
  label();
  if (want3d) load();
})();
