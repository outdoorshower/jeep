import * as T from './three.js'

// Use the same coordinates for neighboring panels, independent of their mesh UVs.
function unwrap(geometry){
 const {position:p,uv}=geometry.attributes
 const a=new T.Vector3(), b=a.clone(), c=a.clone()
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1); c.fromBufferAttribute(p,i+2)
  const n=b.sub(a).cross(c.sub(a))
  const axis=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)]
  const face=axis.indexOf(Math.max(...axis))
  for(let j=i;j<i+3;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   uv.setXY(j,.5+(face===0?z:x)/6,(face===1?1.5+z:y)/3)
  }
 }
 uv.needsUpdate=true
}

function randomSequence(){
 let seed=873
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function woodland(ctx,rand){
 for(const [color,count] of [['#c6b388',88],['#414c32',106],['#322d23',74],['#191e19',49]]){
  ctx.fillStyle=color
  for(let i=0;i<count;i++){
   const x=rand()*1536,y=rand()*768,r=25+rand()*39
   ctx.beginPath()
   for(let j=0;j<12;j++){
    const t=j/12*Math.PI*2,d=r*(.45+rand()*.65)
    const u=x+Math.cos(t)*d*1.65,v=y+Math.sin(t)*d
    ctx.moveTo(u,v);ctx.ellipse(u,v,r*.67,r*.4,t*.45,0,Math.PI*2)
   }
   ctx.fill()
  }
 }
}
function arctic(ctx,rand){
 for(const color of ['#f3f5f3','#96a1af','#4b5465','#202631']){
  ctx.fillStyle=color
  for(let i=0;i<80;i++){
   let x=Math.floor(rand()*96),y=Math.floor(rand()*48)
   for(let j=0;j<9;j++){
    ctx.fillRect(x*16,y*16,16*(1+Math.floor(rand()*3)),16)
    x+=Math.floor(rand()*5)-2;y+=Math.floor(rand()*3)-1
   }
  }
 }
}
function topo(ctx){
 ctx.lineWidth=2.7
 for(let y=-200;y<1000;y+=16){
  ctx.beginPath()
  for(let x=0;x<=1536;x+=3){
   const u=x+48*Math.cos(y/67+x/84)
   ctx.lineTo(x,y+47*Math.sin(u/76)+21*Math.sin(u/37+y/95)+39*Math.cos(u/123-y/112))
  }
  ctx.strokeStyle=y%80?'#865c3a':'#553b25';ctx.stroke()
 }
}
function retro(ctx){
 const stripes=['#ffbe39','#ff7928','#e43622','#8f1931']
 stripes.forEach((color,i)=>{
  const y=434+i*24
  ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(760,y)
  ctx.bezierCurveTo(896,y,874,y-106,1012,y-106)
  ctx.lineTo(1536,y-106);ctx.lineWidth=23;ctx.strokeStyle=color;ctx.stroke()
 })
}
function vice(ctx,rand){
 for(const color of ['#233573','#1a99ae','#21f1d9','#a33297','#ff4187']){
  ctx.fillStyle=color
  for(let i=0;i<35;i++){
   const x=rand()*1800-200,y=rand()*950-60,w=40+rand()*260
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y-w*.64)
   ctx.lineTo(x+w*.33,y-w*.13+rand()*36);ctx.fill()
  }
 }
}
const styles=[
 ['Graphite','#505257'],['Woodland camo','#88905c',woodland],
 ['Arctic digital','#ced4db',arctic],['Desert topo','#e2bc84',topo],
 ['Sunset stripes','#fff0d3',retro],['Miami shards','#151433',vice]
]
export function installWraps(group,paint,controls,label,redraw){
 unwrap(group.children.find(mesh=>mesh.material===paint).geometry)
 for(const [name,base,draw] of styles){
  const button=document.createElement('button')
  button.title=name;button.setAttribute('aria-label',name)
  button.dataset.color=name
  let texture=null, swatch=base
  if(draw){
   const sheet=document.createElement('canvas')
   sheet.width=1536;sheet.height=768
   const ctx=sheet.getContext('2d')
   ctx.fillStyle=base;ctx.fillRect(0,0,1536,768)
   draw(ctx,randomSequence())
   texture=new T.CanvasTexture(sheet)
   texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
   const sample=document.createElement('canvas')
   sample.width=sample.height=96
   sample.getContext('2d').drawImage(sheet,632,332,254,254,0,0,96,96)
   swatch='url('+sample.toDataURL()+') center/cover'
  }
  button.style.setProperty('--swatch',swatch)
  button.setAttribute('aria-pressed',String(!draw))
  button.onclick=()=>{
   paint.map=texture;paint.color.set(draw?'#ffffff':base)
   paint.metalness=draw?.2:.6;paint.roughness=draw?.39:.25
   paint.needsUpdate=true
   for(const item of controls.children)item.setAttribute('aria-pressed',String(item===button))
   label.textContent=name;redraw()
  }
  controls.append(button)
 }
}
