(() => {
  const $ = (id) => document.getElementById(id);
  const overlay = $('key-overlay');
  const keyInput = $('access-key');
  let key = localStorage.getItem('alpha-powerful-key') || '';
  let lastState = null;
  let toastTimer;
  let minimized = localStorage.getItem('alpha-powerful-minimized') === 'true';
  let pendingInstall = null;

  function toast(message, isError = false) {
    const node = $('toast');
    node.textContent = message;
    node.className = `toast show${isError ? ' error' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.className = 'toast'; }, 3600);
  }

  async function api(path, method = 'GET', body = undefined) {
    const headers = { Authorization: `Bearer ${key}` };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  }

  function money(value) {
    const n = Number(value || 0);
    return `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  function signed(value) { return `${Number(value) > 0 ? '+' : ''}${Number(value || 0).toFixed(2)}`; }
  function factor(id, value) {
    const number = Number(value || 0);
    const bar = $(`${id}-bar`);
    bar.style.width = `${Math.min(50, Math.abs(number) * 50)}%`;
    bar.style.left = number >= 0 ? '50%' : `${50 - Math.min(50, Math.abs(number) * 50)}%`;
    bar.style.background = number >= 0 ? 'var(--cyan)' : 'var(--red)';
    $(`${id}-value`).textContent = signed(number);
  }

  function renderTrades(trades) {
    const target = $('trade-rows');
    target.replaceChildren();
    $('table-count').textContent = `${trades.length} RECORD${trades.length === 1 ? '' : 'S'}`;
    if (!trades.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 5; cell.className = 'no-trades'; cell.textContent = 'No simulation records yet.';
      row.append(cell); target.append(row); return;
    }
    for (const trade of [...trades].reverse()) {
      const row = document.createElement('tr');
      const side = document.createElement('td');
      side.textContent = trade.side; side.className = trade.side === 'BUY' ? 'side-buy' : 'side-sell';
      const prices = document.createElement('td'); prices.textContent = `${Number(trade.entry).toFixed(2)} → ${Number(trade.exit).toFixed(2)}`;
      const opened = document.createElement('td'); opened.textContent = String(trade.entry_time || '').replace('T', ' ').slice(0, 16);
      const reason = document.createElement('td'); reason.textContent = trade.reason;
      const pnl = document.createElement('td'); pnl.textContent = money(trade.pnl); pnl.className = `right ${trade.pnl >= 0 ? 'side-buy' : 'side-sell'}`;
      row.append(side, prices, opened, reason, pnl); target.append(row);
    }
  }

  function drawChart(chart) {
    const canvas = $('chart');
    const empty = $('chart-empty');
    const values = chart?.price || [];
    if (values.length < 2) { empty.hidden = false; return; }
    empty.hidden = true;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const width = rect.width, height = rect.height;
    const left = 39, right = 8, top = 8, bottom = 20;
    const plotW = width - left - right, plotH = height - top - bottom;
    ctx.clearRect(0, 0, width, height);
    ctx.font = '9px ui-monospace, monospace';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = top + plotH * i / 3;
      ctx.strokeStyle = '#233044'; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke();
    }
    const lines = [
      { data: values, color: '#58e1d5' },
      { data: chart.equity || [], color: '#7893ff' },
    ];
    for (const line of lines) {
      if (line.data.length < 2) continue;
      const min = Math.min(...line.data), max = Math.max(...line.data), span = max - min || 1;
      ctx.strokeStyle = line.color; ctx.lineWidth = 1.8; ctx.beginPath();
      line.data.forEach((v, index) => {
        const x = left + (index / (line.data.length - 1)) * plotW;
        const y = top + (1 - (v - min) / span) * plotH;
        if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.fillStyle = '#718099';
    const first = chart.labels?.[0] || '', last = chart.labels?.at(-1) || '';
    ctx.fillText(String(first).slice(0, 10), left, height - 4);
    const label = String(last).slice(0, 10);
    ctx.fillText(label, Math.max(left, width - right - ctx.measureText(label).width), height - 4);
  }

  function render(data) {
    lastState = data;
    const metrics = data.metrics || {};
    const signal = data.signal || {};
    const ready = data.status === 'ready';
    const mt5 = data.mode === 'MT5 DEMO ACCOUNT';
    document.body.classList.toggle('mt5-connected', mt5);
    $('system-subhead').textContent = mt5
      ? 'MT5 demo account monitor · orders are handled by the MetaTrader terminal'
      : 'Local historical research view · no broker orders are sent';
    $('equity').textContent = money(metrics.ending_balance);
    $('pnl').textContent = money(metrics.net_pnl);
    $('pnl').style.color = metrics.net_pnl > 0 ? 'var(--green)' : metrics.net_pnl < 0 ? 'var(--red)' : '';
    $('return').textContent = `${Number(metrics.return_pct || 0).toFixed(2)}% RETURN`;
    $('drawdown').textContent = `${Number(metrics.max_drawdown_pct || 0).toFixed(2)}%`;
    $('trade-count').textContent = String(metrics.trades || 0);
    $('equity-label').textContent = mt5 ? 'DEMO EQUITY' : 'PAPER EQUITY';
    $('equity-foot').textContent = mt5 ? `BALANCE ${money(metrics.balance)}` : 'SIMULATION STARTING BALANCE';
    $('pnl-label').textContent = mt5 ? 'FLOATING P&L' : 'NET SIMULATED P&L';
    $('drawdown-label').textContent = mt5 ? 'DAILY LOSS' : 'MAX DRAWDOWN';
    $('drawdown').textContent = mt5 ? money(metrics.daily_pnl) : `${Number(metrics.max_drawdown_pct || 0).toFixed(2)}%`;
    $('drawdown-foot').textContent = mt5 ? 'SINCE DAILY BALANCE RESET' : 'CLOSED-TRADE EQUITY CURVE';
    $('trades-label').textContent = mt5 ? 'OPEN POSITIONS' : 'PAPER TRADES';
    $('winrate').textContent = mt5 ? 'MT5 DEMO TERMINAL' : `${Number(metrics.win_rate_pct || 0).toFixed(1)}% WIN RATE`;
    $('winrate').textContent = `${Number(metrics.win_rate_pct || 0).toFixed(1)}% WIN RATE`;
    $('mode-label').textContent = ready ? (data.mode || 'PAPER SIMULATION').toUpperCase() : 'AWAITING DATA';
    const tableHeading = document.querySelector('.trades-panel .eyebrow');
    if (tableHeading) tableHeading.textContent = mt5 ? 'TERMINAL STATUS' : 'SIMULATED LEDGER';
    const tableTitle = document.querySelector('.trades-panel h3');
    if (tableTitle) tableTitle.textContent = mt5 ? 'Open position records unavailable' : 'Recent trades';
    $('time-label').textContent = ready ? (mt5 ? `TERMINAL FEED · ${data.symbol || ''}` : `${data.bars} BARS · ${data.symbol || 'CSV'}`) : 'IMPORT OHLC HISTORY TO BEGIN';
    $('data-title').textContent = mt5 ? 'MT5 demo telemetry' : ready ? (data.mode === 'synthetic demo data' ? 'Synthetic demo candles' : 'CSV loaded in memory') : 'Historical OHLC only';
    $('data-detail').textContent = mt5 ? `Last EA update ${data.to || '—'} · orders remain in MetaTrader` : ready ? `${data.bars} candles · ${String(data.from).slice(0, 10)} to ${String(data.to).slice(0, 10)}` : 'CSV stays in memory for this session.';
    if (mt5 && data.broker) {
      const connected = data.broker.terminal_connected && data.broker.trade_allowed;
      $('selected-profile').textContent = `${data.broker.company || 'Broker'} · ${data.broker.server || 'MT5 server'} · ${connected ? 'CONNECTED / TRADING ALLOWED' : 'CHECK MT5 CONNECTION'}`;
    }
    $('selected-profile').textContent = ready
      ? `${data.profile_name || 'Fusion'} · ${data.signal?.weights ? Object.entries(data.signal.weights).map(([name, weight]) => `${name} ${weight}%`).join(' · ') : 'profile active'}`
      : 'Choose a research profile after loading historical data.';
    $('direction').textContent = ready ? signal.direction : 'WAITING';
    $('direction').style.color = signal.direction === 'BUY' ? 'var(--green)' : signal.direction === 'SELL' ? 'var(--red)' : '';
    $('signal-dot').style.background = signal.direction === 'BUY' ? 'var(--green)' : signal.direction === 'SELL' ? 'var(--red)' : '#627089';
    $('price').textContent = ready ? `LAST ${Number(data.last_price).toFixed(2)} · SCORE ${Number(signal.score).toFixed(2)}` : 'Import data';
    $('signal-note-text').textContent = ready
      ? (mt5 ? `${signal.decision || 'EA waiting for next decision.'} Z-score ${Number(data.signal?.reversion || 0).toFixed(2)}. Phone page is monitor-only.` : `${signal.decision || 'Decision calculated from the ensemble.'} Weighted technical research output; not an AI prediction.`)
      : 'Weighted technical rules only. The score is not an AI prediction or a promise of future results.';
    const confidence = ready ? Math.round(signal.confidence || 0) : 0;
    $('confidence').textContent = ready ? `${confidence}%` : '—';
    $('gauge-ring').style.background = `conic-gradient(${signal.direction === 'SELL' ? 'var(--red)' : 'var(--cyan)'} ${confidence * 3.6}deg,#273447 ${confidence * 3.6}deg 360deg)`;
    $('research-factors').hidden = mt5;
    factor('trend', signal.trend); factor('breakout', signal.breakout); factor('reversion', signal.reversion);
    factor('smc', signal.smc); factor('supply-demand', signal.supply_demand);
    $('range-label').textContent = ready ? (mt5 ? `EA TELEMETRY · ${data.bars} UPDATES` : `${String(data.from).slice(0, 10)} — ${String(data.to).slice(0, 10)} · ${data.bars} BARS`) : 'NO DATA WINDOW';
    $('activity-text').textContent = data.activity?.last_event || (ready ? 'Simulation complete.' : 'Waiting for a data feed');
    $('activity-time').textContent = ready ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
    renderTrades(data.trades || []);
    drawChart(data.chart || {});
  }

  function applyMinimized() {
    if (window.matchMedia('(max-width: 760px)').matches) minimized = false;
    document.body.classList.toggle('dashboard-minimized', minimized);
    const button = $('minimize-button');
    button.textContent = minimized ? '+' : '−';
    button.setAttribute('aria-label', minimized ? 'Restore dashboard' : 'Minimize dashboard');
    button.title = minimized ? 'Restore dashboard' : 'Minimize dashboard';
    localStorage.setItem('alpha-powerful-minimized', String(minimized));
  }

  async function toggleExpanded() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        document.body.classList.add('desktop-expanded');
        $('expand-button').textContent = '❐';
        toast('Dashboard expanded to full screen.');
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      // Some browsers block fullscreen unless the button click is direct; the CSS layout remains usable.
      document.body.classList.toggle('desktop-expanded');
      toast('Browser fullscreen was unavailable; expanded layout applied instead.', true);
    }
  }

  async function connect(candidate) {
    key = candidate.trim();
    const data = await api('/api/state');
    localStorage.setItem('alpha-powerful-key', key);
    overlay.hidden = true;
    $('connection-label').textContent = data.mode === 'MT5 DEMO ACCOUNT' ? 'MT5 · DEMO MONITOR' : 'LOCAL · RESEARCH';
    render(data);
    await loadProfiles();
  }

  async function loadProfiles() {
    const response = await fetch('/api/profiles');
    const payload = await response.json();
    const grid = $('profile-grid');
    grid.replaceChildren();
    for (const profile of payload.profiles || []) {
      const button = document.createElement('button');
      button.className = `profile-button${lastState?.profile === profile.id ? ' active' : ''}`;
      button.dataset.profile = profile.id;
      button.title = profile.description;
      button.textContent = profile.name;
      button.addEventListener('click', async () => {
        try {
          [...grid.children].forEach((node) => node.classList.toggle('active', node === button));
          render(await api('/api/profile', 'POST', { profile: profile.id }));
          toast(`${profile.name} is now the active paper bot.`);
        } catch (error) { toast(error.message, true); }
      });
      grid.append(button);
    }
  }

  $('key-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try { await connect(keyInput.value); toast('Dashboard connected.'); }
    catch (error) { toast(error.message, true); }
  });
  $('key-button').addEventListener('click', () => { keyInput.value = ''; overlay.hidden = false; keyInput.focus(); });
  $('refresh-button').addEventListener('click', async () => {
    try { render(await api('/api/state')); toast('Dashboard refreshed from the local server.'); }
    catch (error) { toast(error.message, true); }
  });
  $('minimize-button').addEventListener('click', () => {
    minimized = !minimized;
    applyMinimized();
  });
  $('expand-button').addEventListener('click', toggleExpanded);
  $('install-button').addEventListener('click', async () => {
    if (!pendingInstall) return;
    pendingInstall.prompt();
    await pendingInstall.userChoice;
    pendingInstall = null;
    $('install-button').hidden = true;
  });
  document.addEventListener('fullscreenchange', () => {
    const expanded = Boolean(document.fullscreenElement);
    document.body.classList.toggle('desktop-expanded', expanded);
    $('expand-button').textContent = expanded ? '❐' : '⛶';
    $('expand-button').setAttribute('aria-label', expanded ? 'Exit full screen' : 'Expand dashboard');
  });
  $('csv-file').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 5_000_000) { toast('CSV must be 5 MB or smaller.', true); return; }
    try {
      const csv = await file.text();
      render(await api('/api/import', 'POST', { csv }));
      toast(`Imported ${file.name} for paper simulation.`);
    } catch (error) { toast(error.message, true); }
  });
  $('demo-button').addEventListener('click', async () => {
    try { render(await api('/api/demo', 'POST', {})); toast('Synthetic demo data loaded.'); }
    catch (error) { toast(error.message, true); }
  });
  $('generate-button').addEventListener('click', async () => {
    try { render(await api('/api/generate', 'POST', { count: 420 })); toast('Fresh synthetic research candles generated.'); }
    catch (error) { toast(error.message, true); }
  });
  $('reset-button').addEventListener('click', async () => {
    try { render(await api('/api/reset', 'POST', {})); toast('Session data cleared.'); }
    catch (error) { toast(error.message, true); }
  });
  window.addEventListener('resize', () => { if (lastState) drawChart(lastState.chart || {}); });
  window.addEventListener('resize', applyMinimized);

  applyMinimized();
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    pendingInstall = event;
    $('install-button').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    pendingInstall = null;
    $('install-button').hidden = true;
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  window.setInterval(async () => {
    if (!key || overlay.hidden === false) return;
    try { render(await api('/api/state')); }
    catch { /* Keep the last known terminal snapshot visible during brief Wi-Fi drops. */ }
  }, 2500);
  if (!key) overlay.hidden = false;
  else connect(key).catch(() => { localStorage.removeItem('alpha-powerful-key'); overlay.hidden = false; });
})();
