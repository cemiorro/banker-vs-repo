// Banker vs Repo — game server
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const D = require('./public/data.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;

const SPEED = +process.env.SPEED || 1; // testing only: SPEED=20 runs timers 20x faster
const T = { countdown: 5000, roles: 15000, event: 11000, night: 30000, morning: 9000, vote: 45000, reveal: 7000 };
for (const k in T) T[k] = Math.round(T[k] / SPEED);
const MIN = 4, MAX = 8;

const rooms = new Map();   // code -> room
const pidRoom = new Map(); // player id -> code

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => { res.set('Access-Control-Allow-Origin', '*'); res.json({ ok: true }); });
app.get('/config.js', (req, res) => {
  res.type('application/javascript').send(
    'window.SHARE_URL=' + JSON.stringify(process.env.SHARE_URL || '') + ';' +
    'window.LINKEDIN_URL=' + JSON.stringify(process.env.LINKEDIN_URL || '') + ';');
});
app.get('/qr.svg', async (req, res) => {
  const d = String(req.query.d || '').slice(0, 300);
  try {
    const svg = await QRCode.toString(d, { type: 'svg', margin: 1, color: { dark: '#0b0a1f', light: '#ffffff' } });
    res.type('image/svg+xml').set('Cache-Control', 'public, max-age=3600').send(svg);
  } catch (e) { res.status(400).end(); }
});

// ---------- helpers ----------
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const alive = r => [...r.players.values()].filter(p => p.alive);
const reposAlive = r => alive(r).filter(p => p.role === 'repo');
const honestAlive = r => alive(r).filter(p => p.role !== 'repo');

function cleanProfile(p) {
  p = p || {}; const a = p.avatar || {};
  const int = (v, max) => { v = Math.floor(+v); return v >= 0 && v < max ? v : 0; };
  const name = String(p.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Player';
  return {
    name,
    avatar: { face: int(a.face, D.FACE.length), body: int(a.body, D.CLOTH.length), bottom: int(a.bottom, D.CLOTH.length), top: int(a.top, D.TOPS.length) },
    city: p.city === 'mtl' ? 'mtl' : 'yeg'
  };
}

function newRoom(hostPid) {
  let code;
  do { code = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); } while (rooms.has(code));
  const r = { code, host: hostPid, players: new Map(), phase: 'lobby', round: 0, deadline: 0, timer: null,
    used: [], event: null, night: null, morning: null, votes: {}, ready: new Set(), result: null, winner: null, trophy: [], touched: Date.now() };
  rooms.set(code, r);
  return r;
}

function addPlayer(r, pid, prof, sid) {
  const names = [...r.players.values()].map(p => p.name);
  let name = prof.name, n = 2;
  while (names.includes(name)) name = prof.name.slice(0, 11) + ' ' + n++;
  r.players.set(pid, { id: pid, name, avatar: prof.avatar, city: prof.city, sid, connected: true, joined: Date.now(),
    alive: true, role: null, industry: null, rating: 3, cover: 3, selfSave: false, outReason: null, lastDelta: 0, nightDelta: 0 });
  pidRoom.set(pid, r.code);
}

function removePlayer(r, pid) {
  r.players.delete(pid);
  if (pidRoom.get(pid) === r.code) pidRoom.delete(pid);
  if (!r.players.size) { clearTimeout(r.timer); rooms.delete(r.code); return; }
  if (r.host === pid) passHost(r);
}

function passHost(r) {
  const next = [...r.players.values()].sort((a, b) => a.joined - b.joined).find(p => p.connected && !p.bot && p.id !== r.host);
  if (next) r.host = next.id;
}

function setPhase(r, phase, ms, next) {
  clearTimeout(r.timer);
  r.phase = phase;
  r.deadline = ms ? Date.now() + ms : 0;
  r.total = ms || 0;
  if (ms && next) r.timer = setTimeout(() => next(r), ms);
  broadcast(r);
  botsAct(r);
}

