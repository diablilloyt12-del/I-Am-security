import * as THREE from 'three';
const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
const PALM=[0,1,5, 0,5,9, 0,9,13, 0,13,17];
const Y=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3();
export class Hands{
  status='Cámara: iniciando';last=-1;next=0;
  constructor(camera){
    const skin=new THREE.MeshStandardMaterial({color:0xd7a07c,roughness:.6,side:THREE.DoubleSide});
    const ball=new THREE.SphereGeometry(1,10,8),rod=new THREE.CylinderGeometry(1,1,1,8);
    this.list=[0,1].map(()=>{
      const g=new THREE.Group();g.visible=false;camera.add(g);
      const joints=[...Array(21)].map((_,i)=>{const m=new THREE.Mesh(ball,skin);m.scale.setScalar(i%4==0&&i?.008:.011);g.add(m);return m});
      const bones=BONES.map(()=>{const m=new THREE.Mesh(rod,skin);g.add(m);return m});
      const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));
      const palm=new THREE.Mesh(pg,skin);palm.frustumCulled=false;g.add(palm);
      return{g,joints,bones,palm,target:[...Array(21)].map(()=>new THREE.Vector3()),seen:0,gesture:'',grip:false,wx:[]};
    });
  }
  async init(){
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'},width:{ideal:640},height:{ideal:480}},audio:false});
      const v=this.video=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=stream;document.body.append(v);await v.play();
      this.status='Manos: cargando detector';
      const {FilesetResolver,HandLandmarker}=await import(V+'/vision_bundle.mjs');
      const files=await FilesetResolver.forVisionTasks(V+'/wasm');
      const make=delegate=>HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',numHands:2});
      this.model=await make('GPU').catch(()=>make('CPU'));
    }catch(e){this.status='Sin hand tracking ('+e.name+'). Usa toque, teclado o mando.'}
  }
  detect(now){
    const v=this.video;if(!this.model||now<this.next||v.currentTime===this.last||!v.videoWidth)return;
    this.next=now+50;this.last=v.currentTime;
    const r=this.model.detectForVideo(v,now),W=v.videoWidth,H=v.videoHeight,f=Math.max(W,H)/(2*Math.tan(33*Math.PI/180));
    const used=new Set();
    r.landmarks.forEach((lm,n)=>{
      const w=r.worldLandmarks[n];
      let s=(r.handednesses??r.handedness)[n][0].categoryName==='Left'?1:0; // cámara trasera: etiqueta invertida
      if(used.has(s))s=1-s;used.add(s);
      let a=0,b=0;for(const[i,j]of[[0,5],[0,17],[5,17],[0,9]]){a+=Math.hypot(w[i].x-w[j].x,w[i].y-w[j].y);b+=Math.hypot((lm[i].x-lm[j].x)*W,(lm[i].y-lm[j].y)*H)}
      const z=THREE.MathUtils.clamp(f*a/b,.15,1.2),x=(lm[0].x-.5)*W*z/f,y=-(lm[0].y-.5)*H*z/f;
      const h=this.list[s];
      h.target.forEach((p,i)=>p.set(x*1.2+w[i].x-w[0].x,y*1.2-(w[i].y-w[0].y),-z*1.2-(w[i].z-w[0].z)));
      if(now-h.seen>300)h.joints.forEach((j,i)=>j.position.copy(h.target[i]));
      h.seen=now;this.classify(h,w,now);
    });
    this.status='Manos: '+(r.landmarks.length?this.list.map((h,i)=>now-h.seen<300?(i?'der ':'izq ')+h.gesture:'').join('  '):'no detectadas');
  }
  classify(h,w,now){
    const d=(i,j)=>Math.hypot(w[i].x-w[j].x,w[i].y-w[j].y,w[i].z-w[j].z);
    const up=[8,12,16,20].map(t=>d(t,0)>d(t-2,0)*1.15),n=up.filter(Boolean).length,thumb=d(4,17)>d(2,17)*1.2;
    const touch=[8,12,16,20].findIndex(t=>d(4,t)<(h.grip?.045:.03));
    h.wx.push([now,h.target[0].x]);while(now-h.wx[0][0]>900)h.wx.shift();
    let turns=0,dir=0;for(let i=1;i<h.wx.length;i++){const dx=h.wx[i][1]-h.wx[i-1][1];if(Math.abs(dx)>.012){const s=Math.sign(dx);if(dir&&s!==dir)turns++;dir=s}}
    h.fist=n===0;h.point=n===1&&up[0];h.grip=h.fist||touch===0;
    h.gesture=touch>=0&&!h.fist?'pulgar+'+['índice','medio','anular','meñique'][touch]:h.fist?(thumb?'pulgar arriba/puño':'puño'):h.point?'señalando':n===2&&up[0]&&up[1]?'victoria':n===4?(turns>1?'saludando':'mano abierta'):n+(thumb?1:0)+' dedos';
  }
  update(now){
    this.detect(now);
    for(const h of this.list){
      h.g.visible=now-h.seen<300;if(!h.g.visible){h.grip=h.point=false;continue}
      h.joints.forEach((j,i)=>j.position.lerp(h.target[i],.45));
      BONES.forEach(([i,j],k)=>{const m=h.bones[k],a=h.joints[i].position,b=h.joints[j].position;tmp.subVectors(b,a);const len=tmp.length(),r=i===0||j-i!==1?.014:.009;
        m.position.copy(a).addScaledVector(tmp,.5);m.scale.set(r,len,r);m.quaternion.setFromUnitVectors(Y,tmp.normalize())});
      const pos=h.palm.geometry.attributes.position;PALM.forEach((i,k)=>{const p=h.joints[i].position;pos.setXYZ(k,p.x,p.y,p.z)});pos.needsUpdate=true;h.palm.geometry.computeVertexNormals();
    }
  }
}
