// 楼上三层 + 楼顶。世界坐标和 ground.js 相同，直接放在原点即可。
import {T,M,G,B,C,S,Tube,Stick,Ex,Lat,light,raw,flatten,laptop,glow} from './kit.js';
import {friend,POSE,seat as chair,table as desk,notebook,armLamp,floorLamp,cup as mug,bookRow} from './ground.js';

// —— 尺寸（世界坐标）——
export const DIM={y0:1.6,base:1.72,fh:1.24,slab:.1,in0:.56,in1:3.8,out0:.48,out1:3.88,roof:5.56};
const {base,fh,slab,in0:A,in1:Z1,out0:O0,out1:O1,roof:RY}=DIM,W=Z1-A;
export const floorY=i=>base+i*fh+slab; // 第 i 层（0 面试、1 一轮、2 二轮）的地面高度
// 楼层名的位置，和楼顶中心
export const ANCHORS={f1:[3.88,2.32,.52],f2:[3.88,3.56,.52],f3:[3.88,4.80,.52],roof:[3.88,6.04,.52],top:[2.18,RY,2.18],rdc:[2.12,RY+.6,3.8]};

// —— 颜色 ——
const mixh=(a,b,t)=>{const f=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const p=f(a),q=f(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const c={frame:M('#EFE6D5',{r:.6,s:.6}),slab:M('#EBE1CF',{r:.7,s:.6}),wall:M('#E9DDC8',{r:.7}),wood:M('#C99763',{r:.5}),woodL:M('#D9AE7C',{r:.5}),woodD:M('#8A6040',{r:.55}),dark:M('#33444A',{r:.7,s:.3}),white:M('#F7F1E4',{r:.55}),paper:M('#FFFBF0',{r:.7}),teal:M('#5C9290',{r:.65}),tealD:M('#3F7470',{r:.7}),coral:M('#DE8A74',{r:.6}),must:M('#E0AE55',{r:.55}),vio:M('#8A7DAE',{r:.6}),sage:M('#86A35C',{r:.6}),rug:M('#4E8A84',{r:.95,s:.2}),rugC:M('#F0E4CD',{r:.95,s:.2}),steel:M('#B9BFBD',{m:1,r:.35}),soil:M('#5A4636',{r:.9,s:.2}),base:M('#8B9391',{r:.7,s:.4}),green:M('#5C8F87',{r:.85,s:.15}),greenD:M('#4B7A73',{r:.85,s:.15}),grey:M('#B9B2A4',{r:.8}),pot:M('#F1E8D8',{r:.5}),potC:M('#D98A70',{r:.6})};
const LF=['#5F8F63','#4F8060','#79A06B','#8FAF74'].map(h=>M(h,{r:.5,s:.8}));
const WARM='#FFC588';
const box=(g,w,h,d,x,y,z,m,r=.01,o={})=>B(g,[w,h,d],[x,y,z],m,{r,seg:1,...o});
const lampM=(h,e)=>M('#000000',{e,ec:h,p:1,s:0}); // 灯泡：只发光、不反光，免得出亮噪点
const rng=s=>{let q=(s*48271+11)%2147483647||7;return(a=0,b=1)=>{q=(q*16807)%2147483647;return a+(b-a)*(q-1)/2147483646}};
const sheet=(g,pos,m)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));return raw(g,flatten(q,60),[0,0,0],m)};

// —— 小物件 ——
// 尖叶盆栽
function potted(g,x,y,z,s=1,seed=1,pot=c.pot){const k=G(g,x,y,z),r=rng(seed);k.scale.setScalar(s);C(k,.115,.085,.19,[0,0,0],pot,{b:.012,seg:26});C(k,.1,.1,.012,[0,.176,0],c.soil,{b:.002,seg:20});
 const n=13;for(let i=0;i<n;i++){const a=i*2.4+r(-.2,.2),t=i/(n-1),out=.05+.23*(1-t)**.8,h=.34+.3*t+r(-.03,.03),w=.042+.01*r();const pos=[],P=[];const N=9,sx=Math.cos(a),sz=Math.sin(a);
  for(let j=0;j<=N;j++){const u=j/N,rr=.02+out*u*u*.9+out*.25*u,y0=.17+h*u-.1*out*u*u*u*3;const ww=w*Math.pow(Math.sin(Math.PI*Math.min(1,.16+.84*u)),.85)*(u<1?1:0);P.push([[rr*sx-ww*sz,y0+ww*.35,rr*sz+ww*sx],[rr*sx,y0,rr*sz],[rr*sx+ww*sz,y0+ww*.35,rr*sz-ww*sx]])}
  for(let j=0;j<N;j++)for(let q=0;q<2;q++){const [p0,p1,p2,p3]=[P[j][q],P[j][q+1],P[j+1][q],P[j+1][q+1]];pos.push(...p0,...p2,...p1);if(j<N-1)pos.push(...p1,...p2,...p3)}
  sheet(k,pos,LF[i%4])}return k}
// 椅子：dir 是坐的人面朝的方向角
function seat(g,x,z,dir,m,s=.84){const k=G(g,x,0,z,dir);k.scale.setScalar(s);B(k,[.36,.06,.35],[0,.38,0],m,{r:.028});B(k,[.34,.33,.05],[0,.5,-.175],m,{r:.024});box(k,.05,.16,.025,0,.4,-.205,c.dark,.008);C(k,.02,.02,.3,[0,.085,0],c.steel,{b:.004,seg:14});C(k,.17,.18,.022,[0,0,0],c.base,{b:.008,seg:30});C(k,.045,.06,.05,[0,.02,0],c.base,{b:.01,seg:18});return k}
function table(g,x,z,w,d,h,m=c.wood){B(g,[w,.045,d],[x,h-.045,z],m,{r:.014});for(const a of[-1,1])for(const b of[-1,1])box(g,.042,h-.04,.042,x+a*(w/2-.05),0,z+b*(d/2-.05),c.frame,.008)}
const cup=(g,x,y,z,m)=>{C(g,.032,.028,.065,[x,y,z],m,{b:.005,seg:18});C(g,.025,.025,.004,[x,y+.0615,z],c.soil,{b:.001,seg:14})};
const sheetA4=(g,x,y,z,ry)=>{const k=G(g,x,y,z,ry);box(k,.13,.006,.18,0,0,0,c.paper,.001);for(let i=0;i<3;i++)box(k,.08-.02*(i==2),.0015,.007,-.01,.006,-.05+i*.03,c.grey,0)};
// 吊灯：乳白小圆球
function pend(g,x,y,z,lit,pw,top=fh-slab){Stick(g,[x,y+.05,z],[x,top,z],.0095,c.dark,8);C(g,.016,.02,.02,[x,y+.044,z],c.must,{b:.004,seg:14});S(g,.052,[x,y,z],lit>0?lampM('#FFDCA2',.9+1.5*lit):c.white,{d:4});if(lit>0)light(g,[x,y,z],.06,WARM,pw*lit)}
// 一排书
function row(g,x,y,z,n,r,cs){let q=x;for(let i=0;i<n;i++){const w=r(.026,.04),h=r(.13,.18);box(g,w,h,.12,q+w/2,y,z,cs[(i*3+(r()*2|0))%cs.length],.003);q+=w+.003}}

