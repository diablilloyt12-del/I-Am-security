import * as THREE from 'three';
const mats={};
const mat=c=>mats[c]??=new THREE.MeshStandardMaterial({color:c,roughness:.75});
export function box(p,w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);p.add(m);return m}
const group=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
export function person(scene,shirt){
  const g=group(scene,0,0,-14),skin=0xc68a62;
  box(g,.42,.6,.24,shirt,0,1.2,0);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.15,16,12),mat(skin));head.position.y=1.68;g.add(head);
  for(const x of [-.06,.06])box(g,.03,.03,.02,0x222222,x,1.7,.14);
  const limb=(x,y,len,w,c1,c2)=>{const a=group(g,x,y,0);box(a,w,len,w,c1,0,-len/2,0);const b=group(a,0,-len,0);box(b,w*.9,len,w*.9,c2,0,-len/2,0);return[a,b]};
  const legs=[-.12,.12].map(x=>limb(x,.9,.45,.16,0x2b3446,0x2b3446));
  const arms=[-.28,.28].map(x=>limb(x,1.46,.33,.11,shirt,skin));
  g.userData.animate=(t,moving)=>{[0,1].forEach(i=>{const s=moving?Math.sin(t*6+i*Math.PI):0;
    legs[i][0].rotation.x=s*.5;legs[i][1].rotation.x=Math.max(0,-s)*.7;
    arms[i][0].rotation.x=-s*.4;arms[i][1].rotation.x=moving?-.3:-.05});head.rotation.y=moving?0:Math.sin(t)*.25};
  return g;
}
function car(scene,c){const g=group(scene,0,0,0);box(g,1.8,.55,3.6,c,0,.65,0);box(g,1.6,.55,1.8,0x9cc4dd,0,1.2,.2);
  for(const x of [-.9,.9])for(const z of [-1.2,1.2]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.25,16),mat(0x151515));w.rotation.z=Math.PI/2;w.position.set(x,.36,z);g.add(w)}return g}
export function build(scene){
  scene.background=new THREE.Color(0x9ec9ee);scene.fog=new THREE.Fog(0x9ec9ee,25,60);
  scene.add(new THREE.HemisphereLight(0xffffff,0x556655,1.8));
  const sun=new THREE.DirectionalLight(0xffffff,1.4);sun.position.set(5,10,3);scene.add(sun);
  box(scene,80,.1,80,0x70806a,0,-.05,0);box(scene,80,.02,6,0x44484f,0,.01,-18);box(scene,3,.02,22,0x44484f,5,.02,-7);
  box(scene,6,5,8,0xb9a58c,-8,2.5,-7);
  for(let y=1.6;y<5;y+=2)for(let z=-10;z<=-4;z+=2)box(scene,.05,1,1,0x35577a,-4.98,y+.3,z);
  const door=group(scene,-4.94,0,-6.5);box(door,.08,2.2,1.1,0x6b4326,0,1.1,.55);box(door,.1,.08,.15,0xf2c029,.08,1.1,.9);
  box(scene,1.4,.08,.6,0x4a3424,0,1.06,-.75);
  for(const x of [-.65,.65])box(scene,.08,1.04,.5,0x333333,x,.52,-.75);
  const buttons=[['ok',0x22aa55,-.5],['no',0xd63a2f,-.33],['bar',0xf2c029,.5]].map(([id,c,x])=>{const b=box(scene,.12,.06,.12,c,x,1.13,-.65);b.userData.id=id;return b});
  const grabbables=[[.08,.2,.05,0x222831,-.12],[.05,.05,.22,0x888f99,.07],[.14,.1,.14,0xb98752,.27]].map(([w,h,d,c,x])=>{
    const o=box(scene,w,h,d,c,x,1.1+h/2,-.65);o.userData={half:h/2,v:new THREE.Vector3()};return o});
  const barrier=group(scene,3.4,1,-3.5);for(let i=0;i<8;i++)box(barrier,.4,.12,.1,i%2?0xffffff:0xd63a2f,.2+i*.4,0,0);
  box(scene,.25,1.1,.25,0x333333,3.4,.55,-3.5);
  const gateCar=car(scene,0x2f6fb5);gateCar.position.set(5,0,-16);
  const traffic=car(scene,0xc94f3d);traffic.position.set(-30,0,-18);traffic.rotation.y=Math.PI/2;
  car(scene,0xdddddd).position.set(9,0,-7);
  for(let x=-14;x<=14;x+=2)box(scene,.15,1.6,.15,0x555c66,x,.8,6);
  box(scene,28,.1,.05,0x555c66,0,1.4,6);
  return{door,buttons,grabbables,barrier,gateCar,traffic};
}