// ---------- chat ----------
function pushChat(r, p, text) {
  r.chatN = (r.chatN || 0) + 1;
  r.chat = (r.chat || []).concat({ n: r.chatN, id: p.id, name: p.name, text, bot: !!p.bot }).slice(-40);
}
function emitReact(r, id, e) {
  for (const q of r.players.values()) if (q.connected && q.sid) io.to(q.sid).emit('react', { id, e });
}

// ---------- bots ----------
const BOT_NAMES = ['Dani Daycare', 'Loonie Larry', 'Toonie Tina', 'Audit Annie', 'Margin Mo', 'Ledger Lou', 'Prime Pat', 'Collateral Carl', 'Equity Eve', 'Covenant Cam', 'Interest Ivy'];
const BOT_LINES = [
  // claims about themselves ({rating} is real for honest bots, the cover story for a Repo bot)
  'My risk rating is {rating}. Totally fine.',
  'I\'m sitting at a {rating}. Could be worse. Could be a 6.',
  'Rating {rating} and holding. My accountant is very proud.',
  'My {ind} business is doing great, thanks for asking.',
  'Look, {ind} is a tough industry. I\'m surviving.',
  'I\'m honest, I swear on my RRSP.',
  'I have nothing to hide. My books are cleaner than a fresh audit.',
  'Trust me, I\'m the Banker. (Okay, maybe I\'m not.)',
  'If I were the Repo, would I really be this charming?',
  'I\'ve never even seen a repo truck. What does one look like?',
  'Honestly, I\'m just here for the free snacks.',
  // accusations
  '{name} has been really quiet...',
  'I don\'t trust {name}. Too calm for a rate hike.',
  '{name}, what\'s your rating? Exact number, please.',
  'Hmm. {name} is acting shady.',
  'I\'m voting {name}. Nothing personal, it\'s just credit.',
  'If I default, it was {name}. Write that down.',
  '{name} smiled when the event came up. Suspicious.',
  '{name} keeps changing the subject. Classic Repo move.',
  'Has anyone actually seen {name}\'s financials?',
  '{name}, you look like someone who drives a repo truck.',
  'My gut says {name}. My gut is rarely wrong. Except about crypto.',
  // strategy talk
  'Whose collateral got seized? That\'s our clue.',
  'Let\'s not skip. The Repo loves a skip.',
  'Banker, if you\'re out there, I could use some cash.',
  'Something smells like a repo truck.',
  'Whoever is sending that repo truck, I\'m onto you.',
  'Follow the money, people. Follow the money.',
  'Quick, everyone say your rating at the same time. Go.',
  'The Repo is in this chat right now. Statistically.',
  'This is worse than a covenant breach on a Friday.',
  'I\'ve seen cleaner balance sheets at a lemonade stand.',
  'Credit committee is now in session. Who\'s lying?',
  // more banter
  'My rating is {rating}, and I have the spreadsheet to prove it.',
  'I\'d show you my file, but it\'s… laminated. Very official.',
  'I pay my invoices in 30 days. Net 30. Like a hero.',
  'My {ind} business survived 2008. It can survive this chat.',
  'I\'m a {rating}. Not a 6. Never a 6.',
  'Honestly my biggest risk is this conversation.',
  'Can we get a second opinion? Maybe from compliance?',
  'I\'m not sweating. It\'s just warm in here. From the money.',
  'I bank with integrity. And snacks.',
  '{name} reminds me of a guy who once financed a boat with a credit card.',
  '{name}, blink twice if you own a repo truck.',
  '{name} said "trust me" earlier. Nobody honest says "trust me."',
  'I\'ve got my eye on {name}. Both eyes, actually.',
  '{name} is giving strong "missed a payment" energy.',
  'Not saying it\'s {name}, but it\'s probably {name}.',
  '{name}, your debt service coverage is showing.',
  'Show of hands: who thinks {name} looks nervous?',
  '{name} keeps saying "we." Who\'s "we," {name}?',
  'I would never repossess anyone. I can barely parallel park.',
  'Does anyone else hear a truck beeping in reverse?',
  'Interest rates are high and so is my suspicion.',
  'This room has more red flags than a bad loan file.',
  'We need to call a loan, not call it a night.',
  'Remember: the Repo profits when we panic. Stay calm. Mostly.',
  'Whoever the Banker is: I accept e-transfers.',
  'I\'m one bad quarter away from selling candles online.',
  'If this goes badly, I\'m moving to Saskatchewan.',
  'I came here to network, not to lose my collateral.',
  'Okay, real talk: who\'s been reading the fine print?',
  'Amortize this: I\'m innocent.',
  'This is exactly why I read the covenants.',
  'My business plan is solid. It has three bullet points.',
  'I\'m suspicious of anyone with a perfect rating. Nobody\'s perfect.',
  'Let the record show I was nice to everyone. Mostly.',
  'Someone here definitely has a repo truck parked outside.'
];
// lines that react to what just happened this round
function contextLines(r, b) {
  const out = [];
  const name = id => (r.players.get(id) || {}).name;
  if (r.morning) {
    for (const id of r.morning.tows) if (id !== b.id && name(id)) out.push(`${name(id)} lost some collateral. Who wanted them gone?`, `Poor ${name(id)}. That repo truck didn't come out of nowhere.`);
    for (const id of r.morning.funds) if (name(id)) out.push(id === b.id ? 'Thank you, mystery Banker. Very generous.' : `${name(id)} got cash last night. Must be nice.`);
    for (const d of r.morning.defaults) if (name(d.id)) out.push(`RIP ${name(d.id)}'s business. Gone too soon.`);
    if (r.morning.strike) out.push('A quiet night thanks to Canada Post. Now we talk.');
  }
  if (r.event) {
    const hit = r.event.results && r.event.results[b.industry];
    if (hit > 0) out.push(`"${r.event.title}" hit my industry hard. Ugh.`, 'That news hurt me. Not gonna lie.');
    else if (hit < 0) out.push(`"${r.event.title}" was great news for me, honestly.`, 'I\'ll take that good news, thank you.');
    else out.push(`"${r.event.title}" didn't touch me. Lucky.`);
  }
  return out;
}
function addBot(r) {
  const used = [...r.players.values()].map(p => p.name);
  const free = BOT_NAMES.filter(n => !used.includes(n));
  const name = free.length ? rnd(free) : 'Bot ' + (r.players.size + 1); // random pick each time
  const ri = n => Math.floor(Math.random() * n);
  const id = 'bot_' + Math.random().toString(36).slice(2, 8);
  r.players.set(id, { id, name, bot: true, avatar: { face: ri(D.FACE.length), body: ri(D.CLOTH.length), bottom: ri(D.CLOTH.length), top: ri(D.TOPS.length) },
    city: 'yeg', sid: null, connected: true, joined: Date.now(), alive: true, role: null, industry: null, rating: 3, cover: 3, selfSave: false, outReason: null, lastDelta: 0, nightDelta: 0 });
}
function botLine(r, b) {
  const others = alive(r).filter(q => q.id !== b.id && !(b.role === 'repo' && q.role === 'repo'));
  const t = others.length ? rnd(others).name : 'someone';
  b.said = b.said || new Set();
  const ctx = contextLines(r, b).filter(l => !b.said.has(l));
  let pool = BOT_LINES.filter(l => !b.said.has(l));
  if (!pool.length) { b.said.clear(); pool = BOT_LINES; }
  const line = ctx.length && Math.random() < 0.45 ? rnd(ctx) : rnd(pool);
  b.said.add(line);
  return line.split('{name}').join(t)
    .replace('{rating}', b.role === 'repo' ? b.cover : b.rating)
    .replace('{ind}', (D.INDUSTRIES[b.industry] || 'business').replace(/ \(.*\)/, '').toLowerCase());
}
function botsAct(r) {
  const bots = [...r.players.values()].filter(p => p.bot);
  if (!bots.length) return;
  const token = r.phase + ':' + r.round;
  const later = (ms, fn) => setTimeout(() => { if (rooms.has(r.code) && r.phase + ':' + r.round === token) fn(); }, ms / SPEED);
  for (const b of bots) {
    if (r.phase === 'roles') later(800 + Math.random() * 1500, () => { r.ready.add(b.id); checkAll(r) || broadcast(r); });
    if (!b.alive) continue;
    if (r.phase === 'night') later(1500 + Math.random() * 4000, () => {
      if (!b.alive || r.night.picks[b.id]) return;
      const need = r.night.need[b.id];
      let opts = alive(r).filter(q => b.role === 'repo' ? q.role !== 'repo' : b.role === 'banker' ? (q.id !== b.id || !b.selfSave) : q.id !== b.id);
      let picks = shuffle(opts).slice(0, Math.min(need, opts.length)).map(q => q.id);
      if (b.role === 'banker' && !b.selfSave && b.rating >= 5) picks = [b.id].concat(picks.filter(id => id !== b.id)).slice(0, Math.min(need, opts.length));
      nightSubmit(r, b, picks);
    });
    if (r.phase === 'discuss') {
      const n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) later(3000 + Math.random() * r.total * SPEED * 0.6, () => { if (b.alive) { pushChat(r, b, botLine(r, b)); broadcast(r); } });
      if (Math.random() < 0.5) later(2000 + Math.random() * 20000, () => emitReact(r, b.id, rnd(['👀', '🤨', '🤥', '😂'])));
      later(r.total * SPEED * (0.35 + Math.random() * 0.3), () => { if (b.alive) { r.ready.add(b.id); checkAll(r) || broadcast(r); } });
    }
    if (r.phase === 'vote') later(3000 + Math.random() * 7000, () => {
      if (!b.alive || r.votes[b.id]) return;
      const opts = alive(r).filter(q => q.id !== b.id && !(b.role === 'repo' && q.role === 'repo'));
      let t = 'skip';
      if (opts.length && (b.role === 'repo' || Math.random() > 0.15)) {
        // honest bots lean toward whoever the humans named most in chat this round
        const counts = {};
        if (b.role !== 'repo') for (const m of (r.chat || []).slice(-25)) if (!m.bot) for (const q of opts) if (m.text.toLowerCase().includes(q.name.toLowerCase())) counts[q.id] = (counts[q.id] || 0) + 1;
        const top = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0];
        t = top && Math.random() < 0.6 ? top : rnd(opts).id;
      }
      r.votes[b.id] = t;
      checkAll(r) || broadcast(r);
    });
  }
}

