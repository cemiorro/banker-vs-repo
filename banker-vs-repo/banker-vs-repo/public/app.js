// Banker vs Repo — phone client
{
const D = window.GAMEDATA, A = window.ART;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('bvr-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bvr-' + k, JSON.stringify(v)); } catch (e) {} }
};
let pid = store.get('pid', null);
if (!pid) { pid = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('pid', pid); }

const randCity = () => (Math.random() < 0.5 ? 'yeg' : 'mtl');
const S = {
  view: 'home', mode: null, code: '', err: '', busy: false,
  profile: store.get('profile', { name: '', avatar: { face: 1, body: 4, bottom: 9, top: 1 }, city: randCity() }),
  homeCity: randCity(), room: null, deadline: 0, sel: [], flipped: false, peek: false,
  narrator: store.get('narrator', false)
};
const ROLE = {
  banker: { name: 'BANKER', cls: 'role-banker', art: () => A.money(56),
    desc: 'You\'re on the honest side. Each night you fund one person and their risk improves by 1. You can fund yourself once per game. Keep people alive and help find the Repo.' },
  repo: { name: 'REPO', cls: 'role-repo', art: () => A.tow(56),
    desc: 'You\'re the bad guy. You have no real rating and can\'t default, so you have to fake it. Each night you tow one honest player and their risk worsens by 1. Survive until the Repos match the honest players left.' },
  borrower: { name: 'BORROWER', cls: 'role-borrower', art: () => A.avatar(S.profile.avatar, 70),
    desc: 'You\'re honest. Keep your file healthy, tell the truth, and vote out the Repo before your business defaults.' }
};
const industry = id => D.INDUSTRIES[id] || id;

// ---------- About the maker ----------
// Your LinkedIn: paste it here, OR set LINKEDIN_URL in Render's Environment settings (no code change needed).
const LINKEDIN = window.LINKEDIN_URL || 'https://www.linkedin.com/in/cesar-miguel-rojas';
const safeUrl = u => (/^https:\/\//.test(u) ? u : '');
function about() {
  const li = safeUrl(LINKEDIN);
  const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
  return `<div class="panel about">
    <div class="row"><h2>ABOUT THE MAKER</h2><button class="iconbtn" data-act="close" style="flex:none">Close</button></div>
    <div class="maker-head">${A.avatar({ face: 2, body: 9, bottom: 9, top: 6 }, 96)}
      <div><p class="px" style="font-size:16px;color:var(--gold)">CESAR</p><p class="dim">Built Banker vs Repo for the holiday party.</p></div></div>
    <ul class="cv">
      <li><b>YEG Startup Community Awards</b><span>One of the event leads · ${ext('https://yegstartupawards.ca', 'yegstartupawards.ca')}</span></li>
      <li><b>Founder &amp; Grant Advisor, Northern Valley Partners</b><span>${ext('https://northernvalley.ca', 'northernvalley.ca')}</span></li>
      <li><b>Commercial Banker</b><span>National Bank of Canada</span></li>
      <li><b>Director, Board of Directors</b><span>DAMA Edmonton · ${ext('https://dama-edmonton.org', 'dama-edmonton.org')}</span></li>
      <li><b>BA in Economics</b><span>University of Alberta${li ? ' · ' + ext(li, 'LinkedIn profile') : ''}</span></li>
    </ul>
  </div>`;
}

// ---------- sound: settings, sfx and an 8-bit bank-lobby tune ----------
const SND = Object.assign({ music: true, musicVol: 3, sfx: true, sfxVol: 4 }, store.get('sound', {}));
let ac = null, sfxBus = null, musicBus = null;
function audio() {
  if (ac) return ac;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    sfxBus = ac.createGain(); sfxBus.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.connect(ac.destination);
    applySound();
  } catch (e) { ac = null; }
  return ac;
}
function applySound() {
  if (!ac) return;
  sfxBus.gain.value = SND.sfx ? (SND.sfxVol / 5) * 1.6 : 0;
  musicBus.gain.value = SND.music ? (SND.musicVol / 5) * 0.9 : 0;
  if (SND.music) startMusic(); else stopMusic();
}
function saveSound() { store.set('sound', SND); applySound(); }
function beep(f, d, t, when, vol) {
  if (!SND.sfx || !audio()) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (when || 0);
    o.type = t || 'square'; o.frequency.setValueAtTime(f, s);
    g.gain.setValueAtTime(vol || 0.06, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(g); g.connect(sfxBus); o.start(s); o.stop(s + d + 0.02);
  } catch (e) {}
}

