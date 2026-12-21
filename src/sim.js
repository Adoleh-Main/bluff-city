const {Game,ACTIONS}=require('./engine.js');
let games=0,turnsTot=0;
for(let g=0;g<3000;g++){
  const n=2+(g%5);
  const G=new Game([...Array(n)].map((_,i)=>({id:'p'+i,name:'P'+i})));
  let steps=0;
  while(G.phase!=='over'){
    if(++steps>5000) throw new Error('stuck');
    const w=G.waitingOn(); if(!w.length) throw new Error('no one waiting in '+G.phase);
    const pid=w[Math.floor(Math.random()*w.length)];
    const o=G.options(pid); const moves=[];
    o.actions.filter(a=>a.ok).forEach(a=>{const A=ACTIONS[a.key]; if(A.target){G.players.filter(p=>p.id!==pid&&G.alive(p)).forEach(t=>moves.push({a:'action',action:a.key,target:t.id}))} else moves.push({a:'action',action:a.key})});
    if(o.pass) moves.push({a:'pass'},{a:'pass'});
    if(o.challenge) moves.push({a:'challenge'});
    o.blocks.forEach(r=>moves.push({a:'block',role:r}));
    if(o.lose) G.P(o.loseFrom).cards.forEach((c,i)=>{if(!c.dead) moves.push({a:'lose',idx:i})});
    if(o.keep){const ix=[...o.keep.options.keys()].sort(()=>Math.random()-.5).slice(0,o.keep.keepN); moves.push({a:'keep',keep:ix});}
    if(!moves.length) throw new Error('no moves '+G.phase+' '+JSON.stringify(o));
    if(Math.random()<0.05){G.nudge();continue;}
    const m=moves[Math.floor(Math.random()*moves.length)];
    const err=G.handle(pid,m); if(err) throw new Error(err+' '+JSON.stringify(m));
    // invariants
    const total=G.deck.length+G.players.reduce((s,p)=>s+p.cards.length,0)+(G.phase==='exchange'?2:0);
    const exp=(n>6?4:3)*5+1; if(total!==exp) throw new Error('card count '+total);
    G.players.forEach(p=>{if(p.coins<0) throw new Error('neg coins')});
    // bad moves rejected
    if(G.handle('nobody',{a:'pass'})===null) throw new Error('accepted bad');
  }
  games++; turnsTot+=steps;
}
console.log('ok',games,'games, avg steps',turnsTot/games|0);
