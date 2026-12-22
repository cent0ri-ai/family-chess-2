'use strict';
const {randomBytes}=require('node:crypto');
const {Durak}=require('./durak');
module.exports=function attachDurak(io){
 const ns=io.of('/durak'),rooms=new Map();
 const makeCode=()=>randomBytes(4).toString('hex').toUpperCase();
 const players=r=>r.players.map(Boolean);
 const ready=r=>r.started&&r.game.active.every(p=>!!r.players[p]);
 function publish(r){
  if(r.players.every(Boolean))r.started=true;
  for(let p=0;p<r.players.length;p++){
   const s=ns.sockets.get(r.players[p]);
   if(s)s.emit('state',{...r.game.snapshot(p),players:players(r),started:r.started,ready:ready(r)});
  }
 }
 function leave(s){
  const r=rooms.get(s.data.room),p=s.data.player;
  if(r&&r.players[p]===s.id){r.players[p]=null;publish(r);}s.data={};
 }
 function join(s,id,token){
  const r=rooms.get(id);if(!r)return s.emit('errorMessage','Комната не найдена');
  let p=r.tokens.findIndex(t=>t&&t===token);
  if(p<0){if(s.data.room===id)return s.emit('errorMessage','Вы уже в комнате');p=r.tokens.findIndex(t=>!t);}
  if(p<0)return s.emit('errorMessage','Комната заполнена');
  if(!r.tokens[p])r.tokens[p]=randomBytes(24).toString('hex');
  if(s.data.room!==id)leave(s);
  const previous=ns.sockets.get(r.players[p]);
  if(previous&&previous.id!==s.id){previous.data={};previous.emit('errorMessage','Место открыто в другом окне');previous.disconnect(true);}
  r.players[p]=s.id;s.data={room:id,player:p,token:r.tokens[p]};
  s.emit('joined',{room:id,player:p,token:r.tokens[p],mode:r.game.mode,count:r.game.count});publish(r);
 }
 ns.on('connection',s=>{
  s.on('create',(data={})=>{
   const mode=data?.mode,count=data?.count??2;
   if(!['classic','transfer'].includes(mode)||![2,3].includes(count))return s.emit('errorMessage','Выберите режим и количество игроков');
   let id=makeCode();while(rooms.has(id))id=makeCode();
   rooms.set(id,{game:new Durak(mode,undefined,count),tokens:Array(count).fill(null),players:Array(count).fill(null),started:false});join(s,id,null);
  });
  s.on('join',(data={})=>{
   const id=typeof data?.room==='string'?data.room.toUpperCase():'';
   if(!/^[A-F0-9]{8}$/.test(id))return s.emit('errorMessage','Неверный код');
   join(s,id,typeof data.token==='string'?data.token:null);
  });
  s.on('action',(data={})=>{
   const {room:id,player:p,token}=s.data,r=rooms.get(id);
   if(!r||r.tokens[p]!==token||r.players[p]!==s.id)return;
   if(!ready(r))return s.emit('errorMessage','Дождитесь всех участников');
   try{r.game.act(p,data?.type,data?.card,data?.target);publish(r);}catch(e){s.emit('errorMessage',e.message);}
  });
  s.on('rematch',()=>{
   const r=rooms.get(s.data.room),p=s.data.player;
   if(!r||r.players[p]!==s.id||r.tokens[p]!==s.data.token||r.game.phase!=='over'||!r.players.every(Boolean))return;
   r.game=new Durak(r.game.mode,undefined,r.game.count);publish(r);
  });
  s.on('disconnect',()=>leave(s));
 });
};