function sofa(g,x,z){const s=G(g,x,0,z);B(s,[.17,.46,1.16],[-.21,.03,0],c.tealD,{r:.05});for(const a of[-1,1])B(s,[.5,.32,.13],[-.03,.03,a*.6],c.tealD,{r:.045});for(const a of[-1,1])B(s,[.42,.14,.54],[.02,.13,a*.272],c.teal,{r:.04});B(s,[.42,.1,1.08],[0,.04,0],c.tealD,{r:.02});B(s,[.09,.24,.26],[-.06,.27,.32],c.must,{r:.045,rz:.3});return s}
function bookcase(g,x,z,r){const k=G(g,x,0,z);box(k,.72,.025,.32,0,0,0,c.wood,.004);box(k,.72,.025,.32,0,.53,0,c.wood,.004);for(const a of[-1,0,1])box(k,.024,.54,.32,a*.348,0,0,c.wood,.004);box(k,.7,.52,.02,0,.02,-.145,c.woodD,.002);for(const a of[-1,1])box(k,.33,.02,.29,a*.174,.27,0,c.wood,.002);const cs=[c.rugC,c.coral,c.teal,c.must,c.vio,c.white];row(k,-.32,.025,.03,7,r,cs);row(k,-.32,.29,.03,5,r,cs);row(k,.03,.29,.03,6,r,cs);box(k,.2,.13,.2,.16,.025,.02,c.white,.01);potted(k,.2,.555,0,.62,4);cup(k,-.12,.555,.05,c.coral)}
function plinth(g,x,z){const k=G(g,x,0,z);B(k,[.4,.34,.4],[0,0,0],c.white,{r:.014});const p=[[-.11,.0,-.11],[.11,0,-.11],[.11,0,.11],[-.11,0,.11],[0,.21,0],[0,.1,0]].map(q=>[q[0],q[1]+.37,q[2]]);for(const[a,b]of[[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4],[5,4],[5,0],[5,2]])Stick(k,p[a],p[b],.007,c.woodD,6);p.forEach((q,i)=>S(k,.028,q,[c.coral,c.must,c.teal,c.must,c.coral,c.vio][i],{d:3}))}
function stand(g,x,z,ry,v){const k=G(g,x,0,z,ry);for(const a of[-1,1]){box(k,.025,.8,.025,a*.29,0,0,c.woodD,.004);box(k,.03,.02,.24,a*.29,0,0,c.woodD,.006)}B(k,[.6,.6,.028],[0,.2,0],c.white,{r:.008});const d=G(k,0,.2,.016);
  if(v==0){box(d,.24,.2,.004,-.14,.35,0,c.coral,.002);box(d,.24,.2,.004,.14,.35,0,c.teal,.002);S(d,.05,[-.14,.45,.003],c.rugC,{sz:.06,d:3});box(d,.1,.1,.004,.14,.4,.003,c.must,.002);for(let i=0;i<4;i++)box(d,[.5,.42,.48,.3][i],.016,.003,-.26+[.25,.21,.24,.15][i],.26-i*.045,0,c.grey,0)}
  else{box(d,.52,.26,.004,0,.29,0,c.must,.002);for(let i=0;i<5;i++)box(d,.05,[.07,.12,.1,.17,.2][i],.004,-.17+i*.085,.32,.003,c.paper,.002);for(let i=0;i<3;i++)box(d,.14,.12,.004,-.18+i*.18,.11,0,[c.teal,c.vio,c.coral][i],.002);box(d,.4,.014,.003,-.06,.06,0,c.grey,0)}}

// —— 三层各自的陈设（y=0 是这层的地面）——
const ROOM=[
(g,on,L)=>{ // 面试：长桌，两把椅子对一把空椅子
 const r=rng(5);
 const rx=1.98,rz=3.06;box(g,2.2,.012,1.24,rx,.001,rz,c.rugC,.004);box(g,2.08,.006,1.12,rx,.012,rz,c.rug,.002);box(g,1.9,.004,.94,rx,.0175,rz,c.rugC,.001);
 for(let i=0;i<21;i++)for(const s of[-1,1])box(g,.05,.006,.014,rx+s*1.12,.001,rz-.58+i*.058,c.rugC,.001);
 {const k=G(g,rx,.021,rz);for(const s of[-1,1]){box(k,1.76,.002,.016,0,0,s*.4,c.coral,0);box(k,.016,.002,.8,s*.872,0,0,c.coral,0)}}
 const f=G(g,0,.02,0),h=.46;table(f,1.94,3.08,.46,1.04,h);
 seat(f,1.33,3.33,Math.PI/2,c.coral,.94);              // 留给来面试的人
 seat(f,2.44,2.84,-Math.PI/2,c.white);seat(f,2.44,3.4,-Math.PI/2,c.white);
 sheetA4(f,2.04,h,3.4,Math.PI/2-.08);sheetA4(f,2.04,h,2.86,Math.PI/2+.1);sheetA4(f,1.84,h,3.22,Math.PI/2+.2);cup(f,2.06,h,3.18,c.teal);cup(f,1.8,h,3.46,c.white);
 // 沙发靠左墙
 sofa(g,.86,2.5);
 // 落地灯，照着空椅子
 {const x=.79,z=3.5;C(g,.105,.115,.022,[x,0,z],c.dark,{b:.008,seg:30});C(g,.011,.011,.74,[x,.02,z],c.dark,{b:.002,seg:12});Lat(g,[[.13,0],[.08,.165],[.076,.165],[.125,0]],[x,.66,z],on?lampM('#FFDFA6',.55+.95*on):c.white,{n:34});if(on)light(g,[x+.04,.72,z-.02],.06,'#FFC682',.38*L*on)}
 if(on)light(g,[1.4,1.0,3.3],.04,'#FFD6A0',.95*L*on); // 空椅子正上方的一束光，灯被楼板挡在画面外
 potted(g,3.4,0,3.0,1.0,9);
 // 右边：白板、书柜、绿植
 {const k=G(g,3.3,0,1.92,Math.PI/2-.12);for(const a of[-1,1]){box(k,.022,.8,.022,a*.41,.02,0,c.steel,.004);box(k,.03,.022,.3,a*.41,.0,0,c.dark,.008)}B(k,[.84,.5,.03],[0,.27,0],c.woodL,{r:.01});box(k,.79,.45,.008,0,.295,.014,c.paper,.002);const d=G(k,0,.295,.019);for(let i=0;i<3;i++)box(d,[.2,.15,.18][i],.012,.002,-.27+[0,-.025,-.01][i],.35-i*.05,0,c.teal,0);const p=[[-.02,.1],[.08,.22],[.17,.16],[.31,.34]];for(let i=0;i<3;i++)Stick(d,[...p[i],0],[...p[i+1],0],.006,c.coral,6);p.forEach(q=>S(d,.013,[...q,.001],c.coral,{d:2}));box(d,.4,.006,.002,.14,.06,0,c.grey,0);box(k,.3,.014,.035,-.1,.262,.03,c.woodL,.004)}
 bookcase(g,3.28,.82,r)
},
(g,on,L)=>{ // 一轮考核：几排小桌和笔记本
 const scr=on?glow('#E9F4EC',.75):M('#6E8F92',{r:.25});
 for(const[i,x]of[1.02,1.94,2.86].entries())for(const[j,z]of[3.3,2.5,1.7,.95].entries()){if(Math.min(Z1-x-.4,Z1-z)>1.45)continue;const h=.45;table(g,x,z,.4,.56,h,c.woodL);const k=laptop(g,[x+.02,h,z],Math.PI/2,scr);k.scale.setScalar(.8);const l=G(k,0,.05,-.105);l.rotation.x=-.28;
  for(let q=0;q<4;q++)box(l,[.14,.2,.1,.17][(q+i+j)%4],.012,.003,[-.06,-.02,-.05,-.03][q],.145-q*.032,.018,[c.teal,c.grey,c.coral,c.grey][(q+j)%4],0);
  seat(g,x+.47,z+[.0,.02,-.02][(i+j)%3],-Math.PI/2+[0,.1,-.08,.05][(i*2+j)%4],c.must,.82);if((i+j)%2==0)sheetA4(g,x+.05,h,z+.19,Math.PI/2+.1);else cup(g,x+.05,h,z-.2,[c.teal,c.coral][j%2])}
 potted(g,.76,0,3.6,.9,7);
},
(g,on,L)=>{ // 二轮考核：大桌、展板、模型
 const h=.47;B(g,[1.5,.055,.74],[2.42,h-.055,3.1],c.wood,{r:.018});for(const a of[-1,1]){box(g,.05,h-.05,.56,2.42+a*.58,0,3.1,c.frame,.012)}
 // 桌上的小楼模型
 const m=G(g,2.78,h,3.2);box(m,.5,.018,.38,0,0,0,c.white,.004);box(m,.14,.15,.14,-.13,.018,-.05,c.coral,.004);box(m,.11,.25,.11,.03,.018,-.06,c.white,.004);box(m,.16,.09,.12,.14,.018,.07,c.must,.004);box(m,.12,.05,.1,-.1,.018,.11,c.teal,.004);for(const[a,b]of[[-.2,.06],[.0,.13],[.2,-.08],[.16,-.14]]){S(m,.026,[a,.055,b],LF[0],{d:3});Stick(m,[a,.015,b],[a,.05,b],.004,c.woodD,6)}
 sheetA4(g,2.28,h,3.3,.2);sheetA4(g,2.1,h,3.12,-.15);box(g,.3,.004,.22,2.02,h,3.34,c.paper,.001,{ry:.08});cup(g,2.42,h,3.36,c.teal);Stick(g,[2.14,h+.008,3.4],[2.28,h+.008,3.44],.006,c.coral,6);
 for(const x of[1.98,2.5,2.95])seat(g,x,2.52,0,c.vio,.84);seat(g,3.44,3.08,-Math.PI/2,c.vio,.84);seat(g,1.42,3.14,Math.PI/2,c.vio,.84);
 // 展板
 stand(g,3.3,2.16,Math.PI/2-.1,0);stand(g,3.3,1.42,Math.PI/2+.06,1);stand(g,.92,3.3,.62,1);
 plinth(g,3.32,.86); // 展台上的结构模型
}];
const WALL=['#DFA07F','#8FB0A6','#A99BC0'],FLR=['#D9AE78','#CDB389','#C6A67E'];
const PEND=[[[3.08,3.5],[3.5,2.28],[3.5,.68]],[[1.47,3.5],[3.08,3.5],[3.5,2.28],[3.5,.68]],[[1.47,3.5],[3.08,3.5],[3.5,2.28],[3.5,.68]]];

