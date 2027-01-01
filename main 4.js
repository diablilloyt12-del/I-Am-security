import * as THREE from 'three';
import {build,person,box} from './world.js';
import {Hands} from './hands.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.append(renderer.domElement);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(70,1,.05,100),stereo=new THREE.StereoCamera();
camera.position.set(0,1.6,0);camera.rotation.order='YXZ';camera.rotation.x=-.35;scene.add(camera);
const W=build(scene),hands=new Hands(camera);
const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};addEventListener('resize',resize);resize();
let vr=false,running=false,yaw=0,pitch=-.35,orient=null,held=new Map(),score=0,errors=0,msg='';
// Panel de información dentro del mundo
const cv=document.createElement('canvas');cv.width=1024;cv.height=300;const cx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);
const hud=new THREE.Mesh(new THREE.PlaneGeometry(.75,.22),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthTest:false}));hud.position.set(0,.3,-1);hud.renderOrder=9;camera.add(hud);
let drawn='';
function draw(lines){const k=lines.join();if(k===drawn)return;drawn=k;cx.clearRect(0,0,1024,300);cx.fillStyle='rgba(20,35,59,.85)';cx.fillRect(0,0,1024,300);cx.fillStyle='#fff';cx.font='38px system-ui';cx.textAlign='center';lines.forEach((l,i)=>cx.fillText(l,512,60+i*65,990));tex.needsUpdate=true}
// Visitantes
const NAMES=['Ana Ruiz','Luis Vega','Marta Gil','Iván Soto','Rosa León','Pablo Mora'],BANNED='Iván Soto';
let v=null,n=0,barUp=false,doorOpen=false,doorUntil=0;
function spawn(){const name=NAMES[n%6],date=[20,9,28,30,16,3][(n*5+1)%6],c=[0x3b7dd8,0x8e5bb5,0x2f9e7a,0xe07a3f][n%4];n++;
  v={m:person(scene,c),name,date,path:[[0,-2.6]],state:'in'}}
function decide(ok){if(!v||v.state!=='wait')return;const good=v.date>=15&&v.name!==BANNED;
  if(ok===good){score++;msg='Correcto'}else{errors++;msg=ok?'Error: no debía pasar':'Error: tenía permiso'}
  v.state='out';v.path=ok?[[-1.8,-3],[-4.4,-5.9],[-7,-5.9]]:[[2,-5],[1,-15]]}
function walk(dt,t){if(!v)return spawn();const p=v.path[0],m=v.m.position;let moving=false;
  if(p){const dx=p[0]-m.x,dz=p[1]-m.z,d=Math.hypot(dx,dz);if(d<.08)v.path.shift();else{moving=true;const s=Math.min(d,1.3*dt);m.x+=dx/d*s;m.z+=dz/d*s;v.m.rotation.y=Math.atan2(dx,dz)}}
  else if(v.state==='in'){v.state='wait';v.m.rotation.y=0}else if(v.state==='out'){scene.remove(v.m);v=null;return}
  else if(v.state==='down'){v.m.rotation.x=Math.max(-1.5,v.m.rotation.x-dt*4);v.m.position.y=.2;if(performance.now()>v.until){scene.remove(v.m);v=null}return}
  v.m.userData.animate(t,moving)}
const pressed={};
function press(id,now){if(now<(pressed[id]??0))return;pressed[id]=now+900;const b=W.buttons.find(b=>b.userData.id===id);b.position.y=1.11;setTimeout(()=>b.position.y=1.13,200);navigator.vibrate?.(40);
  if(id==='bar')barUp=!barUp;else decide(id==='ok')}
// Agarrar y física
const wp=new THREE.Vector3(),q=new THREE.Vector3();
function nearest(p,max){let best=null;for(const o of W.grabbables){let d=o.position.distanceTo(p);if(o.userData.kind){aim.copy(X).applyQuaternion(o.quaternion);const along=THREE.MathUtils.clamp(tip.copy(p).sub(o.position).dot(aim),-.33,.33);d=tip.copy(o.position).addScaledVector(aim,along).distanceTo(p)}if(d<max&&![...held.values()].some(h=>h.o===o)){best=o;max=d}}return best}
const X=new THREE.Vector3(1,0,0),aim=new THREE.Vector3(),tip=new THREE.Vector3(),a5=new THREE.Vector3(),b5=new THREE.Vector3();
const tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xffdd55}));tracer.visible=false;tracer.frustumCulled=false;scene.add(tracer);
let hitUntil=0,swing=0,shotAt=0;const yv=new THREE.Vector3(),zv=new THREE.Vector3(),basis=new THREE.Matrix4();
const intruder=()=>v.date<15||v.name===BANNED;
function strike(){const now=performance.now();if(!v||v.state==='down'||v.innocent||now<hitUntil)return;hitUntil=now+600;navigator.vibrate?.(80);
  if(!intruder()){v.innocent=true;errors++;msg='Error: era inocente';v.state='out';v.path=[[2,-5],[1,-15]];return}
  v.hits=(v.hits??0)+1;if(v.hits<2){msg='¡Golpe! Uno más';v.m.position.z-=.25;return}
  score++;msg='Intruso reducido';v.state='down';v.path=[];v.until=now+3000}
