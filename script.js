const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d'),v=$('v'),stage=$('stage');
let W,H;
function resize(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);resize();

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const rnd=Math.random;

/* ---------- particles ---------- */
const parts=[];
function sp(x,y,vx,vy,life,size,c,g=0){if(parts.length<1800)parts.push({x,y,vx,vy,l:life,L:life,s:size,c,g})}
function drawParts(){
  ctx.globalCompositeOperation='lighter';
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.985;p.vy*=.985;
    if(--p.l<=0){parts.splice(i,1);continue}
    const a=p.l/p.L;ctx.fillStyle=`rgba(${p.c},${a})`;
    ctx.beginPath();ctx.arc(p.x,p.y,p.s*(.4+a),0,6.283);ctx.fill();
  }
}

/* ---------- audio (synthesised) ---------- */
let ac,gHum,gNoise,sndOn=true;
function audioInit(){
  if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume?.();
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;
  gHum=ac.createGain();gHum.gain.value=0;lp.connect(gHum).connect(ac.destination);
  [48,96.7].forEach(f=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start()});
  const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;
  const n=ac.createBufferSource();n.buffer=buf;n.loop=true;
  const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800;bp.Q.value=.7;
  gNoise=ac.createGain();gNoise.gain.value=0;n.connect(bp).connect(gNoise).connect(ac.destination);n.start();
}
function sound(beam,magic){
  if(!ac)return;const t=ac.currentTime,m=sndOn?1:0;
  gHum.gain.setTargetAtTime(m*(beam*.35+magic*.18),t,.05);
  gNoise.gain.setTargetAtTime(m*(beam*.22+magic*.08),t,.05);
}

document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

/* ---------- WANDA : chaos magic ---------- */
const M=[0,1,2].map(()=>({x:0,y:0,r:0,p:0,on:false}));
function bolt(x,y,a,len){
  const pts=[[x,y]];let cx=x,cy=y;
  for(let i=0;i<7;i++){a+=(rnd()-.5)*1.1;cx+=Math.cos(a)*len/7;cy+=Math.sin(a)*len/7;pts.push([cx,cy])}
  for(const [w,c] of [[5,'rgba(255,0,40,.35)'],[1.6,'rgba(255,200,210,.95)']]){
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();
  }
}
function drawMagic(m,t){
  const p=m.p;if(p<.03)return;
  const R=m.r*(.9+.1*p)*(1+.05*Math.sin(t*.012));
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  let g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,R*2.3);
  g.addColorStop(0,`rgba(255,70,90,${.6*p})`);g.addColorStop(.35,`rgba(210,0,40,${.35*p})`);g.addColorStop(1,'rgba(110,0,20,0)');
  ctx.fillStyle=g;ctx.fillRect(m.x-R*2.3,m.y-R*2.3,R*4.6,R*4.6);
  for(let k=0;k<10;k++){ // swirling chaos wisps
    const pts=[];
    for(let j=0;j<=22;j++){
      const u=j/22,rad=R*(.05+1.1*u),a=t*.004+k*.628+u*3.4+Math.sin(t*.004+k*3+u*7)*.35;
      pts.push([m.x+Math.cos(a)*rad,m.y+Math.sin(a)*rad]);
    }
    for(const [w,c] of [[R*.07,`rgba(255,20,60,${.22*p})`],[R*.02+.6,`rgba(255,130,150,${.7*p})`]]){
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();
    }
  }
  for(let i=0;i<3;i++){ // rotating hex-like rings
    const Rr=R*(.62+.2*i),a0=t*.002*(i%2?-1:1)*(1+i);
    ctx.lineWidth=1.5+i;ctx.strokeStyle=`rgba(255,${60+i*30},80,${.8*p})`;
    for(let s=0;s<3;s++){ctx.beginPath();ctx.arc(m.x,m.y,Rr,a0+s*2.09,a0+s*2.09+1.2+.3*Math.sin(t*.01+i));ctx.stroke()}
  }
  g=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,R*.4);
  g.addColorStop(0,`rgba(255,225,230,${.7*p})`);g.addColorStop(1,'rgba(255,40,70,0)');
  ctx.fillStyle=g;ctx.fillRect(m.x-R,m.y-R,R*2,R*2);
  if(rnd()<.3*p){const a=rnd()*6.283;bolt(m.x+Math.cos(a)*R*.5,m.y+Math.sin(a)*R*.5,a,R*(.6+rnd()*.9))}
  for(let i=0,n=Math.ceil(4*p);i<n;i++){
    const a=rnd()*6.283,rd=R*(.2+.9*rnd()),s=(1+rnd()*2.5)*R/90;
    sp(m.x+Math.cos(a)*rd,m.y+Math.sin(a)*rd,-Math.sin(a)*s+Math.cos(a)*.3,Math.cos(a)*s+Math.sin(a)*.3,40+rnd()*40,1+rnd()*2.2,'255,60,80');
  }
}