// ---------- game flow ----------
function startGame(r) {
  for (const p of r.players.values()) { Object.assign(p, { alive: true, role: null, industry: null, rating: 3, cover: 3, selfSave: false, outReason: null, lastDelta: 0, nightDelta: 0 }); if (p.said) p.said.clear(); }
  Object.assign(r, { round: 0, used: [], event: null, night: null, morning: null, votes: {}, result: null, winner: null, trophy: [], ready: new Set(), chat: [], polls: [] });
  setPhase(r, 'countdown', T.countdown, dealRoles);
}

function dealRoles(r) {
  const ps = shuffle([...r.players.values()]);
  const nRepo = ps.length >= 6 ? 2 : 1;
  const inds = shuffle(Object.keys(D.INDUSTRIES));
  ps.forEach((p, i) => { p.industry = inds[i]; p.role = i < nRepo ? 'repo' : i === nRepo ? 'banker' : 'borrower'; });
  r.ready = new Set();
  setPhase(r, 'roles', T.roles, startRound);
}

function inPlay(r) { return [...new Set(alive(r).map(p => p.industry))]; }

function pickEvent(r) {
  const ip = inPlay(r);
  const ok = e => e.kind === 'chaos' || e.inds.some(i => ip.includes(i));
  let c = D.EVENTS.filter(e => !r.used.includes(e.id) && ok(e));
  if (!c.length) { r.used = []; c = D.EVENTS.filter(ok); }
  const chaos = c.filter(e => e.kind === 'chaos'), normal = c.filter(e => e.kind !== 'chaos');
  const pool = (Math.random() < 0.2 && chaos.length) || !normal.length ? chaos : normal;
  const ev = rnd(pool);
  r.used.push(ev.id);
  return ev;
}

