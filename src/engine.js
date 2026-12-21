// ===== Bluff City game engine (host-authoritative, pure JS) =====
const ROLES = {
  tycoon:    { name: 'Tycoon',    icon: '💼', color: '#8e44ad', power: 'Interest: take 3 coins.', block: 'Blocks Medium Wage.' },
  hitman:    { name: 'Hitman',    icon: '🗡️', color: '#c0392b', power: 'Eliminate: pay $3, target loses a card.', block: '' },
  bodyguard: { name: 'Bodyguard', icon: '🛡️', color: '#2980b9', power: '', block: 'Blocks an Eliminate or Execute on you. Blocks Medium Wage.' },
  smuggler:  { name: 'Sori',      icon: '🧳', color: '#27ae60', power: 'Give Me That Shit: steal 2 coins.', block: 'Blocks Give Me That Shit on you.' },
  fixer:     { name: 'Exchange',   icon: '🧬', color: '#d68910', power: 'Swap: draw 2, keep the best.', block: 'Blocks Give Me That Shit on you.' },
  dictator:  { name: 'The Dictator', icon: '🎖️', color: '#7f1d1d', power: 'Execute: pay $5, a player loses a card.', block: 'Blocks Interest.', copies: 1 },
};
const ACTIONS = {
  wage:      { name: '1 Coin',      desc: 'Take 1 coin. Safe.', cost: 0 },
  handout:   { name: 'Medium Wage', desc: 'Take 2 coins. Anyone can block with Tycoon or Bodyguard.', cost: 0, blockers: ['tycoon', 'bodyguard'], anyoneBlocks: true },
  racket:    { name: 'Interest',  desc: 'Claim Tycoon: take 3 coins.', cost: 0, claim: 'tycoon', blockers: ['dictator'], anyoneBlocks: true },
  shakedown: { name: 'Give Me That Shit', desc: 'Claim Sori: steal 2 coins from a player.', cost: 0, claim: 'smuggler', target: true, blockers: ['smuggler', 'fixer'] },
  hit:       { name: 'Eliminate', desc: 'Claim Hitman: pay $3, a player loses a card.', cost: 3, claim: 'hitman', target: true, blockers: ['bodyguard'] },
  swap:      { name: 'Swap',      desc: 'Claim Exchange: draw 2 cards, keep the best.', cost: 0, claim: 'fixer' },
  execute:   { name: 'Execute',   desc: 'Claim The Dictator: pay $5, a player loses a card. Bodyguard can block.', cost: 5, claim: 'dictator', target: true, blockers: ['bodyguard'] },
  takedown:  { name: 'DIE',  desc: 'Pay $7: a player loses a card. Cannot be stopped.', cost: 7, target: true },
};
const ROLE_KEYS = Object.keys(ROLES);
const RESPOND_SECONDS = 10;   // time everyone gets to allow / challenge / block
const TURN_SECONDS = 60;      // time to pick a move; after that you automatically take 1 coin