// Original lounge loop: I–vi–ii–V–iii–VI–ii–V in C, swung eighths, about 96 bpm.
const MUSIC = (() => {
  const BPM = 96, EIGHTH = 60 / BPM / 2, SWING = 0.16;
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = { maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dom7: [0, 4, 7, 10] };
  const BARS = [[48, 'maj7'], [45, 'm7'], [50, 'm7'], [43, 'dom7'], [52, 'm7'], [45, 'dom7'], [50, 'm7'], [43, 'dom7']];
  const MEL = [
    '76 - 79 - 81 79 76 -', '72 - - - 74 76 - -', '77 - 76 - 74 - 72 -', '71 - 74 - 77 - 76 74',
    '79 - 76 - 74 76 - -', '73 - 76 - 79 - 81 -', '77 - 74 - 72 - 69 -', '71 - 74 - 72 - - -'
  ].map(b => b.split(' '));
  let timer = null, step = 0, next = 0, loops = 0;
  function tone(type, f, at, dur, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.01);
    g.gain.setValueAtTime(vol, at + Math.max(0.02, dur - 0.05)); g.gain.linearRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(musicBus); o.start(at); o.stop(at + dur + 0.02);
  }
  let noise = null;
  function hat(at, vol) {
    if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    s.connect(f); f.connect(g); g.connect(musicBus); s.start(at);
  }
  function play(at) {
    const bar = Math.floor(step / 8) % 8, s = step % 8;
    const [root, q] = BARS[bar], nextRoot = BARS[(bar + 1) % 8][0];
    if (s % 2 === 0) { // walking bass on the beat
      const walk = [root, root + 7, root + 12, nextRoot + (nextRoot > root ? -1 : 1)][s / 2];
      tone('triangle', mf(walk - 12), at, EIGHTH * 1.8, 0.22);
    }
    if (s === 3 || s === 7) CH[q].forEach(iv => tone('square', mf(57 + ((root + iv - 57) % 12 + 12) % 12), at, EIGHTH * 0.7, 0.028));
    const tok = MEL[bar][s];
    if (tok !== '-' && loops % 2 === 0 || (tok !== '-' && loops % 2 === 1 && s % 2 === 0)) {
      if (tok !== 'r') {
        let len = 1; while (s + len < 8 && MEL[bar][s + len] === '-') len++;
        tone('square', mf(+tok), at, EIGHTH * len * 0.95, 0.045);
      }
    }
    hat(at, s % 2 ? 0.02 : 0.035);
  }
  function tick() {
    while (next < ac.currentTime + 0.15) {
      const t = next + (step % 2 ? SWING * EIGHTH : 0);
      play(t);
      step++; if (step % 64 === 0) loops++;
      next += EIGHTH;
    }
  }
  return {
    start() { if (timer || !ac) return; next = ac.currentTime + 0.1; timer = setInterval(tick, 30); },
    stop() { clearInterval(timer); timer = null; }
  };
})();
function startMusic() { if (ac && SND.music && ac.state === 'running') MUSIC.start(); }
function stopMusic() { MUSIC.stop(); }
// Browsers only allow sound after a tap, so start on the first one.
document.addEventListener('pointerdown', () => { if (audio()) ac.resume().then(() => { applySound(); }).catch(() => {}); }, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) { stopMusic(); ac.suspend().catch(() => {}); }
  else ac.resume().then(applySound).catch(() => {});
});

function soundPanel() {
  const bars = (key, on) => `<div class="vol" role="group" aria-label="${key === 'musicVol' ? 'Music' : 'Sound effects'} volume">${[1, 2, 3, 4, 5].map(i => `<button class="vb ${on && SND[key] >= i ? 'on' : ''}" style="height:${10 + i * 7}px" data-act="vol" data-k="${key}" data-v="${i}" aria-label="Volume ${i} of 5"></button>`).join('')}</div>`;
  const row = (label, key, volKey) => `<div class="sndrow"><span class="lbl">${label}</span>
    <button class="sw-toggle ${SND[key] ? 'on' : ''}" data-act="sndtoggle" data-k="${key}" aria-pressed="${SND[key]}">${SND[key] ? 'ON' : 'OFF'}</button>${bars(volKey, SND[key])}</div>`;
  return `<div class="panel">
    <div class="row"><h2>SOUND</h2><button class="iconbtn" data-act="close" style="flex:none">Close</button></div>
    ${row('MUSIC', 'music', 'musicVol')}
    ${row('SFX', 'sfx', 'sfxVol')}
    <p class="dim small">Music starts after your first tap. Your settings are saved on this phone.</p>
  </div>`;
}
const SFX = {
  tap: () => beep(660, 0.06),
  count: () => beep(440, 0.12),
  go: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.12, 'square', i * 0.09)),
  event: () => [392, 523].forEach((f, i) => beep(f, 0.15, 'square', i * 0.12)),
  night: () => [330, 262, 196].forEach((f, i) => beep(f, 0.22, 'triangle', i * 0.18, 0.08)),
  morning: () => [523, 784].forEach((f, i) => beep(f, 0.14, 'square', i * 0.1)),
  bad: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.2, 'sawtooth', i * 0.15, 0.05)),
  vote: () => [880, 880].forEach((f, i) => beep(f, 0.08, 'square', i * 0.14)),
  win: () => [523, 659, 784, 659, 784, 1046].forEach((f, i) => beep(f, 0.16, 'square', i * 0.12)),
  lose: () => [392, 370, 349, 330].forEach((f, i) => beep(f, 0.25, 'triangle', i * 0.22, 0.08))
};
function narrate(text) {
  if (!S.narrator || !S.room || S.room.host !== pid || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1; speechSynthesis.speak(u); } catch (e) {}
}

// ---------- socket ----------
const socket = io({ transports: ['websocket', 'polling'] });
socket.on('connect', () => socket.emit('hello', { pid }, res => {
  if (!(res && res.inRoom) && S.view === 'room') { S.view = 'home'; S.room = null; render(); }
}));
socket.on('state', st => {
  const prev = S.room;
  S.room = st; S.view = 'room'; S.deadline = Date.now() + st.left;
  transition(prev, st);
  render();
});
socket.on('left', () => { S.room = null; S.view = 'home'; render(); });

// ---------- emoji reactions ----------
const REACTS = ['👀', '🤨', '🤥', '😂'];
let reactLayer = null, lastSent = 0;
socket.on('react', ({ id, e }) => {
  if (!S.room || !REACTS.includes(e)) return;
  const p = S.room.players.find(x => x.id === id);
  if (!p) return;
  if (!reactLayer) { reactLayer = document.createElement('div'); reactLayer.className = 'reacts'; reactLayer.setAttribute('aria-live', 'polite'); document.body.appendChild(reactLayer); }
  const el = document.createElement('div');
  el.className = 'react';
  el.style.left = (8 + Math.random() * 64) + '%';
  el.innerHTML = A.avatar(p.avatar, 34) + `<span class="re">${e}</span><span class="rn">${esc(p.name)}</span>`;
  reactLayer.appendChild(el);
  beep(990, 0.05, 'square', 0, 0.03);
  setTimeout(() => el.remove(), 2600);
});
// ---------- chat dock (lives outside #app so typing survives re-renders) ----------
const dock = document.createElement('div');
dock.id = 'chatdock'; dock.hidden = true;
dock.innerHTML = `<button class="chathead" type="button" data-act="chattoggle" aria-label="Show or hide chat"><span>CHAT</span><span class="unread" hidden></span><span class="caret">▾</span></button>
  <div class="chatbody"><div class="msgs" aria-live="polite"></div>
  <form class="chatform"><input type="text" maxlength="140" autocomplete="off" aria-label="Chat message" placeholder="Say something…"><button type="submit" class="iconbtn">Send</button></form></div>`;