// 木地板：错缝长条，浅浅几种木色
function boards(g,x0,x1,z0,z1,y,n,col,seed,gap=.007,th=.02){const r=rng(seed),d=(z1-z0)/n,ms=[0,.06,.12,.04].map((t,i)=>M(mixh(col,i%2?'#F4DDB4':'#8A5E3A',t),{r:.65,s:.45}));for(let i=0;i<n;i++){let x=x0-r(0,.9);while(x<x1){const e=x+r(1.0,1.5),a=Math.max(x,x0),b=Math.min(e,x1);if(b-a>.02)box(g,b-a-gap*.8,th,d-gap,(a+b)/2,y,z0+d*(i+.5),ms[r()*4|0],0);x=e}}}

function storey(g,i,lit,L,night,veil){const yb=base+i*fh,k=G(g,0,yb+slab,0),h=fh-slab,mid=(O0+O1)/2;
 B(g,[O1-O0,slab,O1-O0],[mid,yb,mid],c.slab,{r:.016,seg:2});boards(k,A,Z1-.03,A,Z1-.03,-.012,13,FLR[i],i+3);
 const wm=M(WALL[i],{r:.8,s:.5}),wx=A-.03;
 box(k,W,h,.06,(A+Z1)/2,0,wx,wm,0);
 if(i==0){const z0=2.3,z1=3.0,y0=.36,y1=.94;box(k,.06,h,z0-A,wx,0,(A+z0)/2,wm,0);box(k,.06,h,Z1-z1,wx,0,(Z1+z1)/2,wm,0);box(k,.06,y0,z1-z0,wx,0,(z0+z1)/2,wm,0);box(k,.06,h-y1,z1-z0,wx,y1,(z0+z1)/2,wm,0);for(const y of[y0,y1-.03])box(k,.08,.03,z1-z0,wx,y,(z0+z1)/2,c.frame,.004);for(const t of[0,.5,1])box(k,.075,y1-y0,.026,wx,y0,z0+.013+(z1-z0-.026)*t,c.frame,.004)}
 else box(k,.06,h,W,wx,0,(A+Z1)/2,wm,0);
 box(k,W,.05,.014,(A+Z1)/2,0,A+.007,c.frame,.003);box(k,.014,.05,W,A+.007,0,(A+Z1)/2,c.frame,.003);
 ROOM[i](k,lit,L);
 for(const[x,z]of PEND[i])pend(k,x,.74,z,lit,.3*L,h);if(lit)light(k,[2.3,.96,2.3],.08,WARM,.75*L*lit);
 // 窗框：细立梃，角上粗一点
 const n=4,t=.034,dp=.05;for(let q=0;q<=n;q++){const e=q%n==0,w=e?.07:t,p=A-.035+w/2+(W+.07-w)*q/n;if(q<n)box(k,w,h,e?.07:dp,p,0,Z1,c.frame,.006);if(q<n)box(k,e?.07:dp,h,w,Z1,0,p,c.frame,.006)}box(k,.08,h,.08,Z1,0,Z1,c.frame,.01);
 for(const[y,s]of[[0,.045],[h-.04,.04]]){box(k,W,s,.056,(A+Z1)/2,y,Z1,c.frame,.005);box(k,.056,s,W,Z1,y,(A+Z1)/2,c.frame,.005)}
 // 玻璃：单层片，亮灯时更通透
 // 玻璃上映着一层很淡的天光，越往上越亮，分细条过渡
 const day=1-night,hue=mixh('#CFE7EC','#7F97CC',night),pw=W/n-.02,ph=h-.07,ns=24;for(let j=0;j<ns;j++){const u=(j+.5)/ns,gl=veil&&!lit?M('#BFD6D6',{g:+(1-.24*veil).toFixed(3),e:+(veil*(.62+.3*u*u)).toFixed(3)}):M(hue,{g:lit?.95:.9,e:+((.12+.95*u*u)*(.16+.84*day)*(1-.75*lit)).toFixed(3)}),y=.04+ph*u;for(let q=0;q<n;q++){const p=A+W*(q+.5)/n;raw(k,new T.PlaneGeometry(pw,ph/ns),[p,y,Z1-.004],gl);raw(k,new T.PlaneGeometry(pw,ph/ns),[Z1-.004,y,p],gl,{ry:Math.PI/2})}}
 // 斜斜的淡反光
 const e=(1-night)*(1-lit*.8);if(e>.05){const sm=M('#EAF5F4',{g:.9,e:.5*e});const para=(u0,u1,sh,side)=>{const y0=.045,y1=h-.04,f=(u,y)=>side?[Z1-.012,y,u]:[u,y,Z1-.012],s=side?-1:1;const a=f(u0,y0),b=f(u1,y0),d=f(u1+sh*s,y1),q=f(u0+sh*s,y1);sheet(k,[...a,...b,...d,...a,...d,...q],sm)};para(A+W*.1,A+W*.27,.42,0);para(A+W*.33,A+W*.38,.42,0);para(A+W*.62,A+W*.5,.4,1)}}