/* ---------- CYCLOPS : optic blast ---------- */
const B={p:0,ax:0,ay:0,on:false};
let manual=false,gScore=0,gOn=false,cyclops=true; // cyclops = master switch for the laser
function drawBeam(f,t){
  const p=B.p;if(p<.03)return;
  const {eR,eL,fw}=f,mx=(eR.x+eL.x)/2,my=(eR.y+eL.y)/2;
  const mag=Math.hypot(B.ax,B.ay),aim=ss(.12,.4,mag),burst=1-aim;
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(const e of [eR,eL]){ // glowing eyes
    const g=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,fw*.22);
    g.addColorStop(0,`rgba(255,255,255,${p})`);g.addColorStop(.2,`rgba(255,40,50,${.9*p})`);g.addColorStop(1,'rgba(255,0,20,0)');
    ctx.fillStyle=g;ctx.fillRect(e.x-fw*.25,e.y-fw*.25,fw*.5,fw*.5);
  }
  if(burst>.02){ // beam pointing at the camera
    const g=ctx.createRadialGradient(mx,my,0,mx,my,fw*1.3);
    g.addColorStop(0,`rgba(255,120,120,${.5*p*burst})`);g.addColorStop(1,'rgba(255,0,20,0)');
    ctx.fillStyle=g;ctx.fillRect(mx-fw*1.4,my-fw*1.4,fw*2.8,fw*2.8);
    for(const e of [eR,eL])for(let i=0;i<9;i++){
      const a=rnd()*6.283,l=fw*(.3+rnd()*.9)*burst;
      ctx.lineWidth=1+rnd()*3;ctx.strokeStyle=`rgba(255,${60+rnd()*120|0},90,${.6*p*burst})`;
      ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*l,e.y+Math.sin(a)*l);ctx.stroke();
    }
  }
  if(aim>.02){
    const dx=B.ax/mag,dy=B.ay/mag;
    let tx=dx>0?(W-mx)/dx:dx<0?-mx/dx:1e9,ty=dy>0?(H-my)/dy:dy<0?-my/dy:1e9;
    const T=Math.min(tx,ty)*Math.min(1,p*1.5),end={x:mx+dx*T,y:my+dy*T};
    const bw=fw*.14*aim,fl=.88+rnd()*.24;
    for(const [w,c] of [[3.2,'255,0,30,.10'],[2,'255,20,40,.2'],[1.1,'255,60,60,.5'],[.55,'255,170,150,.9'],[.22,'255,255,255,1']]){
      const [r,gg,b,a]=c.split(',');
      ctx.lineWidth=bw*w*fl;ctx.strokeStyle=`rgba(${r},${gg},${b},${a*p*aim})`;
      for(const e of [eR,eL]){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(end.x,end.y);ctx.stroke()}
    }
    ctx.setLineDash([bw*3,bw*5]);ctx.lineDashOffset=-t*.6;ctx.lineWidth=bw*.5;ctx.strokeStyle=`rgba(255,255,255,${.5*p*aim})`;
    ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(end.x,end.y);ctx.stroke();ctx.setLineDash([]);
    const g=ctx.createRadialGradient(end.x,end.y,0,end.x,end.y,bw*7);
    g.addColorStop(0,`rgba(255,230,230,${p})`);g.addColorStop(.3,`rgba(255,40,50,${.6*p})`);g.addColorStop(1,'rgba(255,0,20,0)');
    ctx.fillStyle=g;ctx.fillRect(end.x-bw*7,end.y-bw*7,bw*14,bw*14);
    for(let i=0;i<4;i++){const a=rnd()*6.283,s=2+rnd()*6;sp(end.x,end.y,Math.cos(a)*s,Math.sin(a)*s,25+rnd()*25,1+rnd()*2,'255,120,100',.15)}
    for(let i=0;i<3;i++){const u=rnd();sp(mx+dx*T*u,my+dy*T*u,(rnd()-.5)*2,(rnd()-.5)*2,20,1+rnd()*2,'255,90,90')}
  }
}

