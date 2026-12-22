'use strict';
const socket=io('/durak'), $=id=>document.getElementById(id);
let room=null,player=null,state=null,selected=null;
const key=id=>'family-durak-token-'+id;
const query=new URLSearchParams(location.search).get('room');
function join(id){id=id.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(id))return $('error').textContent='Введите восьмизначный код';socket.emit('join',{room:id,token:localStorage.getItem(key(id))});}
$('create').onclick=()=>socket.emit('create',{mode:$('mode').value,count:Number($('countPlayers').value)});
$('join').onclick=()=>join($('room').value);
$('otherRoom').onclick=()=>{$('roomSetup').hidden=!$('roomSetup').hidden;};
socket.on('connect',()=>{if(room||query)join(room||query);else $('status').textContent='Создайте комнату или введите код.';});
socket.on('disconnect',()=>{$('status').textContent='Соединение потеряно. Переподключение…';render();});
socket.on('joined',data=>{
 room=data.room;player=data.player;localStorage.setItem(key(room),data.token);$('room').value=room;$('mode').value=data.mode;$('countPlayers').value=data.count;
 history.replaceState(null,'','?room='+room);
 $('roomSetup').hidden=true;$('otherRoom').hidden=false;
 $('invite').replaceChildren();const a=document.createElement('a');a.textContent='Комната '+room+' · приглашение';a.href=location.origin+'/durak.html?room='+room;$('invite').append(a);
 const b=document.createElement('button');b.textContent='Копировать';b.style.marginLeft='8px';b.onclick=async()=>{try{await navigator.clipboard.writeText(a.href);b.textContent='Скопировано';}catch{$('error').textContent='Удержите ссылку для копирования';}};$('invite').append(b);
 $('error').textContent='';selected=null;
});
socket.on('state',data=>{state=data;selected=null;$('error').textContent='';render();});
socket.on('errorMessage',message=>{$('error').textContent=message;});
function card(c,click,extra=''){
 const e=document.createElement(click?'button':'div');e.className='card '+(['♥','♦'].includes(c.slice(-1))?'red ':'')+extra;
 const r=document.createElement('span');r.textContent=c.slice(0,-1);const s=document.createElement('span');s.className='suit';s.textContent=c.slice(-1);e.append(r,s);e.setAttribute('aria-label',c);if(click)e.onclick=click;return e;
}
function act(type,target){if(!socket.connected)return;socket.emit('action',{type,card:selected,target});}
$('attack').onclick=()=>act('attack');$('transfer').onclick=()=>act('transfer');$('take').onclick=()=>act('take');$('finish').onclick=()=>act('finish');$('rematch').onclick=()=>socket.emit('rematch');
function render(){
 if(!state)return;$('game').hidden=false;
 const s=state,a=s.actions,ready=socket.connected&&s.ready&&s.phase!=='over',isDefender=s.defender===player,isLead=s.attacker===player,active=s.active.includes(player);
 const mode=s.mode==='transfer'?'Переводной':'Подкидной',who=p=>'Игрок '+(p+1);
 $('deck').textContent=s.deckCount;$('trump').textContent=s.trumpCard||s.trump;$('round').textContent=s.round;
 $('count').textContent='· '+s.hand.length+' · '+who(player);
 let result=s.result?(s.result.winners?.includes(player)?'Вы победили!':s.result.draw?'Ничья!':s.result.loser===player?'Вы проиграли':'Партия завершена'):'';
 $('status').textContent=!socket.connected?'Соединение потеряно…':s.phase==='over'?result:!s.ready?('Ожидаем участников · '+s.players.filter(Boolean).length+'/'+s.count):!active?'Вы уже победили! Остальные продолжают.':mode+' · '+(s.phase==='pickup'?(isDefender?'Вы берёте':who(s.defender)+' берёт'):isDefender?'Вы защищаетесь':isLead?'Вы атакуете':'Вы можете подкидывать');
 $('opponents').replaceChildren(...s.opponents.map(o=>{
  const row=document.createElement('div');row.className='opponent';
  const name=document.createElement('span');name.textContent=who(o.player)+(s.finished.includes(o.player)?' · победил':!s.players[o.player]?' · нет связи':o.player===s.defender?' · отбивается':o.player===s.attacker?' · ходит':'');
  const backs=document.createElement('span');backs.replaceChildren(...Array.from({length:Math.min(10,o.count)},()=>{const d=document.createElement('i');d.className='back';d.setAttribute('aria-hidden','true');return d;}));
  const count=document.createElement('b');count.textContent=o.count+' карт';row.append(name,backs,count);return row;
 }));
 $('table').replaceChildren(...s.table.map((t,i)=>{const p=document.createElement('div');p.className='pair';const legal=ready&&a.defend.some(d=>d.card===selected&&d.target===i);p.append(card(t.attack,legal?()=>act('defend',i):null,legal?'target':''));if(t.cover)p.append(card(t.cover,null,'cover'));return p;}));
 $('hand').replaceChildren(...s.hand.map(c=>card(c,()=>{if(!ready||!active)return;selected=selected===c?null:c;render();},c===selected?'selected':'')));
 $('attack').disabled=!ready||!a.attack.includes(selected);$('transfer').hidden=s.mode!=='transfer';$('transfer').disabled=!ready||!a.transfer.includes(selected);$('take').disabled=!ready||!a.take;$('finish').disabled=!ready||!a.finish;$('finish').textContent=s.passed.includes(player)?'Вы закончили':s.phase==='pickup'?'Закончить подкидку':'Бито';$('rematch').hidden=s.phase!=='over';$('rematch').disabled=!socket.connected||!s.players.every(Boolean);
 $('tip').textContent=s.phase==='over'?'Можно начать новую партию в той же комнате.':!ready?'Пригласите всех участников.':!active?'Ожидаем окончания партии.':!isDefender?(s.phase==='pickup'?'Можно подкинуть подходящие карты или закончить.':!s.table.length&&!isLead?'Ожидаем первого хода.':'Выберите подходящую карту. После защиты нажмите «Бито».'):s.phase==='pickup'?'Остальные игроки заканчивают подкидку.':'Выберите карту, затем непокрытую карту стола, или возьмите карты.';
}
