// 一楼五间房 + 底座 + 周边绿化。世界坐标 Y 朝上，底座占 X、Z 的 -.24 到 6.24
// 用法：ground(g,{room:'ui',lit:false,night:0,friend:'ui'})；friend 是接报名表的小人站在哪间；friend(g,[x,y,z],ry)
import {T,M,G,B,C,S,Cap,Tube,Stick,Ex,Tor,Lat,light,rr,rnd,reseed,raw,flatten} from './kit.js';
const PI=Math.PI,HW=1.6;                       // 墙高
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');

// 五个门牌
export const ANCHORS={fe:[.84,-.08,6.24],be:[3.2,-.08,6.24],ui:[6.24,-.08,6.24],an:[6.24,-.08,3.2],ai:[6.24,-.08,.84]};
// 五间房里接报名表的小人（世界坐标，房间地面 y=0）：站位都避开本房的标志物，也不会被隔断挡住脸和手
export const FRIEND={
 fe:{p:[.95,0,5.66],ry:.98,o:{style:'part',shirt:'#5C9290',pants:'#4A4F5E',hair:'#33292A',skin:'#F0C6A2'}},
 be:{p:[2.34,0,4.97],ry:.42,h:.77,s:.5,o:{arms:Array(2).fill([[.24,.24,.17],[.205,.36,.36]]),style:'curl',shirt:'#E0AE55',pants:'#3F4A55',hair:'#4A3026',skin:'#C98E68'}},
 ui:{p:[5.5,0,5.02],ry:1.22,h:.77,s:.62,o:{tilt:.2,look:.1}},
 an:{p:[5.66,0,2.52],ry:.6,o:{style:'bob',shirt:'#F1E3C8',trim:'#DB8069',pants:'#7A5A48',hair:'#2F2A2E',skin:'#F0C6A2'}},
 ai:{p:[5.66,0,.92],ry:.72,o:{style:'tail',shirt:'#E39A86',pants:'#3F4A55',hair:'#6B4530',skin:'#DDA982'}}};
for(const k in FRIEND)if(k!='ui')Object.assign(FRIEND[k].o,{tilt:.24,smile:1.35});
// 报名表最终停住的地方：两手捏着纸的左右边。HAND[房]=[中心, [rx,ry,rz], s]，纸宽 .72s、高 s，正面朝 +Z 再转；网页照这个位置画纸
export const HAND=Object.fromEntries(Object.entries(FRIEND).map(([k,{p,ry,h=.71,s=.58}])=>{const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(-.32,ry,-.05,'YXZ')),'XYZ');
 return[k,[[p[0]+Math.sin(ry)*.39,h,p[2]+Math.cos(ry)*.39],[e.x,e.y,e.z],s]]}));

const K={cream:M('#ECE0CB',{r:.8,s:.5}),creamL:M('#F1E7D6',{r:.75,s:.5}),creamD:M('#DDCFB6',{r:.8,s:.5}),green:M('#235549',{r:.9,s:.12}),
 wood:M('#C9965F',{r:.5}),woodL:M('#DDB27E',{r:.5}),woodD:M('#9A6B42',{r:.55}),leg:M('#EFE6D5',{r:.5}),white:M('#FBF7EE',{r:.6}),
 steel:M('#6B7A7B',{r:.4,m:1}),iron:M('#445154',{r:.8,s:.4}),base:M('#8B9391',{r:.7,s:.4}),dark:M('#34454C',{r:.85,s:.4}),darkL:M('#4B626A',{r:.85,s:.4}),ink:M('#2A3C43',{r:.85,s:.3}),brass:M('#D9A95C',{r:.35,m:1}),
 coral:M('#DB8069',{r:.65}),amber:M('#DFA84B',{r:.65}),teal:M('#4F8C87',{r:.65}),tealD:M('#3A716C',{r:.65}),tealL:M('#86B8AE',{r:.55}),moss:M('#86A35C',{r:.65}),lilac:M('#A297C8',{r:.6}),plum:M('#544A6E',{r:.8,s:.4}),
 grey:M('#B9B3A4',{r:.8}),soil:M('#5A4636',{r:.95}),glass:M('#EAF6F2',{g:.87}),sheen:M('#FFFFFF',{g:.84}),pane:M('#E6F2EE',{g:.9})};

// —— 小工具 ——
// 贴在面上的画板：1 格 = .02，左上角为原点。pY 朝 +Z，pX 朝 +X，pZ 朝上（参数是世界坐标）
const panel=(k,p,rx,ry)=>{const g=G(k,...p);g.rotation.set(rx,ry,0);g.scale.setScalar(.02);return g};
const pY=(k,x,y,z)=>panel(k,[x,y,z],0,0),pX=(k,x,y,z)=>panel(k,[x,y,z],0,PI/2),pZ=(k,x,y,z)=>panel(k,[x,y,z],-PI/2,0);
const rf=(p,x,y,w,h,m,r=.3,l=1)=>raw(p,new T.ShapeGeometry(rr(w,h,Math.max(.01,Math.min(r,w/2.01,h/2.01))),5),[x+w/2,-(y+h),l*.2],m);
const of=(p,x,y,r,m,l=1)=>raw(p,new T.CircleGeometry(r,28),[x,-y,l*.2],m);
const ln=(p,pts,w,m,l=1)=>{for(let i=0;i<pts.length;i++){of(p,pts[i][0],pts[i][1],w/2,m,l);if(!i)continue;const[a,b]=pts[i-1],[c,d]=pts[i],q=Math.hypot(c-a,d-b);raw(p,new T.PlaneGeometry(q,w),[(a+c)/2,-(b+d)/2,l*.2],m,{rz:Math.atan2(-(d-b),c-a)})}};
const bl=(p,x,y,w,h,d,m,r=.5,z=0)=>B(p,[w,h,d],[x+w/2,-(y+h),z+d/2],m,{r}); // 有厚度的板
const smooth=(pts,n=8)=>new T.CatmullRomCurve3(pts.map(([a,b])=>new T.Vector3(a,b,0))).getPoints(pts.length*n).map(v=>[v.x,v.y]);

