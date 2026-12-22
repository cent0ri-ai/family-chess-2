'use strict';
class GoGame{
 constructor(size=9){
  if(![9,13,19].includes(size))throw Error('Размер доски 9, 13 или 19');
  this.size=size;this.board=Array(size*size).fill(0);this.turn=1;this.phase='play';this.passes=0;this.history=new Set([this.board.join('')]);this.captures=[0,0,0];this.dead=new Set();this.approved=[false,false,false];this.komi=7.5;this.last=null;this.result=null;
 }
 neighbors(i){
  const n=this.size,x=i%n,y=Math.floor(i/n),out=[];
  if(x>0)out.push(i-1);if(x<n-1)out.push(i+1);if(y>0)out.push(i-n);if(y<n-1)out.push(i+n);return out;
 }
 group(i,b=this.board){
  const c=b[i],stones=new Set([i]),liberties=new Set(),stack=[i];
  while(stack.length){for(const j of this.neighbors(stack.pop())){
   if(!b[j])liberties.add(j);else if(b[j]===c&&!stones.has(j)){stones.add(j);stack.push(j);}
  }}
  return {stones,liberties};
 }
 validIndex(i){return Number.isInteger(i)&&i>=0&&i<this.board.length;}
 act(p,type,index){
  if(![1,2].includes(p)||this.phase==='over')throw Error('Партия завершена');
  if(type==='resign'){this.phase='over';this.result={winner:3-p,resigned:p};return;}
  if(this.phase==='score'){
   if(type==='mark'&&this.validIndex(index)&&this.board[index]){
    const g=this.group(index),remove=this.dead.has(index);
    for(const i of g.stones)remove?this.dead.delete(i):this.dead.add(i);
    this.approved=[false,false,false];return;
   }
   if(type==='approve'){
    this.approved[p]=true;
    if(this.approved[1]&&this.approved[2]){this.result=this.score();this.phase='over';}
    return;
   }
   if(type==='resume'){this.phase='play';this.passes=0;this.dead.clear();this.approved=[false,false,false];return;}
   throw Error('Отметьте мёртвые группы или продолжите игру');
  }
  if(p!==this.turn)throw Error('Сейчас не ваш ход');
  if(type==='pass'){
   this.passes++;this.turn=3-p;this.last=null;
   if(this.passes===2){this.phase='score';this.approved=[false,false,false];this.dead.clear();}
   return;
  }
  if(type!=='place'||!this.validIndex(index)||this.board[index])throw Error('Выберите свободное пересечение');
  const b=[...this.board];b[index]=p;let captured=0;
  for(const j of this.neighbors(index)){
   if(b[j]!==3-p)continue;
   const g=this.group(j,b);
   if(!g.liberties.size)for(const k of g.stones){b[k]=0;captured++;}
  }
  if(!this.group(index,b).liberties.size)throw Error('Самоубийственный ход запрещён');
  const key=b.join('');if(this.history.has(key))throw Error('Нельзя повторять предыдущую позицию (ко)');
  this.history.add(key);this.board=b;this.turn=3-p;this.passes=0;this.last=index;this.captures[p]+=captured;
 }
 score(){
  const b=[...this.board];for(const i of this.dead)b[i]=0;
  const totals=[0,0,0],seen=new Set();let neutral=0;
  for(let i=0;i<b.length;i++){
   if(b[i]){totals[b[i]]++;continue;}
   if(seen.has(i))continue;
   const area=[i],adj=new Set();seen.add(i);
   for(let k=0;k<area.length;k++)for(const j of this.neighbors(area[k])){
    if(b[j])adj.add(b[j]);else if(!seen.has(j)){seen.add(j);area.push(j);}
   }
   if(adj.size===1)totals[[...adj][0]]+=area.length;else neutral+=area.length;
  }
  totals[2]+=this.komi;return {black:totals[1],white:totals[2],neutral,winner:totals[1]===totals[2]?0:totals[1]>totals[2]?1:2};
 }
 snapshot(){return {size:this.size,board:[...this.board],turn:this.turn,phase:this.phase,passes:this.passes,captures:[...this.captures],dead:[...this.dead],approved:[...this.approved],komi:this.komi,last:this.last,result:this.result,score:this.phase==='score'?this.score():null};}
}
module.exports={GoGame};