class Game {
  constructor(players, rand = Math.random) {
    this.rand = rand;
    const copies = players.length > 6 ? 4 : 3;
    this.deck = [];
    for (const r of ROLE_KEYS) for (let i = 0; i < (ROLES[r].copies || copies); i++) this.deck.push(r);
    this.shuffle();
    this.players = players.map(p => ({ id: p.id, name: p.name, coins: 2, cards: [
      { role: this.deck.pop(), dead: false }, { role: this.deck.pop(), dead: false }] }));
    this.turn = Math.floor(this.rand() * this.players.length);
    this.log = [];
    this.phase = 'action';
    this.pending = null; this.resp = null; this.loser = null; this.chooser = null; this.cont = null;
    this.exchange = null; this.winner = null; this.seq = 0; this.fxList = []; this.fxN = 0;
    this.say(`Game on! ${this.cur().name} goes first.`);
    this.turnDeadline = Date.now() + TURN_SECONDS * 1000;
  }
  shuffle() { const d = this.deck; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } }
  fx(kind, o = {}) { this.fxList.push({ id: ++this.fxN, kind, ...o }); if (this.fxList.length > 12) this.fxList.shift(); }
  say(s) { this.log.push(s); if (this.log.length > 200) this.log.shift(); }
  P(id) { return this.players.find(p => p.id === id); }
  cur() { return this.players[this.turn]; }
  alive(p) { return !!p && p.cards.some(c => !c.dead); }
  aliveCards(p) { return p.cards.map((c, i) => i).filter(i => !p.cards[i].dead); }
  roleIdx(p, role) { return p.cards.findIndex(c => !c.dead && c.role === role); }
  rn(r) { return ROLES[r].name; }

  // ---- public API ----
  handle(pid, msg) {
    if (this.phase === 'over') return 'The game is over.';
    try {
      switch (msg.a) {
        case 'action': this.doAction(pid, msg.action, msg.target); break;
        case 'pass': this.doPass(pid); break;
        case 'challenge': this.doChallenge(pid); break;
        case 'block': this.doBlock(pid, msg.role); break;
        case 'lose': this.doLose(pid, msg.idx); break;
        case 'keep': this.doKeep(pid, msg.keep); break;
        default: throw new Error('Unknown move');
      }
    } catch (e) { return e.message; }
    this.seq++;
    return null;
  }

  // Host tool: make whoever the game is waiting on take a default move.
  nudge() {
    if (this.phase === 'respond') { for (const id of [...this.resp.waiting]) { if (this.phase !== 'respond') break; this.say(`${this.P(id).name} was skipped.`); this.doPass(id); } }
    else if (this.phase === 'lose') { const p = this.P(this.loser); this.doLose(this.chooser, this.aliveCards(p)[0]); }
    else if (this.phase === 'exchange') { this.doKeep(this.exchange.pid, [...Array(this.exchange.keepN).keys()]); }
    else if (this.phase === 'action') {
      const c = this.cur();
      if (c.coins >= 10) { const t = this.players.find(p => p !== c && this.alive(p)); this.doAction(c.id, 'takedown', t.id); }
      else this.doAction(c.id, 'wage');
    }
    this.seq++;
  }

  // Host calls this often: when the answer window runs out, everyone still thinking allows it.
  tick() {
    if (this.phase === 'action' && this.turnDeadline && Date.now() >= this.turnDeadline) {
      const c = this.cur();
      if (c.coins >= 10) { const t = this.players.find(p => p !== c && this.alive(p)); this.say(`⏱ Time's up for ${c.name}.`); this.doAction(c.id, 'takedown', t.id); }
      else { this.say(`⏱ Time's up for ${c.name}.`); this.doAction(c.id, 'wage'); }
      this.seq++;
      return true;
    }
    if (this.phase !== 'respond' || !this.resp || Date.now() < this.resp.deadline) return false;
    this.say(`⏱ Time's up: ${this.resp.waiting.map(id => this.P(id).name).join(', ')} allowed it.`);
    for (const id of [...this.resp.waiting]) { if (this.phase !== 'respond') break; this.doPass(id); }
    this.seq++;
    return true;
  }

  waitingOn() {
    switch (this.phase) {
      case 'action': return [this.cur().id];
      case 'respond': return [...this.resp.waiting];
      case 'lose': return [this.chooser];
      case 'exchange': return [this.exchange.pid];
      default: return [];
    }
  }

  options(pid) {
    const p = this.P(pid);
    const o = { actions: [], pass: false, challenge: false, blocks: [], lose: false, keep: null };
    if (!this.alive(p) || this.phase === 'over') return o;
    if (this.phase === 'action' && this.cur().id === pid) {
      for (const [k, A] of Object.entries(ACTIONS)) {
        const ok = p.coins >= A.cost && (p.coins < 10 || k === 'takedown');
        o.actions.push({ key: k, ok });
      }
    } else if (this.phase === 'respond' && this.resp.waiting.includes(pid)) {
      o.pass = true;
      const A = ACTIONS[this.pending.action];
      if (this.resp.kind === 'action') {
        o.challenge = !!A.claim;
        if (A.blockers && (A.anyoneBlocks || this.pending.target === pid)) o.blocks = A.blockers.slice();
      } else if (this.resp.kind === 'blockOnly') {
        o.blocks = A.blockers.slice();
      } else if (this.resp.kind === 'block') {
        o.challenge = true;
      }
    } else if (this.phase === 'lose' && this.chooser === pid) {
      o.lose = true; o.loseFrom = this.loser;
    } else if (this.phase === 'exchange' && this.exchange.pid === pid) {
      o.keep = { options: this.exchange.options.slice(), keepN: this.exchange.keepN };
    }
    return o;
  }

  view(pid) {
    return {
      phase: this.phase, me: pid, turn: this.cur().id, seq: this.seq,
      players: this.players.map(p => ({ id: p.id, name: p.name, coins: p.coins, alive: this.alive(p),
        cards: p.cards.map(c => (p.id === pid || c.dead || this.phase === 'over') ? { role: c.role, dead: c.dead } : { hidden: true }) })),
      pending: this.pending ? { ...this.pending, block: this.pending.block ? { ...this.pending.block } : null } : null,
      respKind: this.resp ? this.resp.kind : null, respLeft: this.resp ? Math.max(0, this.resp.deadline - Date.now()) : null,
      turnLeft: this.phase === 'action' && this.turnDeadline ? Math.max(0, this.turnDeadline - Date.now()) : null,
      waiting: this.waitingOn(), loser: this.loser, chooser: this.chooser, winner: this.winner,
      deckCount: this.deck.length, log: this.log.slice(-60), options: this.options(pid), fx: this.fxList.slice(-8),
    };
  }

  // ---- internals ----
  doAction(pid, action, target) {
    if (this.phase !== 'action' || this.cur().id !== pid) throw new Error("It's not your turn.");
    const A = ACTIONS[action]; if (!A) throw new Error('Unknown action');
    const p = this.cur();
    if (p.coins >= 10 && action !== 'takedown') throw new Error('With 10+ coins you must play DIE.');
    if (p.coins < A.cost) throw new Error('Not enough coins.');
    let t = null;
    if (A.target) { t = this.P(target); if (!t || t === p || !this.alive(t)) throw new Error('Pick a valid target.'); }
    p.coins -= A.cost;
    this.pending = { action, actor: pid, target: t ? t.id : null, block: null };
    const claim = A.claim ? ` (claims ${this.rn(A.claim)})` : '';
    const tn = t ? t.name : '';
    const said = {
      wage: `${p.name} took 1 coin.`,
      handout: `${p.name} is going for ${A.name} (+2 coins)…`,
      racket: `${p.name} is taking ${A.name} (+3 coins)…`,
      shakedown: `${p.name} is trying to steal from ${tn}…`,
      hit: `${p.name} paid $3 to eliminate ${tn}…`,
      execute: `${p.name} paid $5 to execute ${tn}!`,
      swap: `${p.name} wants to swap cards…`,
      takedown: `${p.name} paid $7: ${A.name}, ${tn}!`,
    }[action];
    this.say(said);
    if (action === 'wage') { p.coins += 1; this.fx('coin', { p: pid, n: 1 }); return this.endTurn(); }
    if (action === 'takedown') { this.fx('slash', { p: pid, t: t.id, big: true }); return this.loseInfluence(t.id, () => this.endTurn(), pid); }
    this.openRespond('action');
  }

  openRespond(kind) {
    const A = ACTIONS[this.pending.action];
    let ids;
    if (kind === 'action') ids = this.players.filter(q => q.id !== this.pending.actor && this.alive(q)).map(q => q.id);
    else if (kind === 'blockOnly') { const t = this.P(this.pending.target); ids = !A.blockers ? [] : A.anyoneBlocks ? this.players.filter(q => q.id !== this.pending.actor && this.alive(q)).map(q => q.id) : (this.alive(t) ? [t.id] : []); }
    else ids = this.players.filter(q => q.id !== this.pending.block.by && this.alive(q)).map(q => q.id);
    this.phase = 'respond';
    this.resp = { kind, waiting: ids, deadline: Date.now() + RESPOND_SECONDS * 1000 };
    if (ids.length === 0) this.allPassed();
  }

  doPass(pid) {
    if (this.phase !== 'respond' || !this.resp.waiting.includes(pid)) throw new Error('Nothing to respond to.');
    this.resp.waiting = this.resp.waiting.filter(x => x !== pid);
    if (this.resp.waiting.length === 0) this.allPassed();
  }

  allPassed() {
    const kind = this.resp.kind; this.resp = null;
    if (kind === 'block') { this.say(`The block worked. ${this.P(this.pending.actor).name} gets nothing.`); this.endTurn(); }
    else this.resolveAction();
  }

  doChallenge(pid) {
    const o = this.options(pid);
    if (!o.challenge) throw new Error("You can't object now.");
    const challenger = this.P(pid);
    this.fx('challenge', { p: pid, t: this.resp && this.resp.kind === 'block' ? this.pending.block.by : this.pending.actor });
    const kind = this.resp.kind; this.resp = null;
    if (kind === 'action') {
      const A = ACTIONS[this.pending.action];
      this.say(`${challenger.name} doesn't believe ${this.P(this.pending.actor).name} and yells OBJECTION!`);
      this.resolveChallenge(this.pending.actor, A.claim, pid, truthful => {
        if (!truthful) { this.say(`${A.name} is cancelled.`); return this.endTurn(); }
        if (A.blockers) this.openRespond('blockOnly'); else this.resolveAction();
      });
    } else {
      const b = this.pending.block;
      this.say(`${challenger.name} doesn't believe ${this.P(b.by).name}'s block and yells OBJECTION!`);
      this.resolveChallenge(b.by, b.role, pid, truthful => {
        if (truthful) { this.say(`The block worked. ${this.P(this.pending.actor).name} gets nothing.`); this.endTurn(); }
        else this.resolveAction();
      });
    }
  }

  doBlock(pid, role) {
    const o = this.options(pid);
    if (!o.blocks.includes(role)) throw new Error("You can't block with that.");
    this.pending.block = { by: pid, role }; this.fx('block', { p: pid, role });
    this.say(`${this.P(pid).name} blocked it!`);
    this.resp = null;
    this.openRespond('block');
  }

  resolveChallenge(claimantId, role, challengerId, cb) {
    const c = this.P(claimantId);
    const idx = this.roleIdx(c, role);
    if (idx >= 0) {
      this.fx('reveal', { p: c.id, role });
      this.say(`${c.name} was telling the truth and shows a real ${this.rn(role)}! ${this.P(challengerId).name} loses a card. ${c.name} shuffles the ${this.rn(role)} back and draws a new card.`);
      this.deck.push(role); this.shuffle(); c.cards[idx].role = this.deck.pop();
      this.loseInfluence(challengerId, () => cb(true), claimantId);
    } else {
      this.say(`${c.name} was bluffing! ${c.name} loses a card.`);
      this.loseInfluence(claimantId, () => cb(false), challengerId);
    }
  }

  // by = the player who caused the loss; they pick (blindly) which face-down card goes
  loseInfluence(pid, cb, by) {
    const p = this.P(pid);
    const live = this.aliveCards(p);
    if (live.length === 0) return cb();
    if (live.length === 1) { this.kill(p, live[0]); if (this.phase !== 'over') cb(); return; }
    const ch = this.P(by);
    this.phase = 'lose'; this.loser = pid; this.chooser = (ch && this.alive(ch) && ch !== p) ? ch.id : pid; this.cont = cb;
  }

  doLose(pid, idx) {
    if (this.phase !== 'lose' || this.chooser !== pid) throw new Error("It's not your pick.");
    const p = this.P(this.loser);
    if (!p.cards[idx] || p.cards[idx].dead) throw new Error('Pick one of your face-down cards.');
    const cb = this.cont; this.cont = null; this.loser = null;
    this.chooser = null;
    this.kill(p, idx);
    if (this.phase !== 'over') cb();
  }

  kill(p, idx) {
    p.cards[idx].dead = true; this.fx('lose', { p: p.id, role: p.cards[idx].role });
    this.say(`${p.name} lost a card (${this.rn(p.cards[idx].role)}).${this.alive(p) ? '' : ` ${p.name} is out!`}`);
    if (!this.alive(p)) { this.deck.push(...[]); }
    const left = this.players.filter(q => this.alive(q));
    if (left.length === 1) { this.phase = 'over'; this.winner = left[0].id; this.pending = null; this.resp = null; this.say(`🏆 ${left[0].name} runs Bluff City!`); }
  }

  resolveAction() {
    const pd = this.pending; const p = this.P(pd.actor); const t = pd.target ? this.P(pd.target) : null;
    if (!this.alive(p)) return this.endTurn();
    switch (pd.action) {
      case 'handout': p.coins += 2; this.fx('coin', { p: p.id, n: 2 }); this.say(`${p.name} took ${ACTIONS.handout.name}: +2 coins.`); return this.endTurn();
      case 'racket': p.coins += 3; this.fx('interest', { p: p.id }); this.say(`${p.name} took ${ACTIONS.racket.name}: +3 coins.`); return this.endTurn();
      case 'shakedown': {
        if (!this.alive(t)) return this.endTurn();
        const n = Math.min(2, t.coins); t.coins -= n; p.coins += n; this.fx('steal', { p: p.id, t: t.id, n });
        this.say(`${p.name} stole ${n} coin${n === 1 ? '' : 's'} from ${t.name}.`); return this.endTurn();
      }
      case 'execute':
      case 'hit':
        if (!this.alive(t)) return this.endTurn();
        this.fx('slash', { p: p.id, t: t.id, big: pd.action === 'execute', a: pd.action });
        return this.loseInfluence(t.id, () => this.endTurn(), p.id);
      case 'swap': {
        const live = this.aliveCards(p);
        const drawn = [this.deck.pop(), this.deck.pop()];
        this.exchange = { pid: p.id, options: [...live.map(i => p.cards[i].role), ...drawn], keepN: live.length, slots: live };
        this.phase = 'exchange';
        return;
      }
    }
    this.endTurn();
  }

  doKeep(pid, keep) {
    if (this.phase !== 'exchange' || this.exchange.pid !== pid) throw new Error('Nothing to swap.');
    const ex = this.exchange;
    if (!Array.isArray(keep) || keep.length !== ex.keepN || new Set(keep).size !== keep.length || keep.some(i => !(i >= 0 && i < ex.options.length)))
      throw new Error(`Pick exactly ${ex.keepN} card${ex.keepN > 1 ? 's' : ''}.`);
    const p = this.P(pid);
    ex.slots.forEach((slot, k) => { p.cards[slot].role = ex.options[keep[k]]; });
    ex.options.forEach((r, i) => { if (!keep.includes(i)) this.deck.push(r); });
    this.shuffle();
    this.say(`${p.name} swapped cards with the deck.`); this.fx('swap', { p: p.id });
    this.exchange = null;
    this.endTurn();
  }

  endTurn() {
    if (this.phase === 'over') return;
    this.pending = null; this.resp = null; this.loser = null; this.exchange = null;
    const n = this.players.length;
    let i = this.turn;
    for (let k = 0; k < n; k++) { i = (i + 1) % n; if (this.alive(this.players[i])) break; }
    this.turn = i;
    this.phase = 'action';
    this.turnDeadline = Date.now() + TURN_SECONDS * 1000;
  }
}
if (typeof module !== 'undefined') module.exports = { Game, ROLES, ACTIONS };
