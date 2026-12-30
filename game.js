/* مشوار — لعبة ميكروباص مصرية 3D. كل الرسومات والأصوات متولدة بالكود. */
'use strict';
const $=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const T=THREE;
/* ---------------- الحفظ ---------------- */
const DEF={un:'السواق',w:0,x:0,e:0,br:0,ty:0,se:0,dm:0,night:0,snd:1,sen:1.3,shake:1,car:0,own:[1,0,0],best:{},laps:[]};
let G=JSON.parse(JSON.stringify(DEF));
try{const o=JSON.parse(localStorage.getItem('meshwar'));if(o&&typeof o==='object')Object.assign(G,o)}catch(e){}
G.own=[1,G.own[1]?1:0,G.own[2]?1:0];
const save=()=>{try{localStorage.setItem('meshwar',JSON.stringify(G))}catch(e){}};

/* ---------------- العربيات ---------------- */
const CARS=[
 {n:'الميكروباص',d:'عربيتك الأصلية',cap:14,vm:33,ac:5.6,p:0,c:'#eef1f4',c2:'#2f7fe0',len:5.1,wid:1.85,h:2.05,roof:1},
 {n:'العتيق',d:'كلاسيك بحري',cap:12,vm:30,ac:5.0,p:2000,c:'#dfe6ea',c2:'#1d6b4f',len:4.8,wid:1.8,h:1.95,roof:0},
 {n:'الجامبو',d:'أكبر وأقوى',cap:20,vm:37,ac:6.4,p:4000,c:'#f2f3f5',c2:'#b8332c',len:6.1,wid:2.0,h:2.3,roof:1},
 {n:'السوزوكي',d:'صغير وسريع في الحواري',cap:10,vm:31,ac:4.6,p:6000,c:'#f6f4ef',c2:'#e8b93a',len:4.2,wid:1.72,h:1.9,roof:1,style:'van'},
 {n:'الهاي إيس',d:'الأسطورة البيضا بشرايط',cap:15,vm:35,ac:5.9,p:8000,c:'#fbfbf8',c2:'#2f7fe0',len:5.3,wid:1.88,h:2.1,roof:1,style:'haice'},
 {n:'الكبينة',d:'نقل خفيف ورا كابينة',cap:8,vm:34,ac:5.2,p:11000,c:'#e8e4d8',c2:'#1d6b4f',len:5.0,wid:1.86,h:2.0,roof:0,style:'pickup'}
];
const CR=()=>CARS[G.car];
/* ---------------- الخطوط ---------------- */
const ROUTES={
 p:{km:16,stops:8,t:24*60,name:'الحصري'},
 d:{km:25,stops:11,t:36*60,name:'وصلة دهشور'},
 w:{km:37,stops:14,t:52*60,name:'طريق الواحات'},
 free:{km:0,t:3*60,name:'المحور الحر'}
};
const STOPN=['الحصري','جهينة','غطاطي','هايبر وان','دريم لاند','مول العرب','الحي الأول','الحي السابع','الحي الحادي عشر','الشيخ زايد','حدائق أكتوبر','أكتوبر الجديدة'];
const TALK={
 board:['يا معلم على جنب','الله ينور عليك','على راحتك','كده تمام','استنى عليا'],
 go:['يلا بينا','ماشي يا معلم','على مهلك','كل سنة وانت طيب'],
 tip:['خد الباقي','الله يكرمك','ربنا يوسع عليك','تسلم إيدك'],
 crash:['يا معلم بالراحة!','انت بتسوق إزاي؟','هو الطريق بتاعك لوحدك؟','الله يسامحك'],
 fast:['طيّر بنا يا معلم','إيدك حلوة','الله ينور'],
 miss:['انت عديت عليّا ليه؟','يا معلم وقفت ورا','أنا مستني من ساعة']
};
/* ---------------- الحالة ---------------- */
let run=false,paused=false,view=0,intro=0,mode='p',tch=false;
const S={s:0,lat:3.6,h:0,v:0,gas:0,brk:0,hb:0,steer:0,door:0,slide:0,money:0,fares:0,tips:0,bon:0,
 time:0,stops:[],next:1,pax:[],queue:[],sat:60,shake:0,dmg:0,board:0,hur:null,combo:0,score:0,
 said:0,fin:false,late:false,horn:0,skid:0,clk:0,gn:1,rpm:800,night:0,miss:0,near:0,best:0,stopIdx:0};
const K={};
/* ---------------- المسار ---------------- */
const PATH={pts:[],len:0};
function buildPath(total){
 PATH.pts=[];let x=0,z=0,h=0;const ds=8;
 for(let s=0;s<=total+400;s+=ds){
  PATH.pts.push({x,z,h});
  const k=0.0019*Math.sin(s/620)+0.0013*Math.sin(s/281+1.7)+0.0007*Math.sin(s/97+.4);
  h+=k*ds;x+=Math.sin(h)*ds;z-=Math.cos(h)*ds;
 }
 PATH.len=total;
}
function at(s){const p=PATH.pts;const i=clamp(Math.floor(s/8),0,p.length-2),f=s/8-i,a=p[i],b=p[i+1];
 return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),h:lerp(a.h,b.h,f)};}
function curveK(s){return 0.0019*Math.sin(s/620)+0.0013*Math.sin(s/281+1.7);}
function world(s,lat,y=0){const a=at(s),n={x:Math.cos(a.h),z:Math.sin(a.h)};
 return new T.Vector3(a.x+n.x*lat,y,a.z+n.z*lat);}
