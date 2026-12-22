'use strict';
const socket=io('/go'),$=id=>document.getElementById(id);
let room=null,player=null,state=null,selected=null;
const key=id=>'family-go-token-'+id,query=new URLSearchParams(location.search).get('room');
function join(id){id=id.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(id))return $('error').textContent='Введите восьмизначный код';socket.emit('join',{room:id,token:localStorage.getItem(key(id))});}
$('create').onclick=()=>socket.emit('create',{size:Number($('size').value)});$('join').onclick=()=>join($('room').value);$('otherRoom').onclick=()=>$('roomSetup').hidden=!$('roomSetup').hidden;
socket.on('connect',()=>{if(room||query)join(room||query);else $('status').textContent='Создайте комнату или введите код.';});
socket.on('disconnect',()=>{$('status').textContent='Переподключение…';render();});
socket.on('joined',data=>{
 room=data.room;player=data.player;localStorage.setItem(key(room),data.token);$('room').value=room;$('size').value=data.size;
 history.replaceState(null,'','?room='+room);$('roomSetup').hidden=true;$('otherRoom').hidden=false;
 const a=document.createElement('a');a.textContent='Комната '+room+' · приглашение';a.href=location.origin+'/go.html?room='+room;
 const b=document.createElement('button');b.textContent='Копировать';b.style.marginLeft='8px';b.onclick=async()=>{try{await navigator.clipboard.writeText(a.href);b.textContent='Скопировано';}catch{$('error').textContent='Удержите ссылку для копирования';}};$('invite').replaceChildren(a,b);selected=null;
});
socket.on('state',data=>{state=data;selected=null;$('error').textContent='';render();});
socket.on('errorMessage',m=>{$('error').textContent=m;});
function act(type,index){if(socket.connected)socket.emit('action',{type,index});}
$('place').onclick=()=>act('place',selected);$('pass').onclick=()=>act('pass');$('resign').onclick=()=>{if(confirm('Сдаться в этой партии?'))act('resign');};$('approve').onclick=()=>act('approve');$('resume').onclick=()=>act('resume');$('rematch').onclick=()=>socket.emit('rematch');
function render(){
 if(!state)return;$('game').hidden=false;
 const s=state,n=s.size,ready=socket.connected&&s.players[1]&&s.players[2],play=s.phase==='play',review=s.phase==='score',myTurn=ready&&play&&s.turn===player,ended=s.phase==='over';
 const color=p=>p===1?'Чёрные':'Белые';$('color').textContent=color(player);$('black').textContent=s.captures[1];$('white').textContent=s.captures[2];
 $('status').textContent=!socket.connected?'Переподключение…':!ready?'Ожидаем второго игрока':ended?(s.result.winner===player?'Вы победили!':s.result.winner===0?'Ничья':'Соперник победил!'):review?'Подсчёт очков · подтвердите вдвоём':(myTurn?'Ваш ход':'Ход соперника')+' · '+color(s.turn);
 $('goBoard').style.setProperty('--n',n);
 $('goBoard').replaceChildren(...s.board.map((v,i)=>{
  const x=i%n,y=Math.floor(i/n),b=document.createElement('button');b.className='point '+(x===0?'left ':'')+(x===n-1?'right ':'')+(y===0?'top ':'')+(y===n-1?'bottom ':'')+(selected===i?'selected':'');b.setAttribute('aria-label',(x+1)+', '+(y+1)+(v?' '+color(v):' свободно'));
  if(v){const c=document.createElement('span');c.className='stone '+(v===1?'black':'white')+(s.dead.includes(i)?' dead':'')+(s.last===i?' last':'');b.append(c);}
  else{const stars=n===9?[2,4,6]:n===13?[3,6,9]:[3,9,15];if(stars.includes(x)&&stars.includes(y)){const star=document.createElement('span');star.className='star';b.append(star);}}
  b.disabled=!(myTurn&&!v||ready&&review&&v);
  b.onclick=()=>{if(review)act('mark',i);else{selected=i;render();}};return b;
 }));
 $('place').hidden=!play;$('place').disabled=!myTurn||selected===null;$('pass').hidden=!play;$('pass').disabled=!myTurn;$('resign').hidden=ended;$('resign').disabled=!ready;
 $('approve').hidden=!review;$('approve').disabled=!ready||s.approved[player];$('resume').hidden=!review;$('resume').disabled=!ready;$('rematch').hidden=!ended;$('rematch').disabled=!ready;
 const score=s.score||s.result;
 $('tip').textContent=review?'Чёрные '+score.black+' · Белые '+score.white+' · Подтвердили: '+Number(s.approved[1]+s.approved[2])+'/2. Нажмите на мёртвую группу, чтобы исключить её из счёта.':ended?(score.resigned?'Партия завершена сдачей.':'Счёт: '+score.black+' : '+score.white):myTurn?'Выберите свободное пересечение и подтвердите ход.':'Ожидайте соперника.';
}
