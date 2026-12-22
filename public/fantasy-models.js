import * as T from '/vendor/three/three.module.js';

// Original, low-poly tabletop miniatures; no network assets or external models.
const palette={
 w:{armor:0xc9dce6,main:0x426b91,trim:0xe9b74c,dark:0x253b4e,skin:0xe8c5a0,eye:0x9fe5ff,base:0xe8d8ae},
 b:{armor:0x575276,main:0x73335b,trim:0xcf7a55,dark:0x252137,skin:0x76905d,eye:0xffae60,base:0x3e294c}
};
const materials=new Map();
function material(color){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65,metalness:.08,flatShading:true}));
 return materials.get(color);
}
// Combine same-material geometry so a full army has a small draw-call count.
function compact(group){
 const buckets=new Map();
 for(const mesh of group.children){
  if(!mesh.isMesh)continue;
  mesh.updateMatrix();
  const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
  g.applyMatrix4(mesh.matrix);
  const a=buckets.get(mesh.material)||[];a.push(g);buckets.set(mesh.material,a);
  mesh.geometry.dispose();
 }
 group.clear();
 for(const [mat,geos] of buckets){
  let count=0;for(const g of geos)count+=g.attributes.position.array.length;
  const p=new Float32Array(count),n=new Float32Array(count);let i=0;
  for(const g of geos){p.set(g.attributes.position.array,i);n.set(g.attributes.normal.array,i);i+=g.attributes.position.array.length;g.dispose();}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(p,3));out.setAttribute('normal',new T.BufferAttribute(n,3));out.computeBoundingSphere();
  const m=new T.Mesh(out,mat);m.castShadow=true;m.receiveShadow=true;group.add(m);
 }
}
export function createFantasyModels(){
 const output={};
 for(const c of ['w','b'])for(const kind of ['p','r','n','b','q','k']){
  const g=new T.Group(),P=palette[c],light=c==='w';
  const put=(geo,col,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{
   const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);g.add(m);return m;
  };
  const box=(col,x,y,z,a,b,d,rx=0,ry=0,rz=0)=>put(new T.BoxGeometry(a,b,d),col,x,y,z,1,1,1,rx,ry,rz);
  const gem=(col,x,y,z,a,b,d,rx=0,ry=0,rz=0)=>put(new T.DodecahedronGeometry(1,0),col,x,y,z,a,b,d,rx,ry,rz);
  const cyl=(col,x,y,z,rt,rb,h,s=8,rx=0,rz=0)=>put(new T.CylinderGeometry(rt,rb,h,s),col,x,y,z,1,1,1,rx,0,rz);
  const cone=(col,x,y,z,r,h,rx=0,rz=0)=>put(new T.ConeGeometry(r,h,6),col,x,y,z,1,1,1,rx,0,rz);
  function bar(col,a,b,r1,r2=r1,s=6){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),m=put(new T.CylinderGeometry(r2,r1,v.length(),s),col,...A.clone().add(B).multiplyScalar(.5).toArray());
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
   return m;
  }
  function crest(col,x,y,z,w=.15,h=.22){
   const shape=new T.Shape();shape.moveTo(-w/2,h/2);shape.lineTo(w/2,h/2);shape.lineTo(w/2,-h*.1);shape.lineTo(0,-h/2);shape.lineTo(-w/2,-h*.1);shape.closePath();
   put(new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false}),col,x,y,z);
  }
  function eyes(x,y,z,w=.1){for(const i of [-1,1])gem(P.eye,x+i*w/2,y,z,.021,.014,.019);}
  function base(){
   cyl(P.dark,0,.045,0,.35,.37,.09,16);cyl(P.base,0,.105,0,.34,.35,.045,16);cyl(P.trim,0,.139,0,.30,.335,.027,16);cyl(P.main,0,.157,0,.30,.30,.025,16);
  }
  function humanoid(h=1){
   for(const i of [-1,1]){
    box(P.dark,i*.105,.23,0,.12,.19,.15);
    box(P.armor,i*.105,.19,.052,.15,.105,.23);
   }
   gem(P.main,0,.47*h+.04,0,.235,.29*h,.15);
   gem(P.armor,0,.54*h+.03,.07,.17,.19*h,.12);
   box(P.trim,0,.35*h+.11,.12,.29,.055,.05);
   for(const i of [-1,1]){
    gem(P.armor,i*.235,.56*h+.05,0,.105,.11,.12);
    bar(P.dark,[i*.22,.54*h+.05,0],[i*.28,.36*h+.08,.075],.058,.065);
    gem(P.skin,i*.28,.36*h+.075,.08,.063,.065,.06);
   }
  }
  function blade(x,z,y,length=.48){
   bar(P.dark,[x,y-.13,z],[x,y+.03,z],.033,.033);
   box(P.trim,x,y+.015,z,.18,.045,.045);
   box(P.armor,x,y+length/2,z,.06,length,.035);
   cone(P.armor,x,y+length+.035,z,.041,.09);
  }
  function hood(y){
   gem(P.dark,0,y,0,.21,.23,.18);
   cone(P.main,0,y+.23,-.025,.18,.25);
   gem(P.dark,0,y-.025,.115,.127,.13,.09);
   eyes(0,y,.19,.11);
  }
  function crown(y){
   cyl(P.trim,0,y,0,.17,.15,.075,8);
   for(let i=0;i<5;i++){const a=i*2*Math.PI/5;cone(P.trim,.14*Math.cos(a),y+.08,.14*Math.sin(a),.045,.13);}
   gem(P.eye,0,y+.09,.15,.036,.044,.026);
  }
  function dragon(){
   gem(P.main,0,.47,0,.18,.30,.23);
   gem(P.armor,0,.43,.12,.125,.23,.14);
   bar(P.main,[0,.56,.05],[0,.86,.06],.113,.092);
   gem(P.main,0,.92,.11,.155,.16,.18);
   gem(P.armor,0,.88,.25,.13,.075,.16);
   eyes(0,.965,.245,.17);
   for(const i of [-1,1]){
    bar(P.trim,[i*.095,1.00,.035],[i*.18,1.16,-.05],.05,.006);
    bar(P.main,[i*.10,.54,-.05],[i*.29,.83,-.13],.045,.032);
    bar(P.trim,[i*.29,.83,-.13],[i*.43,.69,-.19],.029,.008);
    // Folded leathery wings, triangulated with a clearly pointed silhouette.
    const v=new Float32Array([i*.08,.55,-.075,i*.27,.90,-.16,i*.43,.72,-.20, i*.08,.55,-.075,i*.43,.72,-.20,i*.35,.43,-.23,i*.08,.55,-.075,i*.35,.43,-.23,i*.17,.56,-.11]);
    const wing=new T.BufferGeometry();wing.setAttribute('position',new T.BufferAttribute(v,3));wing.computeVertexNormals();
    // Two-sided wing, duplicated reversed surface.
    const mirror=new T.BufferGeometry();const a=Array.from(v);for(let j=0;j<a.length;j+=9){const arr=a.slice(j+3,j+6);a.splice(j+3,3,...a.slice(j+6,j+9));a.splice(j+6,3,...arr);}mirror.setAttribute('position',new T.BufferAttribute(new Float32Array(a),3));mirror.computeVertexNormals();
    put(wing,P.main,0,0,0);put(mirror,P.main,0,0,0);
    gem(P.armor,i*.14,.25,.10,.10,.11,.14);
   }
   bar(P.main,[0,.31,-.18],[0,.24,-.34],.075,.045);
   bar(P.main,[0,.24,-.34],[.17,.35,-.37],.045,.004);
  }
  base();
  if(kind==='q'){dragon();}
  else if(kind==='n'){
   // Knight = mounted armored horse / wolf rider.
   const animal=light?P.armor:0x727184;
   gem(animal,0,.43,-.035,.18,.19,.29);
   for(const x of [-.12,.12])for(const z of [-.18,.15]){
    bar(P.dark,[x,.42,z],[x*.95,.19,z+.025],.045,.048);
    box(P.armor,x*.95,.181,z+.035,.10,.055,.13);
   }
   bar(animal,[0,.44,.10],[0,.72,.20],.13,.09);
   gem(animal,0,.73,.265,.12,.13,.15);
   gem(P.dark,0,.68,.34,.105,.07,.085);
   for(const x of [-.075,.075])cone(animal,x,.86,.22,.038,.15,0,x*2);
   eyes(0,.75,.355,.14);
   gem(P.main,0,.79,-.08,.14,.18,.12);
   gem(P.armor,0,1.00,-.05,.125,.13,.12);
   if(light){box(P.dark,0,1.00,.065,.17,.035,.025);cone(P.trim,0,1.14,-.05,.06,.12);}
   else{eyes(0,1.01,.06,.11);for(const x of [-.1,.1])bar(P.trim,[x,1.05,-.05],[x*1.6,1.18,-.07],.045,.007);}
   blade(.25,-.06,.68,.33);
  }
  else if(kind==='r'){
   // Massive tower shield guardian / stone golem.
   humanoid(1.05);
   gem(P.armor,0,.79,0,.21,.14,.18);
   box(P.armor,0,.89,0,.41,.13,.31);
   for(const i of [-1,1])for(const z of [-.12,.12])box(P.trim,i*.155,.999,z,.095,.13,.085);
   eyes(0,.86,.176,.15);
   if(light){
    crest(P.main,-.18,.45,.20,.25,.40);
    crest(P.trim,-.18,.45,.23,.17,.30);
    blade(.295,.10,.53,.35);
   }else{
    for(const i of [-1,1])gem(P.armor,i*.26,.40,.08,.15,.17,.13);
    gem(P.eye,0,.53,.24,.055,.08,.035);
   }
  }
  else if(kind==='b'){
   // Spellcaster / necromancer with staff and angular cloak.
   cyl(P.main,0,.39,0,.15,.29,.44,8);
   gem(P.armor,0,.64,0,.19,.21,.16);
   hood(.86);
   bar(P.trim,[.25,.18,.065],[.25,1.17,.065],.029,.029);
   gem(P.eye,.25,1.20,.065,.09,.11,.09);
   for(const i of [-1,1])bar(P.main,[i*.12,.65,0],[i*.23,.47,.12],.073,.075);
   if(light)crest(P.trim,0,.62,.155,.14,.22);
  }
  else if(kind==='k'){
   humanoid(1.13);
   // Larger royal cloak, crown and sword.
   gem(P.main,0,.48,-.10,.28,.34,.13);
   gem(light?P.skin:P.armor,0,.94,0,.155,.16,.145);
   eyes(0,.955,.137,.14);
   crown(1.12);
   if(!light)for(const i of [-1,1])bar(P.trim,[i*.13,1.015,-.04],[i*.26,1.24,-.10],.056,.008);
   crest(P.trim,0,.59,.22,.15,.22);
   blade(.28,.11,.63,.45);
  }else{
   humanoid(.82);
   if(light){
    gem(P.armor,0,.74,0,.145,.16,.14);box(P.dark,0,.75,.13,.19,.043,.025);
    box(P.trim,0,.76,.151,.025,.085,.023);
    crest(P.main,-.19,.40,.19,.22,.33);crest(P.trim,-.19,.40,.22,.13,.24);
    blade(.27,.09,.42,.29);
   }else{
    gem(P.skin,0,.72,0,.155,.15,.14);
    for(const i of [-1,1])bar(P.skin,[i*.11,.72,-.01],[i*.28,.82,-.03],.06,.008);
    eyes(0,.74,.134,.15);
    gem(P.trim,.28,.42,.08,.09,.13,.08);
    bar(P.dark,[.28,.21,.08],[.28,.49,.08],.035);
   }
  }
  compact(g);
  if(!light)g.rotation.y=Math.PI;
  output[c+kind]=g;
 }
 return output;
}