// —— 剖开的一层（open=i 时的第 i 层）——：没有天花板，朝镜头两面只留矮栏，陈设按“从上往下看整间屋”重新布置
const HP=Math.PI/2,RH=.24;                       // RH 矮栏高
const wallL=(g,y,z)=>G(g,A,y,z,HP),wallR=(g,x,y)=>G(g,x,y,A); // 贴左墙、右墙的画板：本地 +x 朝画面右边，+z 朝屋里
const slate=(e,l=0)=>M(e,{r:.75,s:.4,e:.1+.4*l,p:1});    // 屏幕内容：灯灭时只有一点点亮
function shadeLamp(g,a,b,m,on,pw,n){armLamp(g,a,b,m,on>0,n,pw,on||1,.2*(on||1))}
function clock(g,x,y){const k=wallR(g,x,y);C(k,.135,.135,.03,[0,0,.015],c.dark,{rx:HP,mid:1,b:.008,seg:48});C(k,.115,.115,.006,[0,0,.031],c.paper,{rx:HP,mid:1,b:.001,seg:48});for(let i=0;i<4;i++){const a=i*HP;box(k,i%2?.02:.007,i%2?.007:.02,.002,Math.sin(a)*.094,Math.cos(a)*.094-(i%2?.0035:.01),.035,c.dark,0)}Stick(k,[0,0,.037],[-.045,.03,.037],.005,c.dark,8);Stick(k,[0,0,.04],[.03,.07,.04],.004,c.dark,8);C(k,.01,.01,.008,[0,0,.04],c.coral,{rx:HP,mid:1,b:.002,seg:14})}
function picture(g,k,w,h,draw,fr=c.woodL){B(k,[w,h,.03],[0,0,.015],fr,{r:.008});box(k,w-.045,h-.045,.006,0,.0225,.031,c.paper,.001);draw(G(k,0,.0225,.035))}
function backpack(g,x,z,ry,m,tilt=.12){const k=G(g,x,0,z,ry),q=G(k,0,0,0);q.rotation.x=-tilt;B(q,[.2,.25,.12],[0,.004,0],m,{r:.05,seg:4});B(q,[.15,.11,.05],[0,.03,.07],m,{r:.024,seg:3});box(q,.1,.008,.006,0,.115,.096,c.woodL,.002);for(const a of[-1,1])Tube(q,[[a*.055,.24,-.05],[a*.062,.2,-.095],[a*.062,.08,-.09],[a*.06,.03,-.055]],.012,c.dark,{n:18,seg:8});Tube(q,[[-.03,.248,-.01],[0,.285,-.01],[.03,.248,-.01]],.008,c.dark,{n:12,seg:8});return k}
const pencil=(g,x,y,z,ry,m)=>{const k=G(g,x,y+.006,z,ry);Stick(k,[-.065,0,0],[.055,0,0],.006,m,8);const t=raw(k,new T.ConeGeometry(.006,.02,8),[.065,0,0],c.woodL);t.rotation.z=-HP};
const OPEN=[
(g,on,L,n)=>{ // 面试：珊瑚色空椅子留给来面试的人，对面两把白椅子
 const r=rng(5),u=on>0;
 // 地毯
 const rx=2.42,rz=2.3,rw=2.02,rd=1.86;box(g,rw,.012,rd,rx,.001,rz,c.rugC,.004);box(g,rw-.12,.006,rd-.12,rx,.012,rz,c.rug,.002);box(g,rw-.2,.004,rd-.2,rx,.0165,rz,c.rugC,.001);
 for(const s of[-1,1])for(let i=0;i<34;i++)box(g,.055,.006,.016,rx+s*(rw/2+.022),.0085,rz-rd/2+.035+i*(rd-.07)/33,c.rugC,.001);
 {const k=G(g,rx,.0205,rz),w=rw-.42,d=rd-.42;for(const s of[-1,1]){box(k,w,.002,.02,0,0,s*d/2,c.coral,0);box(k,.02,.002,d+.02,s*w/2,0,0,c.coral,0)}}
 const f=G(g,0,.021,0),h=.47;desk(f,1.74,2.0,1.36,.6,h,c.wood);
 chair(f,2.4,3.02,Math.PI-.2,c.coral).scale.setScalar(.98);
 chair(f,2.06,1.62,.1,c.white).scale.setScalar(.94);chair(f,2.78,1.62,-.12,c.white).scale.setScalar(.94);
 sheetA4(f,2.06,h,2.17,HP*2+.1);sheetA4(f,2.72,h,2.18,Math.PI-.14);sheetA4(f,2.44,h,2.44,.06);mug(f,2.3,h,2.14,c.teal);mug(f,2.95,h,2.14,c.coral);pencil(f,2.6,h,2.42,-1.2,c.coral);
 {const k=G(f,1.9,h,2.42,.2);box(k,.2,.012,.15,0,0,0,c.tealD,.003);box(k,.19,.012,.14,.004,.012,.002,c.paper,.002);box(k,.2,.01,.15,0,.024,0,c.must,.003)}
 {const k=G(f,2.42,h,2.24);C(k,.035,.028,.07,[0,0,0],c.white,{b:.006,seg:22});for(let i=0;i<6;i++){const a=i*1.05;S(k,.02,[Math.cos(a)*.03,.1+.018*(i%3),Math.sin(a)*.03],LF[i%4],{d:3,sy:1.5})}}
 // 沙发、窗、边几、落地灯
 sofa(g,.88,2.42);B(g,[.09,.24,.26],[.85,.27,2.12],c.coral,{r:.045,rz:.32,ry:-.12});
 {const k=G(g,.86,0,1.5);C(k,.17,.16,.025,[0,.3,0],c.woodL,{b:.01,seg:44});C(k,.016,.016,.3,[0,.01,0],c.dark,{b:.003,seg:14});C(k,.11,.12,.018,[0,0,0],c.dark,{b:.006,seg:32});box(k,.13,.014,.17,-.03,.325,.03,c.vio,.003,{ry:.3});box(k,.125,.012,.16,-.026,.339,.028,c.rugC,.003,{ry:.12});mug(k,.09,.325,-.06,c.must)}
 floorLamp(g,.86,3.34,1.0,u,n,.62*L/1.7,{q:on||1,bq:.2*(on||1)});
 potted(g,.92,0,.92,1.28,9);
 // 左墙：一幅画；右墙：白板、挂钟
 {const k=wallL(g,.5,1.42);picture(g,k,.36,.46,d=>{box(d,.3,.17,.003,0,.02,0,c.teal,0);box(d,.3,.1,.003,0,.02,.003,c.sage,0);C(d,.05,.05,.004,[.04,.3,0],c.must,{rx:HP,mid:1,b:.001,seg:32})})}
 {const k=wallR(g,1.98,.42);B(k,[1.02,.62,.03],[0,0,.016],c.woodL,{r:.01});box(k,.96,.56,.008,0,.03,.031,c.paper,.002);const d=G(k,0,.03,.0365);[.26,.2,.23,.14].forEach((w,i)=>box(d,w,.015,.002,-.4+w/2,.47-i*.06,0,i?c.grey:c.teal,0));box(d,.42,.008,.002,.2,.1,0,c.grey,0);box(d,.008,.36,.002,-.01,.1,0,c.grey,0);const p=[[.04,.15],[.14,.27],[.23,.21],[.37,.4]];for(let i=0;i<3;i++)Stick(d,[...p[i],.002],[...p[i+1],.002],.008,c.coral,8);p.forEach(q=>S(d,.017,[...q,.002],c.coral,{d:3}));[c.must,c.sage,c.vio].forEach((m,i)=>box(d,.085,.085,.004,-.36+i*.105,.1,.001,m,.001,{rz:[.05,-.04,.03][i]}));box(k,.5,.016,.05,0,-.004,.05,c.woodL,.004);[c.coral,c.teal].forEach((m,i)=>Stick(k,[-.12+i*.13,.02,.055],[-.04+i*.13,.02,.055],.008,m,10))}
 clock(g,2.84,.86);
 bookcase(g,3.38,.76,r);
 // 衣帽架挨着右边
 {const k=G(g,3.53,0,1.62);C(k,.13,.14,.02,[0,0,0],c.woodD,{b:.007,seg:36});C(k,.014,.016,.94,[0,.02,0],c.woodD,{b:.004,seg:14});S(k,.024,[0,.965,0],c.woodD,{d:4});for(let i=0;i<4;i++){const a=i*HP+.5;Tube(k,[[0,.86,0],[Math.cos(a)*.07,.85,Math.sin(a)*.07],[Math.cos(a)*.1,.9,Math.sin(a)*.1]],.009,c.woodD,{n:14,seg:8})}
  const a=2*HP+.5,q=G(k,Math.cos(a)*.085,.5,Math.sin(a)*.085,-a+HP);Lat(q,[[0,0],[.1,0],[.095,.12],[.055,.31],[.02,.37],[0,.37]],[0,0,0],c.must,{n:30,ang:70}).scale.set(1,1,.42);const b=.5-HP,w=G(k,Math.cos(b+HP)*.09,.62,Math.sin(b+HP)*.09,.6);B(w,[.17,.15,.05],[0,0,0],c.tealD,{r:.02,seg:3});Tube(w,[[-.05,.14,0],[-.03,.24,0],[.03,.24,0],[.05,.14,0]],.007,c.tealD,{n:16,seg:8})}
 if(u){light(g,[2.35,1.42,2.45],.3,'#FFC682',1.5*L*on);light(g,[1.2,1.2,1.3],.25,'#FFC682',.38*L*on)}
},
(g,on,L,n)=>{ // 一轮考核：四排小桌和笔记本，前面一块大屏写着题目
 const u=on>0,X=[1.16,2.1,3.04],Z=[1.3,1.99,2.68,3.37],h=.46,mk=(a,l=on)=>slate(a,l);
 const scr=mk('#23424A'),ink=['#8FE0BE','#E8EEE6','#FFC45C','#EA9A86'].map(a=>mk(a));
 const code=(p,s)=>{const q=rng(s);for(let i=0;i<6;i++){const l=1.2+[0,1.4,1.4,2.8,1.4,0][i],a=q(3,6),b=q(2.5,5);const bar=(x,w,m)=>raw(p,new T.PlaneGeometry(w,.85),[x+w/2,-(1.9+i*1.65),.35],m);bar(l,a,ink[(i+s)%4]);if(i%2==0)bar(l+a+.8,b,ink[1])}};
 X.forEach((x,i)=>Z.forEach((z,j)=>{const s=i*4+j;desk(g,x-.2,z-.275,.4,.55,h,c.woodL);const nb=notebook(g,x+.01,h,z+[.02,-.03,.03][s%3],HP+[0,.04,-.05,.03][s%4],scr,p=>code(p,s+2));nb.scale.setScalar(.86);
  // 有的椅子推进去，有的刚拉开
  const out=[0,.03,.05,0,.07,.02,0,.03,0,.05,.02,0][s],k=chair(g,x+.4+out,z+[0,.02,-.03][s%3],-HP+[.05,-.08,.24,-.04,-.22,.06,.1,-.05,.03,.16,-.1,0][s],c.must);k.scale.setScalar(.82);
  // 桌上的东西
  const L0=z+.215,R0=z-.215;
  [()=>mug(g,x+.07,h,R0,c.teal),()=>{const q=G(g,x+.1,h,L0+.005,.1);box(q,.12,.004,.085,0,0,0,c.paper,.001);for(let e=0;e<3;e++)box(q,.07-.02*(e==2),.0015,.006,-.012,.004,-.024+e*.02,c.grey,0)},()=>{box(g,.13,.016,.085,x+.06,h,R0,c.coral,.003,{ry:.1});pencil(g,x+.07,h+.016,R0,.4,c.must)},()=>mug(g,x+.06,h,R0,c.coral),()=>{box(g,.11,.012,.08,x+.08,h,L0,c.vio,.003,{ry:-.1});box(g,.1,.01,.074,x+.08,h+.012,L0,c.paper,.002,{ry:-.06})},()=>{const q=G(g,x-.06,h,R0+.01);C(q,.03,.024,.065,[0,0,0],c.white,{b:.005,seg:20});[c.coral,c.must,c.teal].forEach((m,e)=>Stick(q,[0,.03,0],[Math.cos(e*2.1)*.026,.13,Math.sin(e*2.1)*.026],.006,m,8))}][[0,1,5,4,2,3,0,1,4,5,3,2][s]]()}));
 // 椅子边的背包
 backpack(g,1.58,3.62,.5,c.tealD);backpack(g,2.56,3.6,.35,c.coral);
 // 左墙的大屏：题目和几行要求
 {const k=wallL(g,.36,2.24);B(k,[1.78,.66,.04],[0,0,.02],c.dark,{r:.014});const p=G(k,0,.0,.0415);const b=(x,y,w,hh,m,z=.001)=>raw(p,new T.PlaneGeometry(w,hh),[x+w/2,y-hh/2,z],m);b(-.86,.63,1.72,.6,mk('#FFF9EC'));b(-.86,.63,1.72,.085,mk('#3F7470'),.002);
  [mk('#DE8A74'),mk('#F2B65A'),mk('#8FC3A6')].forEach((m,i)=>raw(p,new T.CircleGeometry(.016,20),[-.81+i*.05,.588,.003],m));
  b(-.78,.49,.5,.045,mk('#33595A'),.002);[.62,.7,.56,.66].forEach((w,i)=>{raw(p,new T.CircleGeometry(.014,18),[-.765,.39-i*.07,.002],mk(['#DE8A74','#E0AE55','#5C9290','#8A7DAE'][i]));b(-.73,.402-i*.07,w,.024,mk('#C3CBC2'),.002)});
  b(.16,.49,.62,.4,mk('#E4ECE0'),.002);[[.21,.45,.24,.13,'#E9A48F'],[.49,.45,.24,.13,'#8FBDB2'],[.21,.29,.24,.15,'#EFCB7F'],[.49,.29,.24,.15,'#B5AACF']].forEach(([x,y,w,q,m])=>b(x,y,w,q,mk(m),.003))}
 // 右墙：时钟、作品贴纸、挂包、矮柜
 clock(g,2.62,.82);
 {const k=wallR(g,1.72,.54);B(k,[.94,.52,.026],[0,0,.014],c.woodL,{r:.008});box(k,.89,.47,.006,0,.025,.027,M('#D9B98A',{r:.95,s:.1}),.001);[[-.33,.27,c.paper,.05],[-.12,.28,c.coral,-.04],[.1,.26,c.paper,.03],[.32,.28,c.must,-.05],[-.32,.06,c.teal,-.03],[-.11,.05,c.paper,.04],[.11,.06,c.vio,-.05],[.33,.05,c.paper,.03]].forEach(([x,y,m,a],i)=>{const q=G(k,x,y,.032+.001*(i%2));q.rotation.z=a;box(q,.15,.17,.003,0,0,0,m,0);const w=m===c.paper?c.grey:c.paper;for(let e=0;e<3;e++)box(q,[.1,.08,.06][e],.009,.002,-.012*e,.115-e*.032,.002,w,0);S(q,.009,[0,.158,.006],c.coral,{d:3})})}
 {const k=wallR(g,3.27,.76);box(k,.78,.06,.022,0,0,.012,c.wood,.006);[[-.27,c.vio],[0,null],[.26,c.sage]].forEach(([x,m])=>{Tube(k,[[x,.03,.02],[x,.012,.06],[x,.035,.075]],.008,c.steel,{n:12,seg:8});if(!m)return;Tube(k,[[x-.05,-.16,.05],[x-.02,-.02,.062],[x,.018,.062],[x+.02,-.02,.062],[x+.05,-.16,.05]],.007,c.dark,{n:24,seg:8});B(k,[.2,.22,.075],[x,-.36,.045],m,{r:.032,seg:4});B(k,[.15,.09,.03],[x,-.34,.088],m,{r:.014,seg:3})})}
 {const k=G(g,1.72,0,.74);box(k,.9,.34,.28,0,.03,0,c.woodL,.01);box(k,.94,.026,.31,0,.37,0,c.wood,.006);box(k,.84,.03,.22,0,0,0,c.dark,0);for(let i=0;i<3;i++){box(k,.27,.29,.012,-.29+i*.29,.055,.143,c.white,.004);box(k,.06,.01,.012,-.29+i*.29,.3,.153,c.must,.003)}const y=.396;[.17,.155,.18].forEach((w,i)=>box(k,.22-i*.012,.028,w,-.28,y+i*.028,0,[c.teal,c.must,c.coral][i],.004,{ry:[.05,-.08,.1][i]}));{const x=-.05;C(k,.055,.06,.02,[x,y,0],c.dark,{b:.006,seg:28});C(k,.009,.009,.1,[x,y+.015,0],c.dark,{b:.002,seg:12});Lat(k,[[.095,0],[.088,.035],[.055,.075],[0,.09],[0,.08],[.05,.066],[.082,.03],[.09,0]],[x,y+.1,0],u?lampM('#FFDFA6',1.3*on*(1-.4*n)):c.white,{n:36});if(u)light(k,[x,y+.09,.02],.05,'#FFC682',.16*L*on)}C(k,.06,.06,.17,[.13,y,.0],M('#CFE3E2',{r:.25}),{b:.012,seg:30});C(k,.04,.04,.02,[.13,y+.17,0],c.teal,{b:.006,seg:24});for(let i=0;i<3;i++)C(k,.026,.021,.05,[.235+(i%2)*.045,y,-.05+i*.052],c.white,{b:.004,seg:18});potted(k,.37,y,0,.5,4)}
 potted(g,.86,0,.84,1.2,7);
 shadeLamp(g,[2.3,1.03,A],[2.3,.84,.98],'#5C9290',on,.5*L/1.7,n);
 if(u){light(g,[2.3,1.45,2.5],.3,WARM,1.35*L*on);light(g,[1.35,1.4,1.5],.25,WARM,.5*L*on);light(g,[3.0,1.4,3.1],.25,WARM,.45*L*on)}
},
(g,on,L,n)=>{ // 二轮考核：大桌和小楼模型、紫椅子、展板、结构模型
 const u=on>0,h=.49,R=rng(31);
 C(g,1.16,1.16,.012,[2.36,.001,2.36],M('#CFC4DE',{r:.95,s:.2}),{b:.004,seg:96});for(const q of[1.08,.98])raw(g,new T.RingGeometry(q-.012,q,96),[2.36,.0145,2.36],M('#EFE8F2',{r:.95,s:.2}),{rx:-HP});
 const f=G(g,0,.012,0);desk(f,1.5,1.94,1.78,.88,h,c.wood);
 // 桌上的小楼：就是这栋楼的模型
 {const k=G(f,2.62,h,2.34,-.05);B(k,[.66,.03,.6],[0,0,0],c.woodD,{r:.008});B(k,[.62,.012,.56],[0,.03,0],M('#8DB08A',{r:.9,s:.2}),{r:.004});const y=.042,w=M('#F8F1E2',{r:.7}),gl=M('#8FB9BC',{r:.3});
  B(k,[.4,.1,.38],[-.02,y,-.01],w,{r:.006});[c.must,c.teal].forEach((m,i)=>box(k,.13,.07,.008,-.1+i*.17,y+.014,.181,m,.002));[c.sage,c.vio].forEach((m,i)=>box(k,.008,.07,.12,.181,y+.014,.08-i*.17,m,.002));box(k,.43,.014,.41,-.02,y+.1,-.01,c.white,.003);
  for(let i=0;i<3;i++){const q=y+.114+i*.092;box(k,.27,.08,.26,-.04,q,-.03,gl,.002);box(k,.3,.013,.29,-.04,q+.08,-.03,c.white,.003);for(let e=0;e<4;e++){box(k,.012,.08,.012,-.169+e*.086,q,.1,c.white,0);box(k,.012,.08,.012,.09,q,-.154+e*.0845,c.white,0)}}
  const t=y+.114+3*.092;box(k,.11,.07,.1,-.09,t,-.08,w,.002);box(k,.14,.014,.13,-.09,t+.07,-.08,c.green,.003);box(k,.13,.045,.016,-.03,t,.1,c.must,.004);
  for(const[a,b,s]of[[.25,.2,1],[.26,-.2,.85],[-.26,.21,.9],[.14,.235,.7],[-.27,-.02,.75]]){Stick(k,[a,y,b],[a,y+.05*s,b],.006,c.woodD,8);S(k,.042*s,[a,y+.08*s,b],LF[(a*40|0)&3],{d:4})}}
 // 图纸、尺子、笔记本、积木
 {const k=G(f,1.86,h,2.42,.1);box(k,.52,.004,.38,0,0,0,M('#4F7F9A',{r:.8,s:.3}),.001);const w=M('#DCE9EC',{r:.8}),b=(x,z,a,d)=>box(k,a,.002,d,x,.004,z,w,0);for(const s of[-1,1]){b(0,s*.16,.46,.006);b(s*.23,0,.006,.32)}b(-.1,-.09,.2,.006);b(-.1,.09,.2,.006);b(-.2,0,.006,.18);b(0,0,.006,.18);b(-.1,0,.2,.004);b(-.07,.045,.004,.09);b(.12,-.08,.13,.005);b(.12,-.04,.1,.005);b(.12,.0,.13,.005)}
 box(f,.34,.008,.035,1.9,h,2.7,c.must,.002,{ry:.1});pencil(f,2.16,h,2.66,.5,c.coral);mug(f,1.62,h,2.12,c.coral);mug(f,3.1,h,2.68,c.teal);
 [[2.08,2.08,c.coral,.09],[2.2,2.12,c.must,.075],[2.13,2.09,c.teal,.07]].forEach(([x,z,m,s],i)=>B(f,[s*(i==2?1.6:1),s,s],[x,h+(i==2?.09:0),z],m,{r:.006,ry:[.2,-.15,.1][i]}));
 {const k=G(f,1.84,h,2.08,.3);box(k,.17,.02,.13,0,0,0,c.sage,.004);box(k,.16,.016,.125,.004,.02,0,c.paper,.003)}
 for(const[x,z,a]of[[1.92,1.6,.08],[2.72,1.6,-.1],[1.9,3.2,Math.PI+.14],[2.78,3.24,Math.PI-.2],[3.46,2.4,-HP+.05]])chair(g,x,z,a,c.vio).scale.setScalar(.94);
 floorLamp(g,3.47,1.66,1.06,u,n,.6*L/1.7,{q:on||1,bq:.2*(on||1),pole:M('#D9A95C',{r:.35,m:1})});
 // 左墙：三张方案图；左前方立着一块展板
 [[2.62,c.coral],[2.02,c.teal],[1.42,c.must]].forEach(([z,m],i)=>{const k=wallL(g,.34,z);picture(g,k,.5,.62,d=>{box(d,.4,.24,.003,0,.29,0,m,0);if(i==0){C(d,.075,.075,.004,[-.06,.41,.002],c.rugC,{rx:HP,mid:1,b:.001,seg:36});box(d,.12,.12,.003,.09,.31,.002,c.must,0)}if(i==1)for(let e=0;e<4;e++)box(d,.05,[.07,.13,.1,.18][e],.003,-.13+e*.085,.31,.002,c.rugC,0);if(i==2){const s=new T.Shape();s.moveTo(-.16,.31);s.lineTo(-.04,.48);s.lineTo(.04,.38);s.lineTo(.09,.44);s.lineTo(.17,.31);raw(d,new T.ShapeGeometry(s),[0,0,.004],c.rugC)}[.34,.4,.26].forEach((w,e)=>box(d,w,.016,.002,-.2+w/2,.23-e*.045,0,c.grey,0));[c.teal,c.coral,c.vio].forEach((q,e)=>box(d,.07,.06,.002,-.165+e*.09,.03,0,q,0))},c.white)});
 // 右墙：楼的立面图、材料样板
 {const k=wallR(g,1.95,.34);B(k,[1.0,.64,.026],[0,0,.014],M('#46607C',{r:.85,s:.3}),{r:.008});const w=M('#D5E3EA',{r:.8}),d=G(k,-.1,.06,.029),b=(x,y,a,q)=>box(d,a,q,.002,x,y,0,w,0);b(0,0,.7,.007);for(const s of[-1,1]){b(s*.25,0,.006,.15);b(s*.15,.15,.006,.3)}b(0,.15,.506,.006);b(0,.25,.3,.005);b(0,.35,.3,.005);b(0,.45,.306,.006);for(let i=0;i<3;i++)b(-.075+i*.075,.15,.004,.3);b(-.08,0,.005,.15);b(.09,0,.005,.15);b(-.07,.52,.09,.006);b(-.11,.45,.005,.07);b(-.03,.45,.005,.07);for(let i=0;i<4;i++)b(.44,.42-i*.055,[.14,.1,.12,.08][i],.009);b(.42,.0,.006,.15);[0,.15].forEach(y=>b(.42,y,.04,.005))}
 {const k=wallR(g,2.86,.42);[[0,0,c.wood],[.17,0,c.teal],[0,.17,c.coral],[.17,.17,c.rugC],[0,.34,c.must],[.17,.34,c.vio]].forEach(([x,y,m])=>B(k,[.145,.145,.022],[x,y,.013],m,{r:.006}))}
 plinth(g,3.4,.88);
 // 卷好的图纸
 {const k=G(g,2.9,0,.8);C(k,.11,.1,.26,[0,0,0],c.woodL,{b:.012,seg:36,open:0});[[0,.03,.5,c.paper],[.05,-.03,.44,c.must],[-.05,-.03,.47,M('#7FA3B4',{r:.8})],[-.01,.0,.56,c.rugC]].forEach(([x,z,q,m],i)=>{Stick(k,[x*.6,.05,z*.6],[x*1.5,q,z*1.5],.026,m,18)})}
 potted(g,.92,0,.92,1.24,13,c.potC);
 stand(g,.98,3.28,.95,0);
 if(u){light(g,[2.4,1.45,2.5],.3,WARM,1.25*L*on);light(g,[1.3,1.35,1.3],.25,WARM,.42*L*on);light(g,[3.1,1.35,1.4],.25,WARM,.38*L*on)}
}];