/* ---------------- ثري ---------------- */
let sc,cam,ren,hemi,sun,fogC,roadMat,dashMesh,lampMesh,treeMesh,bldMesh,canopy=[],carsPool=[],paxMeshes=[];
const GL={};
function initGL(){
 const cv=$('gl');
 const MOB=(('ontouchstart' in window)||innerWidth<760);
 ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
 GL.mob=MOB;GL.maxDpr=Math.min(devicePixelRatio||1,MOB?2:2);GL.dpr=MOB?Math.min(GL.maxDpr,1.5):GL.maxDpr;
 ren.setPixelRatio(GL.dpr);
 ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
 sc=new T.Scene();
 /* سماء متدرجة */
 GL.sky=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#5f9fd4');g.addColorStop(.45,'#9cc6e2');g.addColorStop(.78,'#dbe7ee');g.addColorStop(1,'#f0e6cf');
  x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.magFilter=T.LinearFilter;return t})();
 sc.background=GL.sky;
 fogC=new T.Color('#bfd7e8');sc.fog=new T.Fog(fogC,120,520);
 cam=new T.PerspectiveCamera(62,1,0.6,1600);
 hemi=new T.HemisphereLight(0xcfe6ff,0x6b6a52,1.05);sc.add(hemi);
 sun=new T.DirectionalLight(0xfff3d6,2.1);
 sun.position.set(-55,62,32);
 sun.castShadow=true;sun.shadow.mapSize.width=1024;sun.shadow.mapSize.height=1024;
 const scm=sun.shadow.camera;scm.left=-70;scm.right=70;scm.top=70;scm.bottom=-70;scm.near=1;scm.far=260;
 sun.shadow.bias=-0.0009;sun.shadow.normalBias=0.04;
 sc.add(sun);sc.add(sun.target);
 const amb=new T.AmbientLight(0xffffff,.14);sc.add(amb);
 GL.hemi=hemi;GL.sun=sun;GL.amb=amb;
 const gnd=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshBasicMaterial({color:'#d6d0b4'}));
 gnd.rotation.x=-Math.PI/2;gnd.position.y=-1.4;sc.add(gnd);GL.gnd=gnd;
 resize();
}
function resize(){if(!ren)return;const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
/* ---------------- بناء العالم ---------------- */
function clearWorld(){for(const o of [...sc.children])if(o.userData.world)sc.remove(o);canopy.length=0;carsPool.length=0;paxMeshes.length=0;BLOB.list.length=0;BLOB.mesh=null;TR.cars.length=0;}
function mark(o){o.userData.world=1;return o;}
const MAT={};
function m(c,r=.85,m2=0){const k=c+'|'+r+'|'+m2;if(!MAT[k])MAT[k]=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m2});return MAT[k]}
/* ---------------- تكستشرات مرسومة ---------------- */
function canvasTex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d');draw(x,w,h);
 const t=new T.CanvasTexture(c);
 if('colorSpace' in t&&T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;
 t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t;
}
const SHOP_NAMES=['بقالة الأمانة','مخبز الحاج سيد','صيدلية النور','كشري التحرير','حلاق الأسطى','موبايلات مصر','سوبر ماركت','فول وطعمية','ورشة نجارة','كوفي شوب','مكتبة الأندلس','جزارة الحاج'];
function grain(x,w,h,amt,base){
 x.fillStyle=base;x.fillRect(0,0,w,h);
 for(let i=0;i<amt;i++){
  const g=Math.random();
  x.fillStyle='rgba('+(g<.5?'0,0,0':'255,255,255')+','+(Math.random()*.05).toFixed(3)+')';
  x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3);
 }
}
function wallBricks(x,w,h,c1,c2,mortar){
 x.fillStyle=mortar;x.fillRect(0,0,w,h);
 const bh=9,bw=22;
 for(let ry=0;ry<h/bh;ry++){
  const off=(ry%2)?bw/2:0;
  for(let rx=-1;rx<w/bw+1;rx++){
   const bx=rx*bw+off,by=ry*bh;
   const t=Math.random();
   x.fillStyle=t<.5?c1:(t<.8?c2:'#00000022');
   x.fillRect(bx+1,by+1,bw-2,bh-2);
  }
 }
}
function wallConcrete(x,w,h,c1){
 grain(x,w,h,2600,c1);
 for(let i=0;i<26;i++){ /* بقع رطوبة وتشققات */
  x.strokeStyle='rgba(60,55,48,'+(Math.random()*.25).toFixed(2)+')';
  x.lineWidth=.6+Math.random()*1.4;x.beginPath();
  let px=Math.random()*w,py=Math.random()*h;x.moveTo(px,py);
  for(let k=0;k<4;k++){px+=(Math.random()-.5)*40;py+=Math.random()*40;x.lineTo(px,py)}
  x.stroke();
 }
}
function facadeTex(kind){
 const pal=[['#cbb59a','#b79b7e','#8d6a4f'],['#cfc7ba','#b9b0a2','#a89c8b'],['#b98a6d','#a06e52','#c9a48a'],
            ['#d6cdbd','#c2b7a3','#9a8f7c'],['#a89e8f','#8f8577','#c0b6a5'],['#d3b9a0','#bb9b7e','#8a6b52']][kind%6];
 return canvasTex(512,512,(x,w,h)=>{
  if(kind%3===0)wallBricks(x,w,h,pal[0],pal[1],'#8b8071');
  else wallConcrete(x,w,h,pal[0]);
  /* فواصل الأدوار */
  const shops=Math.round(h*.16),top=shops,fh=(h-shops)/7;
  for(let f=0;f<7;f++){
   const y=top+f*fh;
   x.fillStyle='rgba(255,255,255,.07)';x.fillRect(0,y,w,3);
   x.fillStyle='rgba(0,0,0,.10)';x.fillRect(0,y+3,w,2);
   for(let c=0;c<4;c++){
    const cw=(w-24)/4, wx=12+c*cw+6, ww=cw-16, wy=y+fh*.2, wh=fh*.5;
    /* إطار */
    x.fillStyle='#e9e5dc';x.fillRect(wx-3,wy-3,ww+6,wh+6);
    x.fillStyle='#2b3746';x.fillRect(wx,wy,ww,wh);
    const gr=x.createLinearGradient(wx,wy,wx+ww,wy+wh);
    gr.addColorStop(0,'rgba(150,185,215,.45)');gr.addColorStop(.5,'rgba(30,45,60,.1)');gr.addColorStop(1,'rgba(120,150,180,.3)');
    x.fillStyle=gr;x.fillRect(wx,wy,ww,wh);
    /* ستارة */
    if(Math.random()<.55){
     x.fillStyle=pick(['#b8503f','#3f6bb8','#c9a13b','#4a8a5c','#8a4a7a','#d8d2c4']);
     x.fillRect(wx+ww*(Math.random()<.5?0:.45),wy,ww*(.35+Math.random()*.25),wh);
     x.fillStyle='rgba(0,0,0,.12)';x.fillRect(wx+ww*.4,wy,2,wh);
    }
    /* شبك */
    if(Math.random()<.35){x.strokeStyle='rgba(60,60,60,.35)';x.lineWidth=1;
     for(let gx=wx;gx<wx+ww;gx+=4){x.beginPath();x.moveTo(gx,wy);x.lineTo(gx,wy+wh);x.stroke()}}
    /* قايم وسط */
    x.fillStyle='#e9e5dc';x.fillRect(wx+ww*.5-2,wy,4,wh);
    /* تكييف */
    if(Math.random()<.5){
     const ay=wy+wh*(.55+Math.random()*.2);
     x.fillStyle='#d9dcdd';x.fillRect(wx+ww*.35,ay,ww*.42,wh*.26);
     x.fillStyle='rgba(90,95,100,.5)';for(let k=0;k<3;k++)x.fillRect(wx+ww*.38,ay+3+k*4,ww*.34,1.5);
     x.fillStyle='rgba(0,0,0,.25)';x.fillRect(wx+ww*.35,ay+wh*.26,ww*.42,3);
    }
    /* طبق دش */
    if(Math.random()<.3){
     x.fillStyle='#c9ccce';x.beginPath();x.arc(wx+ww*.5,wy+wh*.1,7,0,7);x.fill();
     x.fillStyle='#8d9194';x.beginPath();x.arc(wx+ww*.5,wy+wh*.1,3,0,7);x.fill();
    }
   }
   /* بلكونة بعمق */
   if(f%2===0){
    x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,y+fh*.66,w,8);
    x.fillStyle='#cfc7b6';x.fillRect(2,y+fh*.7,w-4,10);
    x.fillStyle='rgba(0,0,0,.18)';x.fillRect(2,y+fh*.78,w-4,4);
    x.strokeStyle='rgba(45,45,45,.6)';x.lineWidth=2;
    for(let bx=6;bx<w-6;bx+=11){x.beginPath();x.moveTo(bx,y+fh*.5);x.lineTo(bx,y+fh*.7);x.stroke()}
    x.strokeStyle='rgba(45,45,45,.5)';x.lineWidth=3;x.beginPath();x.moveTo(4,y+fh*.5);x.lineTo(w-4,y+fh*.5);x.stroke();
    /* حبل غسيل */
    if(Math.random()<.4){
     x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1;
     x.beginPath();x.moveTo(10,y+fh*.42);x.quadraticCurveTo(w/2,y+fh*.5,w-10,y+fh*.42);x.stroke();
     for(let cl=0;cl<4;cl++){x.fillStyle=pick(['#d8d2c4','#b8503f','#3f6bb8','#e8c53a']);
      x.fillRect(20+cl*30,y+fh*.44,12,14)}
    }
   }
  }
  /* الدور الأرضي: محلات */
  const gy=h-shops;
  x.fillStyle='#6b6157';x.fillRect(0,gy,w,shops);
  let bx=0;
  while(bx<w){
   const bw=70+Math.random()*90, gap=4;
   /* بوابة حديد مسحوبة */
   x.fillStyle='#3a3a3c';x.fillRect(bx+2,gy+shops*.45,bw-gap,shops*.52);
   x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=2;
   for(let ly=gy+shops*.47;ly<gy+shops*.95;ly+=7){x.beginPath();x.moveTo(bx+4,ly);x.lineTo(bx+bw-gap-2,ly);x.stroke()}
   /* لافتة بمقاسات مختلفة */
   const sh2=shops*(.2+Math.random()*.12), sy=gy+shops*.08+(Math.random()<.3?shops*.1:0);
   x.fillStyle=pick(['#e8c53a','#2f7fe0','#2f8f5b','#c0392b','#f0f0e8']);
   x.fillRect(bx+3,sy,bw-gap-6,sh2);
   x.fillStyle='#141414';x.font='bold '+(Math.round(sh2*.55))+'px system-ui,sans-serif';
   x.textAlign='center';x.textBaseline='middle';
   x.fillText(SHOP_NAMES[(kind+Math.floor(bx/50))%SHOP_NAMES.length],bx+bw/2,sy+sh2*.55);
   /* مظلة قماش */
   if(Math.random()<.5){
    x.fillStyle=pick(['#c0392b','#2f8f5b','#2f7fe0']);
    for(let st=0;st<bw-gap-6;st+=10){x.fillRect(bx+3+st,gy+shops*.38,5,shops*.07)}
   }
   bx+=bw;
  }
  /* AO عند الأرض + تحت البلكونات */
  const ao=x.createLinearGradient(0,h-40,0,h);
  ao.addColorStop(0,'rgba(0,0,0,0)');ao.addColorStop(1,'rgba(0,0,0,.45)');
  x.fillStyle=ao;x.fillRect(0,h-40,w,40);
  const ao2=x.createLinearGradient(0,0,0,60);
  ao2.addColorStop(0,'rgba(0,0,0,.28)');ao2.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=ao2;x.fillRect(0,0,w,60);
 });
}
function asphaltTex(){
 return canvasTex(256,256,(x,w,h)=>{
  grain(x,w,h,5200,'#2f343a');
  for(let i=0;i<26;i++){x.fillStyle='rgba(0,0,0,'+(Math.random()*.06).toFixed(2)+')';
   x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,4+Math.random()*12,3+Math.random()*8,Math.random()*3,0,7);x.fill()}
  for(let i=0;i<600;i++){x.fillStyle='rgba(255,255,255,'+(Math.random()*.06).toFixed(3)+')';
   x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}
  for(let i=0;i<9;i++){x.strokeStyle='rgba(20,20,20,.35)';x.lineWidth=1+Math.random();
   x.beginPath();let px=Math.random()*w,py=Math.random()*h;x.moveTo(px,py);
   for(let k=0;k<3;k++){px+=(Math.random()-.5)*60;py+=(Math.random()-.5)*60;x.lineTo(px,py)}x.stroke()}
 });
}
function signTex(txt,bg,fg){
 return canvasTex(256,64,(x,w,h)=>{
  x.fillStyle=bg;x.fillRect(0,0,w,h);
  x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=4;x.strokeRect(3,3,w-6,h-6);
  x.fillStyle=fg;x.font='bold 34px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillText(txt,w/2,h/2+2);
 });
}
function box(w,h,d,c,x,y,z,par){const g=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='string'?m(c):c);g.position.set(x,y,z);g.castShadow=false;g.receiveShadow=false;(par||sc).add(g);return g}
function buildWorld(){
 clearWorld();
 const total=PATH.len;
 /* الطريق */
 const seg=Math.floor(total/8)+1,pos=[],uv=[],idx=[];
 for(let i=0;i<=seg;i++){
  const s=i*8,a=at(s),nx=Math.cos(a.h),nz=Math.sin(a.h);
  pos.push(a.x-nx*7.4,0,a.z-nz*7.4, a.x+nx*7.4,0,a.z+nz*7.4);
  uv.push(0,i*8/14,1,i*8/14);
  if(i<seg){const b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2)}
 }
 const rg=new T.BufferGeometry();
 rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 rg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 rg.setIndex(idx);rg.computeVertexNormals();
 const atex=asphaltTex();atex.wrapS=atex.wrapT=T.RepeatWrapping;atex.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());atex.generateMipmaps=true;atex.minFilter=T.LinearMipmapLinearFilter;atex.needsUpdate=true;
 roadMat=new T.MeshStandardMaterial({map:atex,color:'#b9bcc0',roughness:.96});
 const roadMesh=new T.Mesh(rg,roadMat);roadMesh.receiveShadow=true;sc.add(mark(roadMesh));
 /* أرضية واسعة تحت كل حاجة */
 {const gp=[],gi=[];
  for(let i=0;i<=seg;i++){const s2=i*8,a=at(s2),nx=Math.cos(a.h),nz=Math.sin(a.h);
   gp.push(a.x-nx*70,-0.45,a.z-nz*70, a.x+nx*70,-0.45,a.z+nz*70);
   if(i<seg){const b=i*2;gi.push(b,b+1,b+2,b+1,b+3,b+2)}}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setIndex(gi);gg.computeVertexNormals();
  const gMesh=new T.Mesh(gg,m('#8d8f6e',1));gMesh.receiveShadow=true;sc.add(mark(gMesh));}
 /* الرصيف والحدود */
 for(const side of [-1,1]){
  const p2=[],i2=[];
  for(let i=0;i<=seg;i++){const s=i*8,a=at(s),nx=Math.cos(a.h),nz=Math.sin(a.h);
   const A=7.4*side,B=12.2*side;
   p2.push(a.x+nx*A,0.16,a.z+nz*A, a.x+nx*B,0.16,a.z+nz*B);
   if(i<seg){const b=i*2;i2.push(b,b+1,b+2,b+1,b+3,b+2)}}
  const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(p2,3));g2.setIndex(i2);g2.computeVertexNormals();
  const swMesh=new T.Mesh(g2,m('#9aa0a6',.9));swMesh.receiveShadow=true;sc.add(mark(swMesh));
 }
 /* الخطوط المتقطعة */
 const dashGeo=new T.BoxGeometry(.22,.02,3.2);
 const nDash=Math.floor(total/11);
 dashMesh=new T.InstancedMesh(dashGeo,m('#f2f2f2',.8),nDash*3);
 const dm=new T.Object3D();let di=0;
 for(let i=0;i<nDash;i++){const s=i*11+5;
  for(const lat of [-3.7,0,3.7]){const w=world(s,lat,.03);dm.position.copy(w);dm.rotation.y=at(s).h;dm.updateMatrix();dashMesh.setMatrixAt(di++,dm.matrix)}}
 dashMesh.count=di;sc.add(mark(dashMesh));
 /* أعمدة النور (instanced) */
 const nL=Math.floor(total/45);const pools=[];
 const poleI=new T.InstancedMesh(new T.CylinderGeometry(.11,.14,7.5,6),m('#6d737a',.85),Math.max(1,nL));
 const headI=new T.InstancedMesh(new T.BoxGeometry(1.2,.16,.34),m('#c9ced3',.7),Math.max(1,nL));
 const glowI=new T.InstancedMesh(new T.BoxGeometry(1.0,.1,.3),new T.MeshStandardMaterial({color:'#fff3cf',emissive:new T.Color('#ffe6a8'),emissiveIntensity:.2,roughness:.4}),Math.max(1,nL));
 const oL=new T.Object3D();
 for(let i=0;i<nL;i++){
  const s2=i*45+20,side=i%2?-1:1,a=at(s2),nx=Math.cos(a.h),nz=Math.sin(a.h);
  const px=a.x+nx*9*side,pz=a.z+nz*9*side;
  oL.position.set(px,3.75,pz);oL.rotation.set(0,a.h,0);oL.updateMatrix();poleI.setMatrixAt(i,oL.matrix);
  oL.position.set(px-nx*0.5*side,7.4,pz-nz*0.5*side);oL.rotation.set(0,a.h,0);oL.updateMatrix();headI.setMatrixAt(i,oL.matrix);
  oL.position.set(px-nx*0.5*side,7.3,pz-nz*0.5*side);oL.updateMatrix();glowI.setMatrixAt(i,oL.matrix);
  pools.push([px,pz]);
 }
 poleI.count=headI.count=glowI.count=nL;
 sc.add(mark(poleI));sc.add(mark(headI));sc.add(mark(glowI));
 /* نخيل */
 const trunkGeo=new T.CylinderGeometry(.16,.26,4.6,5),leafGeo=new T.IcosahedronGeometry(1.45,1);
 const nT=Math.floor(total/26);
 const tr=new T.InstancedMesh(trunkGeo,m('#7a5b3a',.95),nT),lv=new T.InstancedMesh(leafGeo,m('#2f7d3a',.92),nT*3);
 lv.instanceMatrix.setUsage(T.StaticDrawUsage);
 const o3=new T.Object3D();
 for(let i=0;i<nT;i++){const s=i*26+13,side=i%2?1:-1,a=at(s),nx=Math.cos(a.h),nz=Math.sin(a.h);
  const lat=(10.6+Math.random()*2.2)*side,px=a.x+nx*lat,pz=a.z+nz*lat;
  o3.position.set(px,2.3,pz);o3.rotation.set(0,Math.random()*6,0);o3.scale.set(1,1,1);o3.updateMatrix();tr.setMatrixAt(i,o3.matrix);
  for(let k=0;k<3;k++){
   const sc2=k?0.62:1;
   o3.position.set(px+(Math.random()-.5)*1.1,5.0+k*.85,pz+(Math.random()-.5)*1.1);
   o3.rotation.set(Math.random()*6,Math.random()*6,0);o3.scale.set(sc2,sc2*.85,sc2);o3.updateMatrix();
   lv.setMatrixAt(i*3+k,o3.matrix);
  }
  blobAdd(px,pz,2.6);}
 lv.count=nT*3;tr.castShadow=true;lv.castShadow=true;tr.receiveShadow=true;lv.receiveShadow=true;
 sc.add(mark(tr));sc.add(mark(lv));
 /* العمارات */
 const nB=Math.floor(total/48);
 const blds=[];
 const bList=[];for(let s2=8;s2<total-8;s2+=30){bList.push([s2,-1]);bList.push([s2,1])}
 for(let i=0;i<bList.length;i++){
  const s2=bList[i][0],side=bList[i][1],a=at(s2),nx=Math.cos(a.h),nz=Math.sin(a.h);
  const w=9+Math.random()*9,h=10+Math.random()*22,d=9+Math.random()*8;
  /* أقرب وش للمبنى لازم يكون بره الطريق والرصيف (>=14 من نص الطريق) */
  const rot=a.h+(Math.random()-.5)*.25;
  const half=Math.abs(Math.cos(rot-a.h))*w*.5+Math.abs(Math.sin(rot-a.h))*d*.5;
  const minLat=13.4+half;
  const lat=Math.max(minLat,(16+Math.random()*16))*side;
  blds.push({x:a.x+nx*lat,z:a.z+nz*lat,w,h,d,rot,lat,side,a,nx,nz,s2});
 }
 const fMats=[0,1,2,3,4,5].map(k=>new T.MeshStandardMaterial({map:facadeTex(k),roughness:.94}));
 const farMat=new T.MeshStandardMaterial({map:facadeTex(1),color:'#d8d2c6',roughness:.95});
 const bGeo=new T.BoxGeometry(1,1,1);const ob=new T.Object3D();
 const nearB=blds.filter(b=>Math.abs(b.lat)<34),farB=blds.filter(b=>Math.abs(b.lat)>=34);
 const bm=fMats.map(m2=>new T.InstancedMesh(bGeo,m2,nearB.length));
 const farMesh=new T.InstancedMesh(bGeo,farMat,Math.max(1,farB.length));
 const bcnt=fMats.map(()=>0),colr=new T.Color();
 nearB.forEach((b,i)=>{
  const k=i%6;ob.position.set(b.x,b.h/2,b.z);ob.rotation.set(0,b.rot,0);ob.scale.set(b.w,b.h,b.d);ob.updateMatrix();
  bm[k].setMatrixAt(bcnt[k],ob.matrix);
  colr.setHSL(.09+Math.random()*.04,.08+Math.random()*.1,.72+Math.random()*.14);
  bm[k].setColorAt(bcnt[k],colr);bcnt[k]++;
 });
 bm.forEach((m2,i)=>{m2.count=bcnt[i];m2.castShadow=true;m2.receiveShadow=true;sc.add(mark(m2))});
 farB.forEach((b,i)=>{
  ob.position.set(b.x,b.h/2,b.z);ob.rotation.set(0,b.rot,0);ob.scale.set(b.w,b.h,b.d);ob.updateMatrix();
  farMesh.setMatrixAt(i,ob.matrix);
  colr.setHSL(.09+Math.random()*.04,.06+Math.random()*.08,.6+Math.random()*.12);farMesh.setColorAt(i,colr);
 });
 farMesh.count=farB.length;farMesh.castShadow=true;farMesh.receiveShadow=true;sc.add(mark(farMesh));
 bldMesh=bm[0];
 /* خزانات على السطوح */
 const tankGeo=new T.CylinderGeometry(.9,.9,1.5,8);
 const tanks=new T.InstancedMesh(tankGeo,m('#cfd2cf',.9),blds.length);
 blds.forEach((b,i)=>{
  ob.position.set(b.x+rnd(-b.w*.25,b.w*.25),b.h+.8,b.z+rnd(-b.d*.25,b.d*.25));
  ob.rotation.set(0,Math.random()*6,0);ob.scale.set(1,1,1);ob.updateMatrix();tanks.setMatrixAt(i,ob.matrix);
 });
 sc.add(mark(tanks));
 /* تكييفات وأطباق على الواجهات */
 const acGeo=new T.BoxGeometry(.85,.55,.45);
 const acs=new T.InstancedMesh(acGeo,m('#c6cacd',.9),blds.length*3);
 let ai=0;
 blds.forEach(b=>{
  for(let k=0;k<3;k++){
   const yy=3+Math.random()*(b.h-5),off=(Math.random()-.5)*b.w*.7;
   ob.position.set(b.x-Math.cos(b.rot)*0+Math.sin(b.rot)*off+b.nx*(b.d*.5)*b.side*-1*0+0,yy,b.z);
   ob.position.x=b.x+Math.cos(b.rot)*off-Math.sin(b.rot)*(b.d*.5)*b.side;
   ob.position.z=b.z+Math.sin(b.rot)*off+Math.cos(b.rot)*(b.d*.5)*b.side;
   ob.rotation.set(0,b.rot,0);ob.scale.set(1,1,1);ob.updateMatrix();acs.setMatrixAt(ai++,ob.matrix);
  }
 });
 acs.count=ai;sc.add(mark(acs));
 /* لوحات محلات + مظلات على الشارع */
 const signMats=['#e8c53a','#2f7fe0','#2f8f5b','#c0392b'].map((c,i)=>new T.MeshStandardMaterial({map:signTex(SHOP_NAMES[(i*3)%SHOP_NAMES.length],c,'#111'),roughness:.8,emissive:new T.Color(c),emissiveIntensity:.12}));
 const awnMats=['#c0392b','#2f8f5b','#e8c53a','#2f7fe0'].map(c=>m(c,.9));
 let si=0;
 blds.forEach(b=>{
  if(b.lat>0&&Math.random()>.75)return;
  const a=b.a,nx=b.nx,nz=b.nz;
  const lat=b.side*(Math.abs(b.lat)-b.d*.5-.2);
  const px=a.x+nx*lat,pz=a.z+nz*lat;
  const sgn=new T.Mesh(new T.PlaneGeometry(4.4,.9),signMats[si%signMats.length]);
  sgn.position.set(px,3.55,pz);sgn.rotation.y=b.rot+(b.side>0?Math.PI/2:-Math.PI/2);
  sc.add(mark(sgn));si++;
 });
 /* أسلاك وأعمدة */
 const wirePts=[];
 const lampN=Math.floor(total/45);
 for(let i=0;i<lampN-1;i++){
  const s1=i*45+20,s2=s1+45,a1=at(s1),a2=at(s2),sd=i%2?-1:1;
  const p1=new T.Vector3(a1.x+Math.cos(a1.h)*9*sd,7.2,a1.z+Math.sin(a1.h)*9*sd);
  const p2=new T.Vector3(a2.x+Math.cos(a2.h)*9*sd,7.2,a2.z+Math.sin(a2.h)*9*sd);
  const mid=p1.clone().add(p2).multiplyScalar(.5);mid.y=6.4;
  wirePts.push(p1.x,p1.y,p1.z,mid.x,mid.y,mid.z,mid.x,mid.y,mid.z,p2.x,p2.y,p2.z);
 }
 const wg2=new T.BufferGeometry();wg2.setAttribute('position',new T.Float32BufferAttribute(wirePts,3));
 sc.add(mark(new T.LineSegments(wg2,new T.LineBasicMaterial({color:'#2b2f33',transparent:true,opacity:.7}))));
 /* معالم حقيقية على الطريق */
 buildLandmarks();
 /* المواقف */
 S.stops.forEach((st,ix)=>buildStop(st,ix));
 buildStreetLife();
}