/* ---------- WANDA WORLD : background swap (person stays in front) ---------- */
const wimg=new Image();let wOk=false;
const wSrc=['Wanda.jpeg','Wanda.jpg','wanda.jpeg','wanda.jpg','Wanda.png','wanda.png'];let wI=0;
wimg.onload=()=>{wOk=true};
wimg.onerror=()=>{if(++wI<wSrc.length)wimg.src=wSrc[wI];else console.warn('Wanda image not found next to index.html (expected Wanda.jpeg)')};
wimg.src=wSrc[0];
const mk2=()=>document.createElement('canvas');
const lc=mk2(),lx=lc.getContext('2d'),mc=mk2(),mx2=mc.getContext('2d'),pc=mk2(),pcx=pc.getContext('2d');
const smc=mk2(),smx=smc.getContext('2d');
let seg=null,segImg=null,segReady=false;
const JN={p:0,x:0,y:0,tx:null,ty:null,since:0,apartT:0,latched:false,cool:-1e9,world:false,on:false};
const toggleWorld=()=>{JN.world=!JN.world};
/* person mask from the segmenter -> alpha canvas in video space */
function fillSeg(m){
  const w=m.width,h=m.height,d=m.getAsUint8Array();
  if(smc.width!==w||smc.height!==h){smc.width=w;smc.height=h;segImg=smx.createImageData(w,h)}
  const c=d[(h>>1)*w+(w>>1)],k=(d[w*2+2]>0)+(d[w*3-3]>0)+(d[(h-2)*w+2]>0)+(d[(h-2)*w+w-3]>0);
  const inv=c===0&&k>=3,o=segImg.data; // flip if the model labels are the other way round
  for(let i=0;i<d.length;i++)o[i*4+3]=((d[i]>0)!==inv)?255:0;
  smx.putImageData(segImg,0,0);segReady=true;
}
/* the person cut out of the live video, in screen space */
function buildPerson(vw,vh,sc,ox,oy){
  if(pc.width!==W||pc.height!==H){pc.width=W;pc.height=H}
  pcx.globalCompositeOperation='source-over';pcx.clearRect(0,0,W,H);
  pcx.save();pcx.translate(W,0);pcx.scale(-1,1);
  pcx.drawImage(v,ox,oy,vw*sc,vh*sc);
  pcx.globalCompositeOperation='destination-in';pcx.filter='blur(2px)';
  pcx.drawImage(smc,ox,oy,vw*sc,vh*sc);pcx.filter='none';
  pcx.restore();pcx.globalCompositeOperation='source-over';
}
function drawWanda(t,vw,vh,sc,ox,oy){
  const p=JN.p;if(p<.004||!wOk)return;
  const full=p>=1,cx=JN.x,cy=JN.y;
  let pts=[];const N=96;
  const path=c=>{c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()};
  const z=full?1:1+.12*(1-p)+.01*Math.sin(t*.002),s=Math.max(W/wimg.width,H/wimg.height)*z,iw=wimg.width*s,ih=wimg.height*s;
  if(full){
    ctx.globalCompositeOperation='source-over';ctx.drawImage(wimg,(W-iw)/2,(H-ih)/2,iw,ih);
  }else{
    if(lc.width!==W||lc.height!==H){lc.width=mc.width=W;lc.height=mc.height=H}
    const far=Math.max(Math.hypot(cx,cy),Math.hypot(W-cx,cy),Math.hypot(cx,H-cy),Math.hypot(W-cx,H-cy));
    const R=far*1.25*p;
    for(let i=0;i<N;i++){ // ragged, swirling magic edge
      const a=i/N*6.2832;
      const n=Math.sin(a*5+t*.004)*.07+Math.sin(a*9-t*.006)*.05+Math.sin(a*17+t*.011)*.025;
      const r=R*(1+n*(1-p*.6));
      pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);
    }
    mx2.globalCompositeOperation='source-over';mx2.clearRect(0,0,W,H);
    mx2.fillStyle='#fff';mx2.shadowColor='#fff';mx2.shadowBlur=18;path(mx2);mx2.fill();mx2.shadowBlur=0;
    lx.globalCompositeOperation='source-over';lx.clearRect(0,0,W,H);
    lx.drawImage(wimg,(W-iw)/2,(H-ih)/2,iw,ih);
    lx.globalCompositeOperation='destination-in';lx.drawImage(mc,0,0);
    ctx.globalCompositeOperation='source-over';ctx.drawImage(lc,0,0,W,H);
    const a=Math.min(1,(1-p)*4); // glowing rim + energy while the mask moves
    if(a>.02){
      ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';ctx.lineCap='round';
      for(const [w,c] of [[16,`rgba(255,0,40,${.22*a})`],[6,`rgba(255,60,80,${.55*a})`],[1.8,`rgba(255,235,240,${.95*a})`]]){
        ctx.lineWidth=w;ctx.strokeStyle=c;path(ctx);ctx.stroke();
      }
      if(rnd()<.6*a){const i=(rnd()*N)|0,q=pts[i],an=Math.atan2(q[1]-cy,q[0]-cx);bolt(q[0],q[1],an+(rnd()-.5),40+rnd()*80)}
      for(let k=0,n=Math.ceil(8*a);k<n;k++){
        const i=(rnd()*N)|0,q=pts[i],an=Math.atan2(q[1]-cy,q[0]-cx),s2=1+rnd()*3;
        sp(q[0],q[1],Math.cos(an)*s2+(rnd()-.5)*2,Math.sin(an)*s2+(rnd()-.5)*2,30+rnd()*30,1+rnd()*2.4,'255,70,90');
      }
    }
  }
  /* put the person back on top of the new background */
  if(segReady){
    buildPerson(vw,vh,sc,ox,oy);
    if(!full){pcx.globalCompositeOperation='destination-in';pcx.drawImage(mc,0,0);pcx.globalCompositeOperation='source-over'}
    ctx.globalCompositeOperation='source-over';ctx.drawImage(pc,0,0,W,H);
  }
}