function openStorey(g,i,lit,night){const yb=base+i*fh,k=G(g,0,yb+slab,0),h=fh-slab,mid=(O0+O1)/2,wm=M(WALL[i],{r:.85,s:.4}),wx=A-.03;
 B(g,[O1-O0,slab,O1-O0],[mid,yb,mid],c.slab,{r:.016,seg:2});boards(k,A,Z1-.03,A,Z1-.03,-.012,13,FLR[i],i+3);
 // 两面里墙留全高，墙头压一道奶油色
 box(k,W,h,.06,(A+Z1)/2,0,wx,wm,0);
 if(i==0){const z0=2.08,z1=2.78,y0=.5,y1=.98;box(k,.06,h,z0-A,wx,0,(A+z0)/2,wm,0);box(k,.06,h,Z1-z1,wx,0,(Z1+z1)/2,wm,0);box(k,.06,y0,z1-z0,wx,0,(z0+z1)/2,wm,0);box(k,.06,h-y1,z1-z0,wx,y1,(z0+z1)/2,wm,0);for(const y of[y0,y1-.03])box(k,.08,.03,z1-z0,wx,y,(z0+z1)/2,c.frame,.004);for(const t of[0,.5,1])box(k,.075,y1-y0,.026,wx,y0,z0+.013+(z1-z0-.026)*t,c.frame,.004);box(k,.09,.024,z1-z0+.1,A+.03,y0-.02,(z0+z1)/2,c.frame,.008);raw(k,new T.PlaneGeometry(z1-z0,y1-y0),[wx-.01,(y0+y1)/2,(z0+z1)/2],M('#E6F2EE',{g:.9}),{ry:HP})}
 else box(k,.06,h,W+.06,wx,0,(A+Z1)/2-.03,wm,0);
 const x0=O0-.02,x1=O1-.01,t=.11;B(k,[x1-x0,.055,t],[(x0+x1)/2,h,x0+t/2],c.frame,{r:.012,seg:2});B(k,[t,.055,x1-x0-t+.004],[x0+t/2,h,(x0+t+x1)/2],c.frame,{r:.012,seg:2});
 B(k,[.09,h+.004,.1],[Z1+.02,0,x0+.052],c.frame,{r:.01});B(k,[.1,h+.004,.09],[x0+.052,0,Z1+.02],c.frame,{r:.01});
 box(k,W,.06,.016,(A+Z1)/2,0,A+.008,c.frame,.003);box(k,.016,.06,W,A+.008,0,(A+Z1)/2,c.frame,.003);
 // 矮栏：窗台、细立杆（和楼下窗框对齐）、圆角扶手
 const n=4;for(let q=1;q<=n;q++){const e=q==n,w=e?.07:.03,p=A-.035+w/2+(W+.07-w)*q/n;if(e){B(k,[w,RH+.01,w],[Z1,0,Z1],c.frame,{r:.01});continue}for(const v of[0,1])box(k,w,RH,w,v?Z1:p,0,v?p:Z1,c.frame,.005)}
 for(const v of[0,1]){const a=(A+.06+Z1)/2,l=Z1-A-.06;box(k,v?.06:l,.05,v?l:.06,v?Z1:a,0,v?a:Z1,c.frame,.006);B(k,[v?.06:l,.034,v?l:.06],[v?Z1:a,RH-.017,v?a:Z1],c.frame,{r:.012,seg:2})}
 if(lit)light(k,[4.1,1.25,4.1],.3,WARM,.7*lit); // 前面补一点暖光，椅背和栏杆才不发灰
 OPEN[i](k,lit,1.7,night);return k}

