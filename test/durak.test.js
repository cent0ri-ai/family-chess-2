const test=require('node:test');
const assert=require('node:assert/strict');
const {Durak,deck36,beats}=require('../durak');
function fixture(mode='classic'){
 const g=new Durak(mode);g.trump='♥';g.attacker=0;g.hands=[['6♠','7♦','8♥','9♠'],['6♦','7♠','8♣','10♥','9♦']];
 g.table=[];g.limit=5;g.deck=['K♣','A♥'];g.trumpCard='A♥';return g;
}
test('36 уникальных карт: руки, колода, козырь',()=>{
 const g=new Durak();assert.equal(new Set([...g.hands.flat(),...g.deck]).size,36);assert.equal(g.deck.length,24);assert.equal(g.trumpCard,g.deck.at(-1));assert.equal(g.hands[0].length,6);
});
test('Козыри и старшинство',()=>{
 assert(beats('7♠','6♠','♥'));assert(beats('6♥','A♣','♥'));assert(!beats('A♣','6♥','♥'));assert(!beats('A♣','6♠','♥'));
});
test('Подкидной: защита, запрет перевода, бито и смена роли',()=>{
 const g=fixture();g.act(0,'attack','6♠');assert.throws(()=>g.act(1,'transfer','6♦'));
 assert.throws(()=>g.act(1,'defend','8♣',0));g.act(1,'defend','7♠',0);
 assert(g.actions(0).attack.includes('7♦'));g.act(0,'attack','7♦');
 g.act(1,'defend','9♦',1);g.act(0,'finish');
 assert.equal(g.attacker,1);assert.equal(g.table.length,0);assert.equal(g.discard.length,4);
});
test('Взятие и дополнительная подкидка',()=>{
 const g=fixture();g.act(0,'attack','6♠');g.act(1,'take');assert.equal(g.phase,'play'); // no cards of rank 6 -> auto finish
 assert(g.hands[1].includes('6♠'));assert.equal(g.attacker,0);
 const h=fixture();h.hands[0].push('6♣');h.act(0,'attack','6♠');h.act(1,'take');assert.equal(h.phase,'pickup');
 h.act(0,'attack','6♣');assert(h.hands[1].includes('6♠'));assert(h.hands[1].includes('6♣'));assert.equal(h.attacker,0);
});
test('Перевод и обратный перевод, запрет после покрытия',()=>{
 const g=fixture('transfer');g.hands[0].push('6♣');g.act(0,'attack','6♠');g.act(1,'transfer','6♦');assert.equal(g.attacker,1);assert.equal(g.table.length,2);
 g.act(0,'transfer','6♣');assert.equal(g.attacker,0);g.act(1,'defend','7♠',0);assert.equal(g.actions(1).transfer.length,0);
});
test('Нельзя перевести больше карт, чем у соперника, и подкинуть чужую карту',()=>{
 const g=fixture('transfer');g.hands[0]=['6♠','A♠'];g.act(0,'attack','6♠');
 assert.throws(()=>g.act(1,'transfer','6♦'));assert.throws(()=>g.act(0,'attack','6♦'));
});
test('Снимок не раскрывает чужую руку или порядок колоды',()=>{
 const g=new Durak();let s=g.snapshot(0);assert.deepEqual(new Set(s.hand),new Set(g.hands[0]));assert.equal(s.opponentCount,6);
 const encoded=JSON.stringify(s);for(const c of g.hands[1])assert(!encoded.includes('"'+c+'"'));
 for(const c of g.deck.slice(0,-1))assert(!encoded.includes('"'+c+'"'));assert(!('hands' in s));assert(!('deck' in s));
});
test('100 полных случайных партий в обоих режимах, сохранение всех карт',()=>{
 for(const mode of ['classic','transfer'])for(let i=0;i<50;i++){
  const g=new Durak();
  for(let turn=0;turn<1500&&g.phase!=='over';turn++){
   const choices=[];
   for(let p=0;p<2;p++){const a=g.actions(p);
    for(const c of a.attack)choices.push([p,'attack',c]);
    for(const d of a.defend)choices.push([p,'defend',d.card,d.target]);
    for(const c of a.transfer)choices.push([p,'transfer',c]);
    if(a.finish)choices.push([p,'finish']);if(a.take)choices.push([p,'take']);
   }
   assert(choices.length,'game stuck');
   g.act(...choices[Math.floor(Math.random()*choices.length)]);
   const cards=[...g.deck,...g.hands.flat(),...g.discard,...g.table.flatMap(t=>[t.attack,...(t.cover?[t.cover]:[])])];
   assert.equal(cards.length,36);assert.equal(new Set(cards).size,36);
  }
  assert.equal(g.phase,'over','game did not finish');
 }
});
function triple(mode='classic'){
 const g=new Durak(mode,deck36(),3);g.trump='♥';g.attacker=0;g.hands=[['6♠','7♦','8♥'],['6♦','7♠','8♣','10♥','9♦'],['6♣','7♥','9♠']];
 g.table=[];g.limit=5;g.deck=['K♣','A♥'];g.trumpCard='A♥';return g;
}
test('Трое: 18 карт на руках, третья рука скрыта от каждого',()=>{
 const g=new Durak('classic',deck36(),3);assert.equal(g.deck.length,18);assert.deepEqual(g.hands.map(h=>h.length),[6,6,6]);
 for(const p of [0,1,2]){const s=g.snapshot(p);assert.equal(s.opponents.length,2);assert.equal(s.hand.length,6);for(const q of [0,1,2].filter(q=>q!==p))for(const c of g.hands[q])assert(!JSON.stringify(s).includes('"'+c+'"'));}
});
test('Трое: ведущий начинает, третий подкидывает, каждый завершает',()=>{
 const g=triple();assert.throws(()=>g.act(2,'attack','6♣'));
 g.act(0,'attack','6♠');g.act(2,'attack','6♣');assert.equal(g.defender,1);
 g.act(1,'defend','7♠',0);g.act(1,'defend','10♥',1);
 assert(g.actions(0).attack.includes('7♦'));assert(g.actions(2).attack.includes('7♥'));
 g.act(0,'finish');assert.equal(g.table.length,2);assert(g.passed.has(0));
 g.act(2,'finish');assert.equal(g.table.length,0);assert.equal(g.attacker,1);assert.equal(g.defender,2);
});
test('Трое: перевод к следующему игроку, затем ещё один перевод',()=>{
 const g=triple('transfer');g.hands[0].push('6♥');
 g.act(0,'attack','6♠');g.act(1,'transfer','6♦');assert.equal(g.attacker,1);assert.equal(g.defender,2);
 g.act(2,'transfer','6♣');assert.equal(g.attacker,2);assert.equal(g.defender,0);assert.equal(g.table.length,3);
});
test('Трое: после взятия атакует следующий за защищавшимся',()=>{
 const g=triple();g.act(0,'attack','6♠');g.act(1,'take');g.act(2,'attack','6♣');
 assert(g.hands[1].includes('6♠'));assert(g.hands[1].includes('6♣'));assert.equal(g.attacker,2);assert.equal(g.defender,0);
});
test('Трое: победивший выбывает, остальные продолжают, последнему проигрыш',()=>{
 const g=triple();g.deck=[];g.hands=[['6♠'],['7♠','8♣'],['A♥']];g.limit=2;
 g.act(0,'attack','6♠');g.act(1,'defend','7♠',0);
 assert.deepEqual(g.finished,[0]);assert.deepEqual(g.active,[1,2]);assert.equal(g.attacker,1);assert.equal(g.defender,2);
 g.act(1,'attack','8♣');g.act(2,'defend','A♥',0);assert.equal(g.phase,'over');assert.equal(g.result.draw,true);assert.deepEqual(g.result.winners,[0]);
 const h=triple();h.deck=[];h.hands=[['6♠'],['7♠','8♣'],['A♥']];h.limit=2;
 h.act(0,'attack','6♠');h.act(1,'defend','7♠',0);h.act(1,'attack','8♣');h.act(2,'take');
 assert.equal(h.phase,'over');assert.equal(h.result.loser,2);assert.deepEqual(h.result.winners,[0,1]);
});
test('200 случайных полных партий на троих: нет зависания, все 36 карт сохраняются',()=>{
 for(const mode of ['classic','transfer'])for(let i=0;i<100;i++){
  const g=new Durak(mode,undefined,3);
  for(let turn=0;turn<2500&&g.phase!=='over';turn++){
   const choices=[];
   for(let p=0;p<3;p++){const a=g.actions(p);
    for(const c of a.attack)choices.push([p,'attack',c]);
    for(const d of a.defend)choices.push([p,'defend',d.card,d.target]);
    for(const c of a.transfer)choices.push([p,'transfer',c]);
    if(a.finish)choices.push([p,'finish']);if(a.take)choices.push([p,'take']);
   }
   assert(choices.length,'game stuck');
   g.act(...choices[Math.floor(Math.random()*choices.length)]);
   const cards=[...g.deck,...g.hands.flat(),...g.discard,...g.table.flatMap(t=>[t.attack,...(t.cover?[t.cover]:[])])];
   assert.equal(cards.length,36);assert.equal(new Set(cards).size,36);
  }
  assert.equal(g.phase,'over','game did not finish');
 }
});
