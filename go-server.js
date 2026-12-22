'use strict';
const {randomBytes}=require('node:crypto');
const {GoGame}=require('./go-game');
module.exports=function attachGo(io){
 const ns=io.of('/go'),rooms=new Map();
 function publish(r){for(let p=1;p<3;p++){const s=ns.sockets.get(r.players[p]);if(s)s.emit('state',{...r.game.snapshot(),players:[false,!!r.players[1],!!r.players[2]]});}}
 function leave(s){const r=rooms.get(s.data.room),p=s.data.player;if(r&&r.players[p]===s.id){r.players[p]=null;publish(r);}s.data={};}
 function join(s,id,token){
  const r=rooms.get(id);if(!r)return s.emit('errorMessage','Комната не найдена');
  let p=r.tokens.findIndex(t=>t&&t===token);
  if(p<0){if(s.data.room===id)return s.emit('errorMessage','Вы уже в комнате');p=r.tokens.findIndex((t,i)=>i>0&&!t);}
  if(p<1)return s.emit('errorMessage','Комната заполнена');
  if(!r.tokens[p])r.tokens[p]=randomBytes(24).toString('hex');
  if(s.data.room!==id)leave(s);
  const old=ns.sockets.get(r.players[p]);
  if(old&&old.id!==s.id){old.data={};old.emit('errorMessage','Место открыто в другом окне');old.disconnect(true);}
  r.players[p]=s.id;s.data={room:id,player:p,token:r.tokens[p]};
  s.emit('joined',{room:id,player:p,token:r.tokens[p],size:r.game.size});publish(r);
 }
 ns.on('connection',s=>{
  s.on('create',(data={})=>{
   if(![9,13,19].includes(data?.size))return s.emit('errorMessage','Выберите размер доски');
   let id=randomBytes(4).toString('hex').toUpperCase();while(rooms.has(id))id=randomBytes(4).toString('hex').toUpperCase();
   rooms.set(id,{game:new GoGame(data.size),tokens:[null,null,null],players:[null,null,null]});join(s,id,null);
  });
  s.on('join',(data={})=>{
   const id=typeof data?.room==='string'?data.room.toUpperCase():'';
   if(!/^[A-F0-9]{8}$/.test(id))return s.emit('errorMessage','Неверный код');
   join(s,id,typeof data.token==='string'?data.token:null);
  });
  s.on('action',(data={})=>{
   const r=rooms.get(s.data.room),p=s.data.player;
   if(!r||r.players[p]!==s.id||r.tokens[p]!==s.data.token)return;
   if(!r.players[1]||!r.players[2])return s.emit('errorMessage','Дождитесь соперника');
   try{r.game.act(p,data?.type,data?.index);publish(r);}catch(e){s.emit('errorMessage',e.message);}
  });
  s.on('rematch',()=>{
   const r=rooms.get(s.data.room),p=s.data.player;
   if(!r||r.players[p]!==s.id||r.tokens[p]!==s.data.token||r.game.phase!=='over'||!r.players[1]||!r.players[2])return;
   r.game=new GoGame(r.game.size);publish(r);
  });
  s.on('disconnect',()=>leave(s));
 });
};