document.body.appendChild(dock);
let chatOpen = true, chatSeen = 0, chatShown = -1;
const chatIn = dock.querySelector('input'), chatList = dock.querySelector('.msgs'), unreadEl = dock.querySelector('.unread');
dock.querySelector('form').addEventListener('submit', e => {
  e.preventDefault();
  const t = chatIn.value.trim();
  if (!t) return;
  socket.emit('chat', { text: t });
  chatIn.value = '';
});
function updateChat() {
  const st = S.room;
  const show = !!(S.view === 'room' && st && ['lobby', 'discuss', 'vote', 'reveal', 'over'].includes(st.phase));
  dock.hidden = !show;
  document.body.classList.toggle('chat-open', show && chatOpen);
  document.body.classList.toggle('chat-closed', show && !chatOpen);
  dock.classList.toggle('closed', !chatOpen);
  if (!show) return;
  const out = st.me && !st.me.alive && (st.phase === 'discuss' || st.phase === 'vote');
  const can = st.phase === 'lobby' || st.phase === 'over' || ((st.phase === 'discuss' || st.phase === 'vote') && st.me && st.me.alive);
  chatIn.disabled = !can;
  chatIn.placeholder = can ? 'Say something…' : out ? 'You\'re out, so you can only watch' : 'Chat opens during discussion';
  const msgs = st.chat || [];
  const last = msgs.length ? msgs[msgs.length - 1].n : 0;
  if (last !== chatShown) {
    chatList.innerHTML = msgs.length ? msgs.map(m => `<div class="msg${m.id === pid ? ' me' : ''}"><b>${esc(m.name)}${m.bot ? ' <i>bot</i>' : ''}</b> ${esc(m.text)}</div>`).join('') : '<p class="dim small">No messages yet.</p>';
    chatList.scrollTop = chatList.scrollHeight;
    chatShown = last;
  }
  if (chatOpen) chatSeen = last;
  const unread = msgs.filter(m => m.n > chatSeen).length;
  unreadEl.hidden = !unread; unreadEl.textContent = unread;
}
function sendReact(e) {
  if (Date.now() - lastSent < 2000) return;
  lastSent = Date.now();
  socket.emit('react', { e });
}
// Keep the free server awake while anyone has the game open (Render sleeps after ~15 idle minutes).
setInterval(() => { fetch('/health', { cache: 'no-store' }).catch(() => {}); }, 4 * 60 * 1000);
// Reconnect right away when the phone comes back to the browser.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !socket.connected) socket.connect(); });

const pname = id => { const p = S.room && S.room.players.find(x => x.id === id); return p ? p.name : 'Someone'; };
function morningText(st) {
  const m = st.morning, out = [];
  if (m.strike) out.push('Canada Post strike. No trucks tonight.');
  m.tows.forEach(id => out.push('Collateral seized from ' + pname(id) + '.'));
  m.funds.forEach(id => out.push('The armoured truck dropped cash at ' + pname(id) + '.'));
  m.defaults.forEach(d => out.push(pname(d.id) + ' defaulted.'));
  return out.join(' ') || 'A quiet night.';
}
function transition(a, b) {
  const key = x => (x ? x.phase + ':' + x.round : '');
  if (key(a) === key(b)) return;
  S.sel = []; S.peek = false;
  if (b.phase !== 'roles') S.flipped = false;
  const sfx = { countdown: 'count', roles: 'go', event: 'event', night: 'night', vote: 'vote' }[b.phase];
  if (sfx) SFX[sfx]();
  if (b.phase === 'event') narrate(b.event.title + '. ' + b.event.text);
  if (b.phase === 'night') narrate('Night falls. The trucks are moving.');
  if (b.phase === 'morning') { (b.morning.defaults.length ? SFX.bad : SFX.morning)(); narrate(morningText(b)); }
  if (b.phase === 'reveal') { b.result.out ? SFX.bad() : SFX.tap(); narrate(resultText(b)); }
  if (b.phase === 'over') {
    const mine = b.me && (b.me.role === 'repo' ? 'repo' : 'bank');
    (b.winner === mine ? SFX.win : SFX.lose)();
    narrate(b.winner === 'bank' ? 'The bank wins!' : 'The Repo wins!');
  }
}
function resultText(st) {
  const r = st.result;
  if (r.reason === 'out') return pname(r.out) + '\'s loan was called. They were ' + (r.role === 'repo' ? 'the Repo!' : r.role === 'banker' ? 'the Banker.' : 'an honest borrower.');
  if (r.reason === 'tie') return 'Tie vote. Nobody is out.';
  if (r.reason === 'skip') return 'Vote skipped. Nobody is out.';
  return 'No votes. Nobody is out.';
}

// ---------- city background ----------
let shownCity = null;
function setCity() {
  const c = S.view === 'home' || S.view === 'mode' || S.view === 'join' ? S.homeCity : S.profile.city;
  if (c !== shownCity) { $('#city').innerHTML = A.city(c); shownCity = c; }
}
setInterval(() => {
  const ws = document.querySelectorAll('#city .w');
  for (let i = 0; i < 6 && ws.length; i++) ws[Math.floor(Math.random() * ws.length)].classList.toggle('on');
}, 700);