/* ---------------- دمج هندسة ملوّنة في ميش واحد ---------------- */
function mergeColored(parts){
 const pos=[],nor=[],col=[];const c=new T.Color();
 for(const p of parts){
  const g=p.g.index?p.g.toNonIndexed():p.g.clone();
  g.applyMatrix4(p.m);
  const pa=g.attributes.position.array,na=g.attributes.normal.array;
  c.set(p.c);
  for(let i=0;i<pa.length;i+=3){pos.push(pa[i],pa[i+1],pa[i+2]);nor.push(na[i],na[i+1],na[i+2]);col.push(c.r,c.g,c.b)}
  g.dispose();
 }
 const g2=new T.BufferGeometry();
 g2.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g2.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 g2.setAttribute('color',new T.Float32BufferAttribute(col,3));
 return g2;
}
const VCMAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
/* ---------------- ظل تلامس ناعم ---------------- */
const BLOB={list:[],mesh:null};
function blobTex(){
 return canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.55,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h)});
}
function blobAdd(x,z,r){BLOB.list.push([x,z,r])}
function blobBuild(){
 if(BLOB.mesh){sc.remove(BLOB.mesh);BLOB.mesh=null}
 if(!BLOB.list.length)return;
 const g=new T.PlaneGeometry(2,2);
 const mm=new T.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false,opacity:.85});
 const im=new T.InstancedMesh(g,mm,BLOB.list.length);
 const o=new T.Object3D();
 BLOB.list.forEach((b,i)=>{o.position.set(b[0],.045,b[1]);o.rotation.set(-Math.PI/2,0,0);o.scale.set(b[2],b[2],1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});
 im.frustumCulled=false;im.renderOrder=1;
 BLOB.mesh=im;mark(im);sc.add(im);
}
const _pm=new T.Matrix4(),_pe=new T.Euler();
function part(g,c,x,y,z,ry,rz){
 const m4=new T.Matrix4();
 _pe.set(0,ry||0,rz||0);m4.makeRotationFromEuler(_pe);m4.setPosition(x||0,y||0,z||0);
 return {g,m:m4,c};
}

/* ---------------- فحص: مفيش حاجة واقفة في نص الطريق ---------------- */
function auditRoad(){
 const b3=new T.Box3(),bad=[];
 const pts=[];
 for(let ss=0;ss<PATH.len;ss+=4){const a=at(ss),nx=Math.cos(a.h),nz=Math.sin(a.h);
  for(const l of[-7,0,7])pts.push(new T.Vector3(a.x+nx*l,.6,a.z+nz*l));}
 for(const o of sc.children){
  if(!o.userData.world||o.isInstancedMesh||!o.geometry)continue;
  b3.setFromObject(o);
  if(b3.max.y<1.2||b3.min.y>.5)continue;
  let hit=0;
  for(const p of pts){if(b3.containsPoint(p)){hit++;if(hit>2)break}}
  if(hit>2)bad.push({y:+b3.min.y.toFixed(1),sz:[+(b3.max.x-b3.min.x).toFixed(1),+(b3.max.y-b3.min.y).toFixed(1),+(b3.max.z-b3.min.z).toFixed(1)],n:o.type});
 }
 return bad;
}
/* ---------------- حياة الشارع ---------------- */
const SL={peds:[],bIM:null,hIM:null,lIM:null,tuk:[],sig:[],t:0};
const _dm=new T.Object3D(),_m4=new T.Matrix4(),_m4b=new T.Matrix4(),_rx=new T.Matrix4(),_col=new T.Color();
function buildStreetLife(){
 SL.peds.length=0;SL.tuk.length=0;SL.sig.length=0;
 /* --- ماشيين على الرصيف: 3 InstancedMesh لكل الناس --- */
 const N=Math.max(24,Math.min(64,Math.floor(PATH.len/240)));
 const bodyG=new T.BoxGeometry(.42,.72,.24),headG=new T.SphereGeometry(.15,8,7),legG=new T.BoxGeometry(.14,.6,.18);
 const bIM=new T.InstancedMesh(bodyG,new T.MeshStandardMaterial({roughness:.86}),N);
 const hIM=new T.InstancedMesh(headG,m('#c99a72',.82),N);
 const lIM=new T.InstancedMesh(legG,m('#2b2f3a',.9),N*2);
 bIM.instanceMatrix.setUsage(T.DynamicDrawUsage);hIM.instanceMatrix.setUsage(T.DynamicDrawUsage);lIM.instanceMatrix.setUsage(T.DynamicDrawUsage);
 bIM.frustumCulled=false;hIM.frustumCulled=false;lIM.frustumCulled=false;
 for(let i=0;i<N;i++){
  const side=i%2?1:-1;
  SL.peds.push({s:rnd(20,PATH.len-20),lat:side*rnd(8.6,12.5),v:rnd(.8,1.6)*(Math.random()<.5?1:-1),ph:rnd(0,6.3),sw:rnd(1.6,2.4)});
  bIM.setColorAt(i,_col.set(pick(CLOTH)));
 }
 if(bIM.instanceColor)bIM.instanceColor.needsUpdate=true;
 SL.bIM=bIM;SL.hIM=hIM;SL.lIM=lIM;SL.pedN=N;
 sc.add(bIM);sc.add(hIM);sc.add(lIM);mark(bIM);mark(hIM);mark(lIM);
 /* --- أكشاك على الرصيف (مدمجة في ميش واحد) --- */
 const kParts=[],kSigns=[];
 const KCOL=['#e8e4d8','#d8d2c4','#c9d8e0'],AWC=['#c0392b','#2f7fe0','#2f7a4a'];
 for(let s2=180;s2<PATH.len-180;s2+=rnd(280,460)){
  const side=Math.random()<.5?1:-1,a=at(s2),lat=side*10.4;
  const w0=world(s2,lat,0),ry=Math.PI/2-a.h;
  const bg=new T.BoxGeometry(2.4,2.1,2.2),ag=new T.BoxGeometry(2.6,.12,2.4);
  kParts.push(part(bg,pick(KCOL),w0.x,1.05,w0.z,ry));
  kParts.push(part(ag,pick(AWC),w0.x,2.16,w0.z,ry));
  blobAdd(w0.x,w0.z,2.4);
  const tx=signTex(pick(['بقالة','كشك','سجاير','مياه','فول وطعمية']),'#f4f1e8','#1d3b6b');
  kSigns.push({tx,x:w0.x+Math.sin(ry)*1.12,z:w0.z+Math.cos(ry)*1.12,y:1.72,ry});
 }
 {const kg=mergeColored(kParts);const km=new T.Mesh(kg,VCMAT);km.userData.world=1;km.castShadow=true;km.receiveShadow=true;sc.add(km);}
 for(const k of kSigns){
  const pl=new T.Mesh(new T.PlaneGeometry(1.9,.5),new T.MeshBasicMaterial({map:k.tx}));
  pl.position.set(k.x,k.y,k.z);pl.rotation.y=k.ry+Math.PI;pl.userData.world=1;sc.add(pl);
 }
 /* --- توك توك بشكل حقيقي (كبينة قدام + صندوق ركاب ورا + ٣ عجل) --- */
 const tukCols=['#e8b93a','#2f7a4a','#c0392b'],WH='#e9e6dc';
 for(let i=0;i<2;i++){
  const g=new T.Group(),col=pick(tukCols),DK='#141618';
  const nose=new T.SphereGeometry(.33,12,9);nose.scale(1.08,.9,1.25);
  const roof=[];for(let k=0;k<7;k++){const a=-0.95+k*0.3167;roof.push(part(new T.BoxGeometry(.34,.05,1.95),col,0.62*Math.sin(a),0.74+0.55*Math.cos(a),-.22,0,-a));}
  const gs=mergeColored([
   part(new T.BoxGeometry(1.02,.12,2.02),DK,0,.30,0),              /* شاسيه */
   part(nose,col,0,.56,1.02,0),                                      /* مقدمة فايبر مدورة */
   part(new T.BoxGeometry(.78,.46,.05),'#22303f',0,1.08,.72,0),      /* إزاز قدام */
   part(new T.BoxGeometry(.8,.06,.5),col,0,1.24,.62,0),            /* تاج الكبينة */
   part(new T.BoxGeometry(.26,.16,.1),'#fff6d6',0,.66,1.28,0),      /* كشاف */
   part(new T.BoxGeometry(.5,.4,.4),'#2a2a2a',0,.72,.18,0),         /* كرسي السواق */
   part(new T.BoxGeometry(.46,.05,.05),'#c9ced3',0,1.02,.9,0),      /* مقود */
   part(new T.BoxGeometry(.96,.34,.06),col,0,.86,.02,0),            /* حاجز الكابينة */
   part(new T.BoxGeometry(.98,.1,.92),'#6b5a45',0,.55,-.62,0),      /* أرضية الركاب */
   part(new T.BoxGeometry(.9,.34,.5),'#7a2c2c',0,.76,-.98,0),       /* كنبة الركاب */
   part(new T.BoxGeometry(.06,.5,1.5),col,-.5,.72,-.5,0),           /* جنب شمال */
   part(new T.BoxGeometry(.06,.5,1.5),col,.5,.72,-.5,0),            /* جنب يمين */
   part(new T.BoxGeometry(.07,.07,1.5),WH,-.53,.93,-.5,0),          /* شرايط */
   part(new T.BoxGeometry(.07,.07,1.5),WH,.53,.93,-.5,0),
   part(new T.BoxGeometry(.98,.5,.06),col,0,.72,-1.26,0),           /* ضهر الصندوق */
   part(new T.BoxGeometry(.9,.2,.05),'#3a3f45',0,.98,-1.28,0),      /* فتحة ورا */
   part(new T.BoxGeometry(.94,.16,.1),'#2f4a6b',0,1.16,-1.24,0),    /* ستارة/قماش */
   ...roof,
   part(new T.CylinderGeometry(.2,.2,.12,12),DK,0,.22,1.02,0,Math.PI/2),
   part(new T.CylinderGeometry(.2,.2,.12,12),DK,-.52,.22,-.8,0,Math.PI/2),
   part(new T.CylinderGeometry(.2,.2,.12,12),DK,.52,.22,-.8,0,Math.PI/2),
   part(new T.CylinderGeometry(.27,.27,.16,10,1,true,0,Math.PI),DK,-.52,.22,-.8,0,Math.PI/2),
   part(new T.CylinderGeometry(.27,.27,.16,10,1,true,0,Math.PI),DK,.52,.22,-.8,0,Math.PI/2),
   part(new T.BoxGeometry(.24,.22,.4),DK,0,.34,1.02,0)              /* رفرف قدام */
  ]);
  const tm=new T.Mesh(gs,VCMAT);tm.castShadow=true;tm.receiveShadow=true;g.add(tm);
  g.userData.world=0;sc.add(g);
  SL.tuk.push({m:g,s:rnd(80,PATH.len-80),lat:pick([-13,13]),v:rnd(2,4)});
  blobAdd(g.position.x,g.position.z,1.7);
 }
 /* --- إشارات مرور عند المواقف (عمود مدمج + رأس متغيّر اللون) --- */
 {const sp2=[];
  for(const st of S.stops){
   const a=at(st.s),side=st.lat>0?1:-1,lat=side*9.4,w0=world(st.s,lat,0),ry=Math.PI/2-a.h;
   sp2.push(part(new T.BoxGeometry(.18,4.2,.18),'#3a3f46',w0.x,2.1,w0.z,ry));
  }
  const sm=new T.Mesh(mergeColored(sp2),VCMAT);sm.userData.world=1;sc.add(sm);}
 for(const st of S.stops){
  const a=at(st.s),side=st.lat>0?1:-1,lat=side*9.4,w0=world(st.s,lat,0);
  const headMat=new T.MeshStandardMaterial({color:'#1b1e22',emissive:new T.Color('#22cc44'),emissiveIntensity:.9,roughness:.6});
  const hd=new T.Mesh(new T.BoxGeometry(.36,1.0,.28),headMat);
  hd.position.set(w0.x,4.0,w0.z);hd.rotation.y=Math.PI/2-a.h;hd.userData.world=1;sc.add(hd);
  SL.sig.push({m:headMat,t:rnd(0,8)});
 }
 blobBuild();
 buildEgypt();
}

/* ---------------- تفاصيل مصرية ---------------- */
const VCMAT2=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
function buildEgypt(){
 const parts=[],linParts=[];
 /* حبال غسيل على وش العمارات */
 for(let ss=60;ss<PATH.len-60;ss+=rnd(70,140)){
  const side=Math.random()<.5?1:-1,a=at(ss),lat=side*rnd(14.5,20);
  const w0=world(ss,lat,0),ry=Math.PI/2-a.h,hgt=rnd(7,15);
  const L2=rnd(3,5.5);
  linParts.push(part(new T.BoxGeometry(.03,.03,L2),'#4a4a4a',w0.x,hgt,w0.z,ry));
  const n=Math.floor(L2/1.05);
  for(let k=0;k<n;k++){
   const off=-L2/2+.5+k*1.05;
   const c=pick(['#e8e4d8','#c0392b','#2f7fe0','#e8c53a','#2f8f5b','#d8a0b8']);
   parts.push(part(new T.PlaneGeometry(.62,.75),c,w0.x+Math.sin(ry)*off,hgt-.38,w0.z+Math.cos(ry)*off,ry));
  }
 }
 /* عربيات كارتون وباعة على الرصيف */
 for(let ss=150;ss<PATH.len-150;ss+=rnd(320,520)){
  const side=Math.random()<.5?1:-1,a=at(ss),lat=side*10.9,w0=world(ss,lat,0),ry=Math.PI/2-a.h;
  parts.push(part(new T.BoxGeometry(1.9,.55,1.1),'#8a5a3a',w0.x,.62,w0.z,ry));
  parts.push(part(new T.BoxGeometry(1.9,.06,1.1),'#c8a06a',w0.x,.9,w0.z,ry));
  parts.push(part(new T.BoxGeometry(.9,.5,.9),'#c0392b',w0.x+Math.sin(ry)*.2,1.15,w0.z+Math.cos(ry)*.2,ry));
  parts.push(part(new T.CylinderGeometry(.04,.04,2.2,5),'#6d737a',w0.x-.5,1.4,w0.z-.3,0));
  parts.push(part(new T.ConeGeometry(1.5,.5,8),pick(['#c0392b','#2f8f5b','#e8c53a']),w0.x-.5,2.5,w0.z-.3,0));
  for(const o of[-.6,.6])parts.push(part(new T.CylinderGeometry(.28,.28,.1,10),'#2a2a2a',w0.x+Math.sin(ry)*o,.3,w0.z+Math.cos(ry)*o,0,Math.PI/2));
 }
 /* قطط وكلاب صغيرة */
 for(let ss=200;ss<PATH.len-200;ss+=rnd(400,700)){
  const side=Math.random()<.5?1:-1,a=at(ss),lat=side*rnd(8.6,11),w0=world(ss,lat,0),ry=Math.random()*6;
  const c=pick(['#3a3a3a','#c8a06a','#e8e4d8']);
  parts.push(part(new T.BoxGeometry(.42,.2,.16),c,w0.x,.22,w0.z,ry));
  parts.push(part(new T.BoxGeometry(.15,.14,.14),c,w0.x+Math.sin(ry)*.28,.3,w0.z+Math.cos(ry)*.28,ry));
  parts.push(part(new T.BoxGeometry(.04,.26,.04),c,w0.x+Math.sin(ry)*.28,.42,w0.z+Math.cos(ry)*.28,ry));
 }
 /* مطبات */
 const bumps=[];
 for(let ss=260;ss<PATH.len-260;ss+=rnd(420,700)){
  const a=at(ss);
  for(let k=0;k<6;k++){
   const lat=-6.9+k*2.76,w0=world(ss,lat,0);
   parts.push(part(new T.BoxGeometry(2.6,.13,.9),k%2?'#e8c53a':'#2a2a2a',w0.x,.06,w0.z,Math.PI/2-a.h));
  }
  bumps.push(ss);
 }
 if(parts.length){const m1=new T.Mesh(mergeColored(parts),VCMAT2);m1.castShadow=true;m1.receiveShadow=true;m1.userData.world=1;sc.add(m1);}
 if(linParts.length){const m2=new T.Mesh(mergeColored(linParts),VCMAT);m2.userData.world=1;sc.add(m2);}
 /* يافطة موقف بالعربي + عمود */
 const poles=[],signs=[];
 S.stops.forEach(st=>{
  const a=at(st.s),side=st.lat>0?1:-1,lat=side*11.6,w0=world(st.s,lat,0),ry=Math.PI/2-a.h;
  poles.push(part(new T.CylinderGeometry(.07,.07,2.6,6),'#6d737a',w0.x,1.3,w0.z,0));
  signs.push({x:w0.x,z:w0.z,y:2.4,ry,txt:'موقف '+st.name});
 });
 if(poles.length){const pm=new T.Mesh(mergeColored(poles),VCMAT);pm.userData.world=1;sc.add(pm);}
 signs.forEach(g=>{
  const tx=signTex(g.txt,'#f4f1e8','#1d3b6b');
  const pl=new T.Mesh(new T.PlaneGeometry(2.6,.8),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}));
  pl.position.set(g.x,g.y,g.z);pl.rotation.y=g.ry;pl.userData.world=1;sc.add(pl);
 });
 /* عربيات نقل قديمة */
 for(let i=0;i<2;i++){
  const g=new T.Group(),col=pick(['#8a6a3a','#5a6a7a']);
  const gs=mergeColored([
   part(new T.BoxGeometry(2.3,1.9,3.4),col,0,1.5,1.4,0),
   part(new T.BoxGeometry(2.2,1.5,1.9),col,0,1.2,-1.7,0),
   part(new T.BoxGeometry(2.1,.5,1.0),'#22303f',0,1.9,-1.75,0),
   part(new T.BoxGeometry(2.4,.2,5.4),'#3a3f46',0,.75,0,0)
  ]);
  const tm=new T.Mesh(gs,VCMAT);tm.castShadow=true;tm.receiveShadow=true;g.add(tm);
  g.userData.world=1;sc.add(g);
  TR.cars.push({m:g,s:rnd(200,PATH.len-200),lat:pick([-4.2,4.2]),v:rnd(6,9),w:1.4,h:2.6,pz:0,truck:1});
 }
}

