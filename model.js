import * as T from './three.js'
import {RoundedBoxGeometry} from './rounded.js'
import {mergeGeometries} from './merge.js'
export function gladiator(){
 const group=new T.Group(), bodyParts=new Map(), wheels=[], pi=Math.PI
 const mat=(color,metalness=.2,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const paint=mat(0x505257,.6,.25), trim=mat(0x17181c), rubber=mat(0x111113,0,.84), rim=mat(0x292a2b,.76,.32), steel=mat(0x999b9e,.78,.26), dark=mat(0x07080b,0,.7), glass=mat(0x192331,.48,.09), red=mat(0xb4211a), amber=mat(0xff6804)
 const led=new T.MeshBasicMaterial({color:0xfff8de}),tail=new T.MeshBasicMaterial({color:0xff3721})
 let parts=bodyParts
 const backup=new T.MeshBasicMaterial({color:0x55221c})
 function assemble(target){
  for(const [m,gs] of parts){
   const geometry=mergeGeometries(gs)
   geometry.translate(-target.position.x,-target.position.y,-target.position.z)
   target.add(new T.Mesh(geometry,m))
   gs.forEach(g=>g.dispose())
  }
 }
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed()
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z)
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(g)
 }
 const box=(m,x,y,z,w,h,d,r=0,...rot)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,...rot)
 const cyl=(m,x,y,z,r,d,axis='z',n=32)=>add(new T.CylinderGeometry(r,r,d,n),m,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?pi/2:0)
 const ring=(m,x,y,z,r,t,axis='z')=>add(new T.TorusGeometry(r,t,10,56),m,x,y,z,0,axis==='x'?pi/2:0)
 function bar(m,a,b,r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u)
  const g=new T.CylinderGeometry(r,r,dir.length(),10)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  add(g,m,...u.lerp(v,.5).toArray())
 }
 function panel(m,p,z,d,r=.015){
  const shape=new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)))
  add(new T.ExtrudeGeometry(shape,{depth:d,bevelSegments:3,bevelSize:r,bevelThickness:r}),m,0,0,z-d/2)
 }
 function badge(label,x,y,z,w,h,ang,color){
  const c=document.createElement('canvas');c.width=1024;c.height=192
  const ctx=c.getContext('2d');ctx.font='900 156px Arial';ctx.textAlign='center'
  ctx.translate(512,150);ctx.scale(990/ctx.measureText(label).width,1)
  ctx.strokeStyle='#140c10';ctx.lineWidth=16;ctx.strokeText(label,0,0);ctx.fillStyle=color;ctx.fillText(label,0,0)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z,0,ang)
 }
 // Frame and wheel assemblies
 box(dark,0,.55,0,4.95,.22,1.21,.06)
 for(const x of [-1.77,1.73]){
  cyl(trim,x,.475,0,.065,1.84)
  cyl(rim,x,.475,0,.15,.29)
  for(const s of [-1,1]){
   const z=.872*s
   const wheel=new T.Group()
   wheel.position.set(x,.475,z)
   parts=new Map()
   cyl(rubber,x,.475,z,.428,.30)
   for(const side of [-1,1])ring(rubber,x,.475,z+side*.079,.342,.103)
   ring(trim,x,.475,z+s*.181,.33,.004)
   cyl(trim,x,.475,z+s*.16,.275,.047)
   ring(rim,x,.475,z+s*.182,.24,.021)
   cyl(dark,x,.475,z+s*.186,.221,.01)
   cyl(rim,x,.475,z+s*.197,.09,.032)
   cyl(trim,x,.475,z+s*.219,.055,.025,'z',8)
   for(let i=0;i<24;i++){
    const a=pi*i/12,b=Math.cos(a),c=Math.sin(a)
    cyl(steel,x+.249*b,.475+.249*c,z+s*.204,.007,.009,'z',6)
    if(i%2===0)box(rim,x+.15*b,.475+.15*c,z+s*.196,.15,.031,.023,0,0,0,a+.13)
    if(i%4===0)cyl(steel,x+.07*b,.475+.07*c,z+s*.218,.01,.012,'z',6)
   }
   for(let i=0;i<44;i++)for(let j of [-1.5,-.5,.5,1.5]){
    const a=(i+(j>0?.46:0))*pi/22,R=Math.abs(j)>1?.443:.458
    box(rubber,x+R*Math.cos(a),.475+R*Math.sin(a),z+j*.086,.036,.047,.096,0,0,0,a)
   }
   assemble(wheel)
   wheels.push(wheel)
   parts=bodyParts
   bar(steel,[x-.16,.48,.61*s],[x+.08,1.07,.61*s],.025)
   for(let i=0;i<7;i++)cyl(trim,x,.65+i*.046,.58*s,.078,.025,'y')
  }
 }
 // Tub, hood, sloping windscreen and hardtop
 box(paint,-.04,.982,0,2.29,.79,1.76,.065)
 box(paint,-1.815,1.195,0,1.4,.332,1.416,.062)
 box(paint,-1.837,1.41,0,1.38,.158,1.452,.06)
 box(paint,-1.87,1.48,0,1.06,.062,.87,.03)
 panel(paint,[[-1.126,1.317],[-.83,1.986],[.997,1.986],[1.046,1.317]],0,1.714,.03)
 box(paint,.076,2.023,0,1.965,.11,1.82,.05)
 box(trim,-.99,1.682,0,.053,.693,1.69,.026,0,0,-.418)
 box(glass,-1.018,1.695,0,.038,.574,1.593,.018,0,0,-.418)
 box(trim,1.036,1.697,0,.049,.55,1.61,.024)
 box(glass,1.061,1.696,0,.02,.49,1.52,.009)
 box(paint,1.912,1.221,0,1.56,.31,1.78,.045)
 box(trim,1.915,1.378,0,1.556,.046,1.758,.02)
 box(paint,2.401,.892,0,.56,.47,1.77,.05)
 box(trim,2.671,.662,0,.24,.17,1.92,.048)
 box(paint,2.69,1.084,0,.036,.526,1.47,.017)
 badge('Jeep',2.714,1.08,0,.4,.16,pi/2,'#26262a')
 box(trim,2.716,1.278,0,.027,.066,.296,.012)
 for(const s of [-1,1]){
  const line=(m,x,y,X,Y,z,r)=>bar(m,[x,y,z*s],[X,Y,z*s],r)
  for(const [x,X,top] of [[-1.026,-.074,-.79],[.026,.85,.046]]){
   const door=[[x,.76],[X-.135*(x>0),.76],[X,1.08],[X,1.929],[top,1.929],[x,1.399]]
   panel(trim,door,s*.884,.012,.014)
   panel(paint,door,s*.9,.014,.006)
   const window=[[x+.053,1.436],[X-.049,1.436],[X-.049,1.87],[top+.031,1.87]]
   panel(trim,window,s*.918,.012,.024)
   panel(glass,window,s*.93,.009,.006)
   
   box(trim,X-.162,1.237,s*.936,.212,.049,.048,.021)
   cyl(steel,X-.093,1.178,s*.923,.015,.015)
   for(let y of [.916,1.251]){
    box(rim,x+.038,y,.929*s,.117,.052,.025,.01)
    cyl(steel,x-.013,y,.941*s,.013,.081,'y')
   }
  }
  box(trim,.65,1.652,s*.944,.025,.46,.018)
  box(trim,-.042,1.665,s*.898,.052,.57,.04)
  box(trim,.035,1.975,s*.907,1.958,.018,.02)
  line(trim,-1.15,1.426,-.762,1.442,.52,.014)
  bar(trim,[-.983,1.39,.94*s],[-.998,1.53,1.099*s],.035)
  box(trim,-1,1.566,1.112*s,.143,.21,.214,.044)
  box(steel,-.927,1.566,1.112*s,.009,.163,.17,.004)
  box(trim,0,.59,s*.932,2.38,.096,.151,.044)
  box(rim,0,.625,s*.978,2.28,.04,.108,.019)
  badge('RUBICON',-1.815,1.412,.728*s,.855,.091,s>0?0:pi,'#b53836')
  badge('Jeep',-1.112,1.047,.888*s,.119,.06,s>0?0:pi,'#b2a296')
  box(trim,-2.36,1.34,.742*s,.06,.142,.043,.012)
  for(const x of [-1.77,1.73]){
   box(dark,x,.847,s*.586,1.069,.552,.086,.04)
   const f=[[-.718,.68],[-.555,1.109],[-.402,1.2],[.402,1.2],[.555,1.109],[.718,.68],[.637,.68],[.482,1.056],[.369,1.11],[-.369,1.11],[-.482,1.056],[-.637,.68]].map(([u,v])=>[x+u,v])
   panel(trim,f,s*.86,.395,.018)
   panel(paint,f.map(([u,v])=>[u,v+.031]),s*.873,.386,.017)
  }
  box(paint,-2.341,1.167,.879*s,.412,.12,.348,.04)
  box(trim,-2.55,1.162,.884*s,.034,.084,.307,.015)
  box(led,-2.57,1.17,.862*s,.012,.041,.219)
  box(amber,-2.534,1.165,1.015*s,.107,.049,.063,.01)
  box(trim,2.661,1.119,.831*s,.159,.246,.166,.032)
  box(red,2.713,1.119,.839*s,.093,.209,.154,.032)
  for(const y of [1.052,1.186])box(tail,2.76,y,.839*s,.008,.038,.12)
  box(backup,2.762,1.119,.839*s,.009,.071,.122)
  box(tail,2.727,1.18,.918*s,.056,.046,.006)
  // Slotted pickup bed rails
  for(const y of [1.435,1.969])box(trim,1.905,y,.756*s,1.478,.055,.083,.012)
  for(const x of [1.227,1.903,2.575]){
   box(trim,x,1.706,s*.756,.081,.538,.062,.007)
   for(let i=0;i<9;i++)box(dark,x,1.496+i*.052,s*.789,.044,.023,.005)
   if(s>0)box(trim,x,1.963,0,.079,.065,1.53,.009)
  }
  line(trim,1.5,1.449,1.386,1.965,.755,.021)
  line(trim,2.362,1.449,2.249,1.965,.755,.021)
 }
 box(paint,-2.514,1.139,0,.108,.601,1.455,.054)
 for(let i=-3;i<=3;i++){
  box(rim,-2.569,1.148,.126*i,.042,.493,.107,.021)
  box(dark,-2.585,1.148,.126*i,.022,.461,.078,.011)
  for(let j=0;j<10;j++)box(trim,-2.597,.937+j*.046,.126*i,.005,.006,.071)
 }
 for(const s of [-1,1]){
  const z=s*.579
  cyl(trim,-2.56,1.2,z,.138,.07,'x')
  cyl(steel,-2.595,1.2,z,.115,.014,'x')
  cyl(glass,-2.607,1.2,z,.1,.012,'x')
  ring(led,-2.616,1.2,z,.098,.009,'x')
  cyl(led,-2.619,1.2,z,.045,.009,'x')
  bar(trim,[-2.717,.791,s*.531],[-2.765,1.032,s*.341],.025)
  ring(red,-2.818,.688,s*.376,.051,.014,'x')
 }
 box(trim,-2.632,.783,0,.32,.239,1.468,.05)
 box(rim,-2.793,.777,0,.049,.147,.529,.022)
 cyl(trim,-2.689,.949,0,.091,.545)
 cyl(steel,-2.695,.962,0,.082,.301)
 box(dark,-2.817,.788,0,.026,.057,.287,.013)
 bar(trim,[-2.765,1.032,-.35],[-2.765,1.032,.35],.026)
 ring(steel,-2.85,.752,0,.042,.012,'z')
 assemble(group)
 return {group,paint,wheels,backup,tail}
}