// ---------- small pieces ----------
const shareURL = () => window.SHARE_URL || location.origin;
const qr = d => `/qr.svg?d=${encodeURIComponent(d)}`;
function plCard(p, opts) {
  opts = opts || {};
  const stamp = !p.alive && p.outReason ? `<span class="stamp">${p.outReason === 'default' ? 'DEFAULT' : p.outReason === 'left' ? 'LEFT' : 'CALLED'}</span>` : '';
  return `<div class="pl ${p.connected ? '' : 'off'} ${p.alive ? '' : 'out'}">${A.avatar(p.avatar, opts.size || 64)}${stamp}<span class="nm">${esc(p.name)}</span>${opts.tag || ''}${p.bot && !opts.tag ? '<span class="tag bot">BOT</span>' : ''}</div>`;
}
function meter(v, max) {
  let s = '';
  const col = n => (n <= 2 ? '#5ee08a' : n <= 4 ? '#ffd23f' : '#ff4d5e');
  for (let i = 1; i <= max; i++) s += `<span class="${i <= v ? 'on' : ''}" style="${i <= v ? 'background:' + col(v) : ''}">${i}</span>`;
  return `<div class="meter" style="grid-template-columns:repeat(${max},1fr)">${s}</div>`;
}
function myFile(me) {
  const repo = me.role === 'repo';
  const v = repo ? me.cover : me.rating;
  return `<div class="panel file">
    <div class="row"><span class="lbl">YOUR FILE</span><span class="role-name ${ROLE[me.role].cls}" style="font-size:12px;text-align:right">${ROLE[me.role].name}</span></div>
    <div><b>${repo ? 'Cover industry' : 'Industry'}:</b> ${esc(industry(me.industry))}</div>
    <div class="lbl">${repo ? 'COVER RATING (WHAT TO CLAIM)' : 'RISK RATING · 6 = DEFAULT'}</div>
    ${meter(v, repo ? 5 : 6)}
    ${me.role === 'banker' ? `<div class="small dim">Self-funding: ${me.selfSave ? 'used' : 'available once'}</div>` : ''}
    ${repo && me.partners && me.partners.length ? `<div class="small">Partner Repo: <b>${me.partners.map(pname).map(esc).join(', ')}</b></div>` : ''}
  </div>`;
}
const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ---------- views ----------
function vHome() {
  return `<section class="home">
    <div class="logo"><span class="l1">BANKER</span><span class="vs">VS</span><span class="l2">REPO</span></div>
    <div class="trucks">${A.money(44)}${A.tow(44)}</div>
    <p class="dim">A bluffing game for 4 to 8 bankers. Find the Repossessor before your business defaults.</p>
    <button class="btn big" data-act="play">Play</button>
    <div class="row"><button class="iconbtn" data-act="rules">? Rules</button><button class="iconbtn" data-act="sound">♪ Sound</button><button class="iconbtn" data-act="about">About</button></div>
    <div class="panel share"><img src="${qr(shareURL())}" alt="QR code that opens this game"><div><b>Pass it on</b><p class="dim small">Scan to open the game on another phone.</p></div></div>
  </section>`;
}
function vMode() {
  return `<section class="home">
    <h2 class="center">How are you playing?</h2>
    <button class="btn big" data-act="host">Host a game</button>
    <button class="btn big alt" data-act="joinv">Join a game</button>
    <button class="link" data-act="home">Back</button>
  </section>`;
}
function vJoin() {
  return `<section class="home">
    <h2 class="center">Enter the room code</h2>
    <div class="panel">
      <label class="lbl" for="code">4-DIGIT CODE</label>
      <input id="code" class="codein" type="tel" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(S.code)}" placeholder="0000">
      ${S.err ? `<p class="err">${esc(S.err)}</p>` : ''}
      <button class="btn" data-act="checkcode">Continue</button>
    </div>
    <button class="link" data-act="mode">Back</button>
  </section>`;
}
function vAvatar() {
  const a = S.profile.avatar;
  const sw = (key, list) => `<div class="swatches">${list.map((c, i) => `<button class="sw ${a[key] === i ? 'on' : ''}" style="background:${c}" data-act="sw" data-k="${key}" data-i="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>`;
  return `<section style="display:flex;flex-direction:column;gap:14px">
    <h2>Make your character</h2>
    <div class="panel">
      <div class="maker">
        <div class="stage">${A.avatar(a, 150)}</div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <label class="lbl" for="name">YOUR NAME</label>
          <input id="name" type="text" maxlength="14" autocomplete="off" value="${esc(S.profile.name)}" placeholder="e.g. Default Willy">
          <button class="iconbtn" data-act="random">Shuffle look</button>
        </div>
      </div>
      <div class="lbl">FACE</div>${sw('face', D.FACE)}
      <div class="lbl">SHIRT</div>${sw('body', D.CLOTH)}
      <div class="lbl">PANTS</div>${sw('bottom', D.CLOTH)}
      <div class="lbl">HAT OR HAIR</div>
      <div class="tops">${D.TOPS.map((t, i) => `<button class="top ${a.top === i ? 'on' : ''}" data-act="top" data-i="${i}" aria-label="${esc(t)}">${A.avatar(Object.assign({}, a, { top: i }), 54)}<span>${esc(t)}</span></button>`).join('')}</div>
      <div class="lbl">YOUR CITY</div>
      <div class="seg"><button class="${S.profile.city === 'yeg' ? 'on' : ''}" data-act="city" data-c="yeg">Edmonton</button><button class="${S.profile.city === 'mtl' ? 'on' : ''}" data-act="city" data-c="mtl">Montreal</button></div>
      ${S.err ? `<p class="err">${esc(S.err)}</p>` : ''}
    </div>
    <button class="btn" data-act="go" ${S.busy ? 'disabled' : ''}>${S.mode === 'host' ? 'Create game' : 'Join game ' + esc(S.code)}</button>
    <button class="link" data-act="mode">Back</button>
  </section>`;
}

function hud(st) {
  const me = st.me || {};
  return `<header class="hud">
      <span class="rnd">ROUND ${st.round || 1}</span>
      <span class="tm" data-timer>${st.left ? fmt(st.left) : ''}</span>
      ${me.role ? `<button class="iconbtn" data-act="peek">${S.peek ? 'Hide file' : 'My file'}</button>` : ''}
      <button class="iconbtn" data-act="sound" aria-label="Sound settings">♪</button>
      <button class="iconbtn" data-act="rules" aria-label="How to play">?</button>
    </header>
    ${st.left ? '<div class="bar"><i data-bar></i></div>' : ''}
    ${S.peek && me.role ? myFile(me) : ''}
    ${me.role && !me.alive && st.phase !== 'over' ? '<div class="out-banner">You\'re out. Watch the drama, or go recruit another table.<button class="btn alt" data-act="leave" style="margin-top:10px">Leave room</button></div>' : ''}`;
}