/* ---------- trained glasses classifier (Teachable Machine model on eye crops) ---------- */
let clf=null,clfBusy=false,clfReady=false;
const ec=document.createElement('canvas');ec.width=224;ec.height=112;
const ecx=ec.getContext('2d');
function eyeCrop(lm){ // identical to recorder.html, so the model sees what it was trained on
  const vw=v.videoWidth,vh=v.videoHeight;
  const L={x:lm[33].x*vw,y:lm[33].y*vh},R={x:lm[263].x*vw,y:lm[263].y*vh};
  const c={x:(L.x+R.x)/2,y:(L.y+R.y)/2},w=Math.hypot(R.x-L.x,R.y-L.y)*2.0,ang=Math.atan2(R.y-L.y,R.x-L.x);
  ecx.setTransform(1,0,0,1,0,0);ecx.clearRect(0,0,224,112);
  ecx.translate(112,56);ecx.scale(224/w,224/w);ecx.rotate(-ang);ecx.translate(-c.x,-c.y);
  ecx.drawImage(v,0,0);ecx.setTransform(1,0,0,1,0,0);
}
function classifyGlasses(lm){
  clfBusy=true;eyeCrop(lm);
  clf.predict(ec).then(pr=>{
    // "glasses-on" = any class whose name contains "glass" and doesn't start with no/not/without
    const on=pr.reduce((a,q)=>/glass/i.test(q.className)&&!/^\s*(no|not|without)/i.test(q.className)?a+q.probability:a,0);
    gScore=gScore*.5+on*.5;
    if(!gOn&&gScore>.8)gOn=true;else if(gOn&&gScore<.5)gOn=false;
    clfReady=true;clfBusy=false;
  }).catch(e=>{console.warn(e);clfBusy=false});
}

