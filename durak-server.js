'use strict';
const {randomBytes}=require('node:crypto');
const {Durak}=require('./durak');
module.exports=function attachDurak(io){
 const ns=io.of('/durak'),rooms=new Map();
 const makeCode=()=>randomBytes(4).toString('hex').toUpperCase();
 const players=r=>r.players.map(Boolean);
 function publish(r){
  for(let p=0;p<2;p++){
   const s=ns.sockets.get(r.players[p]);
   if(s)s.emit('state',{...r.game.snapshot(p),players:players(r)});
  }
 }
 function leave(s){
  const r=rooms.get(s.data.room),p=s.data.player;
  if(r&&r.players[p]===s.id){r.players[p]=null;publish(r);}
  s.data={};
 }
 function join(s,id,token){
  const r=rooms.get(id);if(!r)return s.emit('errorMessage','Комната не найдена');
  let p=r.tokens.findIndex(t=>t&&t===token);
  if(p<0){
   if(s.data.room===id)return s.emit('errorMessage','Вы уже в комнате');
   p=r.tokens.findIndex(t=>!t);
  }
  if(p<0)return s.emit('errorMessage','Комната заполнена');
  if(!r.tokens[p])r.tokens[p]=randomBytes(24).toString('hex');
  if(s.data.room!==id)leave(s);
  const previous=ns.sockets.get(r.players[p]);
  if(previous&&previous.id!==s.id){previous.data={};previous.emit('errorMessage','Место открыто в другом окне');previous.disconnect(true);}
  r.players[p]=s.id;s.data={room:id,player:p,token:r.tokens[p]};
  s.emit('joined',{room:id,player:p,token:r.tokens[p],mode:r.game.mode});publish(r);
 }
 ns.on('connection',s=>{
  s.on('create',(data={})=>{
   const mode=data?.mode;if(!['classic','transfer'].includes(mode))return s.emit('errorMessage','Выберите режим');
   let id=makeCode();while(rooms.has(id))id=makeCode();
   rooms.set(id,{game:new Durak(mode),tokens:[null,null],players:[null,null]});
   join(s,id,null);
  });
  s.on('join',(data={})=>{
   const id=typeof data?.room==='string'?data.room.toUpperCase():'';
   if(!/^[A-F0-9]{8}$/.test(id))return s.emit('errorMessage','Неверный код');
   join(s,id,typeof data.token==='string'?data.token:null);
  });
  s.on('action',(data={})=>{
   const {room:id,player:p,token}=s.data,r=rooms.get(id);
   if(!r||r.tokens[p]!==token||r.players[p]!==s.id)return;
   if(!r.players.every(Boolean))return s.emit('errorMessage','Дождитесь второго игрока');
   try{r.game.act(p,data?.type,data?.card,data?.target);publish(r);}
   catch(e){s.emit('errorMessage',e.message);}
  });
  s.on('rematch',()=>{
   const r=rooms.get(s.data.room),p=s.data.player;
   if(!r||r.players[p]!==s.id||r.tokens[p]!==s.data.token||r.game.phase!=='over'||!r.players.every(Boolean))return;
   r.game=new Durak(r.game.mode);publish(r);
  });
  s.on('disconnect',()=>leave(s));
 });
};