const touching=p=>v&&p.y>.2&&p.y<1.9&&Math.hypot(p.x-v.m.position.x,p.z-v.m.position.z)<.35;
function shoot(o){const now=performance.now();if(now<shotAt)return;shotAt=now+120;navigator.vibrate?.(20);aim.copy(X).applyQuaternion(o.quaternion);ray.set(o.position,aim);ray.far=Infinity;
  const hit=v&&ray.intersectObject(v.m,true)[0];const end=hit?hit.point:o.position.clone().addScaledVector(aim,15);
  tracer.geometry.setFromPoints([o.position.clone().addScaledVector(aim,.42),end]);tracer.visible=true;setTimeout(()=>tracer.visible=false,90);const near=v&&aim.dot(tip.copy(v.m.position).setY(1.2).sub(o.position).normalize())>.97;if(hit||near){hitUntil=0;strike()}}
const cross=new THREE.Mesh(new THREE.RingGeometry(.008,.013,20),new THREE.MeshBasicMaterial({color:0xff3b30,depthTest:false}));cross.position.z=-1;cross.renderOrder=10;cross.visible=false;camera.add(cross);
const gunAim=p=>camera.localToWorld(b5.set(0,0,-6)).sub(p).normalize();
const heldGun=()=>[...held.values()].find(h=>h.o.userData.kind==='gun');
function fire(){const g=heldGun();if(g)return shoot(g.o);const k=held.get('p')?.o.userData.kind;if(k==='bat')return act(0,0);
  release('p');const o=W.grabbables.find(o=>o.userData.kind==='gun');held.set('p',{o,vel:new THREE.Vector3()})}
const dropAll=()=>[...held.keys()].forEach(release);
function release(key){const h=held.get(key);if(h){h.o.userData.v.copy(h.vel).clampLength(0,5);held.delete(key)}}
function hold(key,p,dt,dir){const h=held.get(key),k=h.o.userData.kind;if(k&&dir){zv.crossVectors(dir,yAx).normalize();yv.crossVectors(zv,dir);h.o.quaternion.setFromRotationMatrix(basis.makeBasis(dir,yv,zv));p.addScaledVector(dir,k==='bat'?.28:.11);if(k==='gun')p.addScaledVector(yv,.07)}h.vel.subVectors(p,h.o.position).divideScalar(Math.max(dt,.016));h.o.position.copy(p)}
function physics(dt){for(const o of W.grabbables){if([...held.values()].some(h=>h.o===o))continue;const u=o.userData,p=o.position;
  if(u.kind){o.quaternion.copy(u.rest);u.lost=p.y<.5?u.lost+dt:0;if(u.lost>4){p.copy(u.home);u.v.set(0,0,0);u.lost=0}}
  const prev=p.y-u.half;u.v.y-=9.8*dt;p.addScaledVector(u.v,dt);
  const desk=Math.abs(p.x)<.7&&Math.abs(p.z+.75)<.3&&prev>=1.09,floor=desk?1.1:0;
  if(p.y-u.half<floor){p.y=floor+u.half;u.v.y=u.v.y<-1?-u.v.y*.3:0;u.v.x*=.8;u.v.z*=.8}
  if(p.y<.5&&p.length()>20){p.set(0,1.3,-.65);u.v.set(0,0,0)}}}