// —— 植物 ——
const V=(...a)=>new T.Vector3(...a);
// 一片弯曲、中间有折痕的长叶
function blade(g,base,az,lean,len,wid,m){const n=9,o=V(Math.cos(az),0,Math.sin(az)),s=V(-o.z,0,o.x);let p=V(...base),a=lean*.25;const c=[];
 for(let i=0;i<=n;i++){const t=i/n,d=V(0,Math.cos(a),0).addScaledVector(o,Math.sin(a)),up=V(0,Math.sin(a),0).addScaledVector(o,-Math.cos(a));const w=wid*Math.pow(Math.sin(PI*Math.min(1,.12+.88*Math.pow(t,.8))),.85)*(i==n?0:1);c.push([p.clone().addScaledVector(s,-w).addScaledVector(up,w*.28),p.clone(),p.clone().addScaledVector(s,w).addScaledVector(up,w*.28)]);p.addScaledVector(d,len/n);a+=lean*1.1/n*(1+t)}
 const pos=[];const tr=(x,y,z)=>pos.push(...x.toArray(),...y.toArray(),...z.toArray());for(let i=0;i<n;i++)for(let j=0;j<2;j++){const A=c[i][j],Bb=c[i+1][j],D=c[i][j+1],E=c[i+1][j+1];tr(A,D,Bb);if(i<n-1)tr(D,E,Bb)}
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));raw(g,flatten(q,30),[0,0,0],m)}
const LG=['#4E8259','#5F9364','#77A56C','#3F7352','#6A9B66'].map(c=>M(c,{r:.45,s:.8}));
export function potted(g,[x,y,z],s=1,pot=K.creamL){const k=G(g,x,y,z,rnd(0,6));k.scale.setScalar(s);
 Lat(k,[[0,0],[.075,0],[.085,.008],[.112,.17],[.122,.176],[.122,.205],[.112,.21],[.103,.205],[.1,.175],[0,.175]],[0,0,0],pot,{n:36});C(k,.1,.1,.02,[0,.168,0],K.soil,{b:.004});
 for(let i=0;i<5;i++)blade(k,[Math.cos(i*1.257)*.018,.175,Math.sin(i*1.257)*.018],i*1.257+rnd(-.2,.2),.28+.1*(i%2),.5+.07*(i%3),.052,LG[i%3]);
 for(let i=0;i<6;i++)blade(k,[Math.cos(i*1.047+.5)*.04,.172,Math.sin(i*1.047+.5)*.04],i*1.047+.5+rnd(-.15,.15),.72+.14*(i%2),.36+.05*(i%2),.046,LG[(i+3)%5]);return k}
// 树冠：几个光滑的圆球，两档相近的灰绿，和屋顶花槽里的绿球同一做法
const TR={a:['#6F9170','#7F9F7B'],b:['#789873','#89A67F'],c:['#668969','#769874']};
const crown=(g,cl,pal)=>cl.forEach(([x,y,z,r],i)=>S(g,r,[x,y,z],M(TR[pal][i%2],{r:.88,s:.35}),{d:9,sy:.95}));
const LEAF=[[0,0,.7,.15],[-.13,-.04,.55,.125],[.13,-.02,.57,.12],[.02,.12,.5,.125],[.05,-.12,.49,.115]];
function tree(g,x,z,s,pal){const k=G(g,x,0,z),y0=-.56;Lat(k,[[.0,y0],[.075*s,y0],[.05*s,y0+.12],[.036*s,.3*s],[.03*s,1.1*s],[0,1.1*s]],[0,0,0],K.woodD,{n:14,ang:60});crown(k,LEAF.map(([a,b,h,r])=>[a*2*s,h*2*s,b*2*s,r*2*s]),pal)}
export function shrub(g,x,z,s,pal,y=-.56){const k=G(g,x,y,z);crown(k,[[0,.22*s,0,.25*s],[.21*s,.15*s,.08*s,.18*s],[-.2*s,.15*s,.06*s,.18*s]],pal)}

// —— 家具 ——
// 圆角长桌：桌面 + 圆腿 + 横撑
export function table(k,x0,z0,w,d,h,m=K.wood){B(k,[w,.05,d],[x0+w/2,h-.05,z0+d/2],m,{r:.022,seg:3});B(k,[w-.16,.05,d-.14],[x0+w/2,h-.098,z0+d/2],K.leg,{r:.008,seg:1});for(const a of[0,1])for(const b of[0,1])C(k,.027,.02,h-.05,[x0+(a?w-.07:.07),0,z0+(b?d-.065:.065)],K.leg,{b:.006,seg:16});return h}
// 转椅：dir 是人脸朝的方向（ry=0 朝 +Z）
export function seat(k,x,z,ry,m){const g=G(k,x,0,z,ry);C(g,.15,.165,.022,[0,0,0],K.base,{b:.01,seg:36});C(g,.02,.02,.3,[0,.02,0],K.steel,{b:.003,seg:14});C(g,.05,.035,.03,[0,.285,0],K.iron,{b:.006,seg:18});
 B(g,[.36,.07,.35],[0,.31,0],m,{r:.034,seg:4});const s=new T.Shape(),R=.36,a=.52;s.absarc(0,0,R,PI/2-a,PI/2+a,false);s.absarc(0,0,R-.05,PI/2+a,PI/2-a,true);
 Ex(g,s,.29,[0,.43,R-.2],m,{rx:-PI/2,b:.02,cs:16});Tube(g,[[0,.322,-.08],[0,.322,-.18],[0,.36,-.211],[0,.46,-.211],[0,.57,-.209]],.014,K.steel,{n:16});return g}
// 圆墩
function pouf(k,x,z,r,h,m,top){C(k,r,r*.97,h,[x,.004,z],m,{b:Math.min(.035,r*.25),seg:44});Tor(k,r*.995,.007,[x,h-.05,z],top||m,{rx:PI/2,n:44,a:6});C(k,r*.86,r*.9,.012,[x,h-.004,z],top||m,{b:.006,seg:40})}
export function cup(k,x,y,z,m){Lat(k,[[0,.004],[.028,0],[.034,.008],[.038,.08],[.034,.08],[.031,.06],[0,.06]],[x,y,z],m,{n:22});C(k,.031,.031,.003,[x,y+.058,z],M('#5B3D2A'),{b:.001,seg:18});Tor(k,.02,.006,[x-.045,y+.042,z],m,{n:16,a:6})}
const BK=['#E8DCC3','#D9836C','#6E9A93','#DDAA55','#8478A8','#F1E8D8','#37605A'].map(c=>M(c,{r:.75}));
// 书：沿 -Z 排、书脊朝 +X（放进转 90° 的组里）
export function bookRow(k,x,y,n,h,wmax){let q=x;for(let i=0;i<n;i++){const w=rnd(.026,.044),a=h*rnd(.74,.98);if(q+w>x+wmax)break;B(k,[w,a,.17],[q+w/2,y,.0],BK[Math.floor(rnd()*7)],{r:.006,seg:1});q+=w+.003}
 if(q+.09<x+wmax)B(k,[.032,h*.8,.17],[q+.052,y+.004,0],BK[1],{r:.006,seg:1,rz:.17})}
