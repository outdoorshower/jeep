import {installWraps} from './wraps.js?v=1'
import * as T from './three.js'
import {gladiator} from './model.js?v=drive1'
import {createMotion} from './motion.js?v=ramps1'
const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false})
const canvas=renderer.domElement
document.body.prepend(canvas)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,90)
const vehicle=gladiator()
const {group,paint,wheels}=vehicle
const motion=createMotion(scene,vehicle)
scene.add(group)
const light=(x,y,z,c,i)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
light(-4,6,3,0xffeee0,2.1)
light(1,3,-4,0xffb378,3.8)
light(4,2,2,0xb8ceff,1.3)
scene.add(new T.HemisphereLight(0xfffaff,0x94889c,1.25))
new T.TextureLoader().load('./river.png',tex=>{
 tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping
 scene.environment=tex;dirty=true
})
const shadow=document.createElement('canvas');shadow.width=shadow.height=256
const ctx=shadow.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128)
for(const [p,a] of [[0,1],[.55,.93],[.8,.52],[1,0]])g.addColorStop(p,'rgba(0,0,0,'+a+')')
ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
const shadowMap=new T.CanvasTexture(shadow)
function shade(x,z,w,d,a){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:a,depthWrite:false}))
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,0,z);scene.add(mesh)
}
shade(0,0,7.6,3.65,.85);shade(0,0,6.6,2.86,.8)
for(const x of [-1.77,1.73])for(const z of [-.87,.87])shade(x,z,1.33,.79,.99)
const clamp=T.MathUtils.clamp
// Frame the projected body and tires, excluding the ground shadows.
// Sample the rest pose so the camera doesn't counteract suspension travel.
const shapes=group.children.filter(mesh=>mesh.isMesh).map(mesh=>mesh.geometry.attributes.position.array)
for(const wheel of wheels){
 const points=[]
 for(let i=0;i<32;i++)for(const side of [-.16,.16]){
  const angle=i*Math.PI/16
  points.push(wheel.position.x+.475*Math.cos(angle),.475+.475*Math.sin(angle),wheel.position.z+side)
 }
 shapes.push(points)
}
const projection=new T.Matrix4()
function centerVehicle(){
 camera.updateMatrixWorld()
 camera.updateProjectionMatrix()
 const m=projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity
 for(const vertices of shapes){
  for(let i=0;i<vertices.length;i+=3){
   const x=vertices[i],y=vertices[i+1],z=vertices[i+2]
   const w=m[3]*x+m[7]*y+m[11]*z+m[15]
   const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/w
   const v=(m[1]*x+m[5]*y+m[9]*z+m[13])/w
   left=Math.min(left,u);right=Math.max(right,u)
   bottom=Math.min(bottom,v);top=Math.max(top,v)
  }
 }
 camera.projectionMatrix.elements[8]=(left+right)/2
 camera.projectionMatrix.elements[9]=(bottom+top)/2+verticalOffset
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
let verticalOffset=0,playing=true,rearView=null
let yaw=-.72,pitch=.178,zoom=1,dirty=true,last=0
function resize(){
 const {width,height}=canvas.getBoundingClientRect()
 if(!width||!height)return
 // Keep the high-DPI drawing buffer independent of the CSS layout.
 renderer.setDrawingBufferSize(width,height,Math.min(2,devicePixelRatio))
 camera.aspect=width/height
 const headerBottom=document.querySelector('header').getBoundingClientRect().bottom
 const controlsTop=document.querySelector('footer').getBoundingClientRect().top
 verticalOffset=width<=height && controlsTop ? (headerBottom+controlsTop-height)/height : 0
 $('hint').style.top=height*(1+verticalOffset)/2+'px'
 dirty=true
}
const observer=new ResizeObserver(resize)
for(const element of [canvas,document.querySelector('header'),document.querySelector('footer')])observer.observe(element)
window.addEventListener('resize',resize)
window.visualViewport?.addEventListener('resize',resize)
resize()
let orbitResumeAt=0
function deferOrbit(){
 rearView=null
 orbitResumeAt=performance.now()+3000
}
function frame(t){
 requestAnimationFrame(frame)
 const dt=Math.min(.09,(t-last)/1000)
 if(playing){
  motion.update(dt)
  if(rearView!==null){
   yaw=T.MathUtils.damp(yaw,rearView,4,dt)
   if(Math.abs(yaw-rearView)<.015)rearView=null
  }else if(!points.size && t>=orbitResumeAt)yaw+=dt*.235
  dirty=true
 }
 last=t
 if(!dirty)return
 const d=Math.max(9.25,11.1/camera.aspect)*motion.framing/zoom
 const y=1.04
 camera.position.set(d*Math.sin(yaw)*Math.cos(pitch),y+d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch))
 camera.lookAt(0,y,0);centerVehicle();renderer.render(scene,camera);dirty=false
}
requestAnimationFrame(frame)
function setPlayback(on){
 playing=on
 $('play').setAttribute('aria-label',on?'Pause':'Play')
 $('play').title=on?'Pause':'Play'
 $('play').querySelector('path').setAttribute('d',on?'M8 5v14M16 5v14':'M7 4v16l13-8Z')
}
$('play').onclick=()=>setPlayback(!playing)
for(const b of document.querySelectorAll('[data-mode]')){
 b.onclick=()=>{
  const mode=b.dataset.mode
  motion.select(mode)
  setPlayback(true)
  for(const item of document.querySelectorAll('[data-mode]'))item.setAttribute('aria-pressed',item===b)
  const turn=1.09-yaw
  rearView=mode==='Reverse'?yaw+Math.atan2(Math.sin(turn),Math.cos(turn)):null
 }
}
function magnify(f){zoom=clamp(zoom*f,.67,2.25);dirty=true}
if(!document.fullscreenEnabled)$('full').style.display='none'
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const points=new Map()
function spacing(){const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e);rearView=null}
function endGesture(e){
 if(points.delete(e.pointerId)&&!points.size)deferOrbit()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endGesture
canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId);if(!prev)return
 const pinch=points.size===2?spacing():0
 points.set(e.pointerId,e)
 if(pinch)magnify(spacing()/pinch)
 else{yaw-=(e.x-prev.x)*.008;pitch=clamp(pitch+(e.y-prev.y)*.005,.071,1.13);dirty=true}
}
canvas.onwheel=e=>{e.preventDefault();deferOrbit();magnify(Math.exp(-e.deltaY*.001))}
installWraps(group,paint,$('colors'),$('finish'),()=>{dirty=true})

const hint=$('hint')
hint.textContent=navigator.maxTouchPoints?'Drag to orbit  ·  Pinch to zoom':'Drag to orbit  ·  Scroll to zoom'
let hintTimer
function showHint(nextGap=30000){
 hint.classList.add('show')
 hintTimer=setTimeout(()=>{
  hint.classList.remove('show')
  hintTimer=setTimeout(showHint,nextGap)
 },2000)
}
function activity(){
 clearTimeout(hintTimer)
 hint.classList.remove('show')
 if(!document.hidden&&!points.size)hintTimer=setTimeout(()=>showHint(12000),7000)
}
for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','keydown','click']){
 window.addEventListener(event,activity,{passive:true})
}
document.addEventListener('visibilitychange',activity)
activity()
