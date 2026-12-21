// ================= NETWORK (MQTT over secure WebSocket, end-to-end encrypted) =================
// Every message goes through a public MQTT broker on a secure WebSocket, so it works on any
// network that can open web pages (no direct phone-to-PC connection needed).
// The host and each player agree on a secret key (ECDH), so the broker and anyone else
// listening only see scrambled data and nobody can peek at other players' cards.
const BROKERS = [
  { url: 'wss://broker.emqx.io:8084/mqtt' },
  { url: 'wss://broker.hivemq.com:8884/mqtt' },
  { url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' },
];
const CODE_ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TOPIC = room => 'bluffcity/v2/' + room;
const brokerForCode = code => CODE_ALPH.indexOf(code[0]) % BROKERS.length;

class Mqtt {
  constructor(broker, onMsg, onStatus) {
    this.b = broker; this.onMsg = onMsg; this.onStatus = onStatus; this.subs = new Set(); this.buf = new Uint8Array(0);
    this.pid = 1; this.ready = false; this.closed = false; this.queue = [];
  }
  connect(timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      let done = false;
      const ws = this.ws = new WebSocket(this.b.url, ['mqtt']);
      ws.binaryType = 'arraybuffer';
      const to = setTimeout(() => { if (!done) { done = true; try { ws.close(); } catch (e) {} reject(new Error('timeout')); } }, timeoutMs);
      ws.onopen = () => ws.send(this.connectPacket());
      ws.onmessage = ev => this.feed(new Uint8Array(ev.data), () => { if (!done) { done = true; clearTimeout(to); resolve(); } });
      ws.onerror = () => {};
      ws.onclose = () => {
        clearInterval(this.ping); const was = this.ready; this.ready = false;
        if (!done) { done = true; clearTimeout(to); reject(new Error('closed')); return; }
        if (!this.closed && was) { this.onStatus && this.onStatus('reconnecting'); setTimeout(() => this.reconnect(), 1500); }
      };
    });
  }
  async reconnect() {
    if (this.closed) return;
    try { await this.connect(); this.onStatus && this.onStatus('ok'); }
    catch (e) { setTimeout(() => this.reconnect(), 3000); }
  }
  str(s) { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  pkt(type, body) {
    const len = []; let n = body.length;
    do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0);
    return new Uint8Array([type, ...len, ...body]);
  }
  connectPacket() {
    const id = 'bc' + Math.random().toString(36).slice(2, 14);
    let flags = 0x02; const pay = [...this.str(id)];
    if (this.b.user) { flags |= 0xC0; pay.push(...this.str(this.b.user), ...this.str(this.b.pass)); }
    return this.pkt(0x10, [...this.str('MQTT'), 4, flags, 0, 30, ...pay]);
  }
  feed(chunk, onConnack) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      if (this.buf.length < 2) return;
      let mult = 1, len = 0, i = 1, d;
      do { if (i >= this.buf.length) return; d = this.buf[i++]; len += (d & 127) * mult; mult *= 128; } while (d & 128);
      if (this.buf.length < i + len) return;
      const type = this.buf[0], body = this.buf.slice(i, i + len); this.buf = this.buf.slice(i + len);
      if ((type >> 4) === 2) {           // CONNACK
        if (body[1] !== 0) { this.ws.close(); return; }
        this.ready = true;
        for (const t of this.subs) this.ws.send(this.subPacket(t));
        this.ping = setInterval(() => { try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 20000);
        const q = this.queue; this.queue = []; q.forEach(p => this.ws.send(p));
        onConnack();
      } else if ((type >> 4) === 3) {    // PUBLISH
        const tl = (body[0] << 8) | body[1]; const topic = new TextDecoder().decode(body.slice(2, 2 + tl));
        let off = 2 + tl; if (((type >> 1) & 3) > 0) off += 2;
        let msg; try { msg = JSON.parse(new TextDecoder().decode(body.slice(off))); } catch (e) { continue; }
        try { this.onMsg(topic, msg); } catch (e) { console.error(e); }
      }
    }
  }
  subPacket(topic) { const id = this.pid++ % 65535 + 1; return this.pkt(0x82, [id >> 8, id & 255, ...this.str(topic), 0]); }
  subscribe(topic) { this.subs.add(topic); if (this.ready) this.ws.send(this.subPacket(topic)); }
  publish(topic, obj) {
    const p = this.pkt(0x30, [...this.str(topic), ...new TextEncoder().encode(JSON.stringify(obj))]);
    if (this.ready) this.ws.send(p); else this.queue.push(p);
  }
}