// 笔记本：ry=0 屏幕朝 +Z；draw 收到一个 18×12 格的画板
export function notebook(k,x,y,z,ry,scr,draw){const g=G(k,x,y,z,ry);B(g,[.4,.016,.27],[0,0,0],M('#C6D0CD',{r:.4}),{r:.007,seg:2});const p=pZ(g,-.17,.0165,-.09);rf(p,0,0,17,6,M('#8E9C9B'),.4);for(let i=0;i<3;i++)rf(p,.5,.5+i*1.8,16,1.3,M('#DCE3E0'),.2,2);rf(p,5.5,7.2,6,3.2,M('#AEBAB8'),.4);
 const s=G(g,0,.012,-.13);s.rotation.x=-.2;B(s,[.4,.27,.014],[0,0,0],M('#C6D0CD',{r:.5}),{r:.007,seg:2});const q=pY(s,-.18,.258,.0075);rf(q,0,0,18,12.2,scr,.4);draw(q);return g}

// —— 灯：罩子亮的时候透光（p:1 不挡灯的光线）——
const bulbOn=(e,n)=>M('#FFE0A8',{e:e*.5*(1-.45*n),p:1});
const LAMP={w:'#FFC987',f:'#FFBE78'};
function glowAt(k,p,on,n,pw){if(!on)return;light(k,p,.09,LAMP.w,pw*(1-.3*n));}
// 墙上伸出来的吊灯：a 是墙上的点，b 是灯的位置（底口高度）
export function armLamp(k,a,b,m,on,n,pw=1.7,q=1,bq=q){const d=V(b[0]-a[0],0,b[2]-a[2]),l=d.length();d.normalize();const at=(t,y)=>[a[0]+d.x*t,y,a[2]+d.z*t],yt=b[1]+.27;
 const pl=C(k,.05,.05,.024,a,K.brass,{b:.006,seg:24,mid:1,rx:d.z?PI/2:0,rz:d.x?PI/2:0});
 Tube(k,[at(.0,a[1]),at(l*.35,a[1]+.03),at(l*.8,yt+.06),at(l*.97,yt+.05),at(l,yt-.03)],.011,K.brass,{n:30});Stick(k,at(l,yt-.03),at(l,b[1]+.15),.005,K.iron);
 Lat(k,[[.02,.16],[.034,.155],[.05,.125],[.128,.02],[.134,0],[.127,0],[.118,.02],[.045,.112],[.0,.125]],b,on?M(mix('#FFE3B0',m,.35),{e:.95*(1-.4*n)*q,p:1}):M(m,{r:.5}),{n:40});
 S(k,.045,[b[0],b[1]+.035,b[2]],on?bulbOn(7*bq,n):M('#F4EBDA'),{d:4});glowAt(k,[b[0],b[1]-.02,b[2]],on,n,pw*q)}
// 落地灯：布罩
export function floorLamp(k,x,z,h,on,n,pw=1.9,o={}){C(k,.125,.13,.022,[x,0,z],K.iron,{b:.009,seg:36});C(k,.011,.011,h-.02,[x,.02,z],o.pole||K.iron,{b:.002,seg:12});const z1=o.q??1,m=on?M('#FFDFA6',{e:1.55*(1-.42*n)*z1,p:1}):M('#F2E5CB',{r:.85});
 if(o.globe){S(k,.13,[x,h-.02,z],on?M('#FFE3B4',{e:1.7*(1-.42*n),p:1}):M('#F6EDDC',{r:.35}),{d:5});C(k,.04,.03,.04,[x,h-.17,z],K.brass,{b:.008,seg:20})}
 else{Lat(k,[[.165,0],[.105,.25],[.099,.25],[.158,0]],[x,h-.22,z],m,{n:44});Tor(k,.162,.005,[x,h-.22,z],on?m:K.creamD,{rx:PI/2,n:44,a:6});Tor(k,.102,.005,[x,h+.03,z],on?m:K.creamD,{rx:PI/2,n:40,a:6});S(k,.04,[x,h-.09,z],on?bulbOn(6*(o.bq??z1),n):M('#F4EBDA'),{d:4});Stick(k,[x-.1,h+.02,z],[x+.1,h+.02,z],.004,K.iron)}
 glowAt(k,[x,h-.08,z],on,n,pw*z1)}

// —— 地面 ——
function planks(k,c,dir=0){const cs=[c,mix(c,'#8A5E36',.1),mix(c,'#FFF0D2',.12),mix(c,'#A87B4E',.08)].map(q=>M(q,{r:.5,s:.8}));B(k,[2,.02,2],[1,-.04,1],M(mix(c,'#4A311C',.62)),{r:0});const n=8,w=2/n;for(let i=0;i<n;i++){let q=0;const cut=[[.62,1.5],[1.1],[.36,1.34],[.86,1.72],[.5,1.2],[1.52],[.26,1.02],[.74,1.6]][i].concat(2);cut.forEach((e,j)=>{const l=e-q,a=(q+e)/2,b=(i+.5)*w;B(k,dir?[w-.009,.04,l-.009]:[l-.009,.04,w-.009],dir?[b,-.04,a]:[a,-.04,b],cs[(i*3+j*2+(i>>1))%4],{r:.0065,seg:1});q=e})}}
function tiles(k,c,n=5){const cs=[c,mix(c,'#FFFFFF',.07),mix(c,'#3A3A50',.05)].map(q=>M(q,{r:.42}));B(k,[2,.02,2],[1,-.045,1],M(mix(c,'#FFFFFF',.42)),{r:0});const w=2/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++)B(k,[w-.014,.04,w-.014],[(i+.5)*w,-.04,(j+.5)*w],cs[(i*2+j*3+(i*j)%2)%3],{r:.0065,seg:1})}

// —— 玻璃隔断 ——（沿 +X 或 +Z 一段，长 2，高 1.12）
function partition(g,x,z,alongX){const k=G(g,x,0,z,alongX?0:-PI/2),h=1.12,L=2,m=K.creamL;B(k,[L,.085,.05],[L/2,0,0],m,{r:.01});B(k,[L,.045,.056],[L/2,h,0],m,{r:.014});for(const q of[.02,L-.022])B(k,[.044,h-.06,.05],[q,.07,0],m,{r:.01});B(k,[.02,h-.08,.03],[L/2,.08,0],m,{r:.006,seg:1});
 raw(k,new T.PlaneGeometry(L-.08,h-.085),[L/2,.085+(h-.085)/2,0],K.glass);
 for(const[a,w]of[[.42,.16],[.66,.05],[1.36,.12]]){const q=new T.Shape();q.moveTo(a,.09);q.lineTo(a+w,.09);q.lineTo(a+w+.34,h-.01);q.lineTo(a+.34,h-.01);raw(k,new T.ShapeGeometry(q),[0,0,.004],K.sheen)}}