function streetLifeStep(dt){
 SL.t+=dt;
 const px=S.s;
 for(let i=0;i<SL.pedN;i++){
  const p=SL.peds[i];
  p.s+=p.v*dt;
  if(p.s>PATH.len-15){p.s=15}if(p.s<15){p.s=PATH.len-15}
  if(Math.abs(p.s-px)>170){ /* بعيد: مفيش تحديث للماتريكس */ continue }
  const w=world(p.s,p.lat,0);
  _dm.position.set(w.x,0,w.z);_dm.rotation.set(0,Math.PI-at(p.s).h+(p.v<0?0:Math.PI),0);
  _dm.updateMatrix();
  _m4.makeTranslation(0,1.05,0);_m4b.multiplyMatrices(_dm.matrix,_m4);SL.bIM.setMatrixAt(i,_m4b);
  _m4.makeTranslation(0,1.57,0);_m4b.multiplyMatrices(_dm.matrix,_m4);SL.hIM.setMatrixAt(i,_m4b);
  const sw=Math.sin(SL.t*p.sw*3+p.ph)*.5;
  for(let k=0;k<2;k++){
   const off=k?.11:-.11,sg=sw*(k?-1:1);
   _m4.makeTranslation(off,.34,0);_rx.makeRotationX(sg);_m4.multiply(_rx);
   _m4b.multiplyMatrices(_dm.matrix,_m4);SL.lIM.setMatrixAt(i*2+k,_m4b);
  }
 }
 SL.bIM.instanceMatrix.needsUpdate=true;SL.hIM.instanceMatrix.needsUpdate=true;SL.lIM.instanceMatrix.needsUpdate=true;
 for(const t of SL.tuk){
  t.s+=t.v*dt;
  if(t.s>PATH.len-40)t.s=40;
  const w=world(t.s,t.lat,0);t.m.position.set(w.x,0,w.z);t.m.rotation.y=Math.PI-at(t.s).h;
 }
 for(const s of SL.sig){
  s.t+=dt;
  const ph=Math.floor((s.t%9)/3);
  s.m.emissive.set(ph===0?'#22cc44':ph===1?'#e8b93a':'#e04b2a');
 }
}

function buildStop(st,ix){
 const g=new T.Group(),a=at(st.s),nx=Math.cos(a.h),nz=Math.sin(a.h);
 g.position.set(a.x,0,a.z);g.rotation.y=Math.PI/2-a.h;
 const side=1;
 /* رصيف صغير + مظلة */
 box(9,.18,5,'#b9bec4',0,.18,9*side,g);
 for(const dx of[-3.4,3.4])box(.16,3.2,.16,'#d8dde2',dx,1.9,9*side,g);
 box(8.4,.16,4.6,'#f3f5f7',0,3.5,9*side,g);
 box(8.6,.5,.18,'#2f7fe0',0,3.75,9*side+2.3,g);
 /* لوحة اسم الموقف */
 const cv=document.createElement('canvas');cv.width=512;cv.height=160;const c2=cv.getContext('2d');
 c2.fillStyle='#12407a';c2.fillRect(0,0,512,160);c2.strokeStyle='#ffc21a';c2.lineWidth=10;c2.strokeRect(8,8,496,144);
 c2.fillStyle='#fff';c2.textAlign='center';c2.font='bold 66px Tahoma';c2.fillText(st.name,256,88);
 c2.font='bold 30px Tahoma';c2.fillStyle='#ffc21a';c2.fillText('موقف '+st.name,256,134);
 const tex=new T.CanvasTexture(cv);tex.anisotropy=4;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
 const sign=new T.Mesh(new T.PlaneGeometry(4.6,1.44),new T.MeshBasicMaterial({map:tex}));
 sign.position.set(0,4.6,9*side);sign.rotation.y=Math.PI;g.add(sign);
 const sign2=sign.clone();sign2.position.set(0,4.6,9*side);sign2.rotation.y=0;g.add(sign2);
 /* خانة صفرا للوقوف */
 box(4.2,.03,2.6,'#e8c53a',0,.2,5.6*side,g);
 g.userData.world=1;sc.add(g);canopy[ix]=g;
}

/* ---------------- عربية اللاعب ---------------- */
let bus=null,busParts={};
function buildBus(){
 if(bus)sc.remove(bus);
 const C=CR();bus=new T.Group();busParts={};
 const W=C.wid,L=C.len;
 const bodyMat=m(C.c,.42),stripeMat=m(C.c2,.5),darkMat=m('#23282e',.85),greyMat=m('#5a6068',.7);
 const glass=new T.MeshStandardMaterial({color:'#16212e',roughness:.1,metalness:.7});
 const chrome=new T.MeshStandardMaterial({color:'#cfd6dd',roughness:.26,metalness:.85});
 const tire=new T.MeshStandardMaterial({color:'#161719',roughness:.95});
 const lampW=new T.MeshStandardMaterial({color:'#fff6da',emissive:new T.Color('#ffe9a8'),emissiveIntensity:.25,roughness:.3});
 const lampR=new T.MeshStandardMaterial({color:'#c41d15',emissive:new T.Color('#ff3a24'),emissiveIntensity:.35,roughness:.5});
 GL.lampW=lampW;GL.lampR=lampR;
 /* الشاسيه والقشرة */
 box(W,.46,L*.99,bodyMat,0,.66,0,bus);
 box(W*.99,.2,L*.99,stripeMat,0,.44,0,bus);
 box(W,.7,L,bodyMat,0,1.16,0,bus);
 /* سقف مدوّر */
 box(W*.995,.06,L*.995,bodyMat,0,1.62,0,bus);
 box(W*.9,.07,L*.97,bodyMat,0,1.68,-.03,bus);
 box(W*.74,.07,L*.92,bodyMat,0,1.73,-.05,bus);
 /* قدام: كابينة مايلة */
 const nose=box(W*.95,.46,.3,bodyMat,0,.98,L/2-.16,bus);nose.rotation.x=-.24;
 const ws=box(W*.88,.62,.05,glass,0,1.34,L/2-.02,bus);ws.rotation.x=-.24;
 box(W*.9,.07,.1,bodyMat,0,1.63,L/2-.08,bus);          /* حافة فوق الإزاز */
 box(W*.7,.03,.03,'#1b1f24',-W*.1,1.05,L/2+.02,bus);    /* مساحة */
 box(W*.7,.03,.03,'#1b1f24',W*.1,1.05,L/2+.02,bus);
 box(W*.55,.12,.06,'#2b3138',0,.9,L/2+.07,bus);          /* شبكة */
 for(let i=0;i<3;i++)box(W*.53,.028,.05,chrome,0,.855+i*.055,L/2+.09,bus);
 for(const sx of[-1,1]){
  const hl=box(.36,.18,.08,lampW,sx*W*.31,.74,L/2+.06,bus);
  box(.4,.05,.06,chrome,sx*W*.31,.85,L/2+.07,bus);
  box(.26,.09,.07,'#b8332c',sx*W*.31,.6,L/2+.06,bus);
  busParts['hl'+(sx>0?'R':'L')]=hl;
 }
 box(W*.98,.2,.18,greyMat,0,.52,L/2+.02,bus);            /* اكصدام */
 box(W*.7,.05,.06,'#d8d8d0',0,.42,L/2+.06,bus);
 /* الجناب */
 for(const sx of[-1,1]){
  const xo=sx*(W/2+.012);
  box(.03,.5,L*.74,glass,xo,1.38,-.14,bus);
  for(let i=0;i<4;i++)box(.055,.56,.06,bodyMat,xo,1.38,L*.24-i*L*.19,bus);
  box(.02,.075,L*.98,stripeMat,xo,.98,0,bus);
  box(.02,.05,L*.98,stripeMat,xo,1.05,0,bus);                   /* شريط تاني */
  box(.03,.03,L*.55,'#9aa0a6',xo,1.30,-L*.15,bus);              /* سكة الباب */
  box(.04,.05,.3,chrome,xo,1.02,-.95,bus);                      /* إيد الباب */
  for(const sz of[1,-1])box(.05,.09,1.3,'#2b3138',xo,.60,sz*L*.31,bus);  /* حرف الرفرف */
  box(.02,.045,L*.98,stripeMat,xo,.86,0,bus);
  box(.02,.03,L*.9,'#c9ced3',xo,1.12,-.1,bus);
  /* باب سحاب */
  if(sx<0){
   box(.05,1.02,.98,'#2b3138',xo-.012,.92,-.62,bus);
   box(.055,.98,.9,'#1c2a3a',xo-.02,.92,-.62,bus);
   box(.07,.1,.22,chrome,xo-.03,.92,-.2,bus);
   box(.02,.05,1.5,'#9aa0a6',xo,.55,-.5,bus);
  }
  /* مراية */
  box(.05,.05,.28,chrome,sx*(W/2+.15),1.44,L/2-.4,bus);
  box(.07,.24,.15,darkMat,sx*(W/2+.3),1.42,L/2-.24,bus);
  /* رفرف عجل */
  for(const sz of[1,-1]){
   box(.06,.14,1.15,darkMat,sx*(W/2+.01),.62,sz*L*.31,bus);
  }
 }
 /* ورا */
 /* ---- ورا الميكروباص: شكل الهاي إيس المصري ---- */
 box(W*.86,.62,.07,glass,0,1.44,-L/2+.02,bus);                 /* شباك خلفي كبير */
 box(W*.9,.06,.05,darkMat,0,1.79,-L/2+.03,bus);                /* إطار علوي */
 box(W*.9,.06,.05,darkMat,0,1.10,-L/2+.03,bus);                /* إطار سفلي */
 box(W*.94,.1,.06,'#dfe3e6',0,1.86,-L/2+.04,bus);              /* سبويلر */
 box(W*.99,.16,.06,stripeMat,0,1.02,-L/2+.02,bus);             /* شريط ملون على الورا */
 box(W*.72,.03,.05,'#2b3138',0,1.62,-L/2+.05,bus);             /* خط الباب الخلفي */
 box(.03,1.0,.05,'#2b3138',0,1.05,-L/2+.05,bus);
 box(W*.99,.07,.06,'#2b3138',0,.88,-L/2+.02,bus);
 box(.26,.06,.05,lampR,0,1.88,-L/2-.01,bus);                   /* نور فرامل */
 for(const sx of[-1,1]){
  box(.2,.1,.04,'#c0392b',sx*W*.33,.72,-L/2-.05,bus);          /* عواكس */
  box(.16,.1,.04,'#e8b93a',sx*W*.42,.72,-L/2-.05,bus);
  box(.1,.26,.06,'#22262b',sx*W*.36,.34,-L/2-.02,bus);         /* كاوتش طين */
 }
 box(W*.99,.24,.14,'#2b3138',0,.40,-L/2-.02,bus);               /* إكصدام */
 box(.1,.09,.1,'#3b4149',W*.28,.30,-L/2-.05,bus);               /* شكمان */
 box(.34,.1,.04,'#c9ced3',0,.98,-L/2-.05,bus);                  /* مقبض الباب */
 box(W*.98,.86,.06,bodyMat,0,1.02,-L/2+.02,bus);            /* لوح الورا الكامل (قفل الفتحات) */
 box(W*.78,.5,.06,glass,0,1.40,-L/2+.01,bus);
 box(W*.8,.05,.05,bodyMat,0,1.13,-L/2+.02,bus);
 box(W*.8,.06,.05,stripeMat,0,.78,-L/2+.02,bus);
 box(W*.7,.06,.06,bodyMat,0,1.15,-L/2+.02,bus);
 box(W*.98,.36,.1,bodyMat,0,.64,-L/2+.03,bus);
 for(const sx of[-1,1]){
  box(.28,.58,.04,'#2b3138',sx*W*.37,.88,-L/2-.03,bus);
  const tl=box(.24,.52,.06,new T.MeshBasicMaterial({color:'#cc1f12'}),sx*W*.37,.88,-L/2-.06,bus);
  box(.2,.44,.02,new T.MeshBasicMaterial({color:'#f0402a'}),sx*W*.37,.9,-L/2-.10,bus);
  busParts['tl'+(sx>0?'R':'L')]=tl;
  box(.1,.12,.03,'#e8b93a',sx*W*.37,.56,-L/2-.075,bus);
 }
 box(.78,.2,.05,'#f4f1e8',0,.58,-L/2-.07,bus);
 box(.5,.05,.03,'#1d3b6b',0,.60,-L/2-.09,bus);            /* نمرة */
 box(W*.62,.1,.04,'#f4f1e8',0,1.62,-L/2-.05,bus);
 box(.06,.05,.02,'#333',0,.62,-L/2-.085,bus);
 box(W*.98,.2,.16,greyMat,0,.42,-L/2-.02,bus);
 box(.1,.08,.08,'#3b4149',W*.33,.36,-L/2-.04,bus);
 /* رف وسلّم */
 if(C.roof){
  for(const sx of[-1,1])box(.05,.05,L*.8,chrome,sx*W*.37,1.78,-.05,bus);
  for(let i=0;i<5;i++)box(W*.76,.04,.05,chrome,0,1.79,-L*.33+i*L*.17,bus);
  box(.66,.26,.86,'#4a6b8a',0,1.94,-.62,bus);
  box(.46,.22,.56,'#8a5a3a',0,1.92,.32,bus);
  box(.1,.02,.9,'#2b3138',W*.2,1.83,-.1,bus);
 }
 box(.06,.66,.06,chrome,W*.4,.92,-L/2-.07,bus);
 box(.28,.05,.05,chrome,W*.4,1.22,-L/2-.07,bus);
 /* لافتة الخط */
 const st=signTex('الحصري ✦ جهينة','#f4f1e8','#1d3b6b');
 for(const sx of[-1,1]){
  const pl=new T.Mesh(new T.PlaneGeometry(L*.46,.2),new T.MeshStandardMaterial({map:st,roughness:.8}));
  pl.position.set(sx*(W/2+.022),1.06,.15);pl.rotation.y=sx>0?Math.PI/2:-Math.PI/2;bus.add(pl);
 }
 /* عجل وجنوط */
 const wg=new T.CylinderGeometry(.44,.44,.26,14),hg=new T.CylinderGeometry(.23,.23,.29,12);
 busParts.wheels=[];
 for(const sx of[-1,1])for(const sz of[1,-1]){
  const w=new T.Mesh(wg,tire);w.rotation.z=Math.PI/2;
  w.position.set(sx*(W/2-.03),.44,sz*L*.31);bus.add(w);
  const h=new T.Mesh(hg,chrome);h.rotation.z=Math.PI/2;h.position.set(sx*(W/2+.02),.44,sz*L*.31);bus.add(h);
  busParts.wheels.push(w);
 }
 /* ---- فروق الموديلات ---- */
 const STY=C.style||'';
 if(STY==='pickup'){
  box(W,.55,L*.42,bodyMat,0,1.25,-L*.26,bus);              /* صندوق مفتوح */
  for(const sx of[-1,1])box(.06,.5,L*.42,darkMat,sx*(W/2-.03),1.35,-L*.26,bus);
  box(W,.5,.06,darkMat,0,1.35,-L*.47,bus);
  box(W*.9,.1,.05,stripeMat,0,.95,-L*.47,bus);
 }else if(STY==='van'){
  box(W*.92,.22,L*.7,bodyMat,0,2.02,0,bus);                /* سقف عالي */
  box(W*.7,.08,L*.35,'#d8d2c4',0,2.15,-L*.1,bus);          /* صندوق على السطح */
  for(const sx of[-1,1])box(.16,.16,.08,lampW,sx*W*.32,1.0,L/2+.01,bus);
 }else if(STY==='haice'){
  box(.02,.09,L*.96,stripeMat,W/2+.023,1.02,0,bus);
  box(.02,.09,L*.96,stripeMat,-W/2-.023,1.02,0,bus);
  box(W*.8,.1,.5,'#cfd6dd',0,2.06,-L*.05,bus);             /* فتحة تكييف */
 }
 /* ظل */
 const sh=new T.Mesh(new T.PlaneGeometry(W*1.15,L*.95),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.13,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.04;bus.add(sh);
 /* كشاف ليلي */
 const sp=new T.SpotLight(0xffe9b8,0,70,.72,.5,1.1);sp.position.set(0,1.0,L/2-.2);sp.target.position.set(0,0,L/2+16);
 bus.add(sp);bus.add(sp.target);busParts.light=sp;

 /* ---- تفاصيل داخلية ---- */
 const inMat=m('#3a3f46',.8);
 box(W*.86,.1,.5,inMat,0,1.28,L*.42,bus);                 /* تابلوه */
 box(.5,.34,.06,m('#14181d',.7),W*.16,1.42,L*.40,bus);    /* عدادات */
 const mir=new T.Mesh(new T.PlaneGeometry(.42,.16),m('#20262d',.4));mir.position.set(-W*.14,1.62,L*.40);mir.rotation.y=.25;bus.add(mir);
 for(const sx of[-1,1]){                                  /* ستارة على الشباك */
  const cur=new T.Mesh(new T.PlaneGeometry(.9,.42),new T.MeshStandardMaterial({color:'#d9cfae',roughness:.95,side:T.DoubleSide}));
  cur.position.set(sx*(W/2-.06),1.62,L*.30);cur.rotation.y=sx>0?Math.PI/2:-Math.PI/2;bus.add(cur);
 }
 busParts.seated=[];
 for(let i=0;i<5;i++){                                    /* راكبين قاعدين */
  const x=(i%2?1:-1)*(W*.26),z=L*.30-i*.62;
  const hd2=new T.Mesh(new T.SphereGeometry(.135,8,7),m(i%3?'#c99a72':'#d8b08c',.8));hd2.position.set(x,1.60,z);bus.add(hd2);
  box(.4,.5,.22,pick(CLOTH),x,1.28,z,bus);
  busParts.seated.push(hd2);
 }
 bus.userData.world=0;bus.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});sc.add(bus);
 busParts.body=bus;
}