function applyEvent(r, ev) {
  const ip = inPlay(r);
  const results = {};
  if (ev.tariff) Object.keys(D.INDUSTRIES).forEach(i => { results[i] = Math.random() < 0.5 ? 1 : -1; });
  else if (ev.roulette) { const [boom, crash] = shuffle(ip); results[boom] = -1; if (crash) results[crash] = 1; }
  else ev.inds.forEach(i => { results[i] = ev.delta; });
  for (const p of alive(r)) {
    const d = results[p.industry] || 0;
    p.lastDelta = d;
    if (p.role === 'repo') p.cover = clamp(p.cover + d, 1, 5);
    else p.rating = clamp(p.rating + d, 1, 6);
  }
  r.event = { id: ev.id, kind: ev.kind, title: ev.title, text: ev.text, results, noNight: !!ev.noNight, repoX: ev.repoX || 1, bankX: ev.bankX || 1 };
}

function startRound(r) {
  if (r.phase === 'over') return;
  r.round++;
  Object.assign(r, { night: null, morning: null, result: null, votes: {}, ready: new Set() });
  for (const p of r.players.values()) { p.lastDelta = 0; p.nightDelta = 0; }
  const ev = pickEvent(r);
  applyEvent(r, ev);
  setPhase(r, 'event', T.event, ev.noNight ? rr => morning(rr, [], []) : startNight);
}

