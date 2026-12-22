'use strict';
const svg=document.querySelector('#scene'),ns='http://www.w3.org/2000/svg',key='family-little-world-v1';
const rooms={
 home:{title:'✨ Уютная комната',things:{bed:[155,273],dresser:[469,256],table:[315,330],plant:[550,315],teddy:[74,350],girl:[224,384],dad:[417,384],pet:[348,390]}},
 cafe:{title:'🧁 Сладкое кафе',things:{counter:[154,276],fridge:[496,259],table:[335,337],cake:[151,212],plant:[551,337],girl:[79,384],dad:[441,389],pet:[280,391]}},
 park:{title:'🌷 Солнечный парк',things:{bench:[174,291],picnic:[343,335],tree:[511,248],ball:[72,350],flowers:[520,380],girl:[173,390],dad:[426,395],pet:[345,388]}}
};
const initial=()=>({room:'home',night:false,person:'girl',girl:{hair:0,outfit:0,color:0,hat:0,skin:0},dad:{hair:1,outfit:1,color:2,hat:0,skin:1},pet:{species:0,fur:0,mood:'happy'},positions:Object.fromEntries(Object.entries(rooms).map(([id,r])=>[id,structuredClone(r.things)]))});
const colors=['#ed91b6','#b1a1e5','#92cddd','#f4bd6e','#91cdb5','#ed9c87'];
const skin=['#f5cba6','#e8af83','#a97557','#6e483d'];
const hairColors=['#98653f','#45364a','#f0c77c','#a55450','#a47bb8'];
const fur=['#f8bc8d','#d5d3df','#8c7267','#fff8e9','#d69cbe'];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
let state=initial();
function restore(){
 try{const x=JSON.parse(localStorage.getItem(key));if(!x||typeof x!=='object')return;
 if(Object.hasOwn(rooms,x.room))state.room=x.room;state.night=x.night===true;if(['girl','dad'].includes(x.person))state.person=x.person;
 for(const p of ['girl','dad'])for(const [field,n] of Object.entries({hair:5,outfit:4,color:colors.length,hat:4,skin:skin.length}))if(Number.isInteger(x[p]?.[field])&&x[p][field]>=0&&x[p][field]<n)state[p][field]=x[p][field];
 if([0,1].includes(x.pet?.species))state.pet.species=x.pet.species;if(Number.isInteger(x.pet?.fur)&&x.pet.fur>=0&&x.pet.fur<fur.length)state.pet.fur=x.pet.fur;
 if(['happy','fed','sleep'].includes(x.pet?.mood))state.pet.mood=x.pet.mood;
 for(const [room,data] of Object.entries(rooms))for(const id of Object.keys(data.things)){const p=x.positions?.[room]?.[id];if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))state.positions[room][id]=[clamp(p[0],36,564),clamp(p[1],95,411)];}
 }catch{}
}
restore();function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
const line='#855e6b',lw=2.1;
const rect=(x,y,w,h,fill,rx=10,stroke='none',sw=lw)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const ell=(x,y,rx,ry,fill,stroke='none',sw=lw)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const circ=(x,y,r,fill,stroke='none',sw=lw)=>ell(x,y,r,r,fill,stroke,sw);
const path=(d,fill='none',stroke='none',sw=lw)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shadow=(rx,ry=7)=>ell(0,0,rx,ry,'#80607027');
const star=(x,y,col)=>path(`M${x} ${y-8} q2 6 8 8 q-6 2 -8 8 q-2 -6 -8 -8 q6 -2 8 -8Z`,col);
const heart=(x,y)=>`<g transform="translate(${x} ${y})">${path('M0 5 C-14 -6 -5 -18 0 -9 C5 -18 14 -6 0 5Z','#e993bb')}</g>`;
const windowFrame=()=>rect(40,52,148,121,'#fff7e7',15,'#d7aeb7',4)+rect(50,62,128,100,state.night?'#9288bf':'#bde4ed',9)+circ(147,84,17,state.night?'#f7eabd':'#fff0ab')+path('M50 145 Q78 113 105 145 Q145 100 178 140 L178 161 L50 161Z',state.night?'#94a6bd':'#a9cfb0')+path('M114 64V160 M51 111H177','none','#fff7e7',5)+rect(32,169,164,10,'#e1b5b6',5);
function scenery(){
 const night=state.night,room=state.room;
 const defs=`<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="${night?'#d8c6e7':'#fff0e3'}"/><stop offset="1" stop-color="${night?'#d4c3de':'#f8d8dc'}"/></linearGradient><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#aca6cd':'#b5e3eb'}"/><stop offset="1" stop-color="${night?'#e1cce3':'#e9f8f2'}"/></linearGradient><pattern id="dots" width="38" height="38" patternUnits="userSpaceOnUse"><circle cx="19" cy="19" r="2" fill="#dcaabb" opacity=".3"/></pattern></defs>`;
 if(room==='park')return defs+rect(0,0,600,440,'url(#sky)',0)+circ(475,63,38,night?'#fbf0c8':'#ffe6a3')+path('M-25 210 Q125 110 275 208 Q415 124 625 202 V440 H-25Z','#abd8a9')+path('M-20 247 Q130 200 240 247 Q415 180 620 249 V440 H-20Z','#c4e5ac')+path('M218 440 Q160 353 303 280 Q358 250 402 230 L452 239 Q331 286 395 440Z','#efd7ae')+ell(143,80,54,18,'#fff9f0b0')+ell(185,70,43,26,'#fff9f0b0')+ell(325,110,56,18,'#fff9f0b0')+star(95,150,'#fff5cd')+star(385,70,'#fff5cd')+path('M12 221Q55 186 86 220 M506 220Q549 177 591 220','none','#8fc59b',10);
 let s=defs+rect(0,0,600,298,'url(#wall)',0)+rect(0,0,600,298,'url(#dots)',0)+rect(0,298,600,142,room==='home'?'#f0cdae':'#f0d7bc',0)+rect(0,285,600,14,'#dcacaf',0)+path('M0 350H600 M0 399H600 M85 298L34 440 M235 298L222 440 M365 298L378 440 M515 298L566 440','none','#d6ae9b77',2)+windowFrame();
 if(room==='home'){
  let picture='';try{const id=localStorage.getItem('family-little-world-wall-art-v1');if(Object.hasOwn(window.LittleArt?.art||{},id)){const progress=JSON.parse(localStorage.getItem('family-little-world-coloring-v1'));const a=window.LittleArt.art[id];const completed=progress?.painted?.[id];if(Array.isArray(completed)&&new Set(completed.filter(i=>Number.isInteger(i)&&i>=0&&i<a.parts.length)).size===a.parts.length)picture=window.LittleArt.finished(id);}}catch{}
  s+=rect(266,58,98,88,'#fff8e8',13,'#d7aeb7',3)+(picture?'<g transform="translate(280 64) scale(.18)" aria-label="Готовая картина">'+picture+'</g>':circ(314,101,28,'#f8d5d8')+heart(314,107))+path('M250 36Q315 58 386 36','none','#dcb2c3',2)+path('M278 42l10 20 12-15 M325 45l10 20 10-20 M364 42l11 18 10-22','#e5b7df','#d4a9cf',1)+ell(300,382,143,39,'#eeb6c8')+ell(300,382,123,30,'#f6d5df')+ell(300,382,96,23,'#edbccb');}
 else s+=rect(237,51,164,101,'#fff9ed',13,'#d8aebd',3)+`<text x="319" y="89" text-anchor="middle" fill="#c47d96" font-size="24" font-weight="850">СЛАДОСТИ</text><text x="319" y="119" text-anchor="middle" fill="#aa8b93" font-size="14">кексы · чай · какао</text>`+path('M218 0V30 M300 0V30 M385 0V30','none','#d3acb0',3)+ell(218,37,25,11,'#eac39d')+ell(300,37,25,11,'#eac39d')+ell(385,37,25,11,'#eac39d')+ell(331,383,122,36,'#d6bce0');
 return s;
}
function character(p){
 const a=state[p],girl=p==='girl',h=hairColors[a.hair],f=skin[a.skin],c=colors[a.color],s=-104;
 let back='';
 if(a.hair===0)back=ell(0,s-16,31,37,h,line)+rect(-30,s-23,60,48,h,21,line);
 if(a.hair===2)back=ell(-25,s-4,17,26,h,line)+ell(25,s-4,17,26,h,line);
 if(a.hair===3)back=ell(0,s-4,32,28,h,line)+ell(-27,s-12,9,23,h,line);
 if(a.hair===4)back=circ(13,s-46,15,h,line);
 let body=shadow(25)+rect(-19,-34,14,32,f,7,line)+rect(5,-34,14,32,f,7,line)+rect(-25,-8,24,9,'#a67f9c',6,line)+rect(2,-8,24,9,'#a67f9c',6,line);
 body+=path('M-21 -81 Q-33 -77 -32 -56 L-30 -44 Q-25 -37 -21 -44 L-16 -65 M21 -81 Q33 -77 32 -56 L30 -44 Q25 -37 21 -44 L16 -65',f,line);
 if(a.outfit===0)body+=path('M-19 -83 Q0 -89 19 -83 L24 -57 L20 -48 L27 -30 Q0 -19 -27 -30 L-20 -48 L-24 -57Z',c,line)+path('M-20 -48H20','none','#fff2e4',3)+circ(0,-62,5,'#fff3d4');
 if(a.outfit===1)body+=rect(-24,-82,48,37,c,12,line)+rect(-22,-47,44,21,'#7896ad',8,line)+path('M0 -43V-27','none',line,2)+rect(-8,-78,16,14,'#ffe7ba',5);
 if(a.outfit===2)body+=rect(-24,-80,48,42,c,10,line)+rect(-20,-42,40,17,'#b3a5d6',7,line)+path('M-15 -79V-40 M15 -79V-40','none','#fff2de',4)+heart(0,-55);
 if(a.outfit===3)body+=rect(-23,-83,46,54,c,14,line)+path('M0 -81V-32 M-19 -64H19','none','#f8eaca',3)+circ(-12,-47,4,'#fff7cd')+circ(12,-47,4,'#fff7cd');
 let head=back+ell(-28,s-6,7,9,f,line)+ell(28,s-6,7,9,f,line)+ell(0,s-8,29,30,f,line);
 if(a.hair===1)head+=path(`M-29 ${s-12} Q-32 ${s-43} 1 ${s-42} Q27 ${s-41} 29 ${s-15} Q12 ${s-37} -3 ${s-31} Q-12 ${s-21} -29 ${s-12}Z`,h,line);
 else head+=path(`M-29 ${s-13} Q-30 ${s-43} 3 ${s-43} Q32 ${s-41} 29 ${s-13} Q15 ${s-17} 9 ${s-30} Q-5 ${s-17} -29 ${s-13}Z`,h,line);
 head+=circ(-10,s-7,3.8,'#594454')+circ(10,s-7,3.8,'#594454')+circ(-9,s-8,1.3,'white')+circ(11,s-8,1.3,'white')+ell(-17,s+2,5,3,'#ec9d9c')+ell(17,s+2,5,3,'#ec9d9c');
 if(!girl&&a.hair!==4)head+=path(`M-20 ${s+4} Q0 ${s+19} 20 ${s+4} L19 ${s+15} Q0 ${s+29} -19 ${s+15}Z`,h);
 head+=path(`M-5 ${s+5} Q0 ${s+11} 5 ${s+5}`,'none','#a15e70',2);
 if(a.hat===1)head+=path(`M-14 ${s-38} L-30 ${s-52} L-31 ${s-34} L-14 ${s-38} L3 ${s-52} L4 ${s-34}Z`,'#f4a8cc',line)+circ(-14,s-39,5,'#ed86b8',line);
 if(a.hat===2)head+=path(`M-19 ${s-36} L-23 ${s-58} L-9 ${s-48} L0 ${s-63} L11 ${s-47} L24 ${s-56} L20 ${s-36}Z`,'#f7d276','#ac8051',2);
 if(a.hat===3)head+=circ(-11,s-7,11,'#d4e8f780',line)+circ(11,s-7,11,'#d4e8f780',line)+path(`M-1 ${s-7}H1`,'none',line,3);
 return body+head;
}
function pet(){
 const f=fur[state.pet.fur],cat=state.pet.species===0,sleep=state.pet.mood==='sleep';
 let t=shadow(27)+ell(3,-21,23,20,f,line)+path('M20 -25 Q45 -48 43 -21 Q42 -11 26 -15',f,line,3)+ell(-14,-4,9,6,f,line)+ell(16,-4,9,6,f,line);
 t+=cat?path('M-21 -33 L-24 -65 L-6 -54 Q5 -57 15 -52 L24 -65 L27 -31Z',f,line):ell(-23,-37,10,19,f,line)+ell(23,-37,10,19,f,line);
 t+=ell(0,-38,24,21,f,line)+ell(-8,-31,10,8,'#fff3e5')+ell(8,-31,10,8,'#fff3e5');
 if(sleep)t+=path('M-14 -42q5 5 10 0 M4 -42q5 5 10 0','none',line,2);else t+=circ(-9,-42,3.2,line)+circ(9,-42,3.2,line);
 t+=path('M-4 -35Q0 -30 4 -35Z','#c28c94',line,1)+path('M0 -31v2 q-5 5 -9 0 M0 -29q5 5 9 0','none',line,1.6)+rect(-18,-16,36,6,'#b199d6',3)+circ(0,-10,5,'#f4cd80',line,1);
 if(state.pet.mood==='fed')t+=heart(24,-74);
 if(sleep)t+=`<text x="25" y="-75" font-size="17" font-weight="900" fill="#9682bd">Zz</text>`;
 return t;
}
const leaf=(x,y,angle,col)=>`<ellipse cx="${x}" cy="${y}" rx="15" ry="26" fill="${col}" transform="rotate(${angle} ${x} ${y})"/>`;
const plant=()=>shadow(26)+path('M0 -22V-83','none','#719b7f',4)+leaf(-17,-63,-48,'#9ccfa2')+leaf(16,-72,45,'#78b891')+leaf(1,-91,-5,'#b1d6a9')+path('M-22 -35H22L15 -3H-15Z','#e8ad8d',line)+rect(-23,-38,46,9,'#f5c3a5',4,line);
const things={
 bed:()=>shadow(86,10)+rect(-82,-93,164,85,'#dca6bb',18,line)+rect(-82,-54,164,47,'#fff1d9',12,line)+rect(-72,-80,66,34,'#fff7ec',14,line)+rect(-6,-57,78,50,'#c7ade0',14,line)+rect(-10,-47,78,10,'#f5d6e8',5)+rect(-76,-3,14,12,'#ac7f91',4,line)+rect(62,-3,14,12,'#ac7f91',4,line)+star(40,-31,'#fff2c5'),
 dresser:()=>shadow(48)+rect(-49,-126,98,120,'#eecabf',14,line)+rect(-41,-118,82,42,'#fff0e4',8,line)+rect(-41,-69,82,27,'#f8d8c7',6,line)+rect(-41,-36,82,23,'#f8d8c7',6,line)+circ(-13,-97,4,'#b889a0')+circ(13,-97,4,'#b889a0')+rect(-12,-57,24,4,'#b889a0',2)+rect(-12,-25,24,4,'#b889a0',2),
 table:()=>shadow(52)+rect(-40,-39,8,36,'#b68989',4,line)+rect(32,-39,8,36,'#b68989',4,line)+rect(-57,-56,114,25,'#f5dcd5',10,line)+rect(-55,-49,110,12,'#f5dcd5',7)+rect(-32,-76,24,20,'#b3d4c4',7,line)+path('M-8 -70q15 -1 9 10 l-10 2','none',line,2)+ell(22,-55,19,6,'#e8b3c5',line)+ell(22,-60,12,8,'#f9d099',line),
 plant, teddy:()=>shadow(22)+circ(-19,-49,11,'#c69476',line)+circ(19,-49,11,'#c69476',line)+ell(0,-18,24,21,'#dfad8c',line)+ell(0,-43,26,23,'#dfad8c',line)+ell(0,-34,12,8,'#f5d1b4')+circ(-9,-45,3,line)+circ(9,-45,3,line)+circ(0,-36,4,line)+heart(0,-9),
 counter:()=>shadow(86)+rect(-85,-79,170,75,'#dfb5d7',14,line)+rect(-91,-92,182,21,'#fff5dc',8,line)+rect(-67,-62,134,39,'#fff3e7',9,line)+ell(-39,-42,5,5,'#c092ae')+ell(0,-42,5,5,'#c092ae')+ell(39,-42,5,5,'#c092ae'),
 fridge:()=>shadow(43)+rect(-40,-133,80,134,'#bae1df',15,line)+rect(-31,-126,62,40,'#d4f0e9',8,line)+path('M-33 -76H33','none','#8babb1',3)+rect(21,-119,5,23,'#87a2a3',3)+rect(21,-71,5,40,'#87a2a3',3)+heart(-8,-53)+star(6,-35,'#f9e3a9'),
 cake:()=>shadow(27,4)+ell(0,-5,31,8,'#e7d4ee',line)+rect(-22,-34,44,30,'#ebad88',9,line)+rect(-25,-38,50,12,'#ffd7df',6,line)+path('M-25 -32q9 12 16 0q8 12 16 0q8 12 17 0','#ffd7df')+circ(0,-39,7,'#e994a1',line)+path('M0 -45q2 -9 7 -8','none','#92a97c',2),
 bench:()=>shadow(81)+rect(-75,-60,150,16,'#e7bb9c',6,line)+rect(-75,-82,150,16,'#f1c7a6',6,line)+rect(-68,-86,8,84,'#bd9885',3,line)+rect(60,-86,8,84,'#bd9885',3,line)+rect(-82,-24,164,19,'#ebc4a4',6,line),
 picnic:()=>shadow(69)+ell(0,-10,78,27,'#f0b7d0',line)+path('M-60 -12H60 M-40 -29L-30 6 M0 -36V15 M40 -29L30 6','none','#fff4e8',4)+rect(-20,-46,40,31,'#d9aa77',8,line)+path('M-16 -46q16 -25 32 0','none','#a77f59',5)+rect(-22,-31,44,7,'#f7d7a5',4,line),
 tree:()=>shadow(53)+path('M-11 -7L-17 -148L14 -148L13 -7Z','#bf997b',line)+circ(-31,-146,47,'#a4d49f',line)+circ(26,-146,46,'#86c49c',line)+circ(0,-187,44,'#b6dca5',line)+circ(-27,-156,7,'#eea1a1')+circ(27,-148,7,'#eea1a1')+circ(5,-195,7,'#eea1a1'),
 ball:()=>shadow(23)+circ(0,-24,23,'#e9b9d7',line)+path('M-13 -42Q12 -35 15 -8 M-20 -14Q1 -29 22 -21','none','#fff3df',5),
 flowers:()=>shadow(40)+path('M-24 -4V-36 M0 -3V-45 M23 -4V-32','none','#81a98a',4)+[-24,0,23].map((x,i)=>{const y=[-36,-45,-32][i];return [0,1,2,3,4].map(a=>circ(x+Math.cos(a*2*Math.PI/5)*7,y+Math.sin(a*2*Math.PI/5)*7,7,['#ed94b4','#bda5d9','#f3c98c'][i])).join('')+circ(x,y,5,'#fff2b6');}).join('')
};
const labels={girl:'Дочка',dad:'Папа',pet:'Питомец',bed:'Кровать',dresser:'Шкаф',table:'Стол',plant:'Растение',teddy:'Медвежонок',counter:'Прилавок',fridge:'Холодильник',cake:'Пирожное',bench:'Скамейка',picnic:'Пикник',tree:'Дерево',ball:'Мячик',flowers:'Цветы'};
const sizes={girl:[35,155],dad:[35,155],pet:[38,78],bed:[89,105],dresser:[52,135],table:[60,84],plant:[34,112],teddy:[29,65],counter:[93,97],fridge:[44,139],cake:[33,49],bench:[84,91],picnic:[80,70],tree:[80,235],ball:[25,49],flowers:[42,60]};
let dragging=null;
function render(){
 svg.classList.toggle('night',state.night);
 svg.innerHTML=scenery()+'<g id="actors"></g>'+(state.night?rect(0,0,600,440,'#6a568d1c',0).replace('<rect','<rect class="nightTint"'):'');
 const layer=svg.querySelector('#actors'),pos=state.positions[state.room];
 // Stable painter ordering: furniture behind characters, movable objects in front.
 for(const id of Object.keys(rooms[state.room].things)){
 const [x,y]=pos[id],[w,h]=sizes[id];const el=document.createElementNS(ns,'g');el.setAttribute('data-id',id);el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('aria-label',labels[id]+' — перемести или нажми');el.setAttribute('transform',`translate(${x} ${y})`);el.classList.toggle('selected',id===state.person);el.innerHTML=rect(-w,-h,2*w,h+10,'transparent',12)+`<rect class="focus" x="${-w}" y="${-h}" width="${2*w}" height="${h+8}" rx="11"/>`+'<g class="sprite">'+(id==='girl'||id==='dad'?character(id):id==='pet'?pet():things[id]())+'</g>';layer.append(el);
 }
 document.querySelectorAll('[data-room]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===state.room)));
 document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.person===state.person)));
 document.querySelector('#roomTitle').textContent=rooms[state.room].title;
 document.querySelector('#nightButton').textContent=state.night?'☀️ День':'🌙 Вечер';document.querySelector('#nightButton').setAttribute('aria-pressed',String(state.night));
 document.querySelector('#species').textContent=state.pet.species===0?'🐈 Котик':'🐶 Щенок';
 document.querySelector('#petNote').textContent={happy:'Питомец бодрый и готов играть!',fed:'Питомец сыт и доволен!',sleep:'Тсс… питомец сладко спит.'}[state.pet.mood]+' Перенеси его в любое место.';
}
function say(s){const el=document.querySelector('#feedback');el.textContent=s;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}
function update(message){persist();render();if(message)say(message);}
function bounce(id){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const sprite=svg.querySelector('[data-id="'+id+'"] .sprite');if(sprite?.animate)sprite.animate([{transform:'translateY(0)'},{transform:'translateY(-10px)'},{transform:'translateY(0)'}],{duration:380,easing:'ease-in-out'});}
function action(id){
 if(['girl','dad'].includes(id)){state.person=id;update('✨ Выбран персонаж: '+labels[id]+'. Можно менять наряд!');return;}
 if(id==='pet'){petAction('cuddle');return;}
 if(id==='bed'){petAction('sleep');return;}
 if(id==='dresser'){cycle('outfit',4,'👗 В шкафу нашёлся новый наряд!');return;}
 if(id==='cake'||id==='fridge'||id==='table'||id==='picnic'){say(id==='fridge'?'🍓 В холодильнике есть угощение!':id==='cake'?'🧁 Какой вкусный кекс!':'🍵 Пора придумать чаепитие!');bounce(id);return;}
 const feedback={plant:'🌱 Растение полито!',teddy:'🧸 Мишка обнимает в ответ!',counter:'🧁 Добро пожаловать в кафе!',bench:'🌿 Отдохнём на лавочке.',tree:'🍎 На дереве выросло яблочко!',ball:'⚽ Мячик подпрыгнул!',flowers:'🌷 Какие красивые цветы!'};
 say(feedback[id]||'💗 Можно передвинуть!');bounce(id);
}
function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
function move(id,x,y,el){
 const [w,h]=sizes[id];x=clamp(x,Math.min(w,75),600-Math.min(w,75));y=clamp(y,Math.max(95,h),411);state.positions[state.room][id]=[x,y];el.setAttribute('transform',`translate(${x} ${y})`);
}
svg.addEventListener('pointerdown',e=>{
 if(dragging)return;const el=e.target.closest('g[data-id]');if(!el)return;e.preventDefault();const p=point(e),id=el.dataset.id,[x,y]=state.positions[state.room][id];
 svg.setPointerCapture(e.pointerId);dragging={id,el,pointer:e.pointerId,x:p.x,y:p.y,dx:x-p.x,dy:y-p.y,moved:false};el.parentNode.append(el);
});
svg.addEventListener('pointermove',e=>{if(!dragging||e.pointerId!==dragging.pointer)return;const p=point(e),d=dragging;if(Math.hypot(p.x-d.x,p.y-d.y)>5)d.moved=true;if(d.moved)move(d.id,p.x+d.dx,p.y+d.dy,d.el);});
svg.addEventListener('pointerup',e=>{if(!dragging||e.pointerId!==dragging.pointer)return;const d=dragging;dragging=null;try{svg.releasePointerCapture(e.pointerId);}catch{}if(d.moved){persist();say('✨ '+labels[d.id]+' на новом месте!');}else action(d.id);});
svg.addEventListener('pointercancel',()=>{if(dragging){dragging=null;persist();}});
svg.addEventListener('keydown',e=>{const el=e.target.closest('g[data-id]');if(!el)return;const id=el.dataset.id,[x,y]=state.positions[state.room][id],a={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(a){e.preventDefault();move(id,x+a[0],y+a[1],el);persist();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();action(id);}});
function cycle(field,n,msg){const p=state[state.person];p[field]=(p[field]+1)%n;update(msg);}
function petAction(mood){state.pet.mood={feed:'fed',cuddle:'happy',sleep:'sleep'}[mood];update({feed:'🥣 Ням-ням! Питомец сыт.',cuddle:'💗 Питомец обожает обнимашки!',sleep:'🌙 Спокойной ночи, малыш!'}[mood]);if(mood!=='sleep')bounce('pet');}
document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{state.room=b.dataset.room;update(rooms[state.room].title+' — добро пожаловать!');});
document.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>action(b.dataset.person));
document.querySelector('#nightButton').onclick=()=>{state.night=!state.night;update(state.night?'🌙 Добрый вечер!':'☀️ Доброе утро!');};
for(const [id,n,msg] of [['hair',5,'✨ Новая причёска!'],['outfit',4,'👗 Новый наряд!'],['color',colors.length,'🎨 Новый цвет!'],['hat',4,'🎩 Новый аксессуар!'],['skin',skin.length,'🌸 Новый образ!']])document.querySelector('#'+id).onclick=()=>cycle(id,n,msg);
document.querySelector('#species').onclick=()=>{state.pet.species=1-state.pet.species;state.pet.mood='happy';update('🐾 Привет, новый друг!');};
document.querySelector('#fur').onclick=()=>{state.pet.fur=(state.pet.fur+1)%fur.length;update('💗 Новый окрас!');};
document.querySelectorAll('[data-pet]').forEach(b=>b.onclick=()=>petAction(b.dataset.pet));
document.querySelector('#reset').onclick=()=>{if(confirm('Начать новый мир? Твои наряды и перестановки вернутся к началу.')){state=initial();update('🌈 Новый мир готов!');}};
render();
