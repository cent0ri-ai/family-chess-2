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
 constructor(mode='classic',deck=shuffle(deck36())){
  if(!['classic','transfer'].includes(mode))throw Error('Неизвестный режим');
  this.mode=mode; this.deck=[...deck];this.trumpCard=this.deck.at(-1);this.trump=suit(this.trumpCard);
  this.hands=[[],[]];this.table=[];this.discard=[];this.phase='play';this.result=null;
  for(let i=0;i<6;i++)for(let p=0;p<2;p++)this.hands[p].push(this.deck.shift());
  const minTrump=h=>Math.min(...h.filter(c=>suit(c)===this.trump).map(c=>ranks.indexOf(rank(c))),99);
  this.attacker=minTrump(this.hands[0])<=minTrump(this.hands[1])?0:1;
  this.limit=Math.min(6,this.hands[this.defender].length);this.round=1;
 }
 get defender(){return 1-this.attacker;}
 get allCovered(){return this.table.length>0&&this.table.every(t=>t.cover);}
 actions(p){
  const hand=this.hands[p]||[], empty={attack:[],defend:[],transfer:[],take:false,finish:false};
  if(this.phase==='over'||![0,1].includes(p))return empty;
  const tableRanks=new Set(this.table.flatMap(t=>[rank(t.attack),...(t.cover?[rank(t.cover)]:[])]));
  if(p===this.attacker){
   return {...empty,attack:this.table.length<this.limit?hand.filter(c=>!this.table.length||tableRanks.has(rank(c))):[],
      finish:this.phase==='pickup'||this.allCovered};
  }
  if(this.phase==='pickup'||!this.table.length)return empty;
  const defend=this.table.flatMap((t,i)=>t.cover?[]:hand.filter(c=>beats(c,t.attack,this.trump)).map(card=>({card,target:i})));
  const transfer=this.mode==='transfer'&&this.table.every(t=>!t.cover&&rank(t.attack)===rank(this.table[0].attack))&&this.table.length<Math.min(6,this.hands[this.attacker].length)
    ?hand.filter(c=>rank(c)===rank(this.table[0].attack)):[];
  return {...empty,defend,transfer,take:!this.allCovered};
 }
 act(p,action,card,target){
  const legal=this.actions(p);
  const spend=()=>this.hands[p].splice(this.hands[p].indexOf(card),1);
  if(action==='attack'&&legal.attack.includes(card)){spend();this.table.push({attack:card,cover:null});}
  else if(action==='defend'&&legal.defend.some(d=>d.card===card&&d.target===target)){spend();this.table[target].cover=card;}
  else if(action==='transfer'&&legal.transfer.includes(card)){
   spend();this.table.push({attack:card,cover:null});this.attacker=p;this.limit=Math.min(6,this.hands[this.defender].length);
  }
  else if(action==='take'&&legal.take){this.phase='pickup';}
  else if(action==='finish'&&legal.finish){this.finishRound();}
  else throw Error('Этот ход сейчас недоступен');
  // No point forcing a click if the attacker has no playable card.
  if(this.phase!=='over'&&this.actions(this.attacker).finish&&!this.actions(this.attacker).attack.length)this.finishRound();
 }
 finishRound(){
  const a=this.attacker,d=this.defender,pickup=this.phase==='pickup';
  const cards=this.table.flatMap(t=>[t.attack,...(t.cover?[t.cover]:[])]);
  if(pickup)this.hands[d].push(...cards);else this.discard.push(...cards);
  this.table=[];
  for(const p of [a,d])while(this.hands[p].length<6&&this.deck.length)this.hands[p].push(this.deck.shift());
  if(!this.deck.length&&this.hands.some(h=>!h.length)){
   this.phase='over';this.result=this.hands.every(h=>!h.length)?{draw:true}:{winner:this.hands[0].length?1:0};return;
  }
  this.phase='play';this.attacker=pickup?a:d;this.limit=Math.min(6,this.hands[this.defender].length);this.round++;
 }
 snapshot(p){
  const hand=[...this.hands[p]].sort((a,b)=>suits.indexOf(suit(a))-suits.indexOf(suit(b))||ranks.indexOf(rank(a))-ranks.indexOf(rank(b)));
  return {mode:this.mode,trump:this.trump,trumpCard:this.deck.length?this.trumpCard:null,deckCount:this.deck.length,
   hand,opponentCount:this.hands[1-p].length,table:this.table.map(t=>({...t})),discardCount:this.discard.length,
   attacker:this.attacker,phase:this.phase,result:this.result,round:this.round,actions:this.actions(p)};
 }
}
module.exports={Durak,deck36,beats};