function startNight(r) {
  r.night = { picks: {}, need: {} };
  for (const p of alive(r)) r.night.need[p.id] = p.role === 'repo' ? r.event.repoX : p.role === 'banker' ? r.event.bankX : 1;
  setPhase(r, 'night', T.night, resolveNight);
}

function nightSubmit(r, p, targets) {
  if (r.phase !== 'night' || !p.alive || r.night.picks[p.id] || !Array.isArray(targets)) return;
  const need = r.night.need[p.id];
  targets = [...new Set(targets.map(String))];
  const valid = t => {
    const q = r.players.get(t);
    if (!q || !q.alive) return false;
    if (p.role === 'repo') return q.role !== 'repo';
    if (p.role === 'banker') return t !== p.id || !p.selfSave;
    return t !== p.id;
  };
  // allow fewer picks if there aren't enough valid targets
  const options = alive(r).filter(q => valid(q.id)).length;
  if (targets.length !== Math.min(need, options) || !targets.every(valid)) return;
  r.night.picks[p.id] = targets;
  if (!checkAll(r)) broadcast(r);
}

function resolveNight(r) {
  if (r.phase !== 'night') return;
  // secret poll: borrowers' "who looks shady" picks, revealed at the end
  const counts = {};
  for (const p of alive(r)) if (p.role === 'borrower' && r.night.picks[p.id]) for (const t of r.night.picks[p.id]) counts[t] = (counts[t] || 0) + 1;
  if (Object.keys(counts).length) r.polls.push({ round: r.round, counts });
  const tows = [], funds = [];
  for (const p of alive(r)) {
    let t = r.night.picks[p.id];
    if (p.role === 'repo') {
      if (!t) { // auto-tow if the Repo didn't choose in time
        const opts = shuffle(alive(r).filter(q => q.role !== 'repo'));
        t = opts.slice(0, r.night.need[p.id]).map(q => q.id);
      }
      tows.push(...t);
    } else if (p.role === 'banker' && t) {
      funds.push(...t);
      if (t.includes(p.id)) p.selfSave = true;
    }
  }
  morning(r, tows, funds);
}

function morning(r, tows, funds) {
  const delta = {};
  tows.forEach(id => { delta[id] = (delta[id] || 0) + 1; });
  funds.forEach(id => { delta[id] = (delta[id] || 0) - 1; });
  const defaults = [];
  for (const p of alive(r)) {
    const d = delta[p.id] || 0;
    if (p.role === 'repo') { const b = p.cover; p.cover = clamp(p.cover + Math.min(0, d), 1, 5); p.nightDelta = p.cover - b; }
    else {
      const b = p.rating; p.rating = clamp(p.rating + d, 1, 6); p.nightDelta = p.rating - b;
      if (p.rating >= 6) { p.alive = false; p.outReason = 'default'; defaults.push({ id: p.id, role: p.role }); }
    }
  }
  r.morning = { tows, funds, defaults, strike: !!r.event.noNight };
  setPhase(r, 'morning', T.morning, afterMorning);
}