/* ---------- glasses heuristic (edge energy around the eyes) ---------- */
const sc2=document.createElement('canvas'),sx=sc2.getContext('2d',{willReadFrequently:true});
let D,sw,sh;
const lum=(x,y)=>{const i=((y|0)*sw+(x|0))*4;return .3*D[i]+.59*D[i+1]+.11*D[i+2]};
function edge(cx,cy,w,h){
  let s=0,n=0;const x0=Math.max(2,(cx-w/2)|0),x1=Math.min(sw-3,(cx+w/2)|0),y0=Math.max(2,(cy-h/2)|0),y1=Math.min(sh-3,(cy+h/2)|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){s+=Math.abs(lum(x+1,y)-lum(x-1,y))+Math.abs(lum(x,y+1)-lum(x,y-1));n++}
  return n?s/n:0;
}
function glassesScore(lm){
  sw=480;sh=Math.round(480*v.videoHeight/v.videoWidth);if(sc2.width!==sw||sc2.height!==sh){sc2.width=sw;sc2.height=sh}
  sx.drawImage(v,0,0,sw,sh);D=sx.getImageData(0,0,sw,sh).data;
  const q=i=>({x:lm[i].x*sw,y:lm[i].y*sh}),ew=dist(q(33),q(133))*1.0;
  const br=q(168),eb=(a,b,l)=>({x:(q(a).x+q(b).x)/2,y:q(l).y+ew*.38});
  const bR=eb(33,133,145),bL=eb(263,362,374),cR=q(205),cL=q(425);
  const e=(edge(br.x,br.y,ew*.7,ew*.5)*1.4+edge(bR.x,bR.y,ew*1.3,ew*.35)+edge(bL.x,bL.y,ew*1.3,ew*.35))/3.4;
  const base=(edge(cR.x,cR.y,ew*.9,ew*.5)+edge(cL.x,cL.y,ew*.9,ew*.5))/2;
  return e/(base+3);
}

/* ---------- hand / finger tracking overlay ---------- */
const BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const TIPS=[4,8,12,16,20];
function drawHands(t){
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(const h of handsDraw){
    const p=h.p,on=h.palm||h.circle,k=on?1:.55;
    for(const [w,c] of [[5,`rgba(255,20,60,${.25*k})`],[1.8,`rgba(255,150,170,${.9*k})`]]){
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();
      for(const [a,b] of BONES){ctx.moveTo(p[a].x,p[a].y);ctx.lineTo(p[b].x,p[b].y)}
      ctx.stroke();
    }
    p.forEach((q,i)=>{
      const tip=TIPS.includes(i),r=tip?6+1.5*Math.sin(t*.01+i):3;
      const g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r*2.2);
      g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,60,90,.9)');g.addColorStop(1,'rgba(255,0,40,0)');
      ctx.fillStyle=g;ctx.fillRect(q.x-r*2.2,q.y-r*2.2,r*4.4,r*4.4);
    });
  }
}