// 端正的 RDC：直角起笔、粗细一致
function glyphs(){const w=.235,o=[];
 {const s=new T.Shape();s.moveTo(0,0);s.lineTo(w,0);s.lineTo(w,.375);s.lineTo(.345,.375);s.lineTo(.5,0);s.lineTo(.765,0);s.lineTo(.575,.425);s.bezierCurveTo(.68,.48,.735,.57,.735,.69);s.bezierCurveTo(.735,.885,.605,1,.4,1);s.lineTo(0,1);s.closePath();const q=new T.Path();q.moveTo(w,.565);q.lineTo(w,.81);q.lineTo(.375,.81);q.bezierCurveTo(.46,.81,.5,.765,.5,.688);q.bezierCurveTo(.5,.61,.46,.565,.375,.565);q.closePath();s.holes.push(q);o.push([s,.765])}
 {const s=new T.Shape();s.moveTo(0,0);s.lineTo(.355,0);s.bezierCurveTo(.64,0,.79,.19,.79,.5);s.bezierCurveTo(.79,.81,.64,1,.355,1);s.lineTo(0,1);s.closePath();const q=new T.Path();q.moveTo(w,.195);q.lineTo(w,.805);q.lineTo(.34,.805);q.bezierCurveTo(.49,.805,.548,.69,.548,.5);q.bezierCurveTo(.548,.31,.49,.195,.34,.195);q.closePath();s.holes.push(q);o.push([s,.79])}
 {const s=new T.Shape(),cx=.43,a=.66,b=.76;const pt=(rx,ry,t)=>[cx+Math.cos(t)*rx,.5+Math.sin(t)*ry];const n=40;for(let i=0;i<=n;i++){const p=pt(.43,.515,a+(2*Math.PI-2*a)*i/n);i?s.lineTo(...p):s.moveTo(...p)}for(let i=n;i>=0;i--)s.lineTo(...pt(.195,.315,b+(2*Math.PI-2*b)*i/n));s.closePath();o.push([s,.79])}return o}
