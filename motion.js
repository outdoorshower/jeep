import * as T from './three.js'

function surface(trail){
 const c=document.createElement('canvas')
 c.width=c.height=768
 const ctx=c.getContext('2d')
 ctx.fillStyle=trail?'#675243':'#383439'
 ctx.fillRect(0,0,768,768)
 for(let i=0;i<33000;i++){
  const size=trail?Math.random()**5*10+1:Math.random()*2+1
  ctx.fillStyle=Math.random()<.54?'#09071448':'#ffead339'
  ctx.fillRect(Math.random()*768,Math.random()*768,size*1.6,size)
 }
 if(!trail){
  for(const y of [83,680]){
   ctx.fillStyle='#e1d7bcac'
   ctx.fillRect(210,y,340,6)
  }
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(3,1)
 map.anisotropy=4
 return map
}

export function createMotion(scene,{group,wheels,backup,tail}){
 scene.add(...wheels)
 const asphalt=surface(false),gravel=surface(true)
 const geo=new T.PlaneGeometry(15,5,120,24).rotateX(-Math.PI/2)
 const pos=geo.attributes.position
 const colors=new T.BufferAttribute(new Float32Array(pos.count*4),4)
 const fade=(a,b,x)=>1-T.MathUtils.smoothstep(Math.abs(x),a,b)
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  colors.setXYZW(i,1,1,1,fade(3,7.5,x)*fade(1.22,2.5,z))
 }
 geo.setAttribute('color',colors)
 const road=new T.Mesh(geo,new T.MeshBasicMaterial({map:asphalt,transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide}))
 road.renderOrder=-5
 scene.add(road)
 const lights=[-1,1].map(side=>{
  const light=new T.PointLight(0xfffaf0,0,2)
  light.position.set(2.94,1.119,side*.84)
  group.add(light)
  return light
 })
 const speeds={Drive:3.6,Reverse:-.87,Trail:2.55,Ramps:8.4}
 // A wedge moves with the asphalt. The lip passes the front axle first.
 const run=2.2,rise=.49,slope=rise/run
 const profile=new T.Shape()
 profile.moveTo(0,0);profile.lineTo(0,rise);profile.lineTo(run,0);profile.closePath()
 const ramp=new T.Group()
 const wedge=new T.ExtrudeGeometry(profile,{depth:2.56,bevelEnabled:false})
 wedge.translate(0,0,-1.28)
 ramp.add(new T.Mesh(wedge,new T.MeshStandardMaterial({color:0x282f3b,roughness:.72})))
 const yellow=new T.MeshStandardMaterial({color:0xffae19})
 function stripe(x,z,length,width,angle){
  const strip=new T.Mesh(new T.BoxGeometry(length,.012,width),yellow)
  strip.rotation.order='ZYX'
  strip.rotation.z=-Math.atan(slope);strip.rotation.y=angle
  strip.position.set(x,rise-x*slope+.01,z)
  ramp.add(strip)
 }
 for(const side of [-1,1]){
  stripe(run/2,1.22*side,Math.hypot(run,rise),.08,0)
  for(const x of [.55,1.15,1.75])stripe(x,.44*side,.97,.105,-side*1.14)
  for(let i=0;i<7;i++){
   const bar=new T.Mesh(new T.BoxGeometry(.143,(rise-i*.30*slope)*.75,.015),yellow)
   bar.position.set(.13+i*.30,bar.geometry.parameters.height/2,side*1.282)
   ramp.add(bar)
  }
 }
 const rampMaterials=[ramp.children[0].material,yellow]
 for(const material of rampMaterials)material.transparent=true
 scene.add(ramp)
 ramp.visible=false
 let origin=0,framing=1
 function jump(x){
  const travel=ramp.position.x-x
  if(travel<0)return Math.max(0,rise+travel*slope)
  // Tangential launch, followed by gravitational drop and tire compression.
  const t=travel/speeds.Ramps
  return Math.max(0,rise+travel*slope-4.905*t*t)
 }
 let speed=speeds.Drive,distance=0,time=0,rough=0,mode='Drive'
 const {sin,cos}=Math
 // Positive vehicle travel moves the terrain toward +X under the axles.
 function height(x,z){
  const u=x-distance
  return rough*(.082*sin(2.54*u+.76*z)+.039*sin(4.3*u-1.42*z)+.019*cos(7*u+z))
 }
 function select(next){
  if(next==='Ramps'&&mode!==next)origin=distance
  mode=next
  const trail=mode==='Trail'
  document.body.classList.toggle('trail',trail)
  road.material.map=trail?gravel:asphalt
 }
 function update(dt){
  const target=speeds[mode]
  const braking=speed*target<0||Math.abs(speed)>Math.abs(target)+.5
  const change=T.MathUtils.clamp(target-speed,-dt*9,dt*9)
  speed+=change
  distance+=speed*dt
  time+=dt
  const jumping=mode==='Ramps'
  framing=T.MathUtils.damp(framing,jumping?1.17:1,5,dt)
  if(jumping)ramp.position.x=(distance-origin)%24-8
  const opacity=fade(4.5,7.4,ramp.position.x+run/2)
  ramp.visible=jumping&&opacity>0
  for(const material of rampMaterials)material.opacity=opacity
  if(!jumping)ramp.position.x=-8
  rough=T.MathUtils.damp(rough,mode==='Trail'?1:0,6,dt)
  if(rough<.001)rough=0
  const reversing=mode==='Reverse'&&speed<0
  backup.color.setHex(reversing?0xffffff:0x55221c)
  tail.color.setHex(braking?0xff5945:0xec1c10)
  for(const light of lights)light.intensity=reversing?1.8:0
  road.material.map.offset.x=-distance/5
  if(rough||road.userData.uneven){
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    pos.setY(i,height(x,z)*colors.getW(i))
    const shade=1+.8*(height(x+.25,z)-height(x-.25,z))
    colors.setXYZ(i,shade,shade,shade)
   }
   colors.needsUpdate=pos.needsUpdate=true
   road.userData.uneven=rough>0
  }
  let lift=0,pitch=0,roll=0
  for(const w of wheels){
   const {x,z}=w.position,h=height(x,z)+(jumping?jump(x):0)
   w.position.y=.475+h
   w.rotation.z=distance/.475
   lift+=h/4;pitch+=h*Math.sign(x)/7;roll-=h*Math.sign(z)/3.488
  }
  const compression=jumping?Math.max(0,1-Math.abs(ramp.position.x-6.25)/.8)*.075:0
  group.position.y=T.MathUtils.damp(group.position.y,lift-compression+.009*sin(5*time)+.025*rough,jumping?32:13,dt)
  group.rotation.z=T.MathUtils.damp(group.rotation.z,pitch+.003*sin(time*4)-change*.12,jumping?32:11,dt)
  group.rotation.x=T.MathUtils.damp(group.rotation.x,roll,11,dt)
 }
 return {select,update,get framing(){return framing}}
}