/* ---------- main ---------- */
let hand,face,last=-1,frame=0,faceData=null,handsDraw=[];
const setPill=(id,val,on)=>{const e=$(id),vv=e.querySelector('.v');if(vv.textContent!==val)vv.textContent=val;e.classList.toggle('on',on)};
const status=(s)=>$('msg').textContent=s;
async function init(){
  const {FilesetResolver,HandLandmarker,FaceLandmarker,ImageSegmenter}=await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm");
  const base="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  const fs=await FilesetResolver.forVisionTasks(base);
  const mk=async(C,url,o)=>{
    const cfg=d=>({baseOptions:{modelAssetPath:url,delegate:d},runningMode:'VIDEO',...o});
    try{return await C.createFromOptions(fs,cfg('GPU'))}catch(e){return await C.createFromOptions(fs,cfg('CPU'))}
  };
  const gs="https://storage.googleapis.com/mediapipe-models/";
  hand=await mk(HandLandmarker,gs+"hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",{numHands:2});
  face=await mk(FaceLandmarker,gs+"face_landmarker/face_landmarker/float16/1/face_landmarker.task",{numFaces:1});
  try{seg=await mk(ImageSegmenter,gs+"image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",{outputCategoryMask:true,outputConfidenceMasks:false})}
  catch(e){console.warn('Person segmenter failed to load',e)}
  try{
    if(typeof tmImage==='undefined')throw new Error('Teachable Machine library not loaded');
    clf=await tmImage.load('glasses-model/model.json','glasses-model/metadata.json');
    console.log('Glasses model loaded, classes:',clf.getClassLabels());
  }catch(e){console.warn('No trained glasses model found in /glasses-model – using the built-in guess instead.',e)}
}
const HINT=$('hint').textContent;
const camError=e=>({
  NotAllowedError:'Camera permission was blocked. Click the 🔒/camera icon in the address bar, allow the camera, then reload.',
  NotFoundError:'No camera found on this device.',
  NotReadableError:'The camera is being used by another app/tab (Zoom, Meet, another browser tab…). Close it and try again.',
  OverconstrainedError:'This camera does not support the requested settings.',
  SecurityError:'Camera is blocked here. Open the page via https:// or http://localhost.'
}[e.name]||('Camera error: '+(e.message||e)));
$('go').onclick=async()=>{
  $('go').disabled=true;audioInit();
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw {name:'SecurityError'};
    status('Requesting camera…');
    v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
    await v.play();
    $('start').style.display='none';requestAnimationFrame(loop);
  }catch(e){status(camError(e));$('go').disabled=false;console.error(e);return}
  $('hint').textContent=' Camera is live – loading AI models…';
  try{await init();$('hint').textContent=HINT}
  catch(e){console.error(e);$('hint').textContent=' Could not load the AI models ('+(e.message||e)+'). Check your internet connection and reload.'}
};
const cyUI=()=>{$('bCy').classList.toggle('on',cyclops);$('bCy').setAttribute('aria-pressed',cyclops)};
$('bCy').onclick=()=>{cyclops=!cyclops;cyUI()};cyUI();
$('bMan').onclick=()=>{manual=!manual;$('bMan').classList.toggle('on',manual)};
$('bSnd').onclick=()=>{sndOn=!sndOn;$('bSnd').classList.toggle('on',sndOn)};
const guide=$('guide'),settings=$('settings');
const openPanel=(el,btn)=>{const open=el.hidden;guide.hidden=settings.hidden=true;$('bGd').classList.remove('on');$('bSet').classList.remove('on');el.hidden=!open;btn.classList.toggle('on',open)};
$('bGd').onclick=()=>openPanel(guide,$('bGd'));
$('bSet').onclick=()=>openPanel(settings,$('bSet'));
$('bFs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k==='g')$('bMan').click();
  if(k==='c')$('bCy').click();
  if(k==='h')$('bGd').click();
  if(k==='w'){JN.tx=W/2;JN.ty=H/2;toggleWorld()} // switch background without hands
});