function useHands(dt,now){hands.list.forEach((h,i)=>{
  if(!h.g.visible){h.openT=0;const g=held.get(i);if(g){camera.localToWorld(wp.set(i?.2:-.2,-.2,-.55));hold(i,wp,dt,g.o.userData.kind==='gun'?gunAim(wp):camera.getWorldDirection(b5))}return}
  for(const t of [4,8,12,16,20]){h.joints[t].getWorldPosition(wp);for(const b of W.buttons)if(wp.distanceTo(b.position)<.08)press(b.userData.id,now);
    if(wp.distanceTo(W.door.getWorldPosition(q).add({x:.1,y:1.1,z:.9}))<.18)toggleDoor(now)}
  h.joints[h.fist?9:8].getWorldPosition(wp);if(!h.fist){h.joints[4].getWorldPosition(q);wp.lerp(q,.5)}
  const up=t=>h.joints[t].position.distanceTo(h.joints[0].position)>h.joints[t-2].position.distanceTo(h.joints[0].position)*1.15;
  const kind=held.get(i)?.o.userData.kind,grip=h.grip;
  if(held.has(i)){const open=[8,12,16,20].every(up);h.openT=open?h.openT||now:0;if(open&&now-h.openT>1200){h.openT=0;return release(i)}}else if(!grip)return;
  if(!held.has(i)){const o=nearest(wp,.22);if(o)held.set(i,{o,vel:new THREE.Vector3()})}
  if(!held.has(i))return;
  const o=held.get(i).o,k=o.userData.kind;
  h.joints[k==='gun'?0:17].getWorldPosition(a5);h.joints[5].getWorldPosition(b5);b5.sub(a5).normalize();
  if(k==='gun')gunAim(wp);hold(i,wp,dt,b5);
  if(k==='gun'){const bent=!up(8);if(!bent)h.armed=true;else if(h.armed)shoot(o)}
  if(k==='bat'&&held.get(i).vel.length()>1.2&&touching(tip.copy(o.position).addScaledVector(b5,.22)))strike();
})}
function toggleDoor(now){if(now<doorUntil)return;doorUntil=now+1200;doorOpen=!doorOpen}
// Controles alternativos
const keys={},ray=new THREE.Raycaster(),stick={x:0,y:0},touches=new Map();
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='KeyE')act(0,0);if(e.code==='KeyQ')dropAll();if(e.code==='Space'||e.code==='KeyF')fire()});addEventListener('keyup',e=>keys[e.code]=0);
function act(x,y){ray.setFromCamera({x,y},camera);ray.far=4;const btn=ray.intersectObjects(W.buttons)[0];ray.far=Infinity;if(btn)return press(btn.object.userData.id,performance.now());if(heldGun()&&held.get('p')?.o.userData.kind!=='gun')return fire();const k=held.get('p')?.o.userData.kind;
  if(k==='gun'){const o=held.get('p').o;for(let i=0;i<3;i++)setTimeout(()=>held.get('p')?.o===o&&shoot(o),i*140);return}
  if(k==='bat'){swing=.35;if(v&&camera.position.distanceTo(tip.copy(v.m.position).setY(1.6))<2){camera.getWorldDirection(aim);if(aim.dot(tip.sub(camera.position).normalize())>.6)strike()}return}
  if(vr&&held.has('p'))return release('p');ray.setFromCamera({x,y},camera);const hit=ray.intersectObjects([...W.buttons,...W.grabbables,W.door])[0];if(!hit||hit.distance>4)return;
  if(W.buttons.includes(hit.object))press(hit.object.userData.id,performance.now());else if(W.grabbables.includes(hit.object))held.set('p',{o:hit.object,vel:new THREE.Vector3()});else toggleDoor(performance.now())}
const el=renderer.domElement;
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,move:!vr&&e.clientX<innerWidth/2,t:performance.now()})};
el.onpointermove=e=>{const t=touches.get(e.pointerId);if(!t)return;if(t.move){stick.x=THREE.MathUtils.clamp((e.clientX-t.x)/60,-1,1);stick.y=THREE.MathUtils.clamp((e.clientY-t.y)/60,-1,1)}else{yaw+=(e.clientX-t.px)*.005;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-t.py)*.005,-1.4,1.4)}t.px=e.clientX;t.py=e.clientY};
el.onpointerup=el.onpointercancel=e=>{const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);if(t.move)stick.x=stick.y=0;
  const dur=performance.now()-t.t;if(dur<250&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<12)vr?act(0,0):act(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)};
let padDown=false;
function move(dt){const pad=[...(navigator.getGamepads?.()??[])].find(Boolean);let x=stick.x+(keys.KeyD|0)-(keys.KeyA|0),z=stick.y+(keys.KeyS|0)-(keys.KeyW|0);
  if(pad){if(Math.abs(pad.axes[0])>.2)x+=pad.axes[0];if(Math.abs(pad.axes[1])>.2)z+=pad.axes[1];if(pad.buttons[1]?.pressed)dropAll();if(pad.buttons[7]?.pressed)fire();const b=pad.buttons[0].pressed;if(b&&!padDown)act(0,0);padDown=b}
  hands.list.forEach((h,i)=>{if(!h.g.visible||held.has(i))return;
    if(h.point&&h.joints[8].position.y-h.joints[5].position.y>.05)z-=1;else if(h.gesture==='victoria')z+=1});
  if(vr&&[...touches.values()].some(t=>performance.now()-t.t>250))z-=1;
  camera.getWorldDirection(q);const a=Math.atan2(-q.x,-q.z),s=2*dt,p=camera.position;
  const nx=THREE.MathUtils.clamp(p.x+(x*Math.cos(a)+z*Math.sin(a))*s,-4.5,12),nz=THREE.MathUtils.clamp(p.z+(z*Math.cos(a)-x*Math.sin(a))*s,-14,5.5);
  const desk=(x,z)=>Math.abs(x)<.85&&z<-.3&&z>-1.25;
  if(!desk(nx,nz)){p.x=nx;p.z=nz}else if(Math.abs(nx-p.x)>.001&&!desk(nx,p.z))p.x=nx;else if(x||z)p.x+=(p.x<0?-1:1)*s;} // rodea la mesa
