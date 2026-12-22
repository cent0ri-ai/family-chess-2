const test=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const net=require('node:net');
const {io}=require('socket.io-client');
const {once}=require('node:events');
const waitEvent=(s,event,predicate=()=>true)=>new Promise((resolve,reject)=>{
 const listener=data=>{if(predicate(data)){clearTimeout(timer);s.off(event,listener);resolve(data);}};
 const timer=setTimeout(()=>{s.off(event,listener);reject(Error('Timeout: '+event));},4000);
 s.on(event,listener);
});
test('HTTP + two card rooms, reconnect, rejected moves, chess still works',async t=>{
 const temp=net.createServer();await new Promise(r=>temp.listen(0,'127.0.0.1',r));const port=temp.address().port;await new Promise(r=>temp.close(r));
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(port)}});
 const base='http://127.0.0.1:'+port, sockets=[];
 t.after(()=>{for(const s of sockets)s.disconnect();child.kill();});
 await once(child.stdout,'data');
 assert.equal((await fetch(base+'/health')).status,200);
 assert.match(await (await fetch(base+'/')).text(),/durak.html/);
 assert.match(await (await fetch(base+'/durak.html')).text(),/Переводной/);
 async function connect(ns){const s=io(base+ns,{forceNew:true,reconnection:false});sockets.push(s);await waitEvent(s,'connect');return s;}
 for(const mode of ['classic','transfer']){
  const a=await connect('/durak'),b=await connect('/durak');
  let ja=waitEvent(a,'joined'),sa=waitEvent(a,'state');a.emit('create',{mode});
  const first=await ja,lobby=await sa;assert.equal(first.mode,mode);assert.equal(lobby.players.filter(Boolean).length,1);
  let jb=waitEvent(b,'joined'),sb=waitEvent(b,'state'),au=waitEvent(a,'state',s=>s.players.every(Boolean));
  b.emit('join',{room:first.room});const second=await jb;const [as,bs]=await Promise.all([au,sb]);assert.notEqual(first.player,second.player);
  assert(!as.hand.some(c=>bs.hand.includes(c)));assert.equal(bs.hand.length,6);
  const at=as.attacker===first.player?a:b,def=at===a?b:a,atState=at===a?as:bs,defState=at===a?bs:as;
  const rejected=waitEvent(at,'errorMessage');at.emit('action',{type:'attack',card:defState.hand[0]});assert.match(await rejected,/недоступен/);
  const atNext=waitEvent(at,'state'),defNext=waitEvent(def,'state');
  at.emit('action',{type:'attack',card:atState.actions.attack[0]});
  const [aa,dd]=await Promise.all([atNext,defNext]);assert.equal(aa.table.length,1);assert.equal(dd.table.length,1);assert.equal(aa.hand.length,5);assert.equal(dd.opponentCount,5);
  const stranger=await connect('/durak'),full=waitEvent(stranger,'errorMessage');stranger.emit('join',{room:first.room});assert.match(await full,/заполнена/);
  const disconnect=waitEvent(a,'state',s=>!s.players.every(Boolean));b.disconnect();await disconnect;
  const re=await connect('/durak'),rejoin=waitEvent(re,'joined'),reState=waitEvent(re,'state');
  re.emit('join',{room:first.room,token:second.token});assert.equal((await rejoin).player,second.player);assert.equal((await reState).table.length,1);
 }
 for(const mode of ['classic','transfer']){
  const a=await connect('/durak'),b=await connect('/durak'),c=await connect('/durak');
  const joinA=waitEvent(a,'joined'),sA=waitEvent(a,'state');a.emit('create',{mode,count:3});
  const ra=await joinA;await sA;assert.equal(ra.count,3);
  const joinB=waitEvent(b,'joined'),sB=waitEvent(b,'state');b.emit('join',{room:ra.room});await joinB;const pair=await sB;assert.equal(pair.ready,false);
  const blocked=waitEvent(a,'errorMessage');a.emit('action',{type:'attack',card:'6♠'});assert.match(await blocked,/участников/);
  const joinC=waitEvent(c,'joined'),sC=waitEvent(c,'state'),readyA=waitEvent(a,'state',s=>s.ready),readyB=waitEvent(b,'state',s=>s.ready);
  c.emit('join',{room:ra.room});await joinC;const states=await Promise.all([readyA,readyB,sC]);assert(states.every(s=>s.ready));assert.equal(new Set(states.flatMap(s=>s.hand)).size,18);
  const [aa,bb,cc]=states;const clients=[a,b,c],at=clients[aa.attacker],observer=clients[(aa.attacker+1)%3];const moved=waitEvent(observer,'state',s=>s.table.length===1);
  at.emit('action',{type:'attack',card:states[aa.attacker].actions.attack[0]});assert.equal((await moved).table.length,1);
  const stranger=await connect('/durak'),full=waitEvent(stranger,'errorMessage');stranger.emit('join',{room:ra.room});assert.match(await full,/заполнена/);
 }
 const g1=await connect('/go'),g2=await connect('/go');
 let gj=waitEvent(g1,'joined'),gs=waitEvent(g1,'state');g1.emit('create',{size:9});const gr=await gj;await gs;
 const gj2=waitEvent(g2,'joined'),gReady=waitEvent(g1,'state',s=>s.players[1]&&s.players[2]);g2.emit('join',{room:gr.room});await gj2;await gReady;
 let moveGo=waitEvent(g2,'state',s=>s.board[0]===1);g1.emit('action',{type:'place',index:0});assert.equal((await moveGo).turn,2);
 const invalid=waitEvent(g2,'errorMessage');g2.emit('action',{type:'place',index:0});assert.match(await invalid,/свободное/);
 let pass1=waitEvent(g1,'state',s=>s.passes===1);g2.emit('action',{type:'pass'});await pass1;
 let pass2=waitEvent(g2,'state',s=>s.phase==='score');g1.emit('action',{type:'pass'});await pass2;
 const agree1=waitEvent(g2,'state',s=>s.approved[1]);g1.emit('action',{type:'approve'});await agree1;
 const end=waitEvent(g1,'state',s=>s.phase==='over');g2.emit('action',{type:'approve'});assert.equal((await end).result.winner,1);
 const w=await connect(''),black=await connect('');
 const j=waitEvent(w,'joined'),st=waitEvent(w,'state');w.emit('create');const c=await j;await st;
 const j2=waitEvent(black,'joined');black.emit('join',{room:c.room});assert.equal((await j2).color,'b');
 const move=waitEvent(black,'state',s=>s.history.includes('e4'));w.emit('move',{from:'e2',to:'e4'});assert.match((await move).fen,/ b /);
});