// —— 墙 ——（面朝 +Z 或 +X，长度方向 a0–a1；hole=[a,b,y0,y1]）
function wall(g,axis,a0,a1,color,hole){const put=(u0,u1,y0,y1,d0,d1,m)=>{if(u1-u0<.001||y1-y0<.001)return;const u=(u0+u1)/2,d=(d0+d1)/2;axis=='x'?B(g,[u1-u0,y1-y0,d1-d0],[u,y0,d],m,{r:0}):B(g,[d1-d0,y1-y0,u1-u0],[d,y0,u],m,{r:0})};
 const lay=(d0,d1,m,b0=a0,b1=a1)=>{if(!hole)return put(b0,b1,0,HW,d0,d1,m);const[p,q,y0,y1]=hole;put(b0,p,0,HW,d0,d1,m);put(q,b1,0,HW,d0,d1,m);put(p,q,0,y0,d0,d1,m);put(p,q,y1,HW,d0,d1,m)};return{lay,put}}

// —— 五间房（局部坐标 0–2）——
const F={
fe(k,on,n){const se=.3+.18*n,sc=c=>M(c,{e:se,p:1,r:.45});
 // 书架
 const w=K.wood;B(k,[.3,.03,.6],[.21,0,.42],w,{r:.008});B(k,[.31,.034,.62],[.21,.85,.42],w,{r:.012});for(const z of[.135,.705])B(k,[.3,.85,.03],[.21,.01,z],w,{r:.008,seg:1});B(k,[.02,.84,.56],[.075,.02,.42],K.woodD,{r:0});
 for(let i=0;i<3;i++){const y=.03+i*.275;if(i)B(k,[.27,.022,.55],[.215,y-.022,.42],w,{r:.006,seg:1});const b=G(k,.235,y,.68,PI/2);bookRow(b,.0,0,[7,9,14][i],.225,[.3,.36,.51][i]);if(i==0){B(k,[.16,.12,.15],[.24,y,.26],K.creamD,{r:.014});B(k,[.004,.03,.05],[.322,y+.06,.26],K.woodD,{r:0})}if(i==1)S(k,.055,[.25,y+.055,.24],K.teal,{d:4})}
 potted(k,[.21,.884,.42],.82);
 // 墙上的页面草图
 const a=pY(k,1.08,1.5,0);bl(a,0,0,17,13,.9,K.woodL,.3);rf(a,1,1,15,11,K.white,.1,5);rf(a,2.2,2.4,12.6,2.2,K.coral,.2,6);rf(a,2.2,5.8,5.8,4.4,K.tealL,.2,6);rf(a,9,5.8,5.8,4.4,M('#E9D3A4'),.2,6);
 // 桌子、抽屉
 const y=table(k,.52,.12,1.4,.68,.6);B(k,[.34,.47,.52],[.78,.03,.45],K.creamL,{r:.018});for(let i=0;i<3;i++){B(k,[.3,.135,.014],[.78,.052+i*.15,.713],K.cream,{r:.006,seg:1});B(k,[.09,.012,.016],[.78,.12+i*.15,.727],K.brass,{r:.005,seg:1})}
 // 大屏幕：一张网页
 C(k,.13,.14,.016,[1.36,y,.36],K.steel,{b:.006,seg:32,});B(k,[.05,.18,.025],[1.36,y+.01,.33],K.steel,{r:.008});B(k,[.98,.62,.04],[1.36,y+.12,.36],K.dark,{r:.016,seg:3});const p=pY(k,.89,y+.72,.3805);const T0=sc('#33595A');
 rf(p,0,0,47,29,sc('#FFFBF1'),.6);rf(p,0,0,47,4.4,T0,.5,2);[['#DE8A74',2.6],['#F2B65A',5],['#8FC3A6',7.4]].forEach(([c,x])=>of(p,x,2.2,.75,sc(c),3));rf(p,13,1.2,22,2,sc('#5F8482'),1,3);
 rf(p,3.4,8,20,3,T0,.5,2);rf(p,3.4,12.6,17,1.5,sc('#BBC5BF'),.5,2);rf(p,3.4,15.6,14,1.5,sc('#BBC5BF'),.5,2);rf(p,3.4,19.4,9.4,4,sc('#F0A63C'),1.6,2);rf(p,14.4,19.4,7,4,sc('#E4E7DC'),1.6,2);rf(p,27.5,7.4,16.500,16.6,sc('#F4CDBB'),1,2);of(p,35.7,15.6,5.2,sc('#DE8A74'),3);rf(p,3.4,26.2,40.6,1.2,sc('#E6E4D8'),.5,2);
 // 键盘、鼠标、杯子
 B(k,[.42,.016,.14],[1.3,y,.64],K.creamL,{r:.007});const kb=pZ(k,1.105,y+.0163,.58);for(let i=0;i<4;i++)rf(kb,0,.3+i*1.4,19.5,1.05,M('#D8CFBE'),.2);B(k,[.05,.022,.085],[1.62,y,.65],K.creamL,{r:.0105,seg:3});cup(k,1.78,y,.5,K.coral);B(k,[.17,.014,.22],[.72,y,.5],K.coral,{r:.004,seg:1,ry:.12});B(k,[.16,.014,.21],[.725,y+.014,.5],K.white,{r:.004,seg:1,ry:-.05});
 seat(k,1.26,1.16,PI+.28,K.teal);potted(k,[.27,0,1.68],1.22);armLamp(k,[.7,1.42,0],[.68,1.18,.42],'#4F8C87',on,n,.62)},
be(k,on,n){const sc=c=>M(c,{e:.3+.18*n,p:1,r:.45}),led=[M('#7BE8B4',{e:2.2-1.1*n,p:1}),M('#FFC45C',{e:2-1*n,p:1}),K.darkL];
 for(const[x,sd]of[[.12,1],[.7,3]]){B(k,[.54,1.36,.58],[x+.27,.03,.4],K.dark,{r:.018,seg:3});for(const a of[.06,.48])for(const b of[.16,.64])C(k,.025,.025,.035,[x+a,0,b],K.iron,{b:.004,seg:12});
  B(k,[.5,.016,.5],[x+.27,1.388,.4],K.darkL,{r:.006});for(const q of[-.1,.1])C(k,.075,.075,.008,[x+.27+q,1.404,.4],K.ink,{b:.002,seg:28});
  const p=pY(k,x,1.4,.69);rf(p,1.7,2.4,23.6,64,K.ink,.6);for(const q of[1.2,24.8])bl(p,q,2,1,65,.9,K.darkL,.3);
  for(let i=0;i<9;i++){const y=3.6+i*6.95;bl(p,2.9,y,21.2,5.7,.8,i%4==sd?M('#5F8288',{r:.45}):K.darkL,.35);for(let q=0;q<3;q++)rf(p,13.4,y+1.4+q*1.2,8.6,.55,K.ink,.2,4.6);for(let q=0;q<3;q++)of(p,5.2+q*2.3,y+2.85,.72,led[[0,1,0,2,0,2,0,1][(i*3+q*2+sd)%8]],4.8)}
  if(sd==3){const s=pX(k,x+.54,1.4,.69);for(let i=0;i<7;i++)rf(s,8,9+i*2.6,12,1,K.ink,.5);for(let i=0;i<7;i++)rf(s,8,42+i*2.6,12,1,K.ink,.5)}}
 // 地上的线
 Tube(k,[[1.0,.02,.68],[1.06,.014,.9],[1.3,.014,.88],[1.5,.014,.78],[1.6,.014,.62]],.011,K.amber,{n:36});Tube(k,[[.42,.02,.68],[.4,.014,.98],[.54,.014,1.12],[.65,.016,1.19],[.67,.08,1.228],[.67,.46,1.236]],.011,K.coral,{n:36});
 // 存数据的圆柱
 for(let i=0;i<3;i++){const y=i*.255;Lat(k,[[0,y],[.2,y],[.218,y+.018],[.218,y+.2],[.2,y+.222],[0,y+.222]],[1.62,0,.46],i==1?K.tealL:M('#6BA39A',{r:.5}),{n:56,ang:50});C(k,.188,.188,.036,[1.62,y+.22,.46],K.tealD,{b:.002,seg:48});for(let q=0;q<3;q++){const a=.95+q*.17;S(k,.011,[1.62+Math.cos(a)*.219,y+.11,.46+Math.sin(a)*.219],q?(q+i)%2?led[0]:led[1]:led[0],{d:3})}}C(k,.15,.15,.01,[1.62,.73,.46],M('#A9D0C5',{r:.5}),{b:.004,seg:44});
 // 小桌、终端
 const y=table(k,.6,1.2,.86,.52,.5);notebook(k,.98,y,1.46,0,sc('#22363B'),p=>{const g=sc('#8FE0BE');[[1.6,6,g],[1.6,9,g],[3.4,7,sc('#C9D8D2')],[3.4,5,sc('#FFC45C')],[1.6,3,g]].forEach(([x,w,m],i)=>rf(p,x,1.6+i*2.05,w,.95,m,.4,2));rf(p,13,1.6,3,.95,sc('#FFC45C'),.4,2)});cup(k,1.34,y,1.58,K.creamL);
 pouf(k,.32,1.5,.145,.35,K.amber,M('#EBBE6C',{r:.7}));armLamp(k,[1.62,1.43,0],[1.62,1.2,.44],'#DFA84B',on,n,.7)},
an(k,on,n){const sc=c=>M(c,{e:.3+.18*n,p:1,r:.45}),ic=['#DE8A74','#E0AE55','#86A35C','#5C9290','#8579AE','#EBC98B','#4F7F86','#D9836C','#A9BF7C'];
 // 墙上的手机：应用图标
 const a=pX(k,0,1.47,1.68);bl(a,0,0,20,35,1.5,K.dark,3);rf(a,1.2,1.2,17.6,32.6,sc('#F9F3E4'),2,8);rf(a,7.500,2.300,5,.9,K.dark,.45,9);for(let i=0;i<9;i++)bl(a,2.9+(i%3)*5,6+Math.floor(i/3)*5.7,4.2,4.2,.5,M(ic[i],{r:.55}),1.1,1.4);rf(a,4,28,12,3.6,sc('#33595A'),1.7,9);
 const b=pX(k,0,1.43,1.1);bl(b,0,0,14,24.500,1.3,K.dark,2.2);rf(b,1,1,12,22.5,sc('#D6E4C8'),1.4,7);rf(b,2.6,4,8.8,8,sc('#86A35C'),.9,8);rf(b,2.6,14,8.8,1.3,sc('#6D8250'),.5,8);rf(b,2.6,16.6,6,1.3,sc('#9FB386'),.5,8);rf(b,2.6,19.4,5,2.4,sc('#33595A'),1.1,8);
 // 长桌、抽屉、笔记本
 const y=table(k,.1,.12,.64,1.52,.6,K.woodL);B(k,[.46,.47,.34],[.42,.03,.36],K.creamL,{r:.018});for(let i=0;i<3;i++){B(k,[.014,.135,.3],[.653,.052+i*.15,.36],K.cream,{r:.006,seg:1});B(k,[.016,.012,.09],[.667,.12+i*.15,.36],K.brass,{r:.005,seg:1})}
 notebook(k,.4,y,.46,PI/2,sc('#FFFBF1'),p=>{rf(p,1.4,1.4,5.6,9.4,sc('#33595A'),.9,2);rf(p,2,2.200,4.400,7.6,sc('#CFE0C2'),.4,3);rf(p,2.6,3,3.2,2.800,sc('#86A35C'),.4,4);[6,7.2,5,6.4].forEach((w,i)=>rf(p,9,2+i*2.2,w,.95,sc(['#A9B5A8','#DE8A74','#A9B5A8','#5C9290'][i]),.4,2))});
 // 三台测试手机，斜立在木托上
 [[1.46,.2,.38,'#E0AE55'],[1.17,.165,.31,'#5C9290'],[.93,.14,.26,'#DE8A74']].forEach(([z,w,h,c])=>{B(k,[.13,.026,w*.8],[.37,y,z],K.woodD,{r:.008});const g=G(k,.4,y+.018,z,PI/2);g.rotation.order='YXZ';g.rotation.x=-.2;B(g,[w,h,.022],[0,0,-.011],K.dark,{r:.0108,seg:3});const p=pY(g,-w/2,h,0),W=w*50,H=h*50;rf(p,.55,.6,W-1.1,H-1.2,sc(c),.7);rf(p,W*.2,H*.2,W*.6,H*.27,sc('#FFFBF1'),.5,2);rf(p,W*.2,H*.56,W*.6,1.1,sc('#FFFBF1'),.4,2);rf(p,W*.2,H*.68,W*.4,1.1,sc('#FFFBF1'),.4,2)});
 cup(k,.63,y,.86,K.amber);
 seat(k,1.1,.8,-PI/2-.2,K.coral);
 // 矮桌上的一盒测试机
 B(k,[.5,.045,.42],[1.58,.22,1.54],K.wood,{r:.018,seg:3});for(const q of[-.19,.19])for(const s of[-.15,.15])C(k,.02,.016,.225,[1.58+q,0,1.54+s],K.leg,{b:.004,seg:12});B(k,[.4,.02,.32],[1.58,.265,1.54],K.woodD,{r:.006});for(const[u,v,w,d]of[[0,.155,.4,.014],[0,-.155,.4,.014],[.195,0,.014,.32],[-.195,0,.014,.32]])B(k,[w,.05,d],[1.58+u,.265,1.54+v],K.woodL,{r:.004,seg:1});
 [-.12,0,.12].forEach((q,i)=>{B(k,[.095,.018,.2],[1.58+q,.285,1.54],K.dark,{r:.0085,seg:2});const p=pZ(k,1.58+q-.04,.3034,1.448);rf(p,0,0,4,9.2,sc(['#CFE0C2','#F4CDBB','#FFFBF1'][i]),.4)});
 armLamp(k,[0,1.42,.72],[.46,1.2,.72],'#86A35C',on,n,.62)},
ai(k,on,n){const chalk=c=>M(c,{e:.12+.12*n,p:1,r:.6});
 // 黑板上的节点图
 const a=pX(k,0,1.45,1.86);bl(a,0,0,67,41,1.4,K.woodL,.6);rf(a,1.4,1.4,64.2,38.2,M('#30364F',{r:.95,s:.08}),.4,7.5);const N=[[9,27,2.5,'#F5BE5E'],[19,13.5,3.1,'#8FD8BA'],[31,23.500,3.3,'#EA9A86'],[43,9.500,2.700,'#F5BE5E'],[57,19,3.1,'#AAB4EC'],[46,30,2.4,'#8FD8BA']];
 for(const[i,j]of[[0,1],[1,2],[2,3],[3,4],[1,3],[2,4],[0,2],[2,5],[5,4]])ln(a,[N[i],N[j]],.7,chalk('#9AA6D8'),8.2);N.forEach(([x,y,r,c])=>{raw(a,new T.SphereGeometry(r,28,16),[x,-y,1.7],chalk(c),{sc:[1,1,.45]})});[2.8,4.4,3.4,5.6,6.8].forEach((h,i)=>rf(a,5+i*2.8,37.4-h,1.8,h,chalk('#8F9BD0'),.2,8.2));B(k,[.05,.016,1.1],[.03,.62,1.2],K.woodL,{r:.005});for(const[z,c]of[[.9,'#FFFDF5'],[1.0,'#EA9A86'],[1.55,'#8FD8BA']])B(k,[.014,.014,.06],[.04,.636,z],M(c),{r:.005,seg:1});
 // 散点图
 const b=pY(k,.52,1.45,0);bl(b,0,0,60,41,1.4,K.creamL,.6);rf(b,1.4,1.4,57.2,38.2,K.white,.4,7.5);const ax=M('#8D8698');ln(b,[[8,6],[8,33],[52,33]],.8,ax,8.2);ln(b,smooth([[9,31],[18,28.5],[25,20],[36,13],[50,8]],6),1.3,M('#77699A'),8.6);[[12,27],[16,30],[21,21.5],[24,26],[28,15.500],[33,18.500],[37,9.8],[42,13.5],[47,6.500]].forEach(([x,y],i)=>of(b,x,y,1.35,i%3==1?K.coral:K.amber,9.2));
 potted(k,[1.76,0,.27],1.2);
 // 圆桌
 const[x,z]=[1.0,1.08];C(k,.4,.38,.05,[x,.47,z],K.woodL,{b:.02,seg:64});Lat(k,[[0,0],[.22,0],[.225,.012],[.2,.026],[.05,.045],[.034,.09],[.03,.4],[.09,.47],[0,.47]],[x,0,z],K.plum,{n:44,ang:50});
 // 节点模型
 C(k,.12,.13,.035,[x,.52,z],K.plum,{b:.01,seg:40});C(k,.012,.012,.12,[x,.55,z],K.brass,{b:.002,seg:12});const q=[[0,0,.0],[-.24,.1,.19],[.23,-.08,.2],[.06,.23,.3],[-.1,-.2,.38],[.13,.04,.52]].map(([a,b,h])=>[x+a,.7+h,z+b]);
 for(const[i,j]of[[0,1],[0,2],[1,3],[2,3],[1,4],[2,4],[3,5],[4,5],[2,5],[0,3]])Stick(k,q[i],q[j],.0095,K.creamL,10);q.forEach((v,i)=>S(k,[.058,.052,.055,.052,.05,.06][i],v,[K.amber,K.coral,K.teal,K.amber,K.lilac,K.coral][i],{d:5}));
 B(k,[.2,.012,.15],[x-.18,.52,z+.24],K.white,{r:.004,seg:1,ry:.5});
 pouf(k,1.6,1.5,.17,.33,K.coral,M('#E79C86',{r:.7}));pouf(k,.4,1.64,.15,.33,K.amber,M('#EBBE6C',{r:.7}));
 floorLamp(k,.27,.27,1.36,on,n,.55,{globe:1,pole:K.brass})},
ui(k,on,n){const cx=1.04,cz=1.18;
 // 圆地毯
 C(k,.72,.72,.016,[cx,0,cz],M('#E3A08D',{r:.95,s:.3}),{b:.006,seg:88});for(const[r,w,c]of[[.68,.012,'#F6DFD0'],[.56,.007,'#EFBBA9'],[.4,.007,'#EFBBA9']])raw(k,new T.RingGeometry(r-w,r+w,88),[cx,.0175,cz],M(c,{r:.95,s:.3}),{rx:-PI/2});
 // 样板墙
 for(const x of[.3,1.28]){B(k,[.035,1.1,.03],[x,.015,.13],K.woodD,{r:.008});B(k,[.05,.03,.3],[x,0,.15],K.woodD,{r:.01})}B(k,[1.34,.94,.045],[.79,.16,.17],K.creamL,{r:.014,seg:3});const p=pY(k,.12,1.1,.193);const c=(x,y,w,h,m,r=.8)=>bl(p,x,y,w,h,.45,M(m,{r:.75}),.2);
 c(3,3.500,18.500,18.5,'#DB8069');of(p,12.2,12.7,5.8,M('#FBE3D3'),3);c(3,25,18.500,18.5,'#2F5C56');{const s=new T.Shape();s.moveTo(12.2,-28.6);s.lineTo(18,-39.6);s.lineTo(6.4,-39.6);raw(p,new T.ShapeGeometry(s),[0,0,.6],K.amber)}
 c(24.5,3.500,18.5,40,'#FFFDF6');rf(p,27,6.5,13.5,13,M('#F2CDBD'),.6,3);of(p,33.7,13,3.4,K.coral,4);rf(p,27,22.8,13.5,2,K.grey,.6,3);rf(p,27,26.6,9.5,1.7,M('#D5CEC0'),.6,3);rf(p,27,35,8.5,4.2,K.teal,2,3);
 ['#DB8069','#DFA84B','#86A35C','#4F8C87','#7D70A3','#2F5C56'].forEach((m,i)=>c(46+(i%2)*9,3.500+Math.floor(i/2)*13.75,8,12.5,m));
 // 斜面画桌
 const w=.98,d=.62,tl=.42,y0=.6,zf=1.5;for(const x of[.62,1.46]){Stick(k,[x,0,1.42],[x,y0-.0,1.42],.021,K.leg,16);Stick(k,[x,0,.96],[x,y0+.17,.96],.021,K.leg,16);Stick(k,[x,.2,1.42],[x,.2,.96],.012,K.leg,12)}Stick(k,[.62,.2,.96],[1.46,.2,.96],.012,K.leg,12);
 const g=G(k,1.04,y0,zf);g.rotation.x=tl;B(g,[w,.04,d],[0,0,-d/2],K.woodL,{r:.016,seg:3});B(g,[w-.06,.02,.022],[0,.04,-.022],K.woodD,{r:.006});
 const q=pZ(g,-w/2,.0405,-d);B(q,[29,23,.25],[17,-26.500,0],K.white,{r:0,rz:.05});const s=G(q,2.8,-3.4,.2);s.rotation.z=.05;bl(s,2,1.5,9.5,18,.35,K.dark,1.6);rf(s,2.8,2.4,7.9,16.2,M('#FBE9DC'),1,3);of(s,6.75,7,2.2,K.coral,4);rf(s,4,11.4,5.5,1.1,K.grey,.5,4);rf(s,4,14.500,5.5,2.2,K.teal,1,4);for(let i=0;i<3;i++)rf(s,14,3+i*2.8,[11,8.5,10][i],1.1,M('#CFC8BA'),.4,1.2);rf(s,14,12.2,11,7.5,K.amber,.6,1.2);
 ['#DB8069','#DFA84B','#86A35C'].forEach((m,i)=>B(q,[8.5,3.3,.4],[41.5,-8.200-i*4.200,.2],M(m,{r:.7}),{r:.15,rz:-.08*(i-1)}));const pe=G(q,40.5,-23.5,.6);pe.rotation.z=-.5;Cap(pe,.45,8,[0,0,0],K.teal,{rz:PI/2});raw(pe,new T.ConeGeometry(.45,1.4,14),[-5.1,0,0],K.woodL,{rz:PI/2});
 pouf(k,1.72,1.3,.145,.36,K.teal,K.tealL);potted(k,[1.77,0,.27],1.2);floorLamp(k,.25,1.68,1.3,on,n,1.15)}};