// Giroscopio
const eu=new THREE.Euler(),q1=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),zAx=new THREE.Vector3(0,0,1),yAx=new THREE.Vector3(0,1,0),qa=new THREE.Quaternion(),D=Math.PI/180;
function look(){if(!vr||!orient){camera.rotation.set(pitch,yaw,0);return}
  eu.set(orient.beta*D,orient.alpha*D,-orient.gamma*D,'YXZ');camera.quaternion.setFromEuler(eu).multiply(q1).multiply(qa.setFromAxisAngle(zAx,-(screen.orientation?.angle??window.orientation??0)*D)).premultiply(qa.setFromAxisAngle(yAx,yaw))}
for(const b of document.querySelectorAll('[data-m]'))b.onclick=async()=>{vr=b.dataset.m==='vr';
  if(vr){try{const ok=await DeviceOrientationEvent.requestPermission?.();if(ok==='denied')msg='Sin permiso de movimiento'}catch{}
    addEventListener('deviceorientation',e=>{if(e.alpha!==null)orient=e});document.documentElement.requestFullscreen?.().then(()=>screen.orientation.lock?.('landscape')).catch(()=>{});navigator.wakeLock?.request('screen').catch(()=>{})}
  document.getElementById('menu').remove();
  if(!vr)for(const[txt,code,x,y]of[['▲','KeyW',76,144],['◀','KeyA',10,78],['▶','KeyD',142,78],['▼','KeyS',76,12]]){const a=document.createElement('button');a.textContent=txt;
    a.style.cssText=`position:fixed;left:calc(${x}px + env(safe-area-inset-left));bottom:calc(${y}px + env(safe-area-inset-bottom));width:62px;height:62px;padding:0;opacity:.75;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none`;
    a.onpointerdown=e=>{a.setPointerCapture(e.pointerId);keys[code]=1};a.onpointerup=a.onpointercancel=()=>keys[code]=0;document.body.append(a)}
  if(!vr)for(const[txt,y,c,down]of[['DISPARAR',24,'#d63a2f',()=>{keys.fire=1;fire()}],['SOLTAR',116,'#f2c029',dropAll]]){const a=document.createElement('button');a.textContent=txt;
    a.style.cssText=`position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(${y}px + env(safe-area-inset-bottom));width:112px;height:78px;padding:0;background:${c};color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none`;
    a.onpointerdown=e=>{a.setPointerCapture(e.pointerId);down()};a.onpointerup=a.onpointercancel=()=>keys.fire=0;document.body.append(a)}running=true;hands.init()};
let last=performance.now();
renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;const t=now/1000;
  if(running){look();move(dt);camera.updateMatrixWorld();hands.update(now);camera.updateMatrixWorld(true);useHands(dt,now);
    if(held.has('p')){swing=Math.max(0,swing-dt);const s=Math.sin(swing/.35*Math.PI)*1.5;
      if(held.get('p').o.userData.kind==='gun')gunAim(camera.localToWorld(tip.set(.18,-.18,-.5)));else b5.set(0,Math.cos(.5+s),-Math.sin(.5+s)).applyQuaternion(camera.quaternion);
      hold('p',camera.localToWorld(wp.set(.18,-.18,-.5)),dt,b5)}
    if(keys.fire&&heldGun())fire();cross.visible=!!heldGun();physics(dt);walk(dt,t);
    W.barrier.rotation.z+=((barUp?1.4:0)-W.barrier.rotation.z)*dt*3;
    const near=v&&v.m.position.distanceTo(q.set(-4.9,0,-6))<1.6;W.door.rotation.y+=((doorOpen||near?1.6:0)-W.door.rotation.y)*dt*4;
    const c=W.gateCar.position;if(c.z<-6||barUp||c.z>-1)c.z+=dt*3;if(c.z>12){c.z=-16;barUp=false}
    W.traffic.position.x=(W.traffic.position.x+30+dt*7)%60-30;
    draw([v?.state==='wait'?`${v.name} | pase válido hasta el día ${v.date}`:'Esperando visitante',`Hoy: 15 | Prohibido: ${BANNED}`,`Aciertos ${score}  Errores ${errors}  ${msg}`,hands.status])}
  if(vr&&running){stereo.aspect=.5;scene.updateMatrixWorld();stereo.update(camera);const w=innerWidth/2,h=innerHeight;renderer.setScissorTest(true);
    [stereo.cameraL,stereo.cameraR].forEach((cam,i)=>{renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h);renderer.render(scene,cam)})}
  else renderer.render(scene,camera)});