// ---- crypto helpers ----
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function newKeys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
  return { kp, pub: b64(await crypto.subtle.exportKey('raw', kp.publicKey)) };
}
async function sharedKey(kp, otherPub) {
  const other = await crypto.subtle.importKey('raw', unb64(otherPub), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  return crypto.subtle.deriveKey({ name: 'ECDH', public: other }, kp.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
  return { iv: b64(iv), ct: b64(ct) };
}
async function open_(key, env) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.iv) }, key, unb64(env.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

// ================= HOST =================
const host = { members: [], game: null, conns: new Map(), peers: new Map() }; // peers: pid -> {key, lastSeen}
let mq = null, keys = null, hostN = 0;

async function startHost() {
  mode = 'host';
  host.members = [{ id: myToken, name: myName, online: true }];
  netStatus = 'Opening room…'; render();
  keys = await newKeys();
  let bi = -1;
  for (let i = 0; i < BROKERS.length; i++) {
    const m = new Mqtt(BROKERS[i], hostOnMqtt, s => { netStatus = s === 'ok' ? '' : 'Reconnecting…'; render(); });
    try { await m.connect(); mq = m; bi = i; break; } catch (e) { console.warn('broker failed', BROKERS[i].url, e.message); }
  }
  if (!mq) { netStatus = "Couldn't reach any game server. Check your internet and try again."; render(); return; }
  do { roomCode = Array.from({ length: 5 }, () => CODE_ALPH[Math.floor(Math.random() * 32)]).join(''); } while (brokerForCode(roomCode) !== bi);
  mq.subscribe(TOPIC(roomCode) + '/h');
  netStatus = ''; history.replaceState(null, '', location.pathname + '?room=' + roomCode + '&host=1');
  hostBroadcast();
  setInterval(hostTick, 5000);
  window.addEventListener('beforeunload', e => { if (host.game && host.game.phase !== 'over') { e.preventDefault(); e.returnValue = ''; } });
}

function hostConn(pid) {
  return { _pid: pid, open: true, send: async msg => { const p = host.peers.get(pid); if (!p) return; mq.publish(TOPIC(roomCode) + '/c/' + pid, { t: 'enc', ...(await seal(p.key, msg)) }); } };
}

async function hostOnMqtt(topic, msg) {
  if (!msg || typeof msg !== 'object') return;
  const pid = String(msg.pid || '').slice(0, 20); if (!pid) return;
  if (msg.t === 'hello' && typeof msg.pub === 'string') {
    let key; try { key = await sharedKey(keys.kp, msg.pub); } catch (e) { return; }
    host.peers.set(pid, { key, lastSeen: Date.now() });
    mq.publish(TOPIC(roomCode) + '/c/' + pid, { t: 'welcome', pub: keys.pub });
    return;
  }
  if (msg.t === 'enc') {
    const p = host.peers.get(pid); if (!p) return mq.publish(TOPIC(roomCode) + '/c/' + pid, { t: 'rehello' });
    let inner; try { inner = await open_(p.key, msg); } catch (e) { return; }
    p.lastSeen = Date.now();
    if (inner.t === 'ping') { const m = host.members.find(x => x.id === pid); if (m && !m.online && host.conns.has(pid)) { m.online = true; hostBroadcast(); } return; }
    if (inner.t === 'join') inner.token = pid;
    let conn = host.conns.get(pid) || hostConn(pid);
    hostReceive(conn, inner);
  }
}

function hostTick() {
  let changed = false;
  for (const [pid] of host.conns) {
    const p = host.peers.get(pid); const m = host.members.find(x => x.id === pid);
    if (m && m.online && (!p || Date.now() - p.lastSeen > 20000)) {
      m.online = false; changed = true;
      if (!host.game) { host.members = host.members.filter(x => x.id !== pid); host.conns.delete(pid); }
    }
  }
  hostBroadcast(!changed);
}

function hostReceive(conn, msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'join') {
    const id = String(msg.token || '').slice(0, 20); const name = String(msg.name || 'Player').slice(0, 16);
    let m = host.members.find(x => x.id === id);
    if (!m) {
      if (host.game) return conn.send({ t: 'err', msg: 'That game already started. Ask the host to start a new one.' });
      if (host.members.length >= 8) return conn.send({ t: 'err', msg: 'Room is full (8 players).' });
      m = { id, name, online: true }; host.members.push(m);
    }
    m.online = true; if (!host.game) m.name = name;
    host.conns.set(id, conn);
    return hostBroadcast();
  }
  if (msg.t === 'move' && host.conns.has(conn._pid) && host.game) {
    const err = host.game.handle(conn._pid, msg.move);
    if (err) conn.send({ t: 'err', msg: err });
    hostBroadcast();
  }
}

