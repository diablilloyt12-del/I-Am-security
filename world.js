import * as THREE from 'three';
const mats={};
const mat=(c,r=.75,m=0)=>mats[[c,r,m]]??=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function mesh(p,geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
export function box(p,w,h,d,c,x,y,z){return mesh(p,new THREE.BoxGeometry(w,h,d),mat(c),x,y,z)}
const group=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const ball=(p,r,m,x,y,z)=>mesh(p,new THREE.SphereGeometry(r,16,12),m,x,y,z);
const cyl=(p,a,b,h,m,x,y,z,s=16)=>mesh(p,new THREE.CylinderGeometry(a,b,h,s),m,x,y,z);
const cap=(p,r,len,m,x,y,z)=>mesh(p,new THREE.CapsuleGeometry(r,len,4,10),m,x,y,z);
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function noise(g,base,n=5000){g.fillStyle=base;g.fillRect(0,0,256,256);for(let i=0;i<n;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.09)`;g.fillRect(Math.random()*256,Math.random()*256,3,3)}}
function textured(draw,rx,ry){const t=canvas(256,256,draw);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:.9})}
const surface=(p,w,d,m,x,y,z)=>{const o=mesh(p,new THREE.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o};
const wood=g=>{noise(g,'#6b4a2f',1500);g.fillStyle='rgba(40,20,5,.3)';for(let y=4;y<256;y+=11)g.fillRect(0,y+Math.random()*6,256,2)};
const detail=o=>{o.raycast=()=>{};return o};

export function person(scene,shirt){
  const g=group(scene,0,0,-14),skin=mat([0xc68a62,0x8d5a3b,0xe0ac85][shirt%3],.6),cloth=mat(shirt,.9),pants=mat(0x2b3446,.9),dark=mat(0x1d1612,.8);
  cap(g,.17,.32,cloth,0,1.22,0).scale.z=.7;
  cap(g,.14,.08,pants,0,.93,0).scale.z=.75;
  cyl(g,.055,.065,.1,skin,0,1.52,0);
  const head=group(g,0,1.68,0);
  ball(head,.135,skin,0,0,0).scale.set(.92,1.12,1);
  ball(head,.14,dark,0,.045,-.022).scale.set(.98,1,1);
  for(const x of [-.045,.045]){ball(head,.018,mat(0xffffff,.3),x,.015,.122);ball(head,.009,dark,x,.015,.139);box(head,.04,.008,.01,0x1d1612,x,.048,.132)}
  ball(head,.022,skin,0,-.025,.135);box(head,.05,.01,.01,0x8a4a45,0,-.07,.126);
  for(const x of [-.125,.125])ball(head,.027,skin,x,0,0);
  const limb=(x,y,len,r,m1,m2,end)=>{const a=group(g,x,y,0);cap(a,r,len-r,m1,0,-len/2,0);const b=group(a,0,-len,0);cap(b,r*.85,len-r,m2,0,-len/2,0);end(b,-len);return[a,b]};
  const legs=[-.1,.1].map(x=>limb(x,.92,.44,.082,pants,pants,(b,y)=>box(b,.13,.08,.25,0x17120f,0,y+.01,.05)));
  const arms=[-.23,.23].map(x=>limb(x,1.43,.31,.058,cloth,skin,(b,y)=>ball(b,.05,skin,0,y-.02,0).scale.set(.7,1.2,1)));
  g.userData.animate=(t,moving)=>{[0,1].forEach(i=>{const s=moving?Math.sin(t*6+i*Math.PI):0;
    legs[i][0].rotation.x=s*.5;legs[i][1].rotation.x=Math.max(0,-s)*.7;
    arms[i][0].rotation.x=-s*.4;arms[i][1].rotation.x=moving?-.3:-.05});head.rotation.y=moving?0:Math.sin(t)*.25};
  return g;
}
function car(scene,c){
  const g=group(scene,0,0,0),paint=new THREE.MeshStandardMaterial({color:c,roughness:.25,metalness:.6}),glass=mat(0x1c2a36,.05,.9);
  const side=(pts,w,m)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));const geo=new THREE.ExtrudeGeometry(s,{depth:w,bevelSize:.08,bevelThickness:.08,bevelSegments:3});geo.translate(0,0,-w/2);mesh(g,geo,m,0,0,0).rotation.y=Math.PI/2};
  side([[-1.75,.45],[1.75,.45],[1.75,.85],[1.05,.98],[-1.6,1],[-1.75,.85]],1.65,paint);
  side([[-1.1,1],[.75,1],[.25,1.5],[-.75,1.5]],1.45,glass);
  box(g,1.55,.07,1.05,c,0,1.55,.25).material=paint;
  for(const x of [-.86,.86])for(const z of [-1.15,1.15]){cyl(g,.36,.36,.24,mat(0x111111,.9),x,.36,z,24).rotation.z=Math.PI/2;cyl(g,.2,.2,.26,mat(0xc9ced4,.3,.9),x,.36,z).rotation.z=Math.PI/2}
  for(const x of [-.55,.55]){box(g,.3,.14,.06,0xfff6cf,x,.75,-1.82);box(g,.3,.14,.06,0xb3130f,x,.75,1.82)}
  return g;
}
export function build(scene){
  const sky=canvas(1024,512,g=>{const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#3f76c4');gr.addColorStop(.48,'#cfe3f5');gr.addColorStop(.52,'#8b9280');gr.addColorStop(1,'#3d4236');g.fillStyle=gr;g.fillRect(0,0,1024,512);
    g.fillStyle='rgba(255,255,255,.14)';for(let i=0;i<260;i++){g.beginPath();g.ellipse((i%20)*53+Math.random()*30,110+(i%7)*13+Math.random()*30,14+Math.random()*30,7+Math.random()*9,0,0,7);g.fill()}});
  sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=scene.environment=sky;scene.fog=new THREE.Fog(0xcfe3f5,30,75);
  scene.add(new THREE.HemisphereLight(0xdcecff,0x55503f,.6));
  const sun=new THREE.DirectionalLight(0xfff0d6,2.2);sun.position.set(8,14,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14});scene.add(sun);
  surface(scene,80,80,textured(g=>noise(g,'#56733f',9000),24,24),0,0,0);
  const asphalt=textured(g=>noise(g,'#3d4045'),20,2);
  surface(scene,80,6,asphalt,0,.012,-18);surface(scene,3,22,textured(g=>noise(g,'#3d4045'),1,8),5,.015,-7);
  surface(scene,6,12,textured(g=>{noise(g,'#a8a49b');g.strokeStyle='#77736b';g.lineWidth=4;g.strokeRect(0,0,256,256)},6,12),-2,.018,-5);
  for(let x=-39;x<40;x+=4)box(scene,2,.01,.14,0xf2d15a,x,.02,-18);
  const brick=textured(g=>{g.fillStyle='#b9aa98';g.fillRect(0,0,256,256);for(let r=0;r<8;r++)for(let i=-1;i<4;i++){g.fillStyle=`hsl(14,42%,${36+Math.random()*10}%)`;g.fillRect(i*64+(r%2)*32+2,r*32+2,60,28)}},5,4);
  mesh(scene,new THREE.BoxGeometry(6,5,8),brick,-8,2.5,-7);
  box(scene,6.4,.25,8.4,0x4a4a4e,-8,5.1,-7);
  for(let y=1.9;y<5;y+=2)for(let z=-10;z<=-3;z+=2){if(y<2&&z>-8&&z<-4)continue;box(scene,.08,1.2,1.15,0xe8e4da,-4.98,y,z);box(scene,.1,1.05,1,0,-4.97,y,z).material=mat(0x35577a,.05,.9);box(scene,.12,1.05,.05,0xe8e4da,-4.96,y,z);box(scene,.2,.07,1.25,0xcfc9bd,-4.93,y-.65,z)}
  const door=group(scene,-4.94,0,-6.5);const woodM=textured(wood,1,1);
  mesh(door,new THREE.BoxGeometry(.08,2.2,1.1),woodM,0,1.1,.55);ball(door,.05,mat(0xd9b44a,.25,1),.09,1.1,.9);
  box(scene,.06,2.35,.12,0xe8e4da,-4.96,1.17,-6.56);box(scene,.06,2.35,.12,0xe8e4da,-4.96,1.17,-5.34);
  mesh(scene,new THREE.BoxGeometry(1.4,.08,.6),woodM,0,1.06,-.75);
  for(const x of [-.65,.65])box(scene,.08,1.04,.5,0x333333,x,.52,-.75);
  const buttons=[['ok',0x22aa55,-.5],['no',0xd63a2f,-.33],['bar',0xf2c029,.5]].map(([id,c,x])=>{cyl(scene,.075,.08,.025,mat(0x222222,.4,.7),x,1.11,-.65);const b=cyl(scene,.055,.06,.06,mat(c,.3),x,1.13,-.65,24);b.userData.id=id;return b});
  const grabbables=[[.08,.2,.05,0x222831,-.12],[.05,.05,.22,0x888f99,.07],[.14,.1,.14,0xb98752,.27]].map(([w,h,d,c,x])=>{
    const o=box(scene,w,h,d,c,x,1.1+h/2,-.65);o.userData={half:h/2,v:new THREE.Vector3()};return o});
  const [radio,torch,pack]=grabbables;
  detail(cyl(radio,.007,.007,.12,mat(0x111111),.025,.16,0));detail(box(radio,.055,.045,.005,0x6fd08c,0,.04,.027));for(let i=0;i<3;i++)detail(box(radio,.05,.006,.005,0x777d86,0,-.02-i*.018,.027));
  detail(cyl(torch,.036,.03,.06,mat(0x30343a,.3,.8),0,0,-.13)).rotation.x=Math.PI/2;detail(ball(torch,.022,mat(0xfff3b0,.1),0,0,-.16));
  detail(box(pack,.03,.102,.142,0xd9c9a0,0,0,0));
  const geo=new THREE.CylinderGeometry(.035,.017,.7,16);geo.rotateZ(-Math.PI/2);
  const bat=mesh(scene,geo,woodM,-.2,1.135,-.93);detail(cyl(bat,.022,.022,.18,mat(0x222222,.9),-.26,0,0)).rotation.z=Math.PI/2;
  const gun=mesh(scene,new THREE.BoxGeometry(.8,.14,.07),new THREE.MeshBasicMaterial({visible:false}),.15,1.13,-.83);
  const steel=mat(0x25282c,.35,.85),part=(wd,ht,dp,m,x,y,rz=0)=>{const o=detail(mesh(gun,new THREE.BoxGeometry(wd,ht,dp),m,x,y,0));o.rotation.z=rz};
  part(.26,.07,.05,steel,-.03,0);part(.2,.025,.046,steel,-.03,.045);
  part(.17,.055,.056,woodM,.185,-.005);part(.13,.022,.03,woodM,.17,.037);
  part(.14,.018,.018,steel,.34,0);part(.015,.06,.015,steel,.38,.03);part(.02,.025,.02,steel,.08,.065);
  part(.2,.065,.042,woodM,-.25,-.025,.16);part(.025,.1,.046,steel,-.355,-.042,.16);
  part(.045,.11,.034,woodM,-.11,-.08,-.3);
  for(let i=0;i<4;i++)part(.065,.05,.032,steel,.04+i*i*.007,-.055-i*.037,.12+i*.13);
  part(.06,.008,.02,steel,-.055,-.062);
  bat.position.z=-1.01;
  for(const[o,kind,half,rx]of[[bat,'bat',.035,0],[gun,'gun',.035,Math.PI/2]]){o.rotation.x=rx;o.position.y=1.1+half;
    o.userData={kind,half,v:new THREE.Vector3(),home:o.position.clone(),rest:o.quaternion.clone(),lost:0};grabbables.push(o)}
  const barrier=group(scene,3.4,1,-3.5);for(let i=0;i<8;i++)box(barrier,.4,.12,.1,i%2?0xffffff:0xd63a2f,.2+i*.4,0,0);
  box(scene,.3,1.1,.3,0xf2c029,3.4,.55,-3.5);
  const gateCar=car(scene,0x2f6fb5);gateCar.position.set(5,0,-16);
  const traffic=car(scene,0xc94f3d);traffic.position.set(-30,0,-18);traffic.rotation.y=Math.PI/2;
  car(scene,0xdddddd).position.set(9,0,-7);
  for(let x=-14;x<=14;x+=.5)cyl(scene,.025,.025,1.5,mat(0x3c434d,.4,.8),x,.75,6,6);
  box(scene,28,.06,.06,0x3c434d,0,1.4,6);box(scene,28,.06,.06,0x3c434d,0,.25,6);
  for(const[x,z]of[[-13,2],[-9,2.5],[11,1],[13,-12],[-13,-13],[-7,-23],[3,-23],[14,-23]]){cyl(scene,.15,.24,2.2,mat(0x5a3d28,1),x,1.1,z,8);
    for(const[a,b,c,r]of[[0,2.9,0,1.1],[.7,2.5,.2,.7],[-.6,2.6,-.3,.8],[.1,3.6,.1,.7]])mesh(scene,new THREE.IcosahedronGeometry(r,1),mat(b>3?0x4f8a3a:0x3d7031,1),x+a,b,z+c)}
  for(const[x,z]of[[-4,-14],[7,-1],[7,-12]]){cyl(scene,.06,.09,3.6,mat(0x2c3138,.4,.8),x,1.8,z);box(scene,.5,.14,.25,0x2c3138,x,3.65,z);box(scene,.4,.04,.18,0xfff2b8,x,3.56,z)}
  return{door,buttons,grabbables,barrier,gateCar,traffic};
}