/* ---------------- معالم الطريق ---------------- */
const LANDMARKS=[
 {p:.05,n:'مول العرب',side:1,w:52,h:15,d:34,c:'#e8e2d6',c2:'#2f7fe0',kind:'mall'},
 {p:.15,n:'دريم بارك',side:-1,w:34,h:13,d:30,c:'#f0e6d2',c2:'#c0392b',kind:'park'},
 {p:.26,n:'هايبر وان',side:1,w:44,h:12,d:28,c:'#f4f4f0',c2:'#2f7fe0',kind:'mall'},
 {p:.40,n:'جامعة النيل',side:-1,w:40,h:17,d:26,c:'#efe9dd',c2:'#1d6b4f',kind:'campus'},
 {p:.55,n:'كارفور المعادي',side:1,w:46,h:12,d:30,c:'#f2f2ee',c2:'#c0392b',kind:'mall'},
 {p:.70,n:'مدينتي',side:-1,w:32,h:19,d:26,c:'#e9e3d6',c2:'#e8c53a',kind:'gate'},
 {p:.85,n:'الجامعة الأمريكية',side:1,w:38,h:15,d:28,c:'#efe7d8',c2:'#12407a',kind:'campus'}
];
function buildLandmarks(){
 const total=PATH.len;
 for(const L of LANDMARKS){
  const s2=Math.round(total*L.p),a=at(s2),nx=Math.cos(a.h),nz=Math.sin(a.h);
  const lat=L.side*(50+L.w*.3);
  const g=new T.Group();
  g.position.set(a.x+nx*lat,0,a.z+nz*lat);
  g.rotation.y=Math.PI/2-a.h+(L.side>0?Math.PI:0);
  const H=L.h,W=L.w,D=L.d;
  box(W,H,D,m(L.c,.9),0,H/2,0,g);
  box(W*1.02,H*.28,D*1.02,m('#2a3442',.5,.4),0,H*.52,0,g);   /* شريط زجاج */
  box(W*.5,H*.22,D*.5,m(L.c2,.7),0,H+ H*.11,0,g);              /* بلكونة سقف */
  if(L.kind==='park'){
   const dome=new T.Mesh(new T.SphereGeometry(D*.42,12,8,0,Math.PI*2,0,Math.PI/2),m(L.c2,.7));
   dome.position.set(0,H,0);g.add(dome);
   box(4,H*1.3,4,m('#d8d2c4',.9),W*.32,H*.65,0,g);
  }else if(L.kind==='gate'){
   for(const sx of[-1,1])box(6,H*1.25,6,m(L.c2,.8),sx*W*.36,H*.62,0,g);
   box(W*.8,3,4,m(L.c2,.8),0,H*1.1,0,g);
  }else if(L.kind==='campus'){
   for(let i=0;i<4;i++)box(3,H*.9,3,m('#ded7c8',.9),-W*.36+i*W*.24,H*.45,D*.55,g);
   box(W*.9,H*.12,D*.3,m('#cfc7b6',.9),0,H*.98,0,g);
  }else{
   box(W*.35,H*1.15,D*.6,m(L.c2,.75),W*.22,H*.57,0,g);
  }
  /* لافتة الاسم */
  const tx=canvasTex(512,128,(x,w,h)=>{
   x.fillStyle='#0b111c';x.fillRect(0,0,w,h);
   x.strokeStyle=L.c2;x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);
   x.fillStyle='#fff';x.font='bold 62px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
   x.fillText(L.n,w/2,h/2+3);
  });
  const sg=new T.Mesh(new T.PlaneGeometry(Math.min(W*.55,15),3.8),new T.MeshBasicMaterial({map:tx}));
  sg.position.set(0,H*.82,D*.5+.5);g.add(sg);
  const sg2=sg.clone();sg2.position.set(W*.5+.5,H*.55,0);sg2.rotation.y=Math.PI/2;g.add(sg2);
  const sg3=sg.clone();sg3.position.set(0,H*.82,-D*.5-.5);sg3.rotation.y=Math.PI;g.add(sg3);
  g.userData.world=1;sc.add(g);
 }
}

/* ---------------- شخص ---------------- */
const CLOTH=['#2b3a55','#4a2b2b','#2f4a3a','#5a4a2b','#3a3a3a','#6b2f4a','#274a63','#4a3a63','#1f4a44'];
function person(f){
 const g=new T.Group();
 const c=pick(CLOTH),sk=f?'#d8b08c':'#c99a72';
 box(.42,.72,.24,c,0,1.05,0,g);            /* جسم */
 const hd=new T.Mesh(new T.SphereGeometry(.15,8,7),m(sk,.8));hd.position.y=1.56;g.add(hd);
 box(.4,.1,.24,'#2a2a2a',0,1.4,0,g);        /* كتف */
 if(f)box(.44,.5,.26,'#1c1c1c',0,.62,0,g);  /* عباية */
 const sh=new T.Group();sh.position.set(.24,1.34,0);g.add(sh);
 const arm=new T.Mesh(new T.BoxGeometry(.1,.42,.12),m(sk,.8));arm.position.y=-.2;sh.add(arm);
 g.userData.arm=sh;
 return g;
}

/* ---------------- الأصوات البشرية ---------------- */
const VOICE_NAMES=['call_hosary','call_gahina','call_ghatati','ask_kam','ask_fadi','ride_yamin','ride_stand','ride_wait','hurry','honk_hey','watch_road','thanks','byebye','down_mosque'];
const VOICE={buf:{},cur:null,lastName:'',lastAt:{},loaded:0,started:0,total:VOICE_NAMES.length};
function voiceInit(){
 const A=AU;if(!A||!A.ctx||VOICE.started)return;VOICE.started=1;
 VOICE_NAMES.forEach(n=>{
  fetch('audio/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b?A.ctx.decodeAudioData(b):null)
   .then(d=>{if(d){VOICE.buf[n]=d;VOICE.loaded++}}).catch(()=>{});
 });
}
function voicePick(list){
 const have=list.filter(n=>VOICE.buf[n]);
 if(!have.length)return null;
 const av=have.filter(n=>n!==VOICE.lastName);
 return pick(av.length?av:have);
}
function voicePlay(name){
 const A=AU;if(!A||!A.ctx||!name||!VOICE.buf[name]||!G.snd)return false;
 const now=A.ctx.currentTime;
 if(VOICE.cur&&VOICE.cur.end>now)return false;
 const src=A.ctx.createBufferSource(),g=A.ctx.createGain();
 src.buffer=VOICE.buf[name];g.gain.value=.8;
 src.connect(g).connect(A.out);src.start(now);
 VOICE.cur={src,end:now+VOICE.buf[name].duration};
 VOICE.lastName=name;
 src.onended=()=>{if(VOICE.cur&&VOICE.cur.src===src)VOICE.cur=null};
 return true;
}
function voiceSay(list,gap){
 if(!AU.ctx)return;
 const key=list.join('|'),now=AU.ctx.currentTime;
 if(gap&&VOICE.lastAt[key]&&now-VOICE.lastAt[key]<gap)return;
 const n=voicePick(list);
 if(voicePlay(n))VOICE.lastAt[key]=now;
}
const STOP_CALL=[['call_hosary'],['call_gahina'],['call_ghatati']];

/* ---------------- الأصوات ---------------- */
const AU={ctx:null,on:false};
function audioInit(){
 if(AU.ctx)return AU;
 try{
  const AC=new (window.AudioContext||window.webkitAudioContext)();
  const out=AC.createDynamicsCompressor(),master=AC.createGain();master.gain.value=G.snd?.85:0;
  out.connect(master).connect(AC.destination);
  const N=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=N.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const noise=()=>{const n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=N;n.loop=true;f.type='bandpass';f.Q.value=1.1;g.gain.value=0;n.connect(f).connect(g).connect(out);n.start(0,Math.random());return{f,g}};
  const eg=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;eg.gain.value=0;lp.connect(eg).connect(out);
  const osc=[['sawtooth',1,.5],['square',.5,.3],['triangle',2.01,.2]].map(([t,m2,v])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=t;g.gain.value=v;o.connect(g).connect(lp);o.start();return[o,m2]});
  AU.ctx=AC;AU.master=master;AU.out=out;AU.eg=eg;AU.lp=lp;AU.osc=osc;
  AU.eng=noise();AU.skid=noise();AU.traf=noise();AU.crowd=noise();
  AU.on=true;return AU;
 }catch(e){return null}
}
function tone(f,t,v,type='square',at=0,f2){
 const A=AU;if(!A||!A.ctx)return;const AC=A.ctx,w=AC.currentTime+at;
 const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,w);
 if(f2)o.frequency.exponentialRampToValueAtTime(f2,w+t);
 g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.014);
 g.gain.exponentialRampToValueAtTime(.0008,w+t);
 o.connect(g).connect(A.out);o.start(w);o.stop(w+t+.03);
}
function hiss(t,v,f,at=0,f2){
 const A=AU;if(!A||!A.ctx)return;const AC=A.ctx,w=AC.currentTime+at;
 const n=AC.createBufferSource(),bq=AC.createBiquadFilter(),g=AC.createGain();
 n.buffer=A.eng.f.context.createBuffer?null:null;
 n.buffer=AU.nbuf||(AU.nbuf=(()=>{const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),dd=b.getChannelData(0);for(let i=0;i<dd.length;i++)dd[i]=Math.random()*2-1;return b})());
 bq.type='bandpass';bq.Q.value=1.2;bq.frequency.setValueAtTime(f,w);if(f2)bq.frequency.linearRampToValueAtTime(f2,w+t);
 g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.0008,w+t);
 n.connect(bq).connect(g).connect(A.out);n.start(w,Math.random());n.stop(w+t);
}
function sndHonk(){for(const f of[392,494])for(const at of[0,.22])tone(f,at?.3:.16,.05,'square',at)}
function sndCoin(){tone(1320,.08,.04,'triangle');tone(1760,.16,.04,'triangle',.07)}
function sndDoor(o){hiss(.5,.14,o?300:900,0,o?900:300);tone(95,.11,.2,'sine',.45,50)}
function sndThud(v){tone(78,.24,v,'sine',0,40);hiss(.13,v*.7,430)}
function sndGear(){hiss(.05,.13,1500);tone(130,.06,.14,'sine',.03,70)}
function babble(t,f0,hot){
 const A=AU;if(!A||!A.ctx)return;const AC=A.ctx;let at=0;const base=f0||rnd(110,190);
 while(at<t){const l=rnd(.07,.15),o=AC.createOscillator(),g=AC.createGain(),w=AC.currentTime+at;
  o.type='sawtooth';o.frequency.setValueAtTime(base*rnd(.9,1.2),w);o.frequency.linearRampToValueAtTime(base*rnd(.8,1.1),w+l);
  const bq=AC.createBiquadFilter();bq.type='bandpass';bq.frequency.value=pick([700,420,540,900])*rnd(.93,1.07);bq.Q.value=6;
  g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(hot?.26:.17,w+.02);g.gain.linearRampToValueAtTime(0,w+l);
  o.connect(bq).connect(g).connect(A.out);o.start(w);o.stop(w+l+.02);
  at+=l*(hot?.85:1)+(Math.random()<.2?.12:.02)}
}
function audioFrame(){
 const A=AU;if(!A||!A.ctx)return;const on=run&&!paused&&S.v>0.2;
 const r=900+S.v*95+S.gas*400;
 A.osc.forEach(([o,mul])=>o.frequency.setTargetAtTime(Math.max(20,r/30*mul*(1+.01*Math.sin(S.clk*29))),A.ctx.currentTime,.05));
 A.lp.frequency.setTargetAtTime(200+(S.v*12)+S.gas*420,A.ctx.currentTime,.08);
 const dk=(VOICE.cur&&VOICE.cur.end>A.ctx.currentTime)?.45:1;
 A.eg.gain.setTargetAtTime((run&&!paused?(.045+S.gas*.05+S.v/2600):0)*dk,A.ctx.currentTime,.1);
 A.eng.g.gain.setTargetAtTime((run&&!paused?(.01+S.gas*.014):0)*dk,A.ctx.currentTime,.1);
 A.skid.g.gain.setTargetAtTime(clamp((S.skid-.08)*1.5,0,.16),A.ctx.currentTime,.08);
 A.traf.g.gain.setTargetAtTime(run?.07:0,A.ctx.currentTime,.3);
 A.crowd.g.gain.setTargetAtTime(run&&nearStop()?.045:0,A.ctx.currentTime,.4);
}

