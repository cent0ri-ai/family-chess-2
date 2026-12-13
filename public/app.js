const socket=io();
const board=document.querySelector('#board'),status=document.querySelector('#status'),error=document.querySelector('#error'),invite=document.querySelector('#invite');
const roomInput=document.querySelector('#room'),promotion=document.querySelector('#promotion');
const glyph={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
let chess=new Chess(),color=null,room=null,selected=null,available=[],pending=null,gameOver=false,players={};
function tokenKey(id){return 'family-chess-token-'+id;}
function draw(){
 board.innerHTML='';
 const ranks=color==='b'?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
 const files=color==='b'?'hgfedcba':'abcdefgh';
 for(const rank of ranks)for(const file of files){
   const sq=file+rank,piece=chess.get(sq),button=document.createElement('button');
   button.type='button';button.className='square '+(((files.indexOf(file)+ranks.indexOf(rank))%2)?'dark':'light');
   if(selected===sq)button.classList.add('selected');
   if(available.some(m=>m.to===sq))button.classList.add('possible');
   button.textContent=piece?glyph[piece.color][piece.type]:'';
   button.setAttribute('aria-label',sq+(piece?' '+piece.color+' '+piece.type:''));
   button.onclick=()=>click(sq);
   board.append(button);
 }
}
function click(sq){
 if(!room||!color||gameOver||chess.turn()!==color||pending)return;
 const piece=chess.get(sq);
 if(selected&&available.some(m=>m.to===sq)){
   const choices=available.filter(m=>m.to===sq);
   if(choices.some(m=>m.flags.includes('p'))){pending={from:selected,to:sq};promotion.hidden=false;return;}
   socket.emit('move',{from:selected,to:sq});selected=null;available=[];draw();return;
 }
 if(piece&&piece.color===color){selected=sq;available=chess.moves({square:sq,verbose:true});}
 else{selected=null;available=[];}
 draw();
}
document.querySelectorAll('#promotion button').forEach(button=>button.onclick=()=>{
 if(!pending)return;
 socket.emit('move',{...pending,promotion:button.dataset.piece});
 pending=null;promotion.hidden=true;selected=null;available=[];draw();
});
document.querySelector('#create').onclick=()=>socket.emit('create');
document.querySelector('#join').onclick=()=>join(roomInput.value.trim().toUpperCase());
function join(id){if(!/^[A-F0-9]{8}$/.test(id)){error.textContent='Введите восьмизначный код комнаты';return;}socket.emit('join',{room:id,token:localStorage.getItem(tokenKey(id))});}
socket.on('connect',()=>{status.textContent='Подключено. Создайте комнату или присоединитесь.';if(room)join(room);});
socket.on('joined',data=>{
 room=data.room;color=data.color;localStorage.setItem(tokenKey(room),data.token);
 history.replaceState(null,'','?room='+room);
 roomInput.value=room;invite.innerHTML='';
 const a=document.createElement('a');a.href=location.origin+'/?room='+room;a.textContent='Ссылка для второго игрока';invite.append(a);
 selected=null;available=[];error.textContent='';draw();
});
socket.on('state',state=>{
 chess.load(state.fen);players=state.players;gameOver=state.gameOver;selected=null;available=[];
 const result=state.checkmate?'Мат! Победили '+(state.turn==='w'?'чёрные':'белые'):state.draw?'Ничья':state.gameOver?'Партия завершена':'';
 status.textContent=result||((state.turn==='w'?'Ход белых':'Ход чёрных')+(state.check?' — шах!':'')+(state.turn===color?' — ваш ход':' — ожидайте')+(players.w&&players.b?'':' · ожидаем второго игрока'));
 draw();
});
socket.on('errorMessage',msg=>{error.textContent=msg;});
const urlRoom=new URLSearchParams(location.search).get('room');
if(urlRoom){roomInput.value=urlRoom.toUpperCase();socket.on('connect',()=>join(urlRoom.toUpperCase()));}
draw();