function afterMorning(r) {
  if (checkWin(r)) return;
  r.ready = new Set();
  const n = alive(r).length;
  setPhase(r, 'discuss', Math.round((120 + 30 * Math.max(0, n - 4)) * 1000 / SPEED), startVote);
}

function startVote(r) { r.votes = {}; setPhase(r, 'vote', T.vote, resolveVote); }

function resolveVote(r) {
  if (r.phase !== 'vote') return;
  const tally = {};
  for (const v of Object.values(r.votes)) tally[v] = (tally[v] || 0) + 1;
  const max = Math.max(0, ...Object.values(tally));
  const leaders = Object.keys(tally).filter(k => tally[k] === max);
  let out = null, reason;
  if (!max) reason = 'novotes';
  else if (leaders.length > 1) reason = 'tie';
  else if (leaders[0] === 'skip') reason = 'skip';
  else { out = r.players.get(leaders[0]); out.alive = false; out.outReason = 'vote'; reason = 'out'; }
  r.result = { reason, out: out ? out.id : null, role: out ? out.role : null, tally };
  setPhase(r, 'reveal', T.reveal, rr => { if (!checkWin(rr)) startRound(rr); });
}

function checkWin(r) {
  const R = reposAlive(r).length, H = honestAlive(r).length;
  const w = R === 0 ? 'bank' : R >= H ? 'repo' : null;
  if (!w) return false;
  r.winner = w;
  const hs = honestAlive(r);
  const best = Math.min(...hs.map(p => p.rating));
  r.trophy = hs.filter(p => p.rating === best).map(p => p.id);
  setPhase(r, 'over', 0);
  return true;
}

// advance early once everyone who's connected has acted
function checkAll(r) {
  const c = p => p.connected;
  if (r.phase === 'roles' && [...r.players.values()].every(p => !c(p) || r.ready.has(p.id))) { startRound(r); return true; }
  if (r.phase === 'night' && alive(r).every(p => !c(p) || r.night.picks[p.id])) { resolveNight(r); return true; }
  if (r.phase === 'discuss' && alive(r).every(p => !c(p) || r.ready.has(p.id))) { startVote(r); return true; }
  if (r.phase === 'vote' && alive(r).every(p => !c(p) || r.votes[p.id])) { resolveVote(r); return true; }
  return false;
}

function toLobby(r) {
  clearTimeout(r.timer);
  for (const p of [...r.players.values()]) if (!p.connected) removePlayer(r, p.id);
  if (!rooms.has(r.code)) return;
  for (const p of r.players.values()) Object.assign(p, { alive: true, role: null, industry: null, rating: 3, cover: 3, outReason: null });
  Object.assign(r, { phase: 'lobby', round: 0, deadline: 0, event: null, night: null, morning: null, result: null, winner: null, trophy: [], votes: {}, ready: new Set() });
  broadcast(r);
}

// ---------- what each phone is allowed to see ----------
function viewFor(r, pid) {
  const me = r.players.get(pid);
  const over = r.phase === 'over';
  const players = [...r.players.values()].sort((a, b) => a.joined - b.joined).map(p => ({
    id: p.id, name: p.name, avatar: p.avatar, alive: p.alive, connected: p.connected, outReason: p.outReason, bot: !!p.bot,
    role: over || !p.alive ? p.role : null,
    industry: over ? p.industry : null,
    rating: over && p.role !== 'repo' ? p.rating : null
  }));
  const v = { code: r.code, host: r.host, you: pid, phase: r.phase, left: r.deadline ? Math.max(0, r.deadline - Date.now()) : 0, total: r.total || 0,
    round: r.round, players, event: r.event, morning: r.morning, result: r.result, winner: r.winner, trophy: r.trophy,
    readyCount: r.ready.size, voteCount: Object.keys(r.votes).length, aliveCount: alive(r).length,
    nightDone: r.night ? Object.keys(r.night.picks).length : 0, chat: (r.chat || []).slice(-30), polls: over ? (r.polls || []) : [] };
  if (me) {
    v.me = { role: me.role, industry: me.industry, rating: me.rating, cover: me.cover, selfSave: me.selfSave, alive: me.alive,
      lastDelta: me.lastDelta, nightDelta: me.nightDelta, ready: r.ready.has(pid), voted: r.votes[pid] || null };
    if (me.role === 'repo') v.me.partners = [...r.players.values()].filter(p => p.role === 'repo' && p.id !== pid).map(p => p.id);
    if (r.phase === 'night' && r.night) {
      v.me.need = r.night.need[pid] || 0;
      v.me.picked = r.night.picks[pid] || null;
      if (me.role === 'repo') v.me.partnerPicks = v.me.partners.map(id => r.night.picks[id] || null);
    }
  }
  return v;
}

