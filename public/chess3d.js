import * as THREE from '/vendor/three/three.module.js';
import {createFantasyModels} from './fantasy-models.js';
const files='abcdefgh';
const pos=square=>[files.indexOf(square[0])-3.5,4.5-Number(square[1])];
export function createChess3D(host,onSquare,onFailure){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#161d27');
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 host.replaceChildren(renderer.domElement);
 const canvas=renderer.domElement;
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onFailure();});
 const cam=new THREE.PerspectiveCamera(42,1,.1,80);
 const light=new THREE.DirectionalLight(0xffe6bd,3.8);light.position.set(-5,12,8);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-7;light.shadow.camera.right=7;light.shadow.camera.top=7;light.shadow.camera.bottom=-7;light.shadow.bias=-.0002;scene.add(light);
 scene.add(new THREE.HemisphereLight(0xe4f0ff,0x645343,1.9));
 const fill=new THREE.DirectionalLight(0x9dbcea,1.4);fill.position.set(6,5,-8);scene.add(fill);
 const wood=new THREE.MeshStandardMaterial({color:0x80522e,roughness:.72}),edge=new THREE.MeshStandardMaterial({color:0x3e291b,roughness:.62});
 const dark=new THREE.MeshStandardMaterial({color:0x876142,roughness:.8}),pale=new THREE.MeshStandardMaterial({color:0xe9c99c,roughness:.84});
 const chosen=new THREE.MeshStandardMaterial({color:0xf9cb54,emissive:0x382a09,roughness:.7}),legal=new THREE.MeshStandardMaterial({color:0x86b865,roughness:.76});
 const white=new THREE.MeshStandardMaterial({color:0xf5ebd6,roughness:.28,metalness:.06}),black=new THREE.MeshStandardMaterial({color:0x262522,roughness:.39,metalness:.12});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x222b37,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.42;ground.receiveShadow=true;scene.add(ground);
 function mesh(geo,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 mesh(new THREE.BoxGeometry(8.65,.32,8.65),edge,scene,0,-.24,0);
 mesh(new THREE.BoxGeometry(8.5,.20,8.5),wood,scene,0,-.09,0);
 const tiles=new Map(),tileGeo=new THREE.BoxGeometry(.993,.08,.993),pieceGroup=new THREE.Group();scene.add(pieceGroup);
 for(let rank=1;rank<=8;rank++)for(const f of files){const sq=f+rank,[x,z]=pos(sq),isDark=(files.indexOf(f)+rank)%2===1;const t=mesh(tileGeo,isDark?dark:pale,scene,x,.05,z);t.userData.square=sq;t.userData.base=isDark?dark:pale;tiles.set(sq,t);}
 for(const offset of [-4.18,4.18])for(let i=0;i<8;i++){
  function label(text,x,z){const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');g.clearRect(0,0,64,64);g.fillStyle='#f0d7b4';g.font='bold 38px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,32,32);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(.225,.225),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.025,z);scene.add(m);}
  label(files[i],i-3.5,offset);label(String(8-i),offset,i-3.5);
 }
 const profiles={
  p:[[0,0],[.32,0],[.34,.06],[.30,.12],[.22,.16],[.15,.22],[.12,.43],[.19,.47],[.18,.52],[.10,.55],[0,.55]],
  r:[[0,0],[.34,0],[.36,.06],[.32,.13],[.23,.19],[.19,.32],[.20,.69],[.27,.73],[.28,.82],[0,.82]],
  n:[[0,0],[.34,0],[.35,.07],[.30,.14],[.23,.18],[.20,.31],[0,.31]],
  b:[[0,0],[.34,0],[.35,.07],[.31,.13],[.24,.19],[.15,.30],[.12,.58],[.25,.62],[.25,.69],[.13,.73],[0,.73]],
  q:[[0,0],[.35,0],[.37,.06],[.33,.14],[.25,.19],[.17,.29],[.15,.75],[.25,.81],[.25,.88],[.19,.91],[0,.91]],
  k:[[0,0],[.37,0],[.38,.07],[.34,.14],[.26,.20],[.18,.33],[.16,.83],[.27,.88],[.26,.96],[.18,1.00],[0,1.00]],
 };
 function lathe(points){return new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),32);}
 const models={};
 for(const c of ['w','b'])for(const kind of Object.keys(profiles)){
  const mat=c==='w'?white:black,g=new THREE.Group();mesh(lathe(profiles[kind]),mat,g);
  const sphere=(radius,y)=>mesh(new THREE.SphereGeometry(radius,24,16),mat,g,0,y,0);
  if(kind==='p')sphere(.17,.66);
  if(kind==='r'){
   mesh(new THREE.CylinderGeometry(.28,.28,.14,24),mat,g,0,.79,0);
   for(let i=0;i<6;i++){const angle=i*Math.PI/3;const b=mesh(new THREE.BoxGeometry(.13,.15,.13),mat,g,.215*Math.cos(angle),.91,.215*Math.sin(angle));b.rotation.y=-angle;}
  }
  if(kind==='n'){
   // An original extruded knight silhouette, with a sloping mane and snout.
   const sh=new THREE.Shape();sh.moveTo(-.22,.27);sh.lineTo(-.20,.56);sh.lineTo(-.13,.88);sh.lineTo(.03,1.02);sh.lineTo(.12,1.13);sh.lineTo(.19,.97);sh.lineTo(.32,.82);sh.lineTo(.32,.65);sh.lineTo(.18,.61);sh.lineTo(.06,.68);sh.lineTo(.14,.37);sh.lineTo(.25,.27);sh.closePath();
   const geo=new THREE.ExtrudeGeometry(sh,{depth:.20,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,steps:1});geo.translate(0,0,-.10);const head=mesh(geo,mat,g);head.rotation.y=c==='w'?-Math.PI/2:Math.PI/2;
  }
  if(kind==='b'){sphere(.19,.88);mesh(new THREE.ConeGeometry(.15,.22,24),mat,g,0,1.04);sphere(.045,1.18);}
  if(kind==='q'){mesh(new THREE.CylinderGeometry(.29,.16,.17,32),mat,g,0,.97);for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(new THREE.SphereGeometry(.055,12,8),mat,g,.245*Math.cos(a),1.09,.245*Math.sin(a));}sphere(.085,1.16);}
  if(kind==='k'){sphere(.15,1.04);mesh(new THREE.BoxGeometry(.08,.27,.09),mat,g,0,1.25);mesh(new THREE.BoxGeometry(.25,.08,.09),mat,g,0,1.27);}
  models[c+kind]=g;
 }
 let azimuth=0,elevation=.98,distance=14,lastColor=null,current=null,theme='classic',fantasy=null,animation=null,frame=0;
 const squares=new Map(),sparkGeo=new THREE.RingGeometry(.20,.29,28),sparkMat=new THREE.MeshBasicMaterial({color:0xffc15b,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false});
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 function stopAnimation(){
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(animation){pieceGroup.remove(animation.ghost,animation.ring);animation.mover.position.copy(animation.end);animation=null;}
 }
 function tick(now){
  if(!animation)return;
  const {mover,ghost,ring,start,end,startTime}=animation,t=Math.min(1,(now-startTime)/520);
  const approach=Math.min(1,t/.48),ease=1-Math.pow(1-approach,3);
  mover.position.lerpVectors(start,end,ease);
  mover.position.y+=Math.sin(Math.PI*approach)*.16;
  const hit=Math.max(0,(t-.40)/.6);ghost.scale.setScalar(Math.max(0,1-hit));ghost.position.y=.095+Math.sin(hit*Math.PI)*.17;
  ring.visible=t>.39;ring.scale.setScalar(.6+hit*1.1);sparkMat.opacity=(1-hit)*.85;
  if(t===1){stopAnimation();draw();return;}
  draw();frame=requestAnimationFrame(tick);
 }
 function animateCapture(capture){
  const mover=squares.get(capture.to);if(!mover||!capture.captured||!capture.color||reducedMotion.matches)return;
  const takenSquare=capture.flags.includes('e')?capture.to[0]+capture.from[1]:capture.to;
  const [sx,sz]=pos(capture.from),[tx,tz]=pos(takenSquare);const ghost=fantasy[(capture.color==='w'?'b':'w')+capture.captured]?.clone(true);
  if(!ghost)return;
  ghost.position.set(tx,.095,tz);ghost.traverse(o=>{delete o.userData.square;});pieceGroup.add(ghost);
  const ring=new THREE.Mesh(sparkGeo,sparkMat);ring.rotation.x=-Math.PI/2;ring.position.set(tx,.11,tz);ring.visible=false;pieceGroup.add(ring);
  const end=mover.position.clone(),start=new THREE.Vector3(sx,.095,sz);
  mover.position.copy(start);animation={mover,ghost,ring,start,end,startTime:performance.now()};frame=requestAnimationFrame(tick);
 }
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function draw(){cam.position.set(distance*Math.cos(elevation)*Math.sin(azimuth),distance*Math.sin(elevation),distance*Math.cos(elevation)*Math.cos(azimuth));cam.lookAt(0,.15,0);renderer.render(scene,cam);}
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw();}
 function reset(c){azimuth=c==='b'?Math.PI:0;elevation=.98;distance=14;draw();}
 function update(state){
  stopAnimation();current={...state,capture:null};if(state.color&&state.color!==lastColor){lastColor=state.color;reset(lastColor);}
  pieceGroup.clear();squares.clear();const options=new Set(state.available.map(m=>m.to));
  for(const [sq,t] of tiles){
   t.material=state.selected===sq?chosen:options.has(sq)?legal:t.userData.base;
   const piece=state.chess.get(sq);if(!piece)continue;
   const [x,z]=pos(sq),g=(theme==='fantasy'?(fantasy??=createFantasyModels()):models)[piece.color+piece.type].clone(true);g.position.set(x,.095,z);
   g.traverse(o=>{if(o.isMesh)o.userData.square=sq;});pieceGroup.add(g);squares.set(sq,g);
  }
  if(theme==='fantasy'&&state.capture)animateCapture(state.capture);
  draw();
 }
 const points=new Map();let moved=false,start=null;
 function angleDistance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size===1){moved=false;start={x:e.clientX,y:e.clientY};}else moved=true;});
 canvas.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return;const old=points.get(e.pointerId),now={x:e.clientX,y:e.clientY};
  if(points.size===2){const other=[...points.entries()].find(([id])=>id!==e.pointerId)[1];const before=angleDistance(old,other),after=angleDistance(now,other);if(after>1)distance=THREE.MathUtils.clamp(distance*before/after,9,23);moved=true;}
  else if(moved||angleDistance(now,start)>5){moved=true;azimuth-=(now.x-old.x)*.009;elevation=THREE.MathUtils.clamp(elevation+(now.y-old.y)*.006,.30,1.48);}
  points.set(e.pointerId,now);if(moved)draw();
 });
 canvas.addEventListener('pointerup',e=>{
  const tap=points.size===1&&!moved;points.delete(e.pointerId);if(!tap)return;
  const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,cam);
  const hits=ray.intersectObjects([...pieceGroup.children,...tiles.values()],true);const hit=hits.find(x=>x.object.userData.square);if(hit)onSquare(hit.object.userData.square);
 });
 canvas.addEventListener('pointercancel',e=>{points.delete(e.pointerId);moved=true;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=THREE.MathUtils.clamp(distance+Math.sign(e.deltaY)*.7,9,23);draw();},{passive:false});
 new ResizeObserver(resize).observe(host);resize();
 return {update,resize,reset,rotate(delta){azimuth+=delta;draw();},setTheme(value){theme=value==='fantasy'?'fantasy':'classic';if(current)update(current);},stopAnimation};
}