function vRoom() {
  const st = S.room, me = st.me || {};
  const host = st.host === pid;
  const P = st.players;
  const aliveP = P.filter(p => p.alive);
  switch (st.phase) {
    case 'lobby': {
      const n = P.length, can = n >= 4 && n <= 8;
      return `<section style="display:flex;flex-direction:column;gap:14px">
        <div class="panel codebox">
          <span class="lbl">ROOM CODE</span>
          <div class="code">${esc(st.code)}</div>
          <img src="${qr(location.origin + '/?join=' + st.code)}" alt="QR code to join room ${esc(st.code)}">
          <p class="dim small">Scan to join, or open the game and enter the code.</p>
        </div>
        <div class="panel"><div class="lineup">${P.map(p => plCard(p, { tag: p.id === st.host ? '<span class="tag">HOST</span>' : p.bot ? '<span class="tag bot">BOT</span>' : '' })).join('')}</div>
        <p class="dim small center">${n}/8 players · need at least 4</p></div>
        ${host ? `<div class="row"><button class="iconbtn" data-act="addbot" ${n >= 8 ? 'disabled' : ''}>+ Add bot</button><button class="iconbtn" data-act="rmbot" ${P.some(p => p.bot) ? '' : 'disabled'}>− Remove bot</button></div><p class="dim small">Short on people? Bots vote, chat and take night actions. They can be the Repo too.</p>` : ''}
        ${host || !(P.find(p => p.id === st.host) || {}).connected ? `<button class="btn green" data-act="start" ${can ? '' : 'disabled'}>${can ? 'Start game' : 'Waiting for players'}</button>
          <label class="toggle"><input type="checkbox" data-act="narr" ${S.narrator ? 'checked' : ''}> Read events out loud from this phone</label>`
          : '<p class="center dim">Waiting for the host to start…</p>'}
        <div class="row"><button class="link" data-act="sound">Sound settings</button><button class="link" data-act="leave">Leave room</button></div>
      </section>`;
    }
    case 'countdown':
      return `<div class="count" data-count>${Math.ceil(st.left / 1000) || 5}</div>`;
    case 'roles': {
      const R = ROLE[me.role] || ROLE.borrower;
      const inner = !S.flipped
        ? `<p class="px">TAP TO REVEAL<br>YOUR ROLE</p><p class="dim small">Keep your screen to yourself.</p>`
        : `${R.art()}<div class="role-name ${R.cls}">${R.name}</div><p>${R.desc}</p>
           <div class="facts"><b>${me.role === 'repo' ? 'Cover industry' : 'Industry'}</b><span>${esc(industry(me.industry))}</span>
           <b>${me.role === 'repo' ? 'Cover rating' : 'Risk rating'}</b><span>3 of ${me.role === 'repo' ? '5' : '6 (6 = default)'}</span>
           ${me.partners && me.partners.length ? `<b>Partner Repo</b><span>${me.partners.map(pname).map(esc).join(', ')}</span>` : ''}</div>`;
      return `${hud(st)}
        <div class="panel card ${S.flipped ? '' : 'hidden'}" data-act="flip">${inner}</div>
        ${S.flipped ? (me.ready ? `<p class="center dim">Waiting for others… (${st.readyCount}/${P.filter(p => p.connected).length})</p>` : '<button class="btn" data-act="ack">Got it</button>') : ''}`;
    }
    case 'event': {
      const ev = st.event;
      const inds = Object.keys(ev.results);
      const hits = inds.map(i => `<span class="hit ${ev.results[i] > 0 ? 'up' : 'dn'}">${esc(industry(i))} ${ev.results[i] > 0 ? '▲ worse' : '▼ better'}</span>`).join('');
      let mine = '';
      if (me.role) {
        const repo = me.role === 'repo', d = me.lastDelta, now = repo ? me.cover : me.rating;
        if (!me.alive) mine = '';
        else if (!d) mine = repo ? 'Your cover industry wasn\'t hit. Stay calm.' : 'Your business wasn\'t affected.';
        else if (repo) mine = `Your cover (${esc(industry(me.industry))}) was hit. Your cover rating is now <b>${now}</b>. Act like it.`;
        else mine = `${esc(industry(me.industry))}: your risk went ${d > 0 ? 'up' : 'down'} to <b>${now}</b>${now >= 6 ? '. You\'ll default at sunrise unless the Banker funds you!' : now === 5 ? '. One more hit and you default.' : '.'}`;
      }
      return `${hud(st)}
        <div class="panel ev">
          <span class="badge ${ev.kind}">${ev.kind === 'bad' ? 'BAD NEWS' : ev.kind === 'good' ? 'GOOD NEWS' : 'CHAOS'}</span>
          <h1>${esc(ev.title)}</h1><p>${esc(ev.text)}</p>
          ${hits ? `<div class="hits">${hits}</div>` : ''}
          ${mine ? `<div class="mine">${mine}</div>` : ''}
        </div>
        <p class="center dim small">${ev.noNight ? 'No trucks tonight. Morning report next.' : 'Night falls next. Get ready.'}</p>`;
    }
    case 'night': {
      if (!me.alive) return `${hud(st)}<div class="panel center"><h2>NIGHT</h2><p class="dim">The trucks are moving…</p></div>`;
      if (me.picked) {
        let extra = '';
        if (me.role === 'repo' && me.partnerPicks && me.partnerPicks.length) extra = `<p class="small">Partner's pick: <b>${me.partnerPicks.map(x => x ? x.map(pname).map(esc).join(', ') : 'still choosing').join('; ')}</b></p>`;
        return `${hud(st)}<div class="panel center"><h2>LOCKED IN</h2><p>Waiting for the city to sleep… (${st.nightDone}/${st.aliveCount})</p>${extra}<p class="dim small">Keep a straight face.</p></div>`;
      }
      const need = me.need || 1;
      let title, sub, cls, opts;
      if (me.role === 'repo') {
        title = need > 1 ? 'DOUBLE SHIFT: TOW TWO' : 'WHO GETS TOWED?';
        sub = 'Their risk worsens by 1. You can\'t tow a fellow Repo.'; cls = '';
        opts = aliveP.filter(p => p.id !== pid && !(me.partners || []).includes(p.id)).map(p => ({ p, ok: true }));
        if (me.partnerPicks && me.partnerPicks.some(Boolean)) sub += ` Partner picked: ${me.partnerPicks.filter(Boolean).map(x => x.map(pname).map(esc).join(', ')).join('; ')}.`;
      } else if (me.role === 'banker') {
        title = need > 1 ? 'GRANT: FUND TWO' : 'WHO GETS FUNDED?';
        sub = 'Their risk improves by 1. You can fund yourself once per game.'; cls = 'fund';
        opts = aliveP.map(p => ({ p, ok: p.id !== pid || !me.selfSave }));
      } else {
        title = 'SECRET POLL: WHO LOOKS SHADY?';
        sub = 'Nobody sees your pick tonight. The results are revealed at the end of the game.'; cls = 'note';
        opts = aliveP.filter(p => p.id !== pid).map(p => ({ p, ok: true }));
      }
      const avail = opts.filter(o => o.ok).length, want = Math.min(need, avail);
      return `${hud(st)}
        <div class="panel"><h2>${title}</h2><p class="dim small">${sub}</p>
        <div class="picks">${opts.map(({ p, ok }) => `<button class="pick ${cls} ${S.sel.includes(p.id) ? 'on' : ''}" data-act="sel" data-id="${esc(p.id)}" data-max="${want}" ${ok ? '' : 'disabled'}>${A.avatar(p.avatar, 52)}<span class="nm">${p.id === pid ? 'You' : esc(p.name)}</span></button>`).join('')}</div></div>
        <button class="btn ${me.role === 'repo' ? 'red' : ''}" data-act="night" ${S.sel.length === want ? '' : 'disabled'}>${me.role === 'repo' ? 'Send the tow truck' : me.role === 'banker' ? 'Send the money truck' : 'Cast secret vote'}</button>`;
    }
    case 'morning': {
      const m = st.morning, find = id => P.find(p => p.id === id);
      const lanes = [];
      if (m.strike) lanes.push('<div class="panel center"><h2>CANADA POST STRIKE</h2><p class="dim">No trucks tonight.</p></div>');
      m.tows.forEach((id, i) => { const p = find(id); if (p) lanes.push(`<div class="lane tow" style="--d:${i}"><span class="cap">Collateral seized from ${esc(p.name)}</span>${A.tow(40)}<div class="who">${A.avatar(p.avatar, 52)}</div></div>`); });
      m.funds.forEach(id => { const p = find(id); if (p) lanes.push(`<div class="lane fund"><span class="cap">Cash dropped at ${esc(p.name)}'s</span>${A.money(40)}<i class="cash"></i><i class="cash"></i><i class="cash"></i><div class="who">${A.avatar(p.avatar, 52)}</div></div>`); });
      if (!lanes.length) lanes.push('<div class="panel center"><p class="dim">A quiet night. No cash went out.</p></div>');
      const defs = m.defaults.map(d => { const p = find(d.id); return p ? `<div class="panel def">${plCard(p, { size: 80 })}<div class="role-name">DEFAULTED</div><p>${esc(p.name)} was ${d.role === 'banker' ? '<b class="role-banker">the Banker</b>' : 'an honest borrower'}.</p></div>` : ''; }).join('');
      let mine = '';
      if (me.role && me.alive && me.nightDelta) mine = `<div class="mine">${me.role === 'repo' ? 'Your cover rating' : 'Your risk'} ${me.nightDelta > 0 ? 'went up' : 'went down'}: now <b>${me.role === 'repo' ? me.cover : me.rating}</b>.</div>`;
      return `${hud(st)}<h2>MORNING REPORT</h2>${lanes.join('')}${defs}${mine}`;
    }
    case 'discuss': {
      const tl = `<div class="panel"><h2>DISCUSS</h2><p>Argue it out. Who's the Repo? Who's staying suspiciously quiet?</p>
        <div class="lineup">${P.map(p => plCard(p, { size: 56 })).join('')}</div></div>`;
      const reacts = `<div class="reactbar">${REACTS.map(e => `<button class="rbtn" data-act="react" data-e="${e}" aria-label="React ${e}">${e}</button>`).join('')}</div>`;
      const btn = me.alive ? (me.ready ? `<p class="center dim">Ready. ${st.readyCount}/${st.aliveCount} want to vote.</p>` : `<button class="btn" data-act="ready">Ready to vote (${st.readyCount}/${st.aliveCount})</button>`) : '';
      return `${hud(st)}${tl}${reacts}${btn}`;
    }
    case 'vote': {
      if (!me.alive) return `${hud(st)}<div class="panel center"><h2>VOTING</h2><p class="dim">${st.voteCount}/${st.aliveCount} votes in.</p></div>`;
      if (me.voted) return `${hud(st)}<div class="panel center"><h2>VOTE LOCKED</h2><p>You voted: <b>${me.voted === 'skip' ? 'Skip' : esc(pname(me.voted))}</b></p><p class="dim">${st.voteCount}/${st.aliveCount} votes in.</p></div>`;
      return `${hud(st)}<div class="panel"><h2>CALL A LOAN</h2><p class="dim small">Tap who you think is the Repo. Most votes is out. A tie means nobody's out.</p>
        <div class="picks">${aliveP.filter(p => p.id !== pid).map(p => `<button class="pick" data-act="vote" data-id="${esc(p.id)}">${A.avatar(p.avatar, 52)}<span class="nm">${esc(p.name)}</span></button>`).join('')}</div>
        <button class="btn alt skip" data-act="vote" data-id="skip">Skip vote</button>
        <p class="dim small">Skipping keeps everyone in, but the Repo still tows tonight.</p></div>`;
    }
    case 'reveal': {
      const r = st.result;
      const tally = Object.entries(r.tally).map(([k, v]) => `<span class="hit">${k === 'skip' ? 'Skip' : esc(pname(k))}: ${v}</span>`).join('');
      let body;
      if (r.reason === 'out') {
        const p = P.find(x => x.id === r.out);
        body = `${plCard(p, { size: 90 })}<div class="role-name ${r.role === 'repo' ? 'role-repo' : 'role-borrower'}">${r.role === 'repo' ? 'THE REPO!' : 'HONEST'}</div>
          <p>${esc(p.name)}'s loan was called. They were ${r.role === 'repo' ? 'the Repo!' : r.role === 'banker' ? 'the <b class="role-banker">Banker</b>.' : 'an honest borrower.'}</p>`;
      } else body = `<h2>${r.reason === 'tie' ? 'TIE VOTE' : r.reason === 'skip' ? 'VOTE SKIPPED' : 'NO VOTES'}</h2><p>Nobody is out. The Repo keeps towing.</p>`;
      return `${hud(st)}<div class="panel center win">${body}${tally ? `<div class="tally">${tally}</div>` : ''}</div>`;
    }
    case 'over': {
      const bank = st.winner === 'bank';
      const order = { repo: 0, banker: 1, borrower: 2 };
      const rows = P.slice().sort((a, b) => order[a.role] - order[b.role]).map(p => `<div class="res">${A.avatar(p.avatar, 48)}
          <div><b>${esc(p.name)}</b>${st.trophy.includes(p.id) ? ' <span class="trophy">★ BANKER OF THE YEAR</span>' : ''}<br><span class="small ${ROLE[p.role].cls}">${ROLE[p.role].name}</span> <span class="small dim">· ${esc(industry(p.industry))}</span></div>
          <span class="rt">${p.role === 'repo' ? '—' : p.alive ? 'Risk ' + p.rating : p.outReason === 'default' ? 'Default' : 'Out'}</span></div>`).join('');
      const winners = st.trophy.map(pname).map(esc).join(' & ');
      return `<div class="panel win">${bank ? A.money(60) : A.tow(60)}
          <h1 class="${bank ? 'role-banker' : 'role-repo'}">${bank ? 'THE BANK WINS' : 'THE REPO WINS'}</h1>
          <p>${bank ? 'Every Repo got caught.' : 'The Repo made it to the end.'}</p>
          ${winners ? `<p class="trophy">★ Banker of the Year: ${winners}</p>` : ''}</div>
        <div class="results">${rows}</div>
        ${pollHTML(st)}
        ${host ? '<button class="btn green" data-act="again">Play again</button>' : '<p class="center dim">Waiting for the host to start another round…</p>'}
        <button class="link" data-act="leave">Leave room</button>`;
    }
  }
  return '';
}