const ROOM={fe:[0,4,'#D9AE62','#D3AE80'],be:[2,4,'#5B868A','#A9BAB6'],ui:[4,4,null,'#DFCAB4'],an:[4,2,'#8BA36A','#CBB08A'],ai:[4,0,'#81759F','#ABA1B7']};

export function ground(g,state={}){const st={room:null,lit:false,night:0,pw:1,edge:0,...state},n=st.night,k=G(g);reseed(4021);const c=K.cream;
 // 底座：深绿 + 奶油色台面
 B(k,[6.48,.5,6.48],[3,-.56,3],st.edge?M('#235549',{r:.9,s:.12,e:st.edge}):K.green,{r:.03,seg:3});B(k,[6.5,.03,6.5],[3,-.066,3],K.creamL,{r:.012,seg:2});B(k,[6.44,.02,6.44],[3,-.052,3],c,{r:0});
 for(const[x,z,w,d]of[[3,6.12,6.48,.24],[6.12,2.88,.24,6.24]])B(k,[w,.056,d],[x,-.056,z],K.cream,{r:.012,seg:2});B(k,[4.24,.056,.1],[-.19+2.12,-.056,-.19],c,{r:.01});B(k,[.1,.056,6.2],[-.19,-.056,2.9],c,{r:.01});B(k,[2.2,.056,.1],[5.1,-.056,-.19],c,{r:.01});
 // 台阶
 for(const[i,h]of[[0,.37],[1,.185]])B(k,[.3,h,.9],[6.24+.15+i*.28,-.56,4.84],K.creamL,{r:.018,seg:3});
 // 墙
 const xw=(z,a0,a1,col)=>{const w=wall(k,'x',a0,a1,col);w.lay(z-.06,z,M(col,{r:.9,s:.3}))},zw=(x,a0,a1,col,hole)=>{const w=wall(k,'z',a0,a1,col,hole);w.lay(x-.06,x,M(col,{r:.9,s:.3}));return w};
 xw(4,0,2,ROOM.fe[2]);xw(4,2,3.94,ROOM.be[2]);zw(4,2,3.94,ROOM.an[2]);zw(4,0,2,ROOM.ai[2]);B(k,[.06,HW,.06],[3.97,0,3.97],M(mix(ROOM.be[2],ROOM.an[2],.5),{r:.85}),{r:0});
 B(k,[4.08,HW-.01,4.08],[1.9,0,1.9],c,{r:0});                          // 楼芯
 const hole=[4.84,5.7,.6,1.4],W1=zw(0,4,5.95,ROOM.fe[2],hole);W1.lay(-.14,-.06,c,3.9,5.95);B(k,[.15,HW,.05],[-.07,0,5.975],K.creamL,{r:.008});
 xw(0,4,5.95,ROOM.ai[2]);wall(k,'x',3.9,5.95).lay(-.14,-.06,c);B(k,[.05,HW,.15],[5.975,0,-.07],K.creamL,{r:.008});
 // 墙头
 const cap=(x0,x1,z0,z1,y=HW,h=.09)=>B(k,[x1-x0,h,z1-z0],[(x0+x1)/2,y,(z0+z1)/2],K.creamL,{r:.018,seg:3});cap(-.17,.03,4,6.03);cap(4,6.03,-.17,.03);
 B(k,[4.2,.06,4.2],[1.94,HW,1.94],K.cream,{r:.004});cap(-.17,4.045,3.86,4.045);cap(3.86,4.045,-.17,3.87);cap(-.17,3.87,-.17,-.03);cap(-.17,-.03,-.04,3.87);B(k,[3.3,.07,3.3],[2.18,HW+.054,2.18],K.cream,{r:0}); // 塔楼脚下垫实到 Y≈1.724
 // 踢脚线
 const sk=(x,z,w,d)=>B(k,[w,.075,d],[x,0,z],K.creamL,{r:.007,seg:1});sk(2,4.009,4,.018);sk(4.009,2,.018,4);sk(.009,5,.018,1.96);sk(5,.009,1.96,.018);
 // 窗
 {const[a,b,y0,y1]=hole,z=(a+b)/2,h=y1-y0,m=K.creamL;for(const y of[y0,y1-.035])B(k,[.13,.035,b-a],[-.065,y,z],m,{r:.006});for(const q of[a+.0175,b-.0175])B(k,[.13,h,.035],[-.065,y0,q],m,{r:.006});B(k,[.04,h,.028],[-.07,y0,z],m,{r:.006});B(k,[.04,.024,b-a],[-.07,y0+h*.55,z],m,{r:.006});B(k,[.1,.026,b-a+.1],[.035,y0-.026,z],m,{r:.01});raw(k,new T.PlaneGeometry(b-a-.06,h-.06),[-.075,y0+h/2,z],K.pane,{ry:PI/2})}
 // 房间
 for(const[id,[x,z,,fl]]of Object.entries(ROOM)){const r=G(k,x,0,z);reseed(id.charCodeAt(0)*97+id.charCodeAt(1));id=='be'||id=='ai'?tiles(r,fl):planks(r,fl,id=='an'?1:0);const on=st.lit||st.room==id;F[id](r,on,n);
  if(on)id=='ui'?light(r,[1.35,2.05,1.45],.35,LAMP.f,1.7*(1-.3*n)*(st.lit?1:st.pw)):light(r,[1.3,1.42,1.4],.3,LAMP.f,1.45*(1-.3*n))} // 整间房的暖光
 if(st.friend){const f=FRIEND[st.friend];friend(k,f.p,f.ry,f.o).scale.setScalar(1)}
 // 隔断
 partition(k,2,4.02,0);partition(k,4,4.02,0);partition(k,4.02,2,1);partition(k,4.02,4,1);B(k,[.06,1.165,.06],[4.005,0,4.005],K.creamL,{r:.01});
 // 露台上的两盆
 reseed(88);potted(k,[.2,1.66,3.6],1.3,M('#D08069',{r:.75}));potted(k,[.22,1.66,3.08],1.08);
 // 树和灌木
 reseed(505);tree(k,-.86,2.04,1.2,'a');tree(k,-.78,3.26,1.0,'b');tree(k,-.68,4.36,.8,'c');tree(k,5.0,-.68,.84,'a');shrub(k,-.62,5.1,1.15,'b');shrub(k,5.85,-.62,1.1,'c');
 return k}

