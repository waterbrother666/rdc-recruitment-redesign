// 小楼的分层图，一次渲一层。镜头固定，所有图层只是裁切范围和分辨率不同；网页（../stage.js）把它们按系数相加。
//   装依赖：npm install（只有 three）。要有 clang++，光线追踪程序 trace.cpp 第一次用时自动编译。
//   node bake.mjs all 1 160           全部图层，成品质量（8 线程约半小时）；中断了原样再跑，接着没做完的
//   node bake.mjs 'base-day,lamp-*' .4 24  只渲几层；倍率 1 = 楼底座宽 1200 像素，后一个数是每个像素的采样数
//   node bake.mjs list 列出全部图层；node bake.mjs meta 只更新门牌、窗边这些位置
//   改过模型要重渲时加 FORCE=1，否则沿用旧图和旧的裁切范围；TH=8 改线程数（默认 4）
// 结果写到 out/，再跑 python3 pack.py 存成网页用的图。
// 图里坐标 = 375×812 的屏幕上、楼底座宽 336 时的坐标。
import {writeFileSync,readFileSync,existsSync,mkdirSync,rmSync,statSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {pathToFileURL,fileURLToPath} from 'node:url';
import {T,M,G,raw,light,lin} from './kit.js';import * as GR from './ground.js';import * as TW from './tower.js';
const DIR=fileURLToPath(new URL('.',import.meta.url)),OUT=`${DIR}out/`,TRACE=`${DIR}trace`,TH=process.env.TH||'4';mkdirSync(OUT,{recursive:true});
if(!existsSync(TRACE)||statSync(TRACE).mtimeMs<statSync(TRACE+'.cpp').mtimeMs)execFileSync('clang++',['-O3','-std=c++17','-march=native','-pthread',TRACE+'.cpp','-o',TRACE],{stdio:'inherit'});
const V3=(...a)=>new T.Vector3(...a),{DIM,floorY}=TW;

// ---- 镜头----
const FOV=11,TAN=Math.tan(FOV*Math.PI/360),CAM=(()=>{const cx=187.5,cy=487,width=336,e=32*Math.PI/180,q=Math.cos(e)*Math.SQRT1_2,d=V3(q,Math.sin(e),q),asp=375/812;let k=width/8.82,t=V3(3,2,3),p;const f=d.clone().negate(),r=V3().crossVectors(f,V3(0,1,0)).normalize(),u=V3().crossVectors(r,f);
 const proj=P=>{const v=V3(...P).sub(p),z=v.dot(f);return[(v.dot(r)/z/(TAN*asp)+1)/2*375,(1-v.dot(u)/z/TAN)/2*812]};
 for(let i=0;i<12;i++){const D=406/k/TAN;p=t.clone().addScaledVector(d,D);const a=proj([6.24,-.08,6.24]),w=proj([6.24,-.08,0])[0]-proj([0,-.08,6.24])[0];k*=width/w;t.addScaledVector(r,(a[0]-cx)/k).addScaledVector(u,(cy-a[1])/k)}
 p=t.clone().addScaledVector(d,406/k/TAN);return{p,f,r,u,k,proj}})(),proj=CAM.proj;

// ---- 四种天色 ----  sun 太阳，sky 天空上中下三种颜色和强度，gc 地面，gn/tn 是模型的夜色参数
export const TIME=[
 {sun:{d:[-.42,.95,.62],c:'#FFF0DA',e:2.1,a:.05},sky:['#BFD9E2','#F1EEE6','#D8CCB8',.72],gc:'#DCC9A6',gn:0,tn:0,veil:1,edge:0},
 {sun:{d:[-.72,.36,.66],c:'#FFBE92',e:1.8,a:.07},sky:['#A3AEDC','#E9CDC4','#A99AA8',.72],gc:'#D9B08C',gn:.4,tn:0,veil:.35,edge:0},
 {sun:{d:[-.5,.8,.35],c:'#9BBCE8',e:.34,a:.25},sky:['#4C7FB4','#93BACB','#3F6678',.5],gc:'#5F8793',gn:1,tn:.7,veil:0,edge:.06},
 {sun:{d:[-.4,.8,.5],c:'#7FA6C8',e:.14,a:.15},sky:['#1F4A60','#2F6266','#17343A',.4],gc:'#3E6A68',gn:1,tn:1,veil:0,edge:.16}];
const DARK={sun:null,sky:['#000000','#000000','#000000',0]},ROOMS=['fe','be','ui','an','ai'];

// ---- 场景 ----
const meshes=(s,f)=>{s.updateMatrixWorld(true);s.traverse(e=>{if(e.isMesh)f(e)})};
const key=e=>e.userData.m.id+'|'+e.geometry.attributes.position.count+'|'+e.matrixWorld.elements.map(v=>v.toFixed(3)).join();
const wbox=e=>new T.Box3().setFromObject(e);
// 楼上各层：0 = 一楼，1–3 = 三层，4 = 楼顶。塔楼脚下的垫板没有标记，算一楼
function partOf(e){for(let q=e;q;q=q.parent){const p=q.userData.part;if(p)return{s1:1,s2:2,s3:3,roof:4}[p]}return 0}
// 小人站的位置，补光用
const SPOT={fe:[1.2,5.35],be:[2.95,5.35],ui:[5.5,5.02],an:[5.3,3.2],ai:[5.3,1.35]},HAND=GR.HAND;
const PLANE=M('#B9AE98',{r:.95,s:0,ground:1}),PLANE5=M('#BCBCBC',{r:.95,s:0,ground:1}); // PLANE5 反照率约 .5
function build({g={},t={},gm=PLANE,extra}){const s=new T.Scene();GR.ground(G(s),{room:null,lit:false,night:0,...g});TW.tower(G(s),{lit:[0,0,0],roof:0,sign:0,night:0,...t});const pl=raw(s,new T.PlaneGeometry(400,400),[0,-.56,0],gm,{rx:-Math.PI/2});pl.userData.plane=1;extra?.(s);s.updateMatrixWorld(true);return s}
const glowing=s=>{const o=new Set;meshes(s,e=>{const m=e.userData.m;if(Math.max(...m.e)>0&&!m.glass)o.add(m.id)});return o};

// ---- 图层 ----
const TS=['day','dusk','blue','night'],LAYERS={};
const base=(i,o={})=>{const q=TIME[i];return{g:{night:q.gn,edge:q.edge,...o.g},t:{night:q.tn,veil:q.veil,...o.t},gm:M(q.gc,{r:.95,s:0,ground:1}),env:q}};
// 天色底：整栋楼
TS.forEach((n,i)=>{LAYERS['base-'+n]={kind:'base',...base(i),d:1,win:'house',only:()=>base(i)};LAYERS['gnd-'+n]={kind:'ground',...base(i),d:i<2?.56:.36,win:'ground',only:()=>base(i),env:TIME[i]}});
// 掀开第 i 层：配这一步会用到的天色
for(const[o,ts]of[[1,[0,1]],[2,[2,3]],[3,[2,3]]])for(const i of ts){const b=base(i,{t:{open:o}});LAYERS[`open${o}-${TS[i]}`]={kind:'base',...b,d:1,win:{open:o},only:()=>base(i,{t:{open:o}})};LAYERS[`gopen${o}-${TS[i]}`]={kind:'ground',...b,d:i<2?.56:.36,win:'ground',only:()=>base(i,{t:{open:o}})}}
// 灯层：没有太阳和天光，只留这一组灯
const LIGHTS=(p,r,c,pw)=>s=>p.forEach(q=>light(s,q,r,c,pw));
for(const r of ROOMS){LAYERS['lamp-'+r]={kind:'lamp',g:{room:r},d:.62,win:'auto'};LAYERS['glamp-'+r]={kind:'glamp',g:{room:r},d:.3,win:'ground'};
 const h=HAND[r][0],[x,z]=SPOT[r];LAYERS['fbase-'+r]={kind:'base',...base(0,{g:{friend:r}}),d:1,win:{diff:()=>[base(0),base(0,{g:{friend:r}})],sun:TIME[0].sun.d},only:()=>base(0)};
 LAYERS['flamp-'+r]={kind:'lamp',g:{room:r,friend:r},extra:s=>{light(s,[x+.1,2.3,z-.62],.35,'#FFC98A',2.2);light(s,[h[0]+.97,h[1]+.67,h[2]+1],.3,'#FFE9CC',1.7)},d:.8,win:'auto'}}
// 楼上每层：屋里的灯，加上投到窗外楼板和下面檐口的一点暖光
const sill=i=>{const y=floorY(i)+.16,z=4.14;return LIGHTS([[1,y,z],[2.2,y,z],[3.4,y,z],[z,y,3.4],[z,y,2.2],[z,y,1]],.12,'#FFBE72',.11)};
for(let i=0;i<3;i++){const lit=[0,0,0];lit[i]=1;LAYERS['lamp-f'+(i+1)]={kind:'lamp',t:{lit,night:1},extra:sill(i),d:.72,win:'auto'};LAYERS['glamp-f'+(i+1)]={kind:'glamp',t:{lit,night:1},extra:sill(i),d:.3,win:'ground'};LAYERS['olamp-'+(i+1)]={kind:'lamp',t:{lit,night:1,open:i+1},extra:sill(i),d:.8,win:'auto'}}
LAYERS['lamp-sign']={kind:'lamp',t:{sign:1,night:1},extra:LIGHTS([[2.1,6.4,4.6]],.2,'#FFB85C',.4),d:.8,win:'auto'};
LAYERS['lamp-roof']={kind:'lamp',t:{roof:1,sign:0,night:1},d:.72,win:'auto'};
for(const p of[0,1]){const t={party:true,partyPose:p};LAYERS['party-'+p]={kind:'base',...base(3,{t}),d:1,win:{diff:()=>[base(3),base(3,{t})],tower:1},only:()=>base(3)};LAYERS['plamp-'+p]={kind:'lamp',t:{roof:1,sign:0,night:1,...t},d:1,win:'auto'}}
LAYERS['glamp-roof']={kind:'glamp',t:{roof:1,sign:0,night:1,party:true},d:.3,win:'ground'};
LAYERS['lift']={kind:'lift',d:1,win:'house'};

// ---- 裁切范围 ----（图里坐标 [左,上,宽,高]）
const hull=(bs,pad)=>{let a=[1e9,1e9,-1e9,-1e9];for(const b of bs)for(const x of[b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const[u,v]=proj([x,y,z]);a=[Math.min(a[0],u),Math.min(a[1],v),Math.max(a[2],u),Math.max(a[3],v)]}return[a[0]-pad,a[1]-pad,a[2]-a[0]+2*pad,a[3]-a[1]+2*pad]};
let _house;const house=()=>{if(_house)return _house;const bs=[];meshes(build(base(3,{t:{party:true,roof:1}})),e=>{if(!e.userData.plane)bs.push(wbox(e))});return _house=hull(bs,5)};
const GWIN=[-230,30,870,640];
const inter=(a,b)=>{const x=Math.max(a[0],b[0]),y=Math.max(a[1],b[1]);return[x,y,Math.min(a[0]+a[2],b[0]+b[2])-x,Math.min(a[1]+a[3],b[1]+b[3])-y]};
function windowOf(name,L){const w=L.win;if(w=='house')return house();if(w=='ground')return GWIN;
 if(w.open){const i=w.open-1,y0=DIM.base+i*DIM.fh-.5,b=new T.Box3(V3(DIM.out0-.1,y0,DIM.out0-.1),V3(DIM.out1+.1,DIM.base+3*DIM.fh+.1,DIM.out1+.1));const q=[];meshes(build(L),e=>{const c=wbox(e);if(!e.userData.plane&&partOf(e)>=w.open)q.push(c)});return inter(hull([b,...q],10),house())}
 if(w.diff){const[a,b]=w.diff().map(build),ka=new Map,kb=new Map;meshes(a,e=>ka.set(key(e),e));meshes(b,e=>kb.set(key(e),e));const bs=[];for(const[k,e]of ka)if(!kb.has(k))bs.push(wbox(e));for(const[k,e]of kb)if(!ka.has(k))bs.push(wbox(e));
  if(w.tower)bs.push(new T.Box3(V3(DIM.out0,DIM.base,DIM.out0),V3(DIM.out1,DIM.roof,DIM.out1)));if(w.sun)for(const c of bs.slice()){const h=c.max.y,q=c.clone(),d=w.sun;q.max.y=q.min.y+.02;q.translate(V3(-d[0]/d[1]*Math.min(h,1.2),0,-d[2]/d[1]*Math.min(h,1.2)));bs.push(q)}return inter(hull(bs,9),house())}
 // auto：先低清渲一遍，看灯照到哪里
 const f=`${OUT}crop-${name}.json`;if(existsSync(f)&&!process.env.FORCE)return JSON.parse(readFileSync(f));const H=house(),r=trace('_probe',L,H,.55,24,1),{W,Hh,a}=r;let x0=W,y0=Hh,x1=0,y1=0;
 for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){let m=0;for(const[dx,dy]of[[0,0],[1,0],[0,1],[-1,0],[0,-1]]){const i=((y+dy)*W+x+dx)*8;m+=Math.max(a[i],a[i+1],a[i+2])/5}if(m>.006){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
 const q=inter([H[0]+x0*H[2]/W-9,H[1]+y0*H[3]/Hh-9,(x1-x0+1)*H[2]/W+18,(y1-y0+1)*H[3]/Hh+18],H).map(v=>+v.toFixed(2));writeFileSync(f,JSON.stringify(q));return q}

// ---- 渲染一层 ----
const PX=1200/336;
function trace(name,L,win,D,spp,gm){const s=build(L.kind=='glamp'?{...L,gm:PLANE5}:L),lamp=L.kind=='lamp'||L.kind=='glamp',lift=L.kind=='lift',env=lamp||lift?DARK:L.env;
 const ok=lift?null:lamp?(()=>{const off=glowing(build({g:{...L.g,room:null,lit:false,friend:null},t:{...L.t,lit:[0,0,0],roof:0,sign:0,party:false}})),on=glowing(s);return new Set([...on].filter(i=>!off.has(i)))})():glowing(build(L.only()));
 const [W,Hh]=[Math.round(win[2]*D*PX),Math.round(win[3]*D*PX)];
 // 材质按图层改写：发光只留该亮的；地面标记出来
 const table=[],ids=new Map,mat=(m,e)=>{const part=lift?partOf(e):0,k=m.id+'/'+part;if(ids.has(k))return ids.get(k);const pl=e.userData.plane,q={...m,matte:pl?gm:0};if(lift){q.c=[0,0,0];q.e=[1,2,3].map(i=>part>i?1:0);q.spec=q.metal=q.glass=0;q.paired=1;q.matte=pl?1:0}else if(m.glass){if(lamp)q.e=[0,0,0]}else if(Math.max(...m.e)>0&&!ok.has(m.id)){q.e=[0,0,0];q.paired=0}ids.set(k,table.length);table.push(q);return table.length-1};
 const parts=[],lights=[],nm=new T.Matrix3;let nt=0;s.traverse(e=>{if(e.userData.light){if(lamp){const p=e.getWorldPosition(V3());lights.push([p.x,p.y,p.z,e.userData.light.r,...e.userData.light.c])}}if(!e.isMesh)return;const g=e.geometry.index?(e.geometry._ni||=e.geometry.toNonIndexed()):e.geometry,P=g.attributes.position,N=g.attributes.normal,c=P.count/3|0,a=new Float32Array(c*19),v=V3();nm.getNormalMatrix(e.matrixWorld);const id=mat(e.userData.m,e);
  for(let i=0;i<c;i++){for(let k=0;k<3;k++){v.fromBufferAttribute(P,i*3+k).applyMatrix4(e.matrixWorld);a.set([v.x,v.y,v.z],i*19+k*3);v.fromBufferAttribute(N,i*3+k).applyMatrix3(nm).normalize();a.set([v.x,v.y,v.z],i*19+9+k*3)}a[i*19+18]=id}parts.push(a);nt+=c});
 const sun=env.sun||{d:[0,1,0],c:'#000000',e:0},sk=env.sky,q=i=>lin(sk[i]).map(v=>v*sk[3]),h=win[3],hd=[W,Hh,spp,...CAM.p.toArray(),...CAM.r.toArray(),...CAM.u.toArray(),...CAM.f.toArray(),TAN*h/812,0,1,1e5,2e5,...sun.d,...lin(sun.c).map(v=>v*sun.e),sun.a??.03,...q(0),...q(1),...q(2),(2*win[0]+win[2]-375)/win[2],(812-2*win[1]-h)/h,table.length,lights.length,nt];
 const bin=`${OUT}${name}.bin`,out=`${OUT}${name}.f32`;writeFileSync(bin,Buffer.concat([new Float32Array(hd),new Float32Array(table.flatMap(m=>[...m.c,m.rough,m.spec,m.metal,...m.e,m.glass,m.paired,m.matte])),new Float32Array(lights.flat()),...parts].map(a=>Buffer.from(a.buffer))));
 execFileSync(TRACE,[bin,out,TH,String(lift||L.kind=='ground'||L.kind=='glamp'?0:.4)],{stdio:['ignore','ignore','ignore']});rmSync(bin);if(name=='_probe'){const b=readFileSync(out);rmSync(out);return{W,Hh,a:new Float32Array(b.buffer,b.byteOffset+8,W*Hh*8)}}return{W,Hh}}
function bake(name,scale,spp){const L=LAYERS[name];if(!L)throw Error('没有这个图层：'+name);const t=Date.now(),win=windowOf(name,L),D=L.d*(L.kind=='ground'||L.kind=='glamp'?Math.max(scale,.6):scale),gnd=L.kind=='ground'||L.kind=='glamp',r=trace(name,L,win,D,gnd?Math.max(32,spp):L.kind=='lift'?16:spp,gnd?2:1),s=(Date.now()-t)/1000;
 writeFileSync(`${OUT}${name}.json`,JSON.stringify({kind:L.kind,win:win.map(v=>+v.toFixed(3)),px:[r.W,r.Hh],scale,spp,sec:+s.toFixed(1)}));console.log(name.padEnd(13),`${r.W}×${r.Hh}`,win.map(v=>v.toFixed(0)).join(','),s.toFixed(1)+'s')}

// ---- 锚点 ----
// 报名表接住后举在哪只手边：[手在图里离两手中间多远 x,y, 纸往哪边让]。露出脸、身子和手，纸比两手捏着时小两成
const HOLD={fe:[9.3,-4.8,1],be:[-6.7,-3,-1],ui:[7.8,-3.7,1],an:[-9.7,-3.7,-1],ai:[9.3,-3,1]};
function meta(){const p=q=>proj(q).map(v=>+v.toFixed(1)),A=GR.ANCHORS,F=TW.ANCHORS,H=1.6,o={};for(const r of ROOMS)o[r]=p(A[r]);o.f1=p(F.f1);o.f2=p(F.f2);o.f3=p(F.f3);o.f4=p(F.roof);
 o.hand={};o.paper={};o.far={};const K=.72;for(const r of ROOMS){const[c,rot,z]=HAND[r],k=G(null,...c);k.rotation.set(...rot);k.scale.setScalar(z);k.updateMatrix();o.far[r]=+V3(c[0]-.6,.7,c[2]-.1).distanceTo(CAM.p).toFixed(2);const q=(u,v)=>p(V3(u,v,0).applyMatrix4(k.matrix).toArray());o.hand[r]=q(0,0);const[hx,hy,sd]=HOLD[r],e=sd*.16,[cx,cy]=proj(c);o.paper[r]=[[-K/2,.5],[K/2,.5],[K/2,-.5],[-K/2,-.5]].map(([u,v])=>{const[x,y]=proj(V3(u,v,0).applyMatrix4(k.matrix).toArray()),a=(x-cx)*.8,b=(y-cy)*.8;return[cx+hx+sd*6.2+a*Math.cos(e)-b*Math.sin(e),cy+hy-8.2+a*Math.sin(e)+b*Math.cos(e)].map(n=>+n.toFixed(1))})}
 const r1=v=>v.map(q=>+q.toFixed(1)),ltrb=([x,y,w,h])=>r1([x,y,x+w,y+h]),w=house();o.bounds=[p([-.24,-.3,6.24])[0],p([1.4,6.6,1.33])[1],p([6.24,-.3,-.24])[0],p([6.24,-.56,6.24])[1]];
 const fb=i=>{const y=DIM.base+i*DIM.fh;return ltrb(hull([new T.Box3(V3(DIM.out0,y,DIM.out0),V3(DIM.out1,y+DIM.fh,DIM.out1))],0))};o.openBox={1:fb(0),2:fb(1),3:fb(2)};
 const Q=6.24;o.rooms={fe:[[-.17,H,4],[-.17,H,6.03],[-.24,0,Q],[2,0,Q],[2,0,4],[2,H,4]],be:[[2,H,4],[2,0,4],[2,0,Q],[4,0,Q],[4,0,4],[4,H,4]],ui:[[4,0,4],[4,0,Q],[Q,0,Q],[Q,0,4]],an:[[4,H,4],[4,0,4],[Q,0,4],[Q,0,2],[4,0,2],[4,H,2]],ai:[[4,H,2],[4,0,2],[Q,0,2],[Q,0,-.24],[6.03,H,-.17],[4,H,-.17]]};for(const k in o.rooms)o.rooms[k]=[o.rooms[k].map(p)];
 // 每层窗边：左端、墙角、右端，光点从这里升起
 o.win=[0,1,2].map(i=>{const y=floorY(i)+.64;return[p([.72,y,3.98]),p([3.62,y,3.98]),p([3.98,y,3.62]),p([3.98,y,.72])]});
 writeFileSync(`${OUT}meta.json`,JSON.stringify({anchors:o,house:w.map(v=>+v.toFixed(3)),time:TIME.map(({gc})=>({gc}))}));return o}

if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){const[,,which='list',SC='1',SP='24']=process.argv,all=Object.keys(LAYERS);
 if(which=='list')for(const n of all)console.log(n);
 else{const m=meta();if(which=='meta')console.log(JSON.stringify(m));else{const ns=which=='all'?all:which.split(',').flatMap(n=>n.endsWith('*')?all.filter(a=>a.startsWith(n.slice(0,-1))):[n]);for(const n of ns){const f=`${OUT}${n}.json`;if(!process.env.FORCE&&which=='all'&&existsSync(f)){const j=JSON.parse(readFileSync(f));if(j.scale==+SC&&j.spp==+SP)continue}bake(n,+SC,+SP)}}}}