function pollHTML(st) {
  if (!st.polls || !st.polls.length) return '';
  const rows = st.polls.map(pl => {
    const max = Math.max(...Object.values(pl.counts));
    const top = Object.keys(pl.counts).filter(id => pl.counts[id] === max);
    const ps = top.map(id => st.players.find(p => p.id === id)).filter(Boolean);
    const hit = ps.some(p => p.role === 'repo');
    return `<div class="res"><span class="rt">R${pl.round}</span><div><b>${ps.map(p => esc(p.name)).join(' & ')}</b> <span class="small dim">· ${max} vote${max > 1 ? 's' : ''}</span></div>
      <span class="small ${hit ? 'role-repo' : 'dim'}">${hit ? 'Was the Repo!' : 'Honest'}</span></div>`;
  }).join('');
  return `<div class="panel"><h2>SECRET POLL</h2><p class="dim small">Who the borrowers thought looked shady each night.</p><div class="results">${rows}</div></div>`;
}
function rules() {
  return `<div class="panel">
    <div class="row"><h2>HOW TO PLAY</h2><button class="iconbtn" data-act="close" style="flex:none">Close</button></div>
    <p>4 to 8 players. Everyone is a borrower at the same bank, and a secret Repo is hiding among you.</p>
    <h3>ROLES</h3>
    <ul><li><b class="role-banker">Banker</b> (1): each night, funds one person. Their risk improves by 1. Can fund themselves once per game.</li>
    <li><b class="role-repo">Repo</b> (1 Repo for 4–5 players, 2 for 6–8): each night, tows one honest player. Their risk worsens by 1. The Repo has no real rating and can't default, so they fake one.</li>
    <li><b class="role-borrower">Borrowers</b>: honest players. Tell the truth and find the Repo.</li></ul>
    <h3>RISK RATING</h3>
    <ul><li>Everyone starts at 3. 1 is rock solid, 5 is on thin ice.</li><li>Hit 6 and you default. You're out.</li><li>Only you can see your own rating. Tap "My file" any time.</li></ul>
    <h3>EACH ROUND</h3>
    <ul><li><b>Event:</b> news hits certain industries. Some get better, some get worse.</li>
    <li><b>Night:</b> the Repo tows, the Banker funds. Everyone else votes in a secret poll on who looks shady, so every phone is busy. The poll results come out at the end.</li>
    <li><b>Morning:</b> everyone sees who got towed and who got cash, but not who sent the trucks.</li>
    <li><b>Discuss:</b> argue it out. Quiet people look suspicious.</li>
    <li><b>Vote:</b> call someone's loan or skip. Most votes is out and their role is shown. A tie means nobody's out.</li></ul>
    <h3>WINNING</h3>
    <ul><li>The bank wins when every Repo is voted out.</li><li>The Repo wins when the Repos equal the honest players left (with one Repo, that's the final two).</li>
    <li>★ Banker of the Year: the honest survivor with the best risk rating. Ties share it.</li></ul>
    <h3>CHAT AND BOTS</h3>
    <ul><li>Type in the chat during discussion and voting, or tap a reaction: 👀 🤨 🤥 😂.</li><li>The host can add bots in the lobby. Bots vote, chat and act at night, and one might be the Repo.</li></ul>
    <h3>OPTIONAL HOUSE RULES</h3>
    <ul><li>Vote out an honest player? Take a sip. Caught as the Repo? Finish your sip.</li><li>Sips, not shots, and any drink counts: pop and water too.</li></ul>
  </div>`;
}

