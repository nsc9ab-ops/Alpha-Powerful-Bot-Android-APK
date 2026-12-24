(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  };
  const stage = $('vault-stage');
  const isPhone = window.matchMedia('(max-width: 760px)').matches;
  stage.className = isPhone ? 'view-apex' : 'view-dual';

  const apexTicks = $('apex-bezel-ticks');
  const apexIndices = $('apex-dial-indices');
  for (let i = 0; i < 60; i++) {
    const rad = (i * 6 - 90) * Math.PI / 180;
    const major = i % 5 === 0;
    if (i !== 0) {
      apexTicks.appendChild(mk('line', {
        x1: 300 + (major ? 199 : 205) * Math.cos(rad), y1: 300 + (major ? 199 : 205) * Math.sin(rad),
        x2: 300 + 219 * Math.cos(rad), y2: 300 + 219 * Math.sin(rad),
        stroke: major ? '#e5e7eb' : '#737b87', 'stroke-width': major ? 2.8 : 1.2, 'stroke-linecap': 'round'
      }));
      if (i % 10 === 0) {
        const label = mk('text', { x: 300 + 209 * Math.cos(rad), y: 300 + 209 * Math.sin(rad) + 4, class: 'bezel-number' });
        label.textContent = String(i);
        apexTicks.appendChild(label);
      }
    }
    apexIndices.appendChild(mk('line', {
      x1: 300 + (major ? 168 : 173) * Math.cos(rad), y1: 300 + (major ? 168 : 173) * Math.sin(rad),
      x2: 300 + 180 * Math.cos(rad), y2: 300 + 180 * Math.sin(rad),
      stroke: major ? '#f9fafb' : '#737b87', 'stroke-width': major ? 1.8 : 1
    }));
    if (major && i !== 15) {
      const x = 300 + 150 * Math.cos(rad), y = 300 + 150 * Math.sin(rad);
      if (i === 0) apexIndices.appendChild(mk('path', { d: 'M' + x + ' ' + (y + 10) + 'l-9-19h18z', class: 'lume-el' }));
      else apexIndices.appendChild(mk('circle', { cx: x, cy: y, r: (i === 30 || i === 45) ? 5 : 7, class: 'lume-el' }));
    }
  }

  const screwGroup = $('aether-bezel-screws');
  [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].forEach((deg) => {
    const rad = (deg - 90) * Math.PI / 180;
    const g = mk('g', { transform: 'translate(' + (300 + 222 * Math.cos(rad)) + ' ' + (300 + 222 * Math.sin(rad)) + ') rotate(' + deg + ')' });
    let points = '';
    for (let i = 0; i < 6; i++) points += (11 * Math.cos(i * Math.PI / 3)) + ',' + (11 * Math.sin(i * Math.PI / 3)) + ' ';
    g.appendChild(mk('polygon', { points, fill: '#0b0d11', stroke: '#ffffff55', 'stroke-width': 1 }));
    g.appendChild(mk('circle', { r: 7.5, fill: '#cbd5e1', stroke: '#1e293b', 'stroke-width': 1 }));
    g.appendChild(mk('line', { x1: -6, x2: 6, stroke: '#0f172a', 'stroke-width': 2 }));
    screwGroup.appendChild(g);
  });

  function buildGear(parent, outer, inner, teeth, color, spokes) {
    let d = '';
    const step = Math.PI * 2 / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      d += (i ? 'L' : 'M') + (inner * Math.cos(a)) + ',' + (inner * Math.sin(a)) + ' ';
      d += 'L' + (outer * Math.cos(a + step * .22)) + ',' + (outer * Math.sin(a + step * .22)) + ' ';
      d += 'L' + (outer * Math.cos(a + step * .48)) + ',' + (outer * Math.sin(a + step * .48)) + ' ';
      d += 'L' + (inner * Math.cos(a + step * .72)) + ',' + (inner * Math.sin(a + step * .72)) + ' ';
    }
    parent.appendChild(mk('path', { d: d + 'Z', fill: color, stroke: '#090b0f', 'stroke-width': 1 }));
    parent.appendChild(mk('circle', { r: inner * .78, fill: '#0b0e14', stroke: color, 'stroke-width': 1.2 }));
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI * 2 / spokes;
      parent.appendChild(mk('line', { x2: inner * .78 * Math.cos(a), y2: inner * .78 * Math.sin(a), stroke: color, 'stroke-width': 4 }));
    }
    parent.appendChild(mk('circle', { r: inner * .24, fill: color, stroke: '#090b0f', 'stroke-width': 1 }));
  }
  buildGear($('gear-mainspring'), 52, 45, 24, 'url(#gearGold)', 5);
  buildGear($('gear-center'), 62, 54, 28, 'url(#gearSteel)', 6);
  buildGear($('gear-aux'), 46, 39, 20, 'url(#gearGold)', 4);
  buildGear($('gear-escapement'), 32, 25, 15, 'url(#gearSteel)', 5);
  const aetherIndices = $('aether-dial-indices');
  for (let i = 0; i < 60; i++) {
    const rad = (i * 6 - 90) * Math.PI / 180;
    const major = i % 5 === 0;
    aetherIndices.appendChild(mk('line', {
      x1: 300 + (major ? 181 : 186) * Math.cos(rad), y1: 300 + (major ? 181 : 186) * Math.sin(rad),
      x2: 300 + 194 * Math.cos(rad), y2: 300 + 194 * Math.sin(rad), stroke: major ? '#f8fafc' : '#64748b', 'stroke-width': major ? 1.8 : 1
    }));
    if (major && i !== 30) {
      const g = mk('g', { transform: 'translate(' + (300 + 168 * Math.cos(rad)) + ' ' + (300 + 168 * Math.sin(rad)) + ') rotate(' + (i * 6) + ')' });
      g.appendChild(mk('rect', { x: -3.5, y: -10, width: 7, height: 20, rx: 2.5, class: 'lume-el' }));
      aetherIndices.appendChild(g);
    }
  }

  document.querySelectorAll('.dock-btn[data-view]').forEach((button) => button.addEventListener('click', () => {
    stage.className = button.dataset.view;
    document.querySelectorAll('.dock-btn[data-view]').forEach((item) => item.classList.toggle('active', item === button));
  }));
  document.querySelectorAll('.theme-dot').forEach((button) => button.addEventListener('click', () => {
    document.body.classList.remove('theme-platinum', 'theme-carbon');
    if (button.dataset.theme === 'platinum') document.body.classList.add('theme-platinum');
    if (button.dataset.theme === 'carbon') document.body.classList.add('theme-carbon');
    document.querySelectorAll('.theme-dot').forEach((item) => item.classList.toggle('active', item === button));
  }));
  let mode = 'strada';
  document.querySelectorAll('.mode-pill').forEach((button) => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.body.classList.remove('mode-strada', 'mode-sport', 'mode-corsa');
    document.body.classList.add('mode-' + mode);
    document.querySelectorAll('.mode-pill').forEach((item) => item.classList.toggle('selected', item === button));
  }));

  let audio = null, engine1 = null, engine2 = null, engineFilter = null, engineGain = null;
  function audioReady() {
    if (!audio) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      audio = new AudioContext();
    }
    if (audio.state === 'suspended') audio.resume();
    return true;
  }
  function clickSound(start, end, volume, duration) {
    if (!audioReady()) return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(start || 1500, now);
    oscillator.frequency.exponentialRampToValueAtTime(end || 420, now + (duration || .022) * .7);
    gain.gain.setValueAtTime(volume || .035, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + (duration || .022));
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(now); oscillator.stop(now + (duration || .022) + .01);
  }
  function startEngine() {
    if (!audioReady() || engine1) return;
    engine1 = audio.createOscillator(); engine2 = audio.createOscillator(); engineFilter = audio.createBiquadFilter(); engineGain = audio.createGain();
    engine1.type = 'sawtooth'; engine2.type = 'triangle'; engineFilter.type = 'lowpass'; engineFilter.frequency.value = 400; engineFilter.Q.value = 2;
    engineGain.gain.value = 0; engine1.connect(engineFilter); engine2.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(audio.destination); engine1.start(); engine2.start();
  }

  let bezelAngle = 0;
  $('apex-bezel-group').addEventListener('click', () => {
    bezelAngle = (bezelAngle + 15) % 360;
    $('apex-bezel-group').style.transform = 'rotate(' + bezelAngle + 'deg)';
    clickSound(1400, 380, .05, .025);
  });
  let chronoRunning = false, chronoMs = 0, powerReserve = .92, isRevving = false, rpm = 850, speed = 0, tickTimer = null;
  const chronoButton = $('btn-chrono');
  function setChrono(running) {
    chronoRunning = running;
    chronoButton.textContent = running ? 'STOP' : 'CHRONO';
    chronoButton.classList.toggle('active', running);
    clickSound(1600, 600, .04, .02);
  }
  function resetChrono() { chronoMs = 0; setChrono(false); clickSound(1100, 300, .035, .025); }
  chronoButton.addEventListener('click', () => setChrono(!chronoRunning));
  $('btn-reset').addEventListener('click', resetChrono);
  $('btn-wind').addEventListener('click', () => {
    powerReserve = Math.min(1, powerReserve + .25);
    for (let i = 0; i < 4; i++) window.setTimeout(() => clickSound(980 + i * 90, 310, .04, .03), i * 55);
  });
  $('btn-lume').addEventListener('click', () => {
    const on = document.body.classList.toggle('lume-mode');
    $('btn-lume').classList.toggle('active', on);
  });
  $('btn-tick').addEventListener('click', () => {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; $('btn-tick').textContent = 'TICK OFF'; $('btn-tick').classList.remove('active'); }
    else { audioReady(); tickTimer = window.setInterval(() => clickSound(1900 + Math.random() * 140, 420, .025, .018), 250); $('btn-tick').textContent = 'TICK ON'; $('btn-tick').classList.add('active'); }
  });
  const rev = $('btn-rev');
  function beginRev(event) { if (event) event.preventDefault(); startEngine(); isRevving = true; rev.classList.add('pressed'); }
  function endRev() { isRevving = false; rev.classList.remove('pressed'); }
  rev.addEventListener('pointerdown', beginRev); window.addEventListener('pointerup', endRev); window.addEventListener('pointercancel', endRev);
  window.addEventListener('keydown', (event) => { if (event.code === 'Space' && !event.repeat) { event.preventDefault(); beginRev(event); } });
  window.addEventListener('keyup', (event) => { if (event.code === 'Space') endRev(); });

  let appFullscreen = true;
  $('btn-fullscreen').addEventListener('click', () => {
    if (window.Lux && typeof window.Lux.setFullscreen === 'function') { appFullscreen = !appFullscreen; window.Lux.setFullscreen(appFullscreen); return; }
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  });
  $('btn-dashboard').addEventListener('click', () => {
    if (window.Lux && typeof window.Lux.openDashboard === 'function') window.Lux.openDashboard();
    else window.location.href = '/';
  });

  [ $('svg-apex'), $('svg-aether') ].forEach((svg) => {
    let pointer = null;
    svg.addEventListener('pointerdown', (event) => {
      if (event.target.closest && event.target.closest('#apex-bezel-group')) return;
      pointer = { x: event.clientX, y: event.clientY };
      svg.classList.add('dragging');
      svg.setPointerCapture(event.pointerId);
    });
    svg.addEventListener('pointermove', (event) => {
      if (!pointer) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      svg.style.setProperty('--tilt-x', Math.max(-13, Math.min(13, -dy * .11)) + 'deg');
      svg.style.setProperty('--tilt-y', Math.max(-16, Math.min(16, dx * .11)) + 'deg');
    });
    const resetTilt = () => { pointer = null; svg.classList.remove('dragging'); svg.style.setProperty('--tilt-x', '0deg'); svg.style.setProperty('--tilt-y', '0deg'); };
    svg.addEventListener('pointerup', resetTilt); svg.addEventListener('pointercancel', resetTilt); svg.addEventListener('lostpointercapture', resetTilt);
  });

  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  let lastFrame = performance.now(), elapsed = 0;
  const startDate = Date.now();
  function animate(ts) {
    const dt = Math.min(.1, Math.max(0, (ts - lastFrame) / 1000));
    lastFrame = ts; elapsed += dt;
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const minute = now.getMinutes() + sec / 60;
    const hour = (now.getHours() % 12) + minute / 60;
    $('master-clock').textContent = now.toTimeString().slice(0, 8);
    ['apex', 'aether'].forEach((name) => {
      $(name + '-hand-hour').setAttribute('transform', 'rotate(' + (hour * 30) + ' 300 300)');
      $(name + '-hand-min').setAttribute('transform', 'rotate(' + (minute * 6) + ' 300 300)');
      $(name + '-hand-sec').setAttribute('transform', 'rotate(' + (sec * 6) + ' 300 300)');
    });
    const gmtAngle = (now.getUTCHours() + now.getUTCMinutes() / 60) * 15;
    $('apex-subdial-gmt').setAttribute('transform', 'rotate(' + gmtAngle + ' 0 0)');
    $('apex-date-text').textContent = String(now.getDate());
    $('aether-day-date').textContent = days[now.getDay()] + ' ' + now.getDate();
    $('tourbillon-cage').setAttribute('transform', 'rotate(' + (sec * 6) + ' 0 0)');
    $('balance-wheel').setAttribute('transform', 'rotate(' + (Math.sin(elapsed * Math.PI * 8) * 115) + ' 0 0)');
    $('gear-mainspring').setAttribute('transform', 'translate(222 212) rotate(' + (elapsed * 4) + ')');
    $('gear-center').setAttribute('transform', 'translate(300 300) rotate(' + (-elapsed * 6) + ')');
    $('gear-aux').setAttribute('transform', 'translate(378 212) rotate(' + (elapsed * 8) + ')');
    $('gear-escapement').setAttribute('transform', 'translate(362 378) rotate(' + (-elapsed * 28) + ')');
    powerReserve = Math.max(0, powerReserve - dt / (72 * 60 * 60));
    $('aether-pr-arc').setAttribute('stroke-dashoffset', String(115 - powerReserve * 115));
    $('aether-pr-needle').setAttribute('transform', 'rotate(' + (-110 + powerReserve * 220) + ' 0 0)');
    $('aether-pr-label').textContent = Math.round(powerReserve * 100) + '% RES';
    const phase = (((Date.now() - new Date('2025-01-29T12:36:00Z').getTime()) / 86400000) % 29.530588 + 29.530588) % 29.530588 / 29.530588;
    $('aether-moon-shadow').setAttribute('cx', String(Math.sin(phase * Math.PI * 2) * 16));
    if (chronoRunning) chronoMs += dt * 1000;
    const csec = chronoMs / 1000;
    const ctext = String(Math.floor(csec / 60)).padStart(2, '0') + ':' + String(Math.floor(csec % 60)).padStart(2, '0') + '.' + Math.floor((chronoMs % 1000) / 100);
    $('apex-hand-chrono').setAttribute('transform', 'rotate(' + (csec * 6) + ' 300 300)');
    $('apex-subdial-min').setAttribute('transform', 'rotate(' + ((csec / 60) * 12) + ' 0 0)');
    $('apex-chrono-text').textContent = ctext; $('aether-chrono-text').textContent = ctext;
    const maxRpm = mode === 'corsa' ? 9000 : mode === 'sport' ? 8500 : 8000;
    if (isRevving) { rpm = Math.min(maxRpm, rpm + (mode === 'corsa' ? 5700 : 4300) * dt); speed = Math.min(350, speed + (mode === 'corsa' ? 105 : 76) * dt); }
    else { rpm = Math.max(850, rpm - 4200 * dt); speed = Math.max(0, speed - 47 * dt); }
    const ratio = rpm / 9000;
    $('v12-rpm-arc').setAttribute('stroke-dashoffset', String(770 - ratio * 770));
    $('v12-speed-text').textContent = Math.round(speed) + ' KM/H';
    $('v12-gear-text').textContent = speed < 3 ? 'N' : speed < 62 ? '1' : speed < 110 ? '2' : speed < 165 ? '3' : speed < 225 ? '4' : speed < 285 ? '5' : '6';
    if (engine1 && audio) {
      const at = audio.currentTime, frequency = 45 + ratio * 280;
      engine1.frequency.setTargetAtTime(frequency, at, .04); engine2.frequency.setTargetAtTime(frequency * 1.5, at, .04);
      engineFilter.frequency.setTargetAtTime(260 + ratio * 2100 + (isRevving ? 500 : 0), at, .05);
      engineGain.gain.setTargetAtTime(isRevving ? .12 : (rpm > 950 ? .025 : 0), at, .06);
    }
    requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastFrame = performance.now(); });
  window.addEventListener('pagehide', () => { if (tickTimer) clearInterval(tickTimer); endRev(); });
  void startDate;
  requestAnimationFrame(animate);
})();