function hostMove(move) {
  const err = host.game.handle(myToken, move);
  if (err) alert(err);
  ui = { picking: null, keep: [] };
  hostBroadcast();
}

function lobbyView() { return { lobby: true, members: host.members.map(m => ({ name: m.name, online: m.online, isHost: m.id === myToken })) }; }

// quiet = heartbeat resend: don't redraw the host's own screen
function hostBroadcast(quiet) {
  const online = host.members.filter(m => m.online).map(m => m.id); const n = ++hostN;
  for (const [id, conn] of host.conns) {
    const v = host.game ? host.game.view(id) : lobbyView();
    v.online = online; v.n = n;
    conn.send({ t: 'state', view: v });
  }
  if (quiet) return;
  const v = host.game ? host.game.view(myToken) : lobbyView();
  v.online = online;
  lastView = v; render();
}

function hostStart() {
  if (host.members.length < 2) return alert('Need at least 2 players.');
  host.game = new Game(host.members.map(m => ({ id: m.id, name: m.name })));
  hostBroadcast();
}
function hostNewGame() {
  host.members = host.members.filter(m => m.online);
  for (const id of [...host.conns.keys()]) if (!host.members.find(m => m.id === id)) host.conns.delete(id);
  host.game = null; hostBroadcast();
}

// ================= CLIENT =================
let ckey = null, lastHeard = 0, lastRaw = '';
async function startClient(code) {
  mode = 'client'; roomCode = code; netStatus = 'Connecting…'; render();
  if (CODE_ALPH.indexOf(code[0]) < 0) { netStatus = 'That room code looks wrong.'; render(); return; }
  keys = await newKeys();
  mq = new Mqtt(BROKERS[brokerForCode(code)], clientOnMqtt, s => { if (s === 'ok') sayHello(); else { netStatus = 'Reconnecting…'; render(); } });
  mq.subscribe(TOPIC(code) + '/c/' + myToken);
  try { await mq.connect(); } catch (e) { netStatus = "Couldn't reach the game server. Retrying…"; render(); mq.reconnect(); }
  sayHello();
  setInterval(clientTick, 5000);
}
function sayHello() { ckey = null; mq.publish(TOPIC(roomCode) + '/h', { t: 'hello', pid: myToken, pub: keys.pub }); }
async function clientSend(msg) { if (!ckey) return false; mq.publish(TOPIC(roomCode) + '/h', { t: 'enc', pid: myToken, ...(await seal(ckey, msg)) }); return true; }
function clientTick() {
  const quiet = Date.now() - lastHeard;
  if (!ckey || quiet > 25000) {
    if (quiet > 25000 || !lastView) { netStatus = lastView ? 'Lost touch with the host. Reconnecting…' : `Looking for room ${roomCode}… make sure the host still has the game open.`; render(); }
    sayHello();
  } else clientSend({ t: 'ping' });
}
async function clientOnMqtt(topic, msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'welcome' && typeof msg.pub === 'string') {
    try { ckey = await sharedKey(keys.kp, msg.pub); } catch (e) { return; }
    lastHeard = Date.now();
    clientSend({ t: 'join', name: myName });
    return;
  }
  if (msg.t === 'rehello') return sayHello();
  if (msg.t === 'enc' && ckey) {
    let inner; try { inner = await open_(ckey, msg); } catch (e) { return; }
    lastHeard = Date.now();
    if (inner.t === 'state') {
      if (lastView && inner.view.n < lastView.n) return;   // out-of-order older update
      const raw = JSON.stringify(inner.view);
      if (netStatus) netStatus = '';
      else if (raw === lastRaw) return;      // heartbeat with nothing new
      lastRaw = raw;
      if (!lastView || inner.view.seq !== lastView.seq || !!inner.view.lobby !== !!lastView.lobby) { ui.picking = null; if (!(inner.view.options && inner.view.options.keep)) ui.keep = []; }
      lastView = inner.view; render();
    }
    if (inner.t === 'err') { if (!lastView) { netStatus = inner.msg; render(); } else alert(inner.msg); }
  }
}
function sendMove(move) {
  if (mode === 'host') return hostMove(move);
  clientSend({ t: 'move', move }).then(ok => { if (!ok) alert('Not connected right now. Try again in a moment.'); });
}
