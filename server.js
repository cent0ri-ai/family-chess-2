const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Chess } = require('chess.js');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
require('./durak-server')(io);
require('./go-server')(io);
const rooms = new Map();
app.use('/vendor/chess',express.static(require('node:path').join(__dirname,'node_modules','chess.js','dist','esm')));
app.use('/vendor/three',express.static(require('node:path').join(__dirname,'node_modules','three','build')));
app.use(express.static('public'));
app.get('/health', (_req,res)=>res.json({ok:true}));
const code = () => crypto.randomBytes(4).toString('hex').toUpperCase();
const snapshot = room => ({
  fen:room.game.fen(),turn:room.game.turn(),history:room.game.history(),
  gameOver:room.game.isGameOver(),check:room.game.isCheck(),
  checkmate:room.game.isCheckmate(),draw:room.game.isDraw(),
  players:{w:!!room.players.w,b:!!room.players.b}
});
function publish(id){ const room=rooms.get(id);if(room)io.to(id).emit('state',snapshot(room)); }
function join(socket,id,token){
 const room=rooms.get(id);
 if(!room){socket.emit('errorMessage','Комната не найдена');return;}
 let color=Object.keys(room.tokens).find(k=>room.tokens[k]===token);
 if(!color){color=!room.tokens.w?'w':!room.tokens.b?'b':null;if(!color){socket.emit('errorMessage','Комната заполнена');return;}token=crypto.randomBytes(24).toString('hex');room.tokens[color]=token;}
 if(socket.data.room)socket.leave(socket.data.room);
 socket.join(id);socket.data={room:id,color,token};
 room.players[color]=socket.id;
 socket.emit('joined',{room:id,color,token});
 publish(id);
}
io.on('connection',socket=>{
 socket.on('create',()=>{
   const id=code();
   rooms.set(id,{game:new Chess(),tokens:{},players:{w:null,b:null}});
   join(socket,id,null);
 });
 socket.on('join',({room,token}={})=>{
   if(typeof room!=='string'||!/^[A-F0-9]{8}$/.test(room.toUpperCase()))return socket.emit('errorMessage','Неверный код');
   join(socket,room.toUpperCase(),typeof token==='string'?token:null);
 });
 socket.on('move',({from,to,promotion}={})=>{
   const {room:id,color,token}=socket.data||{},room=rooms.get(id);
   if(!room||room.tokens[color]!==token||room.players[color]!==socket.id)return;
   if(room.game.isGameOver()||room.game.turn()!==color)return socket.emit('errorMessage','Сейчас не ваш ход');
   if(typeof from!=='string'||typeof to!=='string'||!(/^[a-h][1-8]$/.test(from)&&/^[a-h][1-8]$/.test(to)))return;
   try{const move=room.game.move({from,to,promotion:['q','r','b','n'].includes(promotion)?promotion:'q'});if(move)publish(id);}
   catch{socket.emit('errorMessage','Недопустимый ход');}
 });
 socket.on('disconnect',()=>{
   const {room:id,color}=socket.data||{},room=rooms.get(id);
   if(room&&room.players[color]===socket.id){room.players[color]=null;publish(id);}
 });
});
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Family Chess listening'));