function loop(now){
  requestAnimationFrame(loop);
  if(v.readyState<2||!v.videoWidth)return;
  const vw=v.videoWidth,vh=v.videoHeight,sc=Math.max(W/vw,H/vh),ox=(W-vw*sc)/2,oy=(H-vh*sc)/2;
  const P=l=>({x:W-(l.x*vw*sc+ox),y:l.y*vh*sc+oy});
  if(v.currentTime!==last&&hand&&face){
    last=v.currentTime;frame++;
    let hr,fr;
    try{hr=hand.detectForVideo(v,now);fr=face.detectForVideo(v,now)}catch(e){console.warn(e);return}
    /* hands */
    const hs=handsDraw=hr.landmarks.map(lm=>{
      const p=lm.map(P),size=dist(p[0],p[9]);
      const circle=dist(p[4],p[8])<.5*size&&dist(p[12],p[0])>1.45*size&&dist(p[16],p[0])>1.35*size;
      const palm=[[8,6],[12,10],[16,14],[20,18]].filter(([t,j])=>dist(p[t],p[0])>dist(p[j],p[0])*1.12).length===4;
      const c={x:(p[0].x+p[5].x+p[9].x+p[13].x+p[17].x)/5,y:(p[0].y+p[5].y+p[9].y+p[13].y+p[17].y)/5};
      return {p,size,circle,palm,c};
    });
    /* both hands joined together -> Wanda world */
    let joined=false;
    if(hs.length===2){
      const [a,b]=hs,s=(a.size+b.size)/2;
      if(dist(a.c,b.c)<1.35*s){joined=true;JN.tx=(a.c.x+b.c.x)/2;JN.ty=(a.c.y+b.c.y)/2}
    }
    if(joined){
      JN.apartT=0;if(!JN.since)JN.since=now;
      if(now-JN.since>250&&!JN.latched&&now-JN.cool>800){JN.latched=true;JN.cool=now;toggleWorld()} // join hands = switch background
    }else{JN.since=0;if(!JN.apartT)JN.apartT=now;if(now-JN.apartT>400)JN.latched=false}
    const tg=[null,null,null];
    if(hs.length===2){
      const [a,b]=hs,s=(a.size+b.size)/2,dT=dist(a.p[4],b.p[4]),dI=dist(a.p[8],b.p[8]);
      if(dT<.7*s&&dI<.7*s){
        const tm={x:(a.p[4].x+b.p[4].x)/2,y:(a.p[4].y+b.p[4].y)/2},im={x:(a.p[8].x+b.p[8].x)/2,y:(a.p[8].y+b.p[8].y)/2};
        tg[2]={x:(tm.x+im.x)/2,y:(tm.y+im.y)/2,r:Math.max(s*.9,dist(tm,im)*.8)};
      }
    }
    if(!tg[2]){
      const taken=new Set();
      hs.slice(0,2).filter(h=>h.circle||h.palm).forEach(h=>{
        const c={x:h.c.x,y:h.c.y,r:h.size*1.1};let best=0,bd=1e12;
        [0,1].forEach(i=>{
          if(taken.has(i))return;const m=M[i];
          const d=m.p>.03?(dist(m,c)<m.r*3+100?dist(m,c):1e9):1e6+m.p;
          if(d<bd){bd=d;best=i}
        });
        taken.add(best);tg[best]=c;
      });
    }
    if(joined)tg.fill(null);
    M.forEach((m,i)=>{const t=tg[i];if(t&&m.p<.03){m.x=t.x;m.y=t.y;m.r=t.r}m.t=t});
    /* person segmentation (only while the Wanda background is showing) */
    if(seg&&(JN.world||JN.p>.004)){
      try{const r=seg.segmentForVideo(v,now);if(r.categoryMask)fillSeg(r.categoryMask);r.close?.()}catch(e){console.warn(e)}
    }
    /* face */
    faceData=null;
    if(!fr.faceLandmarks[0]){B.ax*=.8;B.ay*=.8;gOn=false;gScore*=.8}
    if(fr.faceLandmarks[0]){
      const lm=fr.faceLandmarks[0];
      if(clf){ if(frame%3===0&&!clfBusy)classifyGlasses(lm) }
      else if(frame%2===0){ // fallback when no trained model is found
        gScore=gScore*.75+glassesScore(lm)*.25;const th=+$('sens').value;
        if(!gOn&&gScore>th)gOn=true;else if(gOn&&gScore<th*.8)gOn=false;
      }
      const eR=P(lm[468]),eL=P(lm[473]),fw=dist(P(lm[234]),P(lm[454])),nose=P(lm[1]),mouth=P(lm[13]);
      const cx=(P(lm[234]).x+P(lm[454]).x)/2,my=(eR.y+eL.y)/2;
      const yaw=(nose.x-cx)/fw,ratio=(nose.y-my)/Math.max(1,mouth.y-my);
      B.ax+=(yaw*5-B.ax)*.3;B.ay+=((ratio-.55)*4-B.ay)*.3;
      faceData={eR,eL,fw};
    }
    B.on=!!faceData&&cyclops&&(manual||(!gOn&&(!clf||clfReady))); // laser fires while glasses are OFF, stops when they go ON
    const hOn=M.some(m=>m.p>.3);
    setPill('pHand',hOn?'Active':'Idle',hOn);
    setPill('pGl',faceData?(gOn?'On':'Off')+' · '+(clf?Math.round(gScore*100)+'%':gScore.toFixed(1)):'No face',gOn);
    setPill('pLz',!cyclops?'Disabled':B.on?'Firing':'Armed',B.on);
  }
  const dt=Math.min(3,(now-(loop.prev||now))/16.67);loop.prev=now;
  const e=k=>1-Math.pow(1-k,dt);
  M.forEach(m=>{const t=m.t;if(t){m.x+=(t.x-m.x)*e(.5);m.y+=(t.y-m.y)*e(.5);m.r+=(t.r-m.r)*e(.3);m.p+=(1-m.p)*e(.18)}else m.p*=Math.pow(.86,dt)});
  B.p=B.on?B.p+(1-B.p)*e(.14):B.p*Math.pow(.84,dt);
  /* Wanda world progress: reveal while hands are joined, collapse ~1.2s after release */
  JN.on=JN.world;
  if(JN.p<.03){JN.x=JN.tx??W/2;JN.y=JN.ty??H/2}
  JN.p+=((JN.on?1:0)-JN.p)*e(JN.on?.06:.08);
  if(JN.p>.995)JN.p=1;else if(JN.p<.004&&!JN.on)JN.p=0;
  setPill('pBg',JN.on?'Active':'Off',JN.on);
  const mp=Math.max(...M.map(m=>m.p));
  /* render */
  ctx.globalCompositeOperation='source-over';
  ctx.save();ctx.translate(W,0);ctx.scale(-1,1);ctx.drawImage(v,ox,oy,vw*sc,vh*sc);ctx.restore();
  ctx.fillStyle=`rgba(0,0,0,${.2+.25*Math.max(mp,B.p)})`;ctx.fillRect(0,0,W,H);
  if(B.p>.03){ctx.fillStyle=`rgba(130,0,15,${.2*B.p})`;ctx.fillRect(0,0,W,H)}
  drawWanda(now,vw,vh,sc,ox,oy);
  drawHands(now);
  M.forEach(m=>drawMagic(m,now));
  if(faceData)drawBeam(faceData,now);
  drawParts();
  $('vig').style.opacity=Math.max(B.p*.9,mp*.5,JN.p*.3);
  const shk=B.p*5;stage.style.transform=shk>.3?`translate(${(rnd()-.5)*shk}px,${(rnd()-.5)*shk}px)`:'';
  sound(B.p,Math.max(mp,(JN.p>.02&&JN.p<.98)?.7:0));
}