function broadcast(r) {
  r.touched = Date.now();
  for (const p of r.players.values()) if (p.connected && p.sid) io.to(p.sid).emit('state', viewFor(r, p.id));
}

// ---------- sockets ----------
io.on('connection', s => {
  let pid = null;
  const room = () => { const c = pid && pidRoom.get(pid); return c ? rooms.get(c) : null; };
  const me = () => { const r = room(); return r ? r.players.get(pid) : null; };
  const ok = f => (typeof f === 'function' ? f : () => {});

  function leaveCurrent() {
    const r = room(); if (!r) return;
    if (r.phase === 'lobby' || r.phase === 'over') removePlayer(r, pid);
    else {
      const p = r.players.get(pid);
      if (p) { p.connected = false; if (p.alive) { p.alive = false; p.outReason = 'left'; } }
      pidRoom.delete(pid);
      if (r.host === pid) passHost(r);
      if (!checkWin(r)) { checkAll(r) || broadcast(r); }
      return;
    }
    if (rooms.has(r.code)) broadcast(r);
  }

  s.on('hello', (d, ack) => {
    pid = String((d && d.pid) || '').slice(0, 40) || null;
    const r = room(), p = me();
    if (r && p) { p.sid = s.id; p.connected = true; broadcast(r); ok(ack)({ inRoom: true }); }
    else ok(ack)({ inRoom: false });
  });

  s.on('check', (d, ack) => {
    const r = rooms.get(String((d && d.code) || ''));
    if (!r) return ok(ack)({ ok: false, msg: 'No game with that code.' });
    if (r.players.has(pid)) return ok(ack)({ ok: true });
    if (r.phase !== 'lobby') return ok(ack)({ ok: false, msg: 'That game has already started.' });
    if (r.players.size >= MAX) return ok(ack)({ ok: false, msg: 'That game is full (8 max).' });
    ok(ack)({ ok: true });
  });

  s.on('create', (d, ack) => {
    if (!pid) return;
    leaveCurrent();
    const r = newRoom(pid);
    addPlayer(r, pid, cleanProfile(d && d.profile), s.id);
    broadcast(r);
    ok(ack)({ ok: true, code: r.code });
  });

  s.on('join', (d, ack) => {
    if (!pid) return;
    const r = rooms.get(String((d && d.code) || ''));
    if (!r) return ok(ack)({ ok: false, msg: 'No game with that code.' });
    if (r.players.has(pid)) { const p = r.players.get(pid); p.sid = s.id; p.connected = true; broadcast(r); return ok(ack)({ ok: true }); }
    if (r.phase !== 'lobby') return ok(ack)({ ok: false, msg: 'That game has already started.' });
    if (r.players.size >= MAX) return ok(ack)({ ok: false, msg: 'That game is full (8 max).' });
    leaveCurrent();
    addPlayer(r, pid, cleanProfile(d && d.profile), s.id);
    broadcast(r);
    ok(ack)({ ok: true });
  });

  s.on('start', () => {
    const r = room();
    if (!r || r.phase !== 'lobby') return;
    const host = r.players.get(r.host);
    if (r.host !== pid && host && host.connected) return;
    if (r.host !== pid) r.host = pid; // host is away: whoever presses Start takes over
    if (r.players.size >= MIN && r.players.size <= MAX) startGame(r);
  });

  s.on('ack', () => {
    const r = room();
    if (r && r.phase === 'roles') { r.ready.add(pid); checkAll(r) || broadcast(r); }
  });

  s.on('night', d => { const r = room(), p = me(); if (r && p) nightSubmit(r, p, d && d.targets); });

  s.on('ready', () => {
    const r = room(), p = me();
    if (r && p && p.alive && r.phase === 'discuss') {
      r.ready.add(pid);
      // once every human is ready, the bots stop holding things up
      if (alive(r).every(q => q.bot || !q.connected || r.ready.has(q.id))) alive(r).forEach(q => { if (q.bot) r.ready.add(q.id); });
      checkAll(r) || broadcast(r);
    }
  });

  s.on('vote', d => {
    const r = room(), p = me();
    if (!r || !p || !p.alive || r.phase !== 'vote' || r.votes[pid]) return;
    const t = String((d && d.target) || '');
    if (t !== 'skip') { const q = r.players.get(t); if (!q || !q.alive || t === pid) return; }
    r.votes[pid] = t;
    checkAll(r) || broadcast(r);
  });

  // Emoji reactions during the game: 👀 🤨 🤥 😂
  const REACTS = ['👀', '🤨', '🤥', '😂'];
  let lastReact = 0;
  s.on('react', d => {
    const r = room(), p = me();
    if (!r || !p || r.phase === 'lobby' || r.phase === 'countdown') return;
    const e = String((d && d.e) || '');
    if (!REACTS.includes(e) || Date.now() - lastReact < 2000) return;
    lastReact = Date.now();
    emitReact(r, pid, e);
  });

  let lastChat = 0;
  s.on('chat', d => {
    const r = room(), p = me();
    if (!r || !p || !['lobby', 'discuss', 'vote', 'over'].includes(r.phase)) return;
    if ((r.phase === 'discuss' || r.phase === 'vote') && !p.alive) return;
    const text = String((d && d.text) || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 140);
    if (!text || Date.now() - lastChat < 800) return;
    lastChat = Date.now();
    pushChat(r, p, text);
    broadcast(r);
  });

  s.on('addbot', () => {
    const r = room();
    if (!r || r.host !== pid || r.phase !== 'lobby' || r.players.size >= MAX) return;
    addBot(r);
    broadcast(r);
  });
  s.on('rmbot', () => {
    const r = room();
    if (!r || r.host !== pid || r.phase !== 'lobby') return;
    const bots = [...r.players.values()].filter(p => p.bot);
    if (bots.length) removePlayer(r, bots[bots.length - 1].id);
    broadcast(r);
  });

  s.on('again', () => { const r = room(); if (r && r.host === pid && r.phase === 'over') toLobby(r); });

  s.on('leave', () => { leaveCurrent(); pidRoom.delete(pid); s.emit('left'); });

  s.on('disconnect', () => {
    const r = room(), p = me();
    if (!r || !p || p.sid !== s.id) return;
    p.connected = false;
    if (r.host === pid && r.phase !== 'lobby') passHost(r);
    // Phones drop the connection when you switch apps (e.g. to text the code).
    // Keep them in the lobby for 10 minutes so they can come back.
    if (r.phase === 'lobby') setTimeout(() => { if (!p.connected && r.phase === 'lobby' && r.players.get(pid) === p) { removePlayer(r, pid); if (rooms.has(r.code)) broadcast(r); } }, 10 * 60 * 1000);
    checkAll(r) || broadcast(r);
  });
});

// tidy up abandoned rooms
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    const anyone = [...r.players.values()].some(p => p.connected && !p.bot);
    if (!anyone && now - r.touched > 30 * 60 * 1000) {
      clearTimeout(r.timer);
      for (const pid of r.players.keys()) if (pidRoom.get(pid) === r.code) pidRoom.delete(pid);
      rooms.delete(r.code);
    }
  }
}, 5 * 60 * 1000);

server.listen(PORT, () => console.log('Banker vs Repo running on port ' + PORT));