function sign(g,x,y,z,h,lit,night){const L=glyphs(),gap=.15,tot=L.reduce((a,q)=>a+q[1],0)+gap*2,k=G(g,x-tot*h/2,y,z),side=M(lit?'#E09A3C':'#CB8130',{r:.5,...(lit?{e:.16*lit,p:1}:{})}),face=lit?M(lit<1?'#FFBA4E':'#FFC760',{e:lit<1?1.55*lit:1.05+.5*night*lit,p:1,r:.8,s:.2}):M('#FFC04A',{r:.45});let u=0;
 for(const[s,a]of L){const f=new T.ExtrudeGeometry(s,{depth:.17/h,bevelEnabled:false,curveSegments:16});raw(k,flatten(f),[u*h,0,-.085],side,{sc:[h,h,h]});const q=new T.ExtrudeGeometry(s,{depth:.012/h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelOffset:-.014,bevelSegments:2,curveSegments:16});raw(k,flatten(q),[u*h,0,.085],face,{sc:[h,h,h]});u+=a+gap}return tot*h}

function roof(g,st){const lit=st.roof??0,night=st.night??0,k=G(g,0,RY,0),mid=(O0+O1)/2,w=O1-O0;
 B(g,[w,.12,w],[mid,RY-.12,mid],c.slab,{r:.016,seg:2});boards(k,.6,3.76,.6,3.76,0,15,'#C9A273',21,.008,.022);
 // 女儿墙和压顶
 for(const[a,b,t,y,m]of[[0,.12,.15,.15,c.slab],[-.02,.165,.045,.19,c.frame]]){const s=new T.Shape(),q=(sh,a,b)=>{sh.moveTo(a,a);sh.lineTo(b,a);sh.lineTo(b,b);sh.lineTo(a,b);sh.closePath()},p=new T.Path();q(s,O0+a,O1-a);q(p,O0+b,O1-b);s.holes.push(p);Ex(k,s,t,[0,y,0],m,{rx:Math.PI/2,b:.006})}
 const py=.19;
 // 楼梯间
 {const x0=.86,x1=1.94,z0=.86,z1=1.8,h=.94,cx=(x0+x1)/2,cz=(z0+z1)/2;box(k,x1-x0,h,z1-z0,cx,0,cz,c.wall,.012);box(k,x1-x0+.03,.05,z1-z0+.03,cx,.02,cz,c.slab,.006);B(k,[x1-x0+.18,.06,z1-z0+.18],[cx,h,cz],c.green,{r:.014,seg:2});B(k,[x1-x0+.06,.03,z1-z0+.06],[cx,h+.055,cz],c.greenD,{r:.01});
  const dx=1.26,pane=lit?lampM('#FFDC98',.6+.6*lit):M('#8FB0A6',{r:.2});box(k,.42,.79,.03,dx,.02,z1+.005,c.frame,.006);box(k,.36,.75,.03,dx,.02,z1+.014,c.woodD,.006);box(k,.24,.28,.01,dx,.42,z1+.026,pane,.003);S(k,.016,[dx+.135,.36,z1+.04],c.must,{d:3});box(k,.44,.025,.24,dx,.022,z1+.13,c.slab,.006);
  const wz=1.33;box(k,.03,.34,.56,x1+.008,.38,wz,c.frame,.006);box(k,.02,.28,.5,x1+.018,.41,wz,pane,.002);box(k,.026,.28,.022,x1+.02,.41,wz,c.frame,.003);box(k,.07,.022,.6,x1+.03,.365,wz,c.frame,.005);
  box(k,.05,.03,.06,dx,.875,z1+.03,c.dark,.006);Lat(k,[[.02,.05],[.055,0],[.05,0],[.015,.045]],[dx,.83,z1+.07],c.dark,{n:20});S(k,.026,[dx,.832,z1+.07],lit?lampM('#FFDCA0',4):c.pot,{d:3});if(lit){light(k,[dx,.79,z1+.1],.04,'#FFC27A',.26*lit*(1.5-.5*night));light(k,[x1+.2,.54,wz],.1,'#FFC27A',.1*lit)}}
 // 花槽
 {const x=3.32,z0=.96,z1=2.12,cz=(z0+z1)/2;for(let i=0;i<3;i++)box(k,.4,.068,z1-z0,x,.022+i*.071,cz,c.wood,.006);box(k,.34,.01,z1-z0-.06,x,.228,cz,c.soil,0);for(let i=0;i<5;i++)S(k,[.135,.15,.128,.152,.138][i],[x+[-.02,.02,-.01,.015,-.015][i],.315,z0+.15+i*.215],M(['#6A9466','#86A86C','#568360','#93AE72','#6F9A68'][i],{r:.85,s:.4}),{d:8,sy:.94})}
 // 小圆桌和两只凳子
 // 有人的时候桌凳挪到楼梯间旁边，把前面让出来
 const tb=G(k,...(st.party?[.12,0,-1.14]:[0,0,0]));C(tb,.14,.15,.02,[2.4,.022,2.36],c.base,{b:.006});C(tb,.022,.022,.3,[2.4,.03,2.36],c.dark,{b:.004,seg:14});C(tb,.27,.27,.035,[2.4,.32,2.36],c.white,{b:.01,seg:44});cup(tb,2.48,.355,2.3,c.coral);cup(tb,2.32,.355,2.44,c.teal);
 for(const[x,z,m]of st.party?[]:[[2.0,2.62,c.coral],[2.82,2.3,c.must]])C(k,.11,.1,.23,[x,.022,z],m,{b:.02,seg:32});
 potted(k,.86,.022,2.3,1.25,11);potted(k,.84,.022,2.84,1.0,12,c.potC);
 // 大字
 sign(k,2.1,py,O1-.085,.76,st.sign??lit,night);if(lit){for(const x of[1.4,2.1,2.8]){light(k,[x,.5,4.12],.12,'#FFB85C',.13*lit*(.5+.5*night));light(k,[x,.42,3.5],.1,'#FFB85C',.05*lit)}}
 if(st.party){
  // 一圈小暖灯
  // 后面两边挂在立杆上，前面两边挂在女儿墙外侧，不挡人也不挡字
  const p0=O0+.07,p1=O1-.07,ph=1.2,wm=c.dark,bm=lampM('#FFD79A',4.5);for(const[x,z]of[[p0,p1],[p1,p0],[p0,p0]]){C(k,.015,.017,ph-py,[x,py,z],c.frame,{b:.004,seg:12});S(k,.024,[x,ph,z],c.frame,{d:3})}
  const str=(a,b,y,sag,m,r,every)=>{const at=t=>[a[0]+(b[0]-a[0])*t,y-sag*4*t*(1-t),a[1]+(b[1]-a[1])*t],pts=[];for(let j=0;j<=16;j++)pts.push(at(j/16));Tube(k,pts,.0045,wm,{n:32,seg:5});for(let j=0;j<m;j++){const q=at((j+.5)/m);C(k,.008,.008,.02,[q[0],q[1]-.022,q[2]],wm,{b:.002,seg:8});S(k,r,[q[0],q[1]-.02-r*.8,q[2]],bm,{d:3});if(j%every==1)light(k,[q[0],q[1]-.05,q[2]],.03,'#FFC27A',.075)}};
  str([p0,p1],[p0,p0],ph-.01,.2,9,.024,3);str([p0,p0],[p1,p0],ph-.01,.2,9,.024,3);
  const f0=O0+.02,f1=O1+.045;for(let q=0;q<3;q++){const u=t=>f0+(O1+.02-f0)*t/3;str([u(q),f1],[u(q+1),f1],.13,.1,5,.02,3);str([f1,u(q+1)],[f1,u(q)],.13,.1,5,.02,3)}
  light(k,[3.0,2.0,3.3],.25,'#FFCB92',.7);light(k,[4.7,2.3,5.0],.35,'#FFD3A2',4.6);light(k,[4.5,1.35,4.5],.3,'#FFDDB8',1.5); // 串灯合起来的暖光；低一点的那盏照脸
  // 穿橙衣的丸子头是主角（和 UI 房里接报名表的是同一个人），站最前正中；其余四个半围着，朝她
  // partyPose 0/1：同样的人和位置，两拍交替——一拍有人跳起、有人落地，手一高一低
  const q=st.partyPose?1:0,at=(x,z,turn,s,b,lean,o)=>friend(k,[x,.022,z],Math.PI/4+turn,{tilt:.34,smile:1.35,lift:(q==b?.13:0)*s,lean:lean*(q==b?1:-.6),...o}).scale.setScalar(s),{cheer,clap,down,hip,cheer2,clap2,down2,hip2}=POSE,A=(a,b)=>q?b:a;
  at(3.3,3.3,0,.85,0,.0,{arms:[A(cheer,cheer2),A(cheer,cheer2)]});
  at(2.36,3.2,.34,.74,1,.05,{style:'bob',shirt:'#8A7DAE',pants:'#3F4A55',hair:'#2F2A2E',arms:[A(clap2,cheer),A(clap2,cheer)]});
  at(1.86,2.32,.2,.77,0,-.05,{style:'curl',shirt:'#5C9290',pants:'#3F4A55',hair:'#5A3B2C',arms:[A(down,down2),A(cheer,cheer2)],skin:'#DDA982'});
  at(2.6,2.12,-.1,.77,1,.05,{style:'part',shirt:'#EFE3CC',pants:'#6B5A4C',hair:'#33292A',arms:[A(cheer2,cheer),A(hip2,hip)]});
  at(3.5,2.52,-.4,.74,1,-.04,{style:'tail',shirt:'#E0AE55',pants:'#4A4F5E',hair:'#6B4530',arms:[A(clap,cheer2),A(clap,cheer2)]});
 }return k}

/** 楼上三层和楼顶。state={lit:[0–1,0–1,0–1],roof:0–1,party:bool,partyPose:0|1（欢呼的两拍）,night:0–1,open:0|1|2|3} */
// open=i：只建第 1 到第 i 层，第 i 层剖开（没有天花板，朝镜头两面是矮栏）；各部分的组带 userData.part='s1'|'s2'|'s3'|'roof'
export function tower(g,state={}){const st={lit:[0,0,0],roof:0,party:false,night:0,open:0,partyPose:0,...state},k=G(g);const L=1.7-.7*st.night; // 天越亮，灯要越强才看得出来
 B(k,[W+.1,DIM.base-DIM.y0+.01,W+.1],[2.18,DIM.y0,2.18],c.slab,{r:.01});const part=n=>{const q=G(k);q.userData.part=n;return q},top=st.open||3;
 for(let i=0;i<top;i++){const q=part('s'+(i+1));if(st.open&&i==top-1)openStorey(q,i,st.lit[i]||0,st.night);else storey(q,i,st.lit[i]||0,L,st.night,st.veil||0)}
 if(!st.open)roof(part('roof'),st);return k}
