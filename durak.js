'use strict';
const {randomInt}=require('node:crypto');
const ranks=['6','7','8','9','10','J','Q','K','A'];
const suits=['♠','♥','♦','♣'];
const deck36=()=>suits.flatMap(s=>ranks.map(r=>r+s));
const rank=c=>c.slice(0,-1), suit=c=>c.slice(-1);
function shuffle(cards){
 const a=[...cards];
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
function beats(card,attack,trump){
 return suit(card)===suit(attack)?ranks.indexOf(rank(card))>ranks.indexOf(rank(attack)):suit(card)===trump;
}
class Durak{
 constructor(mode='classic',deck=shuffle(deck36()),count=2){
  if(!['classic','transfer'].includes(mode))throw Error('Неизвестный режим');
  if(![2,3].includes(count))throw Error('Доступно 2 или 3 игрока');
  this.mode=mode;this.count=count;this.deck=[...deck];this.trumpCard=this.deck.at(-1);this.trump=suit(this.trumpCard);
  this.hands=Array.from({length:count},()=>[]);this.active=Array.from({length:count},(_,i)=>i);
  this.finished=[];this.table=[];this.discard=[];this.phase='play';this.result=null;this.passed=new Set();
  for(let i=0;i<6;i++)for(let p=0;p<count;p++)this.hands[p].push(this.deck.shift());
  const minTrump=h=>Math.min(...h.filter(c=>suit(c)===this.trump).map(c=>ranks.indexOf(rank(c))),99);
  this.attacker=this.active.reduce((a,p)=>minTrump(this.hands[p])<minTrump(this.hands[a])?p:a,0);
  this.limit=Math.min(6,this.hands[this.defender].length);this.round=1;
 }
 nextSeat(p,list=this.active){for(let i=1;i<=this.count;i++){const j=(p+i)%this.count;if(list.includes(j))return j;}return null;}
 get defender(){return this.nextSeat(this.attacker);}
 get attackers(){return this.active.filter(p=>p!==this.defender);}
 get allCovered(){return this.table.length>0&&this.table.every(t=>t.cover);}
 actions(p){
  const hand=this.hands[p]||[], empty={attack:[],defend:[],transfer:[],take:false,finish:false};
  if(this.phase==='over'||!this.active.includes(p))return empty;
  const tableRanks=new Set(this.table.flatMap(t=>[rank(t.attack),...(t.cover?[rank(t.cover)]:[])]));
  if(p!==this.defender){
   if(this.passed.has(p))return empty;
   return {...empty,attack:this.table.length<this.limit&&(this.table.length||p===this.attacker)?hand.filter(c=>!this.table.length||tableRanks.has(rank(c))):[],
      finish:this.phase==='pickup'||this.allCovered};
  }
  if(this.phase==='pickup'||!this.table.length)return empty;
  const defend=this.table.flatMap((t,i)=>t.cover?[]:hand.filter(c=>beats(c,t.attack,this.trump)).map(card=>({card,target:i})));
  const next=this.nextSeat(p);
  const transfer=this.mode==='transfer'&&this.table.every(t=>!t.cover&&rank(t.attack)===rank(this.table[0].attack))&&this.table.length<Math.min(6,this.hands[next].length)
    ?hand.filter(c=>rank(c)===rank(this.table[0].attack)):[];
  return {...empty,defend,transfer,take:!this.allCovered};
 }
 act(p,action,card,target){
  const legal=this.actions(p);
  const spend=()=>this.hands[p].splice(this.hands[p].indexOf(card),1);
  if(action==='attack'&&legal.attack.includes(card)){spend();this.table.push({attack:card,cover:null});this.passed.clear();}
  else if(action==='defend'&&legal.defend.some(d=>d.card===card&&d.target===target)){spend();this.table[target].cover=card;this.passed.clear();}
  else if(action==='transfer'&&legal.transfer.includes(card)){
   spend();this.table.push({attack:card,cover:null});this.attacker=p;this.limit=Math.min(6,this.hands[this.defender].length);this.passed.clear();
  }
  else if(action==='take'&&legal.take){this.phase='pickup';this.passed.clear();}
  else if(action==='finish'&&legal.finish){this.passed.add(p);}
  else throw Error('Этот ход сейчас недоступен');
  if(this.phase!=='over'&&(this.phase==='pickup'||this.allCovered)&&this.attackers.every(p=>this.passed.has(p)||!this.actions(p).attack.length))this.finishRound();
 }
 finishRound(){
  const a=this.attacker,d=this.defender,pickup=this.phase==='pickup';
  const cards=this.table.flatMap(t=>[t.attack,...(t.cover?[t.cover]:[])]);
  if(pickup)this.hands[d].push(...cards);else this.discard.push(...cards);
  this.table=[];this.passed.clear();
  // Lead attacker draws first; all other attackers clockwise; defender last.
  const order=[a];let p=this.nextSeat(a);
  while(p!==a){if(p!==d)order.push(p);p=this.nextSeat(p);}
  order.push(d);
  for(const p of order)while(this.hands[p].length<6&&this.deck.length)this.hands[p].push(this.deck.shift());
  if(!this.deck.length){
   const out=this.active.filter(p=>!this.hands[p].length);
   const still=this.active.filter(p=>this.hands[p].length);
   if(still.length===0){
    this.phase='over';this.result={draw:true,drawPlayers:[...out],winners:[...this.finished]};this.active=[];return;
   }
   this.finished.push(...out);this.active=still;
   if(still.length===1){this.phase='over';this.result={loser:still[0],winners:[...this.finished],winner:this.count===2?this.finished[0]:null};return;}
  }
  this.phase='play';
  this.attacker=!pickup&&this.active.includes(d)?d:this.nextSeat(d);
  this.limit=Math.min(6,this.hands[this.defender].length);this.round++;
 }
 snapshot(p){
  const hand=[...this.hands[p]].sort((a,b)=>suits.indexOf(suit(a))-suits.indexOf(suit(b))||ranks.indexOf(rank(a))-ranks.indexOf(rank(b)));
  return {mode:this.mode,count:this.count,trump:this.trump,trumpCard:this.deck.length?this.trumpCard:null,deckCount:this.deck.length,
   hand,...(this.count===2?{opponentCount:this.hands[1-p].length}:{}),opponents:this.hands.flatMap((h,i)=>i===p?[]:[{player:i,count:h.length}]),
   table:this.table.map(t=>({...t})),discardCount:this.discard.length,attacker:this.attacker,defender:this.defender,
   active:[...this.active],finished:[...this.finished],passed:[...this.passed],phase:this.phase,result:this.result,round:this.round,actions:this.actions(p)};
 }
}
module.exports={Durak,deck36,beats};
