'use strict';
const {art,colors,names,shape,finished}=window.LittleArt;
const key='family-little-world-coloring-v1',wallKey='family-little-world-wall-art-v1';
const initial=()=>({current:'cat',selected:1,painted:Object.fromEntries(Object.keys(art).map(k=>[k,[]]))});
let state=initial(),hinted=-1,zoomed=false;
try{const s=JSON.parse(localStorage.getItem(key));if(s&&Object.hasOwn(art,s.current)){state.current=s.current;if(Number.isInteger(s.selected)&&s.selected>=1&&s.selected<=colors.length)state.selected=s.selected;for(const id of Object.keys(art))if(Array.isArray(s.painted?.[id]))state.painted[id]=[...new Set(s.painted[id].filter(i=>Number.isInteger(i)&&i>=0&&i<art[id].parts.length))];}}catch{}
const $=q=>document.querySelector(q),area=$('#art');
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
const current=()=>art[state.current];
const isDone=id=>state.painted[id].length===art[id].parts.length;
const remaining=number=>current().parts.filter((p,i)=>p.c===number&&!state.painted[state.current].includes(i)).length;
function feedback(text){$('#feedback').textContent=text;}
function chooseNext(){for(let i=1;i<=colors.length;i++){const c=(state.selected+i-1)%colors.length+1;if(remaining(c)>0){state.selected=c;return;}}}
function render(){
 const a=current(),painted=state.painted[state.current],all=a.parts.length,percentage=Math.round(100*painted.length/all);
 $('#artTitle').textContent=a.emoji+' '+a.title;$('#count').textContent=painted.length+' / '+all+' · '+percentage+'%';
 $('#progress').style.width=percentage+'%';$('.progress').setAttribute('aria-valuenow',String(percentage));$('#finish').hidden=!isDone(state.current);$('#undo').disabled=painted.length===0;$('#hint').disabled=isDone(state.current);$('#next').disabled=isDone(state.current);
 $('#chosen').textContent='Краска '+state.selected+' — '+(a.names||names)[state.selected-1]+'. Осталось: '+remaining(state.selected)+'.';
 $('#chooser').innerHTML=Object.entries(art).map(([id,a])=>`<button data-picture="${id}" aria-pressed="${id===state.current}"><svg viewBox="0 0 400 420" aria-hidden="true">${finished(id)}</svg><span>${a.title}<small>${isDone(id)?'✓ Готова':state.painted[id].length+' / '+a.parts.length}</small></span></button>`).join('');
 $('#palette').innerHTML=(a.colors||colors).map((c,i)=>`<button data-color="${i+1}" class="${remaining(i+1)===0?'finished':''}" style="--swatch:${c};--ink:${c==='#493e52'?'#fff5dc':'#604456'}" aria-label="Цвет ${i+1}: ${(a.names||names)[i]}" aria-pressed="${state.selected===i+1}">${i+1}<small>${remaining(i+1)}</small></button>`).join('');
 area.innerHTML=a.parts.map((p,i)=>{const done=painted.includes(i);return `<g role="button" tabindex="0" aria-label="Область ${i+1}, цвет ${p.c}${done?', раскрашена':''}" data-part="${i}" data-x="${p.x}" data-y="${p.y}" data-color="${p.c}" class="${done?'painted':p.c===state.selected?'selected':''} ${hinted===i?'hinted':''}">${shape(p,done?(a.colors||colors)[p.c-1]:'#fffaf6')}</g>`;}).join('')+`<g pointer-events="none">${a.decor}</g>`+a.parts.map((p,i)=>painted.includes(i)?'':`<g data-label-for="${i}" aria-hidden="true"><circle cx="${p.x}" cy="${p.y}" r="10" fill="transparent" pointer-events="all"/><text x="${p.x}" y="${p.y}">${p.c}</text></g>`).join('');
}
function paint(i){
 if(!Number.isInteger(i)||i<0||i>=current().parts.length)return;
 const painted=state.painted[state.current],p=current().parts[i];
 if(painted.includes(i)){feedback('✨ Этот участок уже готов!');return;}
 if(p.c!==state.selected){hinted=i;render();feedback('🌸 Для этой области нужна краска '+p.c+'.');return;}
 painted.push(i);hinted=-1;
 if(isDone(state.current)){persist();render();feedback('🎉 Красиво! Ты закончила картину. Можно повесить её дома!');return;}
 if(remaining(state.selected)===0)chooseNext();
 persist();render();feedback('💗 Отлично! Продолжай раскрашивать.');
}
$('#chooser').addEventListener('click',e=>{const b=e.target.closest('[data-picture]');if(!b)return;state.current=b.dataset.picture;hinted=-1;if(!remaining(state.selected))chooseNext();persist();render();feedback('🌷 Выбрана картина «'+current().title+'».');});
$('#palette').addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;state.selected=Number(b.dataset.color);hinted=-1;persist();render();feedback('🎨 Найди области с цифрой '+state.selected+'.');});
area.addEventListener('click',e=>{const el=e.target.closest('[data-part],[data-label-for]');if(el)paint(Number(el.dataset.part??el.dataset.labelFor));});
area.addEventListener('keydown',e=>{const el=e.target.closest('[data-part]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();paint(Number(el.dataset.part));}});
$('#hint').onclick=()=>{if(!remaining(state.selected))chooseNext();hinted=current().parts.findIndex((p,i)=>p.c===state.selected&&!state.painted[state.current].includes(i));persist();render();feedback(hinted>=0?'💡 Вот подходящий участок!':'🎉 Всё раскрашено!');if(hinted>=0&&zoomed)area.querySelector('[data-part="'+hinted+'"]').scrollIntoView({block:'nearest',inline:'nearest'});};
$('#next').onclick=()=>{chooseNext();hinted=-1;persist();render();feedback('🎨 Краска '+state.selected+'.');};
$('#zoom').onclick=()=>{zoomed=!zoomed;$('#viewport').classList.toggle('zoom',zoomed);$('#zoom').setAttribute('aria-pressed',String(zoomed));$('#zoom').textContent=zoomed?'🔍 Уменьшить':'🔍 Увеличить';};
$('#undo').onclick=()=>{const last=state.painted[state.current].pop();if(last===undefined)return;state.selected=current().parts[last].c;hinted=-1;persist();render();feedback('↶ Последний участок снова пустой.');};
$('#clear').onclick=()=>{if(!confirm('Очистить только эту картину и раскрасить заново?'))return;state.painted[state.current]=[];hinted=-1;persist();try{if(localStorage.getItem(wallKey)===state.current)localStorage.removeItem(wallKey);}catch{}render();feedback('🌈 Можно начать заново!');};
$('#hang').onclick=()=>{if(!isDone(state.current))return;try{localStorage.setItem(wallKey,state.current);location.href='/world.html';}catch{feedback('Не удалось сохранить картину на этом устройстве.');}};
if(!remaining(state.selected))chooseNext();render();