// 小人：脚底在 p，脸朝 +Z 再转 ry；高约 1.08。接报名表的人和楼顶的人都用它
// o.lift 离地高度（跳起来，小腿微微收起）、o.lean 身子左右歪；
// arms：左右两只胳膊的 [肘,手]，写成 [外,上,前]；hair：bun 丸子头 / bob 短发齐肩 / curl 卷发 / part 偏分 / tail 马尾
export const POSE={take:[[.24,.24,.17],[.25,.36,.36]],cheer:[[.29,.47,.04],[.36,.78,.09]],clap:[[.25,.17,.13],[.045,.33,.32]],down:[[.23,.18,.02],[.21,.02,.07]],hip:[[.31,.19,-.02],[.17,.08,.1]],
 // 欢呼的另一拍：手臂张开放低一点、拍手时两手分开、叉腰和垂手的那只也动一动
 cheer2:[[.33,.35,.07],[.47,.6,.14]],clap2:[[.29,.2,.1],[.2,.4,.27]],down2:[[.26,.2,.0],[.3,.06,.05]],hip2:[[.33,.22,-.01],[.17,.1,.1]]};
export function friend(g,p,ry=0,o={}){const k=G(g,...p,ry);k.scale.setScalar(.84);k.position.y+=o.lift||0;if(o.lean)k.rotation.set(0,ry,o.lean,'YXZ');const sk=M(o.skin||'#EDBE98',{r:.6}),sh=M(o.shirt||'#D9836C',{r:.75}),pa=M(o.pants||'#37605A',{r:.75}),ha=M(o.hair||'#43322E',{r:.6}),ap=M(o.trim||'#F4EBDB',{r:.8}),st=o.style||'bun',arms=o.arms||[POSE.take,POSE.take];
 for(const a of[-1,1]){Cap(k,.074,.32,[a*.085,.27,0],pa);Lat(k,[[.0,0],[.07,0],[.078,.02],[.066,.07],[0,.09]],[a*.088,0,.03],K.creamL,{n:24}).scale.set(1,1,1.45)}
 const y=.44;Lat(k,[[0,0],[.14,0],[.178,.03],[.188,.13],[.17,.29],[.128,.39],[.07,.43],[0,.44]],[0,y,0],sh,{n:44,ang:80});Tor(k,.176,.012,[0,y+.045,0],ap,{rx:PI/2,n:44,a:8});
 for(const a of[-1,1]){const q=arms[a<0?0:1].map(([u,v,w])=>[a*u,y+v,w]),s=[a*.14,y+.345,.02],h=q[1];S(k,.056,s,sh,{d:4});Tube(k,[s,q[0],h],.05,sh,{n:18,seg:14});S(k,.054,h,sk,{d:4})}
 const q=G(k,0,y+.42,0);q.rotation.x=-(o.tilt??.16);q.rotation.y=o.look||0;S(q,.195,[0,.185,.01],sk,{sy:.98});S(q,.21,[0,.222,-.028],ha,{sy:.94});
 if(st=='curl')for(const[a,b,c,r]of[[0,.385,.07,.085],[.11,.36,.075,.08],[-.11,.36,.075,.08],[.17,.29,-.01,.085],[-.17,.29,-.01,.085],[.07,.42,-.05,.09],[-.07,.42,-.05,.09],[.13,.35,-.12,.09],[-.13,.35,-.12,.09],[0,.33,-.18,.09]])S(q,r,[a,b,c],ha);
 else{S(q,.1,[.075,.31,.115],ha,{sx:1.35,sy:.55,rz:-.2});S(q,.095,[-.095,.305,.105],ha,{sx:1.15,sy:.6,rz:.25})}
 if(st=='bun')S(q,.085,[0,.435,-.09],ha);
 if(st=='bob')for(const a of[-1,1])S(q,.1,[a*.165,.13,-.02],ha,{sx:.62,sy:1.5,sz:1.1});if(st=='bob')S(q,.17,[0,.13,-.09],ha,{sy:1.1});
 if(st=='tail'){S(q,.075,[.12,.4,-.14],ha);S(q,.07,[.23,.29,-.17],ha,{sy:1.7,rz:.35})}
 if(st=='part')S(q,.09,[.06,.4,.02],ha,{sx:1.7,sy:.6,rz:-.25});
 for(const a of[-1,1]){S(q,.0165,[a*.068,.175,.2],K.dark,{d:3});if(st!='bob')S(q,.034,[a*.194,.17,0],sk,{d:3});S(q,.026,[a*.112,.127,.172],M('#E59D84',{r:.8}),{d:3,sz:.35,sy:.7})}
 const sm=o.smile||1;Tube(q,[-1,-.55,0,.55,1].map(t=>{const x=t*.036*sm,yy=.108+.022*sm*t*t;return[x,yy,.0105+Math.sqrt(.195*.195-x*x-((yy-.185)/.98)**2)]}),.0045*sm,M('#8F4F42',{r:.8,s:.2}),{n:16,seg:6});return k}