// ---------- render loop ----------
let lastHTML = '';
function render() {
  setCity();
  let h;
  if (S.view === 'home') h = vHome();
  else if (S.view === 'mode') h = vMode();
  else if (S.view === 'join') h = vJoin();
  else if (S.view === 'avatar') h = vAvatar();
  else h = S.room ? vRoom() : vHome();
  if (h !== lastHTML) { $('#app').innerHTML = h; lastHTML = h; }
  updateChat();
  tick();
}
let lastCount = 0;
function tick() {
  if (!S.room || S.view !== 'room') return;
  const left = Math.max(0, S.deadline - Date.now());
  const t = $('[data-timer]'); if (t) t.textContent = S.room.left ? fmt(left) : '';
  const b = $('[data-bar]'); if (b && S.room.left) b.style.width = (100 * left / Math.max(1, S.room.total || S.room.left)).toFixed(1) + '%';
  const c = $('[data-count]');
  if (c) { const n = Math.max(1, Math.ceil(left / 1000)); if (String(n) !== c.textContent) { c.textContent = n; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; if (n !== lastCount) SFX.count(); lastCount = n; } }
}
setInterval(tick, 250);

// ---------- input ----------
function startFlow(mode) { S.mode = mode; S.err = ''; S.view = mode === 'host' ? 'avatar' : 'join'; render(); }
function saveProfile() { store.set('profile', S.profile); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, st = S.room;
  if (act !== 'narr') SFX.tap();
  switch (act) {
    case 'play': S.view = 'mode'; break;
    case 'home': S.view = 'home'; break;
    case 'mode': S.view = 'mode'; S.err = ''; break;
    case 'host': startFlow('host'); return;
    case 'joinv': startFlow('join'); return;
    case 'rules': $('#modal').innerHTML = rules(); $('#modal').hidden = false; return;
    case 'about': $('#modal').innerHTML = about(); $('#modal').hidden = false; return;
    case 'sound': audio(); $('#modal').innerHTML = soundPanel(); $('#modal').hidden = false; return;
    case 'sndtoggle': SND[el.dataset.k] = !SND[el.dataset.k]; saveSound(); $('#modal').innerHTML = soundPanel(); if (SND.sfx) SFX.tap(); return;
    case 'vol': { const k = el.dataset.k; SND[k] = +el.dataset.v; SND[k === 'musicVol' ? 'music' : 'sfx'] = true; saveSound(); $('#modal').innerHTML = soundPanel(); if (k === 'sfxVol') SFX.tap(); return; }
    case 'close': $('#modal').hidden = true; return;
    case 'checkcode': {
      const v = ($('#code').value || '').replace(/\D/g, '');
      S.code = v;
      if (v.length !== 4) { S.err = 'Codes are 4 digits.'; break; }
      socket.emit('check', { code: v }, res => { if (res.ok) { S.err = ''; S.view = 'avatar'; } else S.err = res.msg; render(); });
      return;
    }
    case 'sw': S.profile.avatar[el.dataset.k] = +el.dataset.i; saveProfile(); break;
    case 'top': S.profile.avatar.top = +el.dataset.i; saveProfile(); break;
    case 'city': S.profile.city = el.dataset.c; saveProfile(); break;
    case 'random': {
      const r = n => Math.floor(Math.random() * n);
      S.profile.avatar = { face: r(D.FACE.length), body: r(D.CLOTH.length), bottom: r(D.CLOTH.length), top: r(D.TOPS.length) }; saveProfile(); break;
    }
    case 'go': {
      const name = ($('#name').value || '').trim();
      if (!name) { S.err = 'Pick a name first.'; break; }
      S.profile.name = name; saveProfile(); S.busy = true; S.err = '';
      const done = res => { S.busy = false; if (!res || !res.ok) { S.err = (res && res.msg) || 'Couldn\'t connect. Try again.'; render(); } };
      if (S.mode === 'host') socket.emit('create', { profile: S.profile }, done);
      else socket.emit('join', { code: S.code, profile: S.profile }, done);
      history.replaceState(null, '', location.pathname);
      break;
    }
    case 'leave': socket.emit('leave'); S.room = null; S.view = 'home'; break;
    case 'start': socket.emit('start'); return;
    case 'narr': S.narrator = el.checked; store.set('narrator', S.narrator); if (S.narrator) { S.narrator = true; narrate('Narrator on.'); } return;
    case 'flip': if (!S.flipped) { S.flipped = true; SFX.go(); } break;
    case 'ack': socket.emit('ack'); return;
    case 'peek': S.peek = !S.peek; break;
    case 'sel': {
      const id = el.dataset.id, max = +el.dataset.max;
      if (S.sel.includes(id)) S.sel = S.sel.filter(x => x !== id);
      else { S.sel.push(id); while (S.sel.length > max) S.sel.shift(); }
      break;
    }
    case 'night': socket.emit('night', { targets: S.sel }); return;
    case 'ready': socket.emit('ready'); return;
    case 'vote': socket.emit('vote', { target: el.dataset.id }); return;
    case 'react': sendReact(el.dataset.e); return;
    case 'addbot': socket.emit('addbot'); return;
    case 'rmbot': socket.emit('rmbot'); return;
    case 'chattoggle': chatOpen = !chatOpen; break;
    case 'again': socket.emit('again'); return;
  }
  render();
});
document.addEventListener('input', e => {
  if (e.target.id === 'name') S.profile.name = e.target.value;
  if (e.target.id === 'code') { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); S.code = e.target.value; }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'code') { const b = $('[data-act="checkcode"]'); if (b) b.click(); }
  if (e.key === 'Escape') $('#modal').hidden = true;
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').hidden = true; });

// deep link from the lobby QR: /?join=1234
const jq = new URLSearchParams(location.search).get('join');
if (jq && /^\d{4}$/.test(jq)) {
  S.mode = 'join'; S.code = jq; S.view = 'join';
  socket.emit('check', { code: jq }, res => { if (S.view === 'join') { if (res.ok) S.view = 'avatar'; else S.err = res.msg; render(); } });
}
render();
}