/* ---------------- الطريق والعالم المتحرك ---------------- */
const TR={cars:[]};
function makeTraffic(n){
 for(let i=TR.cars.length-1;i>=0;i--){if(!TR.cars[i].truck){sc.remove(TR.cars[i].m);TR.cars.splice(i,1)}}
 const cols=['#c9ced3','#8e9499','#2f3b4a','#7a2c2c','#2c4a3a','#b8b2a4','#d8b23a'];
 for(let i=0;i<n;i++){
  const g=new T.Group();
  box(1.8,.9,4.2,pick(cols),0,.55,0,g);
  box(1.6,.5,1.9,'#22303f',0,1.2,-.2,g);
  for(const sx of[-1,1])for(const sz of[1,-1]){const w=new T.Mesh(new T.CylinderGeometry(.32,.32,.2,8),m('#1b1c1f',.9));w.rotation.z=Math.PI/2;w.position.set(sx*.9,.32,sz*1.4);g.add(w)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  g.userData.world=0;sc.add(g);
  TR.cars.push({m:g,s:rnd(60,PATH.len),lat:pick([-4.2,-2.2,2.2,4.2]),v:rnd(8,16),w:1.0,h:2.1,pz:0});
 }
}
function trafficStep(dt){
 for(const c of TR.cars){
  c.s+=c.v*dt;
  if(c.s>PATH.len-60){c.s=rnd(20,60);c.lat=pick([-4.2,-2.2,2.2,4.2]);c.v=rnd(8,17)}
  const w=world(c.s,c.lat,0);c.m.position.set(w.x,0,w.z);c.m.rotation.y=Math.PI-at(c.s).h;
  /* تصادم */
  const ds=c.s-S.s,dl=Math.abs(c.lat-S.lat);
  if(Math.abs(ds)<4.2&&dl<1.75&&!S.fin){crash(0.9+Math.abs(S.v-c.v)/14);c.v=Math.max(2,c.v*.5)}
  /* غرزة */
  if(!c.pz&&c.s<S.s&&ds>-14&&ds<-4&&dl<2.5&&S.v-c.v>5&&S.v>12&&mode!=='p'){c.pz=1;nearMiss()}
  if(c.s>S.s+30)c.pz=0;
 }
}
function crash(sev){
 if(S.clk-S.lastCrash<1.1)return;S.lastCrash=S.clk;
 S.v*=.45;S.shake=Math.max(S.shake,.2*sev);sndThud(.22*sev);
 S.sat=clamp(S.sat-9*sev,0,100);S.combo=0;S.dmg=clamp(S.dmg+2.5*sev,0,100);
 say('خبطة! خدت غرامة وقت');
 if(mode!=='free')S.time-=4*sev;
 else S.time-=3;
 paxTalk('crash',true);voiceSay(['honk_hey','watch_road'],3);
}
function nearMiss(){
 S.combo++;S.near++;
 const v=mode==='free'?Math.min(3,1+(S.combo/5|0)):2;
 S.money+=v;S.tips+=v;S.score+=50*Math.min(10,S.combo);S.sat=clamp(S.sat+2,0,100);
 say('غُرزة! ×'+S.combo+'  +'+v+' ج');
 floatText('غرزة +'+v+' ج','#8be0ff',_busTop());
 sndCoin();
}
/* ---------------- الركاب ---------------- */
function queueAt(ix){
 const st=S.stops[ix];const n=Math.max(1,Math.min(6,2+Math.round(rnd(0,3))));
 const q=[];
 for(let i=0;i<n;i++){
  const dest=Math.min(S.stops.length-1,ix+1+(Math.random()*Math.max(1,S.stops.length-1-ix)|0));
  const p=person(Math.random()<.4);
  const side=world(st.s+2+i*1.1,5.6+ (i%2)*.7,0);
  p.position.set(side.x,.2,side.z);p.rotation.y=at(st.s).h+Math.PI;
  p.userData.world=0;sc.add(p);
  const fare=Math.round(5+(S.stops[dest].s-st.s)/1000*1.7);
  const hurry=Math.random()<.3?{t:Math.max(35,Math.round((S.stops[dest].s-st.s)/16.5+35)),x:Math.max(12,Math.round(fare*1.6))}:null;
  q.push({mesh:p,dest,fare,hurry,stop:ix,ph:Math.random()*6,wave:Math.random()<.6,baseH:p.rotation.y});
 }
 return q;
}
function nearStop(){
 if(mode!=='p'||S.next>=S.stops.length)return false;
 return Math.abs(S.s-S.stops[S.next].s)<32&&S.lat>2.8;
}
function paxTalk(kind,hot){
 if(!S.pax.length&&!S.queue.length)return;
 const l=pick(TALK[kind]||TALK.go);
 showTalk(l,hot);
}
/* ---------------- أرقام طايرة + حركة الركاب + الشمس ---------------- */
const _fv=new T.Vector3(),_busTopV=new T.Vector3();
function _busTop(){return _busTopV.set(bus?bus.position.x:0,3.4,bus?bus.position.z:0)}
const FLT={box:null,list:[]};
function floatText(txt,col,p){
 if(!FLT.box){
  FLT.box=document.createElement('div');FLT.box.id='floats';document.body.appendChild(FLT.box);
  const st=document.createElement('style');
  st.textContent='#floats{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}#floats i{position:absolute;left:0;top:0;font:900 26px/1 system-ui,-apple-system,sans-serif;padding:3px 9px;border-radius:12px;background:rgba(8,14,20,.62);box-shadow:0 4px 14px #0007;text-shadow:0 2px 6px #000c;will-change:transform,opacity;white-space:nowrap}';
  document.head.appendChild(st);
 }
 const d=document.createElement('i');d.textContent=txt;d.style.color=col||'#ffd34d';
 FLT.box.appendChild(d);FLT.list.push({d,p:p.clone(),t:0});
}
function floatStep(dt){
 for(let i=FLT.list.length-1;i>=0;i--){
  const f=FLT.list[i];f.t+=dt;_fv.copy(f.p);_fv.project(cam);
  const x=(_fv.x*.5+.5)*innerWidth,y=(-_fv.y*.5+.5)*innerHeight-f.t*52;
  f.d.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+(1+Math.min(.35,f.t*.6)).toFixed(2)+')';
  f.d.style.opacity=String(Math.max(0,1-f.t/1.5));
  if(f.t>1.5){f.d.remove();FLT.list.splice(i,1)}
 }
}
function paxStep(dt){
 if(!S.queue)return;
 for(const p of S.queue){
  const g=p.mesh;if(!g)continue;
  if(p.go){
   p.wt=(p.wt||0)+dt;const k=Math.min(1,p.wt/p.wdur);
   g.position.lerpVectors(p.from,p.to,k);
   g.position.y=.2+Math.abs(Math.sin(k*Math.PI*4))*.07;
   g.rotation.y=p.walkH;
   if(k>=1)p.arrived=1;
  }else{
   p.ph=(p.ph||0)+dt;
   const ar=g.userData.arm;
   if(ar){
    const w=p.wave?Math.max(0,Math.sin(p.ph*.9))**2:0;
    ar.rotation.z=-(0.1+2.0*w);
    ar.rotation.x=Math.sin(p.ph*2)*.12*(1-w);
   }
   g.position.y=.2+Math.sin(p.ph*1.8)*.012;
   if(p.baseH!==undefined)g.rotation.y=p.baseH;
  }
 }
}
const TOD={t:.34,spd:1/320};
const C_DAY=new T.Color('#bfd7e8'),C_DUSK=new T.Color('#e8a765'),C_NIGHT=new T.Color('#0a1020'),C_SUN=new T.Color('#fff3d6'),C_MOON=new T.Color('#9fb6d8'),_cc=new T.Color();
let todMin=-1;
function sunStep(dt){
 TOD.t=(TOD.t+dt*TOD.spd)%1;
 const ang=(TOD.t-.25)*Math.PI*2,e=Math.sin(ang);
 const day=clamp(e*3.2,0,1);
 const bx=bus?bus.position.x:0,bz=bus?bus.position.z:0;
 sun.position.set(bx+Math.cos(ang)*64,Math.max(4,e*70),bz+Math.sin(ang)*40+22);
 sun.target.position.set(bx,0,bz);sun.target.updateMatrixWorld();
 sun.intensity=.12+1.35*day;
 sun.color.copy(C_MOON).lerp(C_SUN,day);
 GL.hemi.intensity=.3+.65*day;GL.amb.intensity=.16+.06*day;
 _cc.copy(C_DUSK).lerp(C_DAY,clamp(e*3,0,1));
 if(e<0)_cc.lerp(C_NIGHT,clamp(-e*3.5,0,1));
 sc.fog.color.copy(_cc);
 if(GL.sky&&e>.06)sc.background=GL.sky;else sc.background=_cc;
 const lampOn=e<.18;
 if(GL.pools)GL.pools.visible=lampOn;
 if(busParts.light)busParts.light.intensity=lampOn?2.6:0;
 for(const k of['hlL','hlR'])if(busParts[k])busParts[k].material.emissiveIntensity=lampOn?1.4:.25;
 for(const k of['tlL','tlR'])if(busParts[k])busParts[k].material.emissiveIntensity=lampOn?1.0:.2;
 if(GL.gnd)GL.gnd.material.color.setHex(lampOn?0x1d232c:0xd6d0b4);
 if(GL.lampW)GL.lampW.emissiveIntensity=lampOn?1.5:.25;
 if(GL.lampR)GL.lampR.emissiveIntensity=lampOn?1.2:.2;
 if(GL.signMats)for(const sm of GL.signMats)sm.emissiveIntensity=lampOn?.75:.12;
 const tm=Math.floor(TOD.t*1440);
 if(tm!==todMin){todMin=tm;const hh=String(Math.floor(tm/60)).padStart(2,'0'),mm=String(tm%60).padStart(2,'0');
  let el=document.getElementById('tod');
  if(!el&&document.getElementById('hud')){el=document.createElement('div');el.className='chip';el.id='tod';document.getElementById('hud').appendChild(el)}
  if(el)el.textContent=(lampOn?'🌙 ':'☀️ ')+hh+':'+mm;
  const bn=document.getElementById('bnight');if(bn)bn.textContent=lampOn?'☀️':'🌙';}
}

/* ---------------- دورة اللعب ---------------- */
function startRun(kind){
 mode=kind||'p';
 const R=ROUTES[mode];
 const total=mode==='free'?6000:R.km*1000;
 buildPath(total);
 S.stops=[];
 if(mode!=='free'){
  const n=R.stops;
  for(let i=0;i<n;i++)S.stops.push({s:Math.round(140+i*(total-320)/(n-1)),name:STOPN[i%STOPN.length],ix:i});
 }
 S.s=0;S.lat=3.6;S.h=0;S.v=0;S.gas=0;S.brk=0;S.hb=0;S.steer=0;S.door=0;S.slide=0;
 S.money=0;S.fares=0;S.tips=0;S.bon=0;S.pax=[];S.queue=[];S.next=mode==='free'?0:1;
 S.sat=60;S.shake=0;S.combo=0;S.score=0;S.fin=false;S.late=false;S.board=0;S.hur=null;S.lastCrash=-9;
 S.time=R.t;S.clk=0;S.near=0;S.dmg=0;S.stopIdx=0;S.endT=0;TOD.t=G.night?0.0:0.34;
 if(G.dm>45)S.sat=45;
 S.dmg=G.dm;
 buildWorld();buildBus();makeHoles(total);S.done=-1;S.offSaid=0;
 makeTraffic(mode==='free'?18:14);
 if(mode!=='free'){S.queue=queueAt(0);S.next=0}
 run=true;paused=false;intro=1;S.introT=0;
 $('menu').classList.add('hide');document.body.classList.add('play');
 $('load').classList.add('hide');
 showCine(mode==='free'?'المحور الحر':'موقف '+(S.stops[0]?S.stops[0].name:'الحصري'));
 audioInit();AU.master.gain.value=G.snd?.85:0;voiceInit();
 applyNight(!!G.night);
 hudForce=true;
}
function showCine(txt){
 $('cap').textContent=txt;$('cine').classList.add('on');
 setTimeout(()=>{$('cine').classList.remove('on');intro=0},2600);
}
function endRun(win){
 if(S.fin)return;S.fin=true;run=false;document.body.classList.remove('play');
 if(FLT.list.length){FLT.list.forEach(f=>f.d.remove());FLT.list.length=0}
 $('cine').classList.remove('on');
 const total=Math.round(S.money);
 G.w+=total;G.dm=clamp(Math.round(S.dmg+S.combo*0),0,100);
 if(mode==='p'){
  const used=ROUTES.p.t-S.time;
  if(!S.late){S.bon=Math.min(220,Math.round(S.time*.12));G.w+=S.bon}
  G.laps.push({r:mode,km:ROUTES.p.km,t:Math.round(used),sat:Math.round(S.sat),d:Date.now()});
  G.laps.sort((a,b)=>a.t-b.t);G.laps=G.laps.slice(0,8);
 }else{
  G.best.free=Math.max(G.best.free||0,S.score);
 }
 save();
 const stars=S.sat>75?3:S.sat>45?2:1;
 $('resT').textContent=mode==='free'?'خلصت اللفة':'خلصت المشوار';
 $('resS').textContent='★★★'.slice(0,stars)+'☆☆☆'.slice(0,3-stars);
 const rows=mode==='free'
  ?[['سكور المحور',S.score],['غرز',S.near],['أعلى سكور',G.best.free||0]]
  :[['أجرة الركاب',S.fares],['البقشيش',S.tips],['بونص السرعة',S.bon],['رضا الركاب',Math.round(S.sat)+'%'],['الركاب اللي وصّلتها',S.said]];
 $('resR').innerHTML=rows.map(r=>`<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')
  +`<div class="tot"><span>دخل المحفظة</span><b>${total+(mode==='p'&&!S.late?S.bon:0)} ج</b></div>`;
 $('res').classList.add('on');
 refreshMenu();
}

/* ---------------- حركة العربية ---------------- */
const HOLES=[];
function makeHoles(total){
 HOLES.length=0;
 if(mode==='free')return;
 for(let s=300;s<total-300;s+=rnd(220,520)){
  if(S.stops.some(q=>Math.abs(q.s-s)<60))continue;
  HOLES.push({s,lat:rnd(1.4,5.4),r:rnd(.5,.9),hit:0});
  const g=new T.Group(),a=at(s),nx=Math.cos(a.h),nz=Math.sin(a.h);
  const h=HOLES[HOLES.length-1];
  const m1=new T.Mesh(new T.CircleGeometry(h.r,10),m('#101114',1));m1.rotation.x=-Math.PI/2;m1.position.set(a.x+nx*h.lat,.035,a.z+nz*h.lat);
  g.add(m1);g.userData.world=1;sc.add(g);
 }
}
function driveStep(dt){
 const C=CR();
 const accel=C.ac*(1+G.e*.07),maxV=C.vm*(1+G.e*.02);
 if(S.gas&&S.v<maxV)S.v+=accel*dt*(1-Math.min(.55,S.v/maxV*.55));
 if(S.brk){if(S.v>.2)S.v-=(11+G.br*1.6)*dt;else S.v=Math.max(-6,S.v-4*dt)}
 if(!S.gas&&!S.brk)S.v-=Math.sign(S.v)*Math.min(Math.abs(S.v),2.2*dt);
 S.v-=S.v*.006;
 if(S.brk&&S.v>13&&S.clk-(VOICE.lastAt.brake||0)>6){VOICE.lastAt.brake=S.clk;voiceSay(['watch_road'],6)}
 if(S.hb){S.v*=Math.pow(.02,dt);S.skid=Math.min(1,S.skid+dt*2)}
 else S.skid=Math.max(0,S.skid-dt*2.5);
 if(S.v<0.02&&S.v>-0.02)S.v=0;
 const grip=1+G.ty*.07;
 S.h+=(S.steer*2.1*clamp(Math.abs(S.v)/5,0,1)*grip)*dt*Math.sign(S.v>=0?1:-1);
 const rel=S.h-at(S.s).h;
 S.s+=S.v*dt*Math.cos(rel);
 S.lat+=S.v*dt*Math.sin(rel);
 if(S.s<0){S.s=0;S.v=0}
 const lim=6.8;
 if(Math.abs(S.lat)>lim){
  const off=Math.abs(S.lat)-lim;
  S.lat=Math.sign(S.lat)*Math.min(9.4,Math.abs(S.lat));
  S.v*=(1-Math.min(.6,off*.06+dt*1.2));S.shake=Math.max(S.shake,.06);
  S.sat=clamp(S.sat-dt*2.2,0,100);
  if(!S.offSaid&&off>.2){S.offSaid=1;say('ارجع للأسفلت!');}
 }else S.offSaid=0;
 if(S.v>1.5)S.horn=Math.max(0,S.horn-dt);
 /* المطبات */
 for(const h of HOLES){
  if(h.hit)continue;
  const ds=Math.abs(h.s-S.s);
  if(ds<2.4&&Math.abs(h.lat-S.lat)<1.5&&Math.abs(S.v)>3){
   h.hit=1;S.shake=Math.max(S.shake,.18);sndThud(.2);
   S.time-=2;S.sat=clamp(S.sat-4,0,100);S.combo=0;
   say('مطبات! راحت ثانيتين');
  }
 }
 /* رضا الركاب */
 if(S.pax.length){
  const k=Math.abs(S.v)*3.6;
  S.sat=clamp(S.sat+dt*(k>80?1.6:k>50?.9:k>8?.25:0),0,100);
 }
}
/* ---------------- المواقف ---------------- */
function stopStep(dt){
 if(mode!=='p'||S.fin)return;
 const st=S.stops[S.next];
 const near=nearStop();
 const stopped=Math.abs(S.v)<.9;
 /* نداء الموقف وسؤال الراكب */
 const dist=st.s-S.s;
 if(dist<75&&dist>4){
  if(S.next<STOP_CALL.length)voiceSay(STOP_CALL[S.next],13);
  if(dist<26&&S.queue.length)voiceSay(['ask_kam','ask_fadi'],7);
 }
 if(S.door&&Math.abs(S.v)>2.2){S.door=0;sndDoor(0)}
 if(near&&stopped&&S.door){
  S.board-=dt;
  if(S.board<=0){
   const off=S.pax.findIndex(p=>p.dest===S.next);
   if(off>=0){
    const p=S.pax.splice(off,1)[0];
    const fare=p.fare, tip=Math.round(fare*.18*(S.sat/100))+(p.hurry&&!p.hurry.late?p.hurry.x:0);
    S.money+=fare+tip;S.fares+=fare;S.tips+=tip;S.said++;
    sndCoin();showTalk('+'+fare+(tip?' ('+tip+' بقشيش)':'')+' ج',false);
    floatText('+'+fare+' ج','#ffd34d',_busTop());
    if(tip)floatText('بقشيش +'+tip+' ج','#8be0ff',_busTop());
    voiceSay(['thanks','byebye','down_mosque'],2.2);
    S.board=.4;
   }else if(S.queue.length&&S.pax.length<CR().cap){
    const p=S.queue[0];
    if(!p.go){
     const dw=world(S.s,CR().wid/2+1.0,0);
     p.from=p.mesh.position.clone();p.to=new T.Vector3(dw.x,.2,dw.z);
     p.wdur=Math.max(.55,Math.min(1.5,p.from.distanceTo(p.to)/3.2));
     p.walkH=Math.atan2(p.to.x-p.from.x,p.to.z-p.from.z);p.wt=0;p.go=1;
     S.board=Math.max(S.board,.25);
    }else if(p.arrived){
     S.queue.shift();sc.remove(p.mesh);
     S.pax.push(p);
     if(p.hurry&&!S.hur)S.hur={t:p.hurry.t,x:p.hurry.x};
     voiceSay(['ride_yamin','ride_stand','ride_wait'],2.2);showTalk(pick(TALK.board),false);
     floatText('+1 راكب','#9be36b',_busTop());S.board=.42;
    }else{S.board=Math.max(S.board,.25)}
   }else{S.board=0}
  }
 }else S.board=0;
 /* عدّاد المستعجل */
 if(S.hur&&S.pax.some(p=>p.hurry&&!p.hurry.late)){
  if(!S.hur.on&&Math.abs(S.v)>1.5){S.hur.on=1;say('معاك راكب مستعجل: +'+S.hur.x+' ج لو لحقته');voiceSay(['hurry'],4)}
  if(S.hur.on&&!(near&&stopped)){
   S.hur.t-=dt;
   if(S.hur.t<=0){S.hur.t=0;const p=S.pax.find(q=>q.hurry&&!q.hurry.late);if(p)p.hurry.late=1;S.hur=null;say('المستعجل اتأخر، هيدفع الأجرة العادية')}
  }
 }
 /* خلص الموقف */
 if(near&&S.door&&!S.queue.length&&!S.pax.some(p=>p.dest===S.next)&&S.done!=S.next){
  S.done=S.next;
  if(S.next<S.stops.length-1){
   S.next++;
   if(S.next<S.stops.length)S.queue=queueAt(S.next);
   say('تمام، يلا على '+S.stops[S.next].name);
  }
 }
 if(S.done===S.stops.length-1&&!S.fin){
  S.endT=(S.endT||0)+dt;
  if(S.endT>2.4)endRun(true);
 }
 if(S.s>S.stops[S.stops.length-1].s+120&&!S.fin)endRun(true);
}
/* ---------------- الواجهة ---------------- */
let hudForce=false,hudN=0;
function objective(){
 if(mode==='free')return ['اجمع غُرز على المحور','خد غرزة قريبة من العربية اللي عديتها بسرعة'];
 const st=S.stops[S.next];
 const rem=st.s-S.s;
 const off=S.pax.filter(p=>p.dest===S.next).length;
 if(S.board>0&&S.door&&Math.abs(S.v)<1)return ['الركاب بينزلوا ويركبوا','استنى لحد ما يخلصوا'];
 if(S.door&&Math.abs(S.v)<1&&nearStop()&&!S.queue.length&&!off)return ['اقفل الباب واتحرك','زرار 🚪'];
 if(nearStop())return [Math.abs(S.v)>.6?'اركن هنا: '+st.name:'افتح الباب',off+' نازلين'];
 if(rem<240&&rem>-20)return ['ادخل موقف '+st.name+' يمين ➡',Math.max(0,Math.round(rem-45))+' م للمدخل · '+off+' نازلين'];
 return ['وصّل الركاب: '+st.name,Math.max(0,Math.round(rem/10)*10)+' م · '+off+' نازلين هناك'];
}
function hud(){
 if(!run)return;
 hudN++;
 const spd=Math.round(Math.abs(S.v)*3.6);
 $('spdN').textContent=spd;
 if(hudN%4)return;
 $('money').textContent=Math.round(S.money)+' ج.م';
 $('seats').textContent='💺 '+S.pax.length+'/'+CR().cap;
 const t=Math.max(0,Math.ceil(S.time));
 $('time').textContent='⏱ '+(S.late?'+':'')+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 $('time').classList.toggle('low',t<30||S.late);
 $('satbar').firstElementChild.style.width=Math.round(S.sat)+'%';
 $('satf').textContent=S.sat>72?'🔥':S.sat>42?'🙂':'😴';
 const o=objective();
 $('obA').textContent=o[0];$('obB').textContent=o[1];
 if(mode==='p'){
  const st=S.stops[S.stops.length-1];
  $('trk').firstElementChild.style.width=clamp(S.s/st.s,0,1)*100+'%';
  const dots=$('dots');
  if(dots.childElementCount!==S.stops.length){
   dots.innerHTML='';
   for(const q of S.stops){const b=document.createElement('b');b.style.right=(q.s/st.s*100)+'%';dots.append(b)}
  }
  [...dots.children].forEach((b,i)=>b.classList.toggle('ok',i<S.next));
 }
 if(S.hur&&S.hur.on){
  $('hur').classList.add('on');$('hur').classList.toggle('low',S.hur.t<45);
  const ht=Math.max(0,Math.ceil(S.hur.t));
  $('hur').textContent='🏃 '+Math.floor(ht/60)+':'+String(ht%60).padStart(2,'0')+' · +'+S.hur.x+' ج';
 }else $('hur').classList.remove('on');
 const need=Math.abs(S.v)<.9&&!S.board&&(nearStop()&&!S.door||S.door);
 $('tD').classList.toggle('need',need);$('tD').classList.toggle('op',!!S.door);
}
let sayT=0,talkT=0;
function say(m){$('say').textContent=m;$('say').classList.add('on');sayT=2.2}
function showTalk(m,hot){$('talk').textContent=m;$('talk').classList.toggle('hot',!!hot);$('talk').classList.add('on');talkT=2.6}
/* ---------------- الكاميرا ---------------- */
const camPos=new T.Vector3(),lookPos=new T.Vector3();
const _p=new T.Vector3(),_fwd=new T.Vector3(),_tgt=new T.Vector3(),_look=new T.Vector3(),_shv=new T.Vector3();
function cameraStep(dt,instant){
 const p=world(S.s,S.lat,0);_p.copy(p);
 const hd=at(S.s).h+S.h;
 _fwd.set(Math.sin(hd),0,-Math.cos(hd));
 const back=view===0?9.2:view===1?15:0.4;
 const up=view===0?3.9:view===1?7.4:1.85;
 _tgt.set(_p.x-_fwd.x*back,up,_p.z-_fwd.z*back);
 if(intro){
  const a=S.clk*.35;_tgt.set(_p.x+Math.sin(a)*16,9+Math.sin(a*.7)*2,_p.z+Math.cos(a)*16);
 }
 const k=instant?1:1-Math.exp(-dt*(intro?2:7));
 camPos.lerp(_tgt,k);
 const sh=S.shake*G.shake;
 _shv.set(rnd(-1,1)*sh,rnd(-1,1)*sh*.7,0);
 cam.position.copy(camPos).add(_shv);
 _look.set(_p.x+_fwd.x*(intro?0:12),1.4,_p.z+_fwd.z*(intro?0:12));
 lookPos.lerp(_look,instant?1:1-Math.exp(-dt*8));
 cam.lookAt(lookPos);
 S.shake=Math.max(0,S.shake-dt*.9);
}
/* ---------------- الليل ---------------- */
function applyNight(on){
 S.night=on?1:0;
 if(on){
  sc.background=new T.Color('#0a1020');sc.fog.color.set('#0a1020');GL.skySaved=0;
  GL.hemi.intensity=.34;GL.sun.intensity=.22;GL.amb.intensity=.16;
  GL.sun.color.set('#9fb6d8');
  if(GL.gnd)GL.gnd.material.color.set('#1d232c');
  if(busParts.light)busParts.light.intensity=2.6;
  if(GL.pools)GL.pools.visible=true;
  for(const k of['hlL','hlR'])if(busParts[k])busParts[k].material.emissiveIntensity=1.4;
  for(const k of['tlL','tlR'])if(busParts[k])busParts[k].material.emissiveIntensity=1.0;
  if(bus)bus.children.forEach(c=>{if(c.material&&c.material.color&&c.material.color.getHex()===0x243040)c.material.emissive=new T.Color('#0b1a2a')});
 }else{
  /* سماء متدرجة */
 GL.sky=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#5f9fd4');g.addColorStop(.45,'#9cc6e2');g.addColorStop(.78,'#dbe7ee');g.addColorStop(1,'#f0e6cf');
  x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.magFilter=T.LinearFilter;return t})();
 sc.background=GL.sky;sc.fog.color.set('#bfd7e8');
  GL.hemi.intensity=.95;GL.sun.intensity=1.4;GL.amb.intensity=.22;
  GL.sun.color.set('#fff3d6');
  if(GL.gnd)GL.gnd.material.color.set('#d6d0b4');
  if(busParts.light)busParts.light.intensity=0;
  if(GL.pools)GL.pools.visible=false;
  for(const k of['hlL','hlR'])if(busParts[k])busParts[k].material.emissiveIntensity=.25;
  for(const k of['tlL','tlR'])if(busParts[k])busParts[k].material.emissiveIntensity=.2;
 }
 G.night=on?1:0;save();
 $('bnight').textContent=on?'☀️':'🌙';
}

/* ---------------- الإدخال ---------------- */
const KEYMAP={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'g',KeyW:'g',ArrowDown:'s',KeyS:'s',Space:'b',KeyH:'h',KeyG:'d',KeyC:'c',KeyL:'n',KeyP:'p'};
addEventListener('keydown',e=>{
 const k=KEYMAP[e.code];if(!k)return;
 if(!run){if(k==='p')return;return}
 e.preventDefault();
 if(k==='c'){view=(view+1)%3;say(['كاميرا خلفية','كاميرا بعيدة','كاميرا جوه العربية'][view]);return}
 if(k==='n'){applyNight(!S.night);return}
 if(k==='p'){paused=!paused;say(paused?'وقفة':'يلا كمّل');return}
 if(k==='h'){sndHonk();S.horn=.6;return}
 if(k==='d'){toggleDoor();return}
 K[k]=1;
});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)delete K[k]});
function toggleDoor(){
 if(Math.abs(S.v)>2.2){say('اقف الأول وبعدين افتح الباب');return}
 S.door=S.door?0:1;sndDoor(S.door);
 if(S.door&&S.pax.length&&Math.random()<.5)paxTalk('go',false);
 if(S.door&&!nearStop()&&Math.random()<.4){const n=G.un||'يا معلم';babble(1.4,120,false)}
}
/* أزرار اللمس */
function bindTouch(){
 const map={tL:'L',tR:'R',tG:'g',tS:'s',tP:'b',tH:'h',tD:'d'};
 for(const id in map){
  const el=$(id),key=map[id];let pid=null;
  el.addEventListener('pointerdown',e=>{
   e.preventDefault();if(pid!=null)return;pid=e.pointerId;el.classList.add('dn');
   if(key==='h'){sndHonk();S.horn=.6;return}
   if(key==='d'){toggleDoor();return}
   if(key==='c'){view=(view+1)%3;return}
   K[key]=1;
  });
  const up=e=>{if(pid!=null&&e.pointerId!==pid)return;pid=null;el.classList.remove('dn');delete K[key]};
  for(const v of['pointerup','pointercancel','pointerleave','lostpointercapture'])el.addEventListener(v,up);
 }
 addEventListener('contextmenu',e=>{if(tch)e.preventDefault()});
}
/* ---------------- القوائم ---------------- */
function refreshMenu(){
 $('coins').textContent=G.w+' ج';
 $('carT').textContent=G.dm<10?'زي الفل':G.dm<40?'محتاجة شغل':G.dm<70?'تعبانة':'هتقع';
 $('carB').style.width=(100-G.dm)+'%';
 $('carbox').classList.toggle('bad',G.dm>60);
 $('uname').textContent=G.un||'لاعب';
 $('goFs').textContent=(G.best.free?'أعلى سكور '+G.best.free:'اجمع أعلى سكور');
 $('bnight').textContent=G.night?'☀️':'🌙';
 $('online').textContent=280+Math.floor(Math.random()*60);
}
let MAP=null;
const MAPROUTE=[[30.02053,30.97351],[30.02075,30.97308],[30.01997,30.97357],[30.0206,30.97207],[30.02156,30.97113],[30.02118,30.97143],[30.02104,30.97142],[30.02367,30.96899],[30.02197,30.97022],[30.02065,30.97084],[30.01912,30.96847],[30.01751,30.96594],[30.01457,30.96131],[30.01298,30.95882],[30.01187,30.95709],[30.00993,30.954],[30.00809,30.9511],[30.00854,30.9506],[30.00904,30.95055],[30.01034,30.9495],[30.01061,30.94931],[30.01031,30.9487],[30.01014,30.94836],[30.00992,30.9476],[30.00988,30.94702],[30.00996,30.94644],[30.01015,30.94591],[30.0105,30.94536],[30.00994,30.9448],[30.01157,30.9428],[30.0123,30.94305],[30.01278,30.94296],[30.01344,30.9431],[30.01402,30.94344],[30.01474,30.94375],[30.01481,30.94473],[30.01361,30.94471],[30.01576,30.94511],[30.01682,30.94524],[30.01875,30.94551],[30.02004,30.94454],[30.02077,30.94373],[30.02214,30.94378],[30.02634,30.95039],[30.02961,30.95557],[30.03245,30.96019],[30.03242,30.96038],[30.03242,30.9606],[30.03239,30.96092],[30.03224,30.96121],[30.03172,30.96175],[30.03023,30.96315],[30.02919,30.96404],[30.02544,30.96727],[30.02385,30.96877],[30.02538,30.96766],[30.02863,30.96488],[30.03048,30.9633],[30.03264,30.96144],[30.03855,30.95639],[30.04099,30.95416],[30.04087,30.95406],[30.0371,30.95708],[30.03636,30.95674],[30.03588,30.9566],[30.03472,30.95493],[30.0332,30.9561],[30.03297,30.95593],[30.02787,30.94791],[30.02552,30.94427],[30.02367,30.9414],[30.02264,30.93978],[30.02142,30.93787],[30.01784,30.93229],[30.01021,30.9203],[30.00993,30.91984],[30.01713,30.93116],[30.02089,30.93704],[30.02217,30.93906],[30.02364,30.94135],[30.02498,30.94343],[30.0275,30.94733],[30.02923,30.95004],[30.03313,30.95608],[30.03339,30.95602],[30.03568,30.9569],[30.03609,30.95789],[30.03527,30.95869],[30.03288,30.96087],[30.03043,30.96297],[30.02975,30.96356],[30.0258,30.96696],[30.02383,30.96872],[30.02393,30.96889],[30.0279,30.9655],[30.03038,30.96339],[30.03257,30.9615],[30.03698,30.95772],[30.04115,30.95412],[30.04453,30.95125],[30.0458,30.95014],[30.04962,30.94687],[30.05333,30.9437],[30.05428,30.94289],[30.05691,30.94055],[30.05671,30.94043],[30.05508,30.94182],[30.05314,30.94349],[30.04602,30.94959],[30.04505,30.95026],[30.04466,30.95017],[30.0407,30.94424],[30.04014,30.94342],[30.03607,30.93722],[30.0348,30.93527],[30.03323,30.93279],[30.02963,30.92738],[30.0278,30.92461],[30.02522,30.92062],[30.02239,30.91623],[30.01954,30.91191],[30.01635,30.90695],[30.01514,30.90501],[30.01504,30.90491],[30.01493,30.90498],[30.01389,30.90336],[30.00997,30.89734],[30.00551,30.89575],[30.00405,30.88826],[29.99933,30.88104],[29.9991,30.87507],[30.00049,30.87387],[29.99676,30.87709],[29.99216,30.86999],[29.99013,30.86695],[29.98991,30.86638],[29.98982,30.86481],[29.9896,30.86368],[29.98903,30.86278],[29.98806,30.86215],[29.98679,30.86162],[29.98586,30.86041],[29.98936,30.85711],[29.99211,30.85482],[29.99603,30.85216],[29.99811,30.85099],[30.00077,30.84967],[30.00235,30.849],[30.00829,30.84717],[30.01358,30.84633],[30.0285,30.84618],[30.0332,30.84623],[30.03452,30.84628],[30.03541,30.84643],[30.03643,30.84709],[30.03704,30.84801],[30.0372,30.84817],[30.03741,30.8482],[30.0376,30.84807],[30.03768,30.84784],[30.03762,30.8476],[30.03746,30.84745],[30.0374,30.8442],[30.03759,30.84409],[30.03768,30.84387],[30.03764,30.84362],[30.03749,30.84346],[30.03728,30.84343],[30.03709,30.84356],[30.03684,30.84399],[30.03592,30.84494],[30.03493,30.84533],[30.03316,30.84537],[30.02767,30.84547],[30.01595,30.84549],[30.01352,30.84562],[30.00943,30.84621],[30.00458,30.84745],[30.00035,30.84909],[29.99693,30.85084]];
const MAPSTOPS=[{n:'الحصري',p:[30.0205,30.9735]},{n:'جهينة',p:[30.0148,30.9442]},{n:'غطاطي',p:[30.0102,30.9185]},{n:'هايبر وان',p:[30.0058,30.8962]},{n:'دريم لاند',p:[30.0002,30.8725]},{n:'مول العرب',p:[29.9965,30.8498]}];
function initMap(){
 if(MAP||!window.L)return;
 const el=$('map');if(!el)return;
 try{
  MAP=L.map(el,{zoomControl:true,scrollWheelZoom:true,dragging:true}).setView([30.0102,30.9245],13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(MAP);
  const line=(typeof MAPROUTE!=='undefined'&&MAPROUTE.length)?MAPROUTE:MAPSTOPS.map(s2=>s2.p);
  L.polyline(line,{color:'#111',weight:9,opacity:.35}).addTo(MAP);
  L.polyline(line,{color:'#ffc21a',weight:5,opacity:1}).addTo(MAP);
  MAP.fitBounds(L.latLngBounds(line),{padding:[24,24]});
  MAPSTOPS.forEach((s2,i)=>{
   const m=L.circleMarker(s2.p,{radius:i<4?9:7,color:'#0b111c',weight:3,fillColor:i<4?'#ffc21a':'#2f7fe0',fillOpacity:1}).addTo(MAP);
   m.bindPopup('<b>موقف '+s2.n+'</b><br>'+(i<4?'على الخط الرئيسي':'محطة إضافية'));
  });
  const hint=$('mapHint');if(hint)hint.remove();
  setTimeout(()=>MAP.invalidateSize(),250);setTimeout(()=>MAP.invalidateSize(),900);
 }catch(e){const hint=$('mapHint');if(hint)hint.textContent='الخريطة مش راضية تفتح، جرّب تاني'}
}
function openSheet(id){for(const s of document.querySelectorAll('.sheet'))s.classList.remove('on');$(id).classList.add('on');if(id==='sheetShop')renderShop();if(id==='sheetCars')renderCars();if(id==='sheetTop')renderTop();if(id==='sheetMap')initMap();}
function closeSheets(){for(const s of document.querySelectorAll('.sheet'))s.classList.remove('on')}
const UPG=[{k:'x',ic:'🔥',n:'الشكمان',c:300,d:'الصوت والنار: ',f:l=>['الأصلي','رياضي','سبق','نار'][l]},
 {k:'e',ic:'⚙️',n:'الموتور',c:300,d:'من 0 لـ 100 في ',f:l=>Math.round((CR().vm/(CR().ac*(1+l*.07)))*3.6)+' ث'},
 {k:'br',ic:'🛑',n:'الفرامل',c:220,d:'قوة الفرملة ',f:l=>'+'+l*15+'%'},
 {k:'ty',ic:'🛞',n:'الكاوتش',c:200,d:'ثبات اللفات ',f:l=>'+'+l*7+'%'},
 {k:'se',ic:'💺',n:'الكراسي',c:180,d:'البقشيش ',f:l=>'+'+l*30+'%'}];
function renderShop(){
 const body=$('shopBody');body.innerHTML='';
 const h=document.createElement('h3');h.textContent=CR().n+' · التطويرات';body.append(h);
 const wrap=document.createElement('div');wrap.className='ups';
 for(const q of UPG){
  const l=G[q.k],mx=l>=3,price=Math.round(q.c*[1,2.5,5][l]);
  const b=document.createElement('button');b.className='up';b.disabled=mx||G.w<price;
  b.innerHTML=`<em>${q.ic}</em><b>${q.n}</b><span class="lv">${[0,1,2].map(i=>`<i class="${i<l?'on':''}"></i>`).join('')}</span>
   <small>${q.d}${mx?q.f(3):q.f(l)+' ← '+q.f(l+1)}</small><u>${mx?'أقصى حاجة':price+' ج'}</u>`;
  b.onclick=()=>{if(G.w<price)return;G.w-=price;G[q.k]++;save();sndCoin();refreshMenu();renderShop()};
  wrap.append(b);
 }
 body.append(wrap);
 const h2=document.createElement('h3');h2.textContent='إصلاح العربية';body.append(h2);
 const fix=document.createElement('button');fix.className='up';fix.disabled=G.dm<5||G.w<Math.round(G.dm*3);
 fix.innerHTML=`<em>🔧</em><b>تصليح كامل</b><small>حالة العربية ${100-G.dm}% · التصليح ببلاش لو الحالة وحشة</small><u>${Math.round(G.dm*3)} ج</u>`;
 fix.onclick=()=>{const p=Math.round(G.dm*3);if(G.w<p)return;G.w-=p;G.dm=0;save();refreshMenu();renderShop()};
 body.append(fix);
}
function renderCars(){
 const b=$('carsBody');b.innerHTML='';
 CARS.forEach((C,i)=>{
  const own=!!G.own[i],on=i===G.car;
  const d=document.createElement('div');d.className='car'+(on?' sel':'');
  d.innerHTML=`<div class="ct"><b>${C.n}</b><i>${C.d}</i></div>
   <div class="sp"><span>ركاب<b>${C.cap}</b></span><span>أقصى سرعة<b>${Math.round(C.vm*3.6)} كم/س</b></span><span>من 0 لـ 100<b>${Math.round(C.vm/C.ac*3.6)} ث</b></span></div>`;
  const btn=document.createElement('button');
  btn.className=on?'on':own?'':'buy';
  btn.textContent=on?'معاك دلوقتي':own?'اركبها':G.w>=C.p?'اشتريها · '+C.p+' ج':'ناقص '+(C.p-G.w)+' ج';
  btn.disabled=on||(!own&&G.w<C.p);
  btn.onclick=()=>{
   if(!own){if(G.w<C.p)return;G.w-=C.p;G.own[i]=1;sndCoin()}
   G.car=i;save();refreshMenu();renderCars();
  };
  d.append(btn);b.append(d);
 });
}
function renderTop(){
 const b=$('lbBody');b.innerHTML='';
 const best=(G.best.free||0);
 b.innerHTML=`<div class="me"><span>أعلى سكور على المحور</span><b>${best}</b></div>`;
 if(!G.laps.length){b.innerHTML+='<div><span>لسه مفيش لفّات مكتملة</span><b>—</b></div>';return}
 G.laps.slice(0,6).forEach((l,i)=>{
  const m=Math.floor(l.t/60),s=String(l.t%60).padStart(2,'0');
  b.innerHTML+=`<div class="${i===0?'me':''}"><span>${i+1}. ${ROUTES[l.r]?ROUTES[l.r].name:'الحصري'} · رضا ${l.sat}%</span><b>${m}:${s}</b></div>`;
 });
}
/* ---------------- الحلقة الرئيسية ---------------- */
let last=0,menuA=0,fpsT=0,fpsN=0;
function frame(ts){
 requestAnimationFrame(frame);
 const dt=Math.min(.05,Math.max(0,(ts-last)/1000));last=ts;
 fpsN++;
 if(!fpsT)fpsT=ts;
 if(ts-fpsT>=500){
  const f=Math.round(fpsN*1000/(ts-fpsT));fpsN=0;fpsT=ts;
  const el=document.getElementById('fps');if(el)el.textContent=f+' fps';
  /* دقة تكيّفية: تنزل لو الـFPS واطي، ترجع لما يتحسن */
  GL.fpsAvg=GL.fpsAvg?GL.fpsAvg*.6+f*.4:f;
  if(GL.dpr>1&&GL.fpsAvg<40){GL.dpr=Math.max(1,GL.dpr-0.25);ren.setPixelRatio(GL.dpr);}
  else if(GL.dpr<GL.maxDpr&&GL.fpsAvg>55){GL.dpr=Math.min(GL.maxDpr,GL.dpr+0.25);ren.setPixelRatio(GL.dpr);}
 }
 if(!run){
  /* خلفية القائمة */
  menuA+=dt*.12;
  if(bus&&PATH.pts.length){
   const p=world(30,3.6,0);
   cam.position.set(p.x+Math.sin(menuA)*13,7.5+Math.sin(menuA*.6)*1.2,p.z+Math.cos(menuA)*13);
   cam.lookAt(p.x,1.6,p.z);
   bus.position.set(p.x,0,p.z);bus.rotation.y=Math.PI-at(30).h;
   if(busParts.door)busParts.door.position.z=.55;
  }
  if(ren)ren.render(sc,cam);
  audioFrame();
  return;
 }
 if(paused){if(ren)ren.render(sc,cam);return}
 S.clk+=dt;
 if(sayT>0&&(sayT-=dt)<=0)$('say').classList.remove('on');
 if(talkT>0&&(talkT-=dt)<=0)$('talk').classList.remove('on');
 if(intro){S.introT+=dt}
 else{
  S.gas=K.g?1:0;S.brk=K.s?1:0;S.hb=K.b?1:0;
  S.steer=(K.R?1:0)-(K.L?1:0);
  driveStep(dt);
  trafficStep(dt);
  streetLifeStep(dt);
  paxStep(dt);
  stopStep(dt);
  S.time-=dt;
  if(S.time<=0&&!S.late){S.late=true;say('الوقت المستهدف خلص. كمّل عادي بس من غير بونص سرعة')}
  if(mode==='free'&&S.time<=0)endRun(true);
 }
 /* وضع العربية في العالم */
 const w=world(S.s,S.lat,0);
 bus.position.set(w.x,0,w.z);
 bus.rotation.y=Math.PI-(at(S.s).h+S.h);
 bus.rotation.z=clamp(-S.steer*.05,-.06,.06);
 for(const wl of busParts.wheels)wl.rotation.x-=S.v*dt*2.2;
 S.slide=lerp(S.slide,S.door?1:0,Math.min(1,dt*8));
 if(busParts.door)busParts.door.position.z=.55-S.slide*1.05;
 if(busParts.door)busParts.door.position.x=CR().wid/2+.03;
 cameraStep(dt);
 sunStep(dt);
 floatStep(dt);
 hud();
 audioFrame();
 ren.render(sc,cam);
}
/* ---------------- الإقلاع ---------------- */
function boot(){
 initGL();
 buildPath(16000);
 S.stops=[{s:150,name:'الحصري',ix:0},{s:3200,name:'جهينة',ix:1},{s:6200,name:'غطاطي',ix:2},{s:9200,name:'هايبر وان',ix:3},{s:12500,name:'دريم لاند',ix:4},{s:15600,name:'مول العرب',ix:5}];
 buildWorld();buildBus();
 applyNight(!!G.night);
 tch=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(pointer:fine)').matches);
 if(tch)document.body.classList.add('tch');
 bindTouch();refreshMenu();
 const bar=$('load').querySelector('.bar i');let pr=12;
 const iv=setInterval(()=>{pr=Math.min(100,pr+rnd(14,28));bar.style.width=pr+'%';if(pr>=100){clearInterval(iv);$('load').classList.add('hide')}},180);
 $('bset').onclick=()=>$('set').classList.add('on');
 $('setClose').onclick=()=>{const sn=$('setName');if(sn){const v=sn.value.trim().replace(/[^A-Za-z0-9_]/g,'').slice(0,14);G.un=v||'السواق'}$('set').classList.remove('on');G.sen=+$('setSen').value;G.snd=$('setSnd').checked?1:0;G.shake=$('setShake').checked?1:0;save();if(AU.master)AU.master.gain.value=G.snd?.85:0};
 $('setSen').value=G.sen;$('setSnd').checked=!!G.snd;$('setShake').checked=!!G.shake;const sn=$('setName');if(sn)sn.value=(G.un&&G.un!=='السواق')?G.un:'';
 $('bnight').onclick=()=>{const isNight=Math.sin((TOD.t-.25)*Math.PI*2)<0;TOD.t=isNight?0.42:0.0;todMin=-1;};
 $('go').onclick=()=>startRun('p');
 $('goF').onclick=()=>startRun('free');
 $('goD').onclick=()=>startRun('d');
 $('goW').onclick=()=>startRun('w');
 $('goN').onclick=()=>alert('السباق الأونلاين محتاج سيرفر ومش جاهز في النسخة دي. العب على المحور الحر دلوقتي!');
 $('bShop').onclick=()=>openSheet('sheetShop');
 $('bCars').onclick=()=>openSheet('sheetCars');
 $('bTop').onclick=()=>openSheet('sheetTop');
 $('bMap').onclick=()=>openSheet('sheetMap');
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=closeSheets;
 $('skip').onclick=()=>{intro=0;$('cine').classList.remove('on')};
 $('again').onclick=()=>{$('res').classList.remove('on');startRun(mode)};
 $('toMenu').onclick=()=>{$('res').classList.remove('on');run=false;document.body.classList.remove('play');$('menu').classList.remove('hide');refreshMenu()};
 addEventListener('resize',resize);
 addEventListener('orientationchange',()=>setTimeout(resize,200));
 const up=()=>document.body.classList.toggle('up',innerHeight>innerWidth&&tch&&run);
 addEventListener('resize',up);
 requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
