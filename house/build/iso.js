// 小楼插画：等距视角，全部用代码画成 SVG。改完运行 bake.py 重新存图

// 等距小楼：1 个单位 = 100，x 往右下，y 往左下，z 往上
const C=.8660254,K=100;
const P=(x,y,z=0)=>[(x-y)*C*K,(x+y)*50-z*K];
const f1=n=>+n.toFixed(2);
const pts=a=>a.map(p=>P(...p).map(f1).join()).join(' ');
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
const TOP=c=>mix(c,'#FFF3D6',.24),LEF=c=>mix(c,'#FFE9C8',.04),RIG=c=>mix(c,'#34444C',.27);
const poly=(a,f,ex='')=>`<polygon points="${pts(a)}" fill="${f}" ${ex}/>`;
const face=(a,f,ao=1)=>poly(a,f,`stroke="${f}" stroke-width=".7" stroke-linejoin="round"`)+(ao?poly(a,`url(#ao${ao})`):'');
const box=(x,y,z,w,d,h,c,o={})=>{
  const X=x+w,Y=y+d,Z=z+h,ao=o.ao??(h>.07?1:0);
  return face([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],o.l||LEF(c),ao)+face([[X,Y,z],[X,y,z],[X,y,Z],[X,Y,Z]],o.r||RIG(c),ao)
   +face([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],o.t||TOP(c),0)
   +(o.e===0?'':`<polyline points="${pts([[x,Y,Z],[X,Y,Z],[X,y,Z]])}" fill="none" stroke="#FFF9EA" stroke-width=".8" opacity="${o.e||.5}" stroke-linejoin="round"/>`);
};
const at=(x,y,z)=>{const p=P(x,y,z);return `translate(${f1(p[0])} ${f1(p[1])})`};
// 三个面上的平面画板，内容按 100=1 单位、左上角为原点
const gY=(x,y,z,s)=>`<g transform="${at(x,y,z)} matrix(.866 .5 0 1 0 0)">${s}</g>`;
const gX=(x,y,z,s)=>`<g transform="${at(x,y,z)} matrix(.866 -.5 0 1 0 0)">${s}</g>`;
const gZ=(x,y,z,s)=>`<g transform="${at(x,y,z)} matrix(.866 .5 -.866 .5 0 0)">${s}</g>`;
const R=(x,y,w,h,f,r=0,ex='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${ex}/>`;
const O=(x,y,r,f,ex='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${ex}/>`;
const L=(d,c,w=1,ex='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
let gid=0;
const lg=(a,b,v=0)=>{const i='g'+gid++;return [`<linearGradient id="${i}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,`url(#${i})`]};
const cyl=(x,y,z,r,h,c,o={})=>{
  const [cx,b]=P(x,y,z),t=b-h*K,rx=r*122.5,ry=r*70.7,r2=(o.r2||r)*122.5,ry2=(o.r2||r)*70.7,[d,f]=lg(mix(c,'#FFF0D0',.18),mix(c,'#2E3E46',.36));
  return `${d}<path d="M${f1(cx-r2)} ${f1(t)}L${f1(cx-rx)} ${f1(b)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(cx+rx)} ${f1(b)}L${f1(cx+r2)} ${f1(t)}Z" fill="${f}"/><ellipse cx="${f1(cx)}" cy="${f1(t)}" rx="${f1(r2)}" ry="${f1(ry2)}" fill="${o.t||TOP(c)}"/>`;
};
const ball=(x,y,z,r,c)=>{const [cx,cy]=P(x,y,z),i='g'+gid++;return `<radialGradient id="${i}" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="${mix(c,'#FFF4D2',.5)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,'#22463A',.3)}"/></radialGradient><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r*K)}" fill="url(#${i})"/>`};
const hull=p=>{p=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const s=[];for(const c of q){while(s.length>1&&cr(s.at(-2),s.at(-1),c)<=0)s.pop();s.push(c)}s.pop();return s};return [...h(p),...h([...p].reverse())]};
// 影子：光从左上方来，影子落向右下
const sh=(x,y,w,d,h,z=0)=>{const q=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],a=.62*h,b=.1*h;return poly(hull([...q,...q.map(([m,n])=>[m+a,n+b])]).map(([m,n])=>[m,n,z]),'#2B2A33')};
const shade=(s,cl)=>`<g ${cl?`clip-path="url(#${cl})"`:''}><g filter="url(#b3)" opacity=".34" style="mix-blend-mode:multiply">${s}</g></g>`;

// 家具
const WOOD='#C99763',WHITE='#EFE7D8',DARK='#33444A';
const desk=(x,y,w,d,h,c=WOOD,leg='#EDE4D2')=>{const g=.022;return [[x+.02,y+.02],[x+w-.05,y+.02],[x+.02,y+d-.05],[x+w-.05,y+d-.05]].map(([a,b])=>box(a,b,0+desk.z,g+.008,g+.008,h-.03,leg,{e:0})).join('')+box(x,y,h-.03+desk.z,w,d,.03,c)};desk.z=0;
const chair=(x,y,dir,c,z=0)=>{ // dir 椅背所在的一侧：y+ x+ y- x-
  const s=.17,seat=box(x,y,z+.15,s,s,.035,c),leg=cyl(x+s/2,y+s/2,z,.075,.012,'#4C5B5E')+cyl(x+s/2,y+s/2,z+.01,.014,.14,'#4C5B5E');
  const bk={'y+':box(x+.01,y+s-.01,z+.2,s-.02,.025,.17,c),'x+':box(x+s-.01,y+.01,z+.2,.025,s-.02,.17,c),'y-':box(x+.01,y-.015,z+.17,s-.02,.025,.2,c),'x-':box(x-.015,y+.01,z+.17,.025,s-.02,.2,c)}[dir];
  return leg+(dir[1]=='-'?bk+seat:seat+bk)};
const plant=(x,y,z,s=1,pot='#E9DFCB',g='#5F8F63')=>cyl(x,y,z,.045*s,.1*s,pot,{r2:.058*s,t:'#5A4636'})
  +[[0,0,.3],[-.05,.02,.22],[.05,-.02,.23],[.02,.05,.19],[-.02,-.04,.27]].map(([a,b,h],i)=>{const [px,py]=P(x,y,z+.09*s),[qx,qy]=P(x+a*2*s,y+b*2*s,z+h*s+.08*s),nx=(qy-py)*.22,ny=(px-qx)*.22,mx=(px+qx)/2,my=(py+qy)/2;return `<path d="M${f1(px)} ${f1(py)}Q${f1(mx+nx)} ${f1(my+ny)} ${f1(qx)} ${f1(qy)}Q${f1(mx-nx)} ${f1(my-ny)} ${f1(px)} ${f1(py)}" fill="${[g,mix(g,'#24443C',.25),mix(g,'#F1E9A8',.22),mix(g,'#F1E9A8',.32),mix(g,'#24443C',.1)][i]}"/>`}).join('');
const LEAF=[[-.1,-.1,.52,.13],[.1,-.12,.55,.12],[-.13,.03,.62,.13],[0,-.06,.72,.13],[.13,.0,.6,.12],[-.04,.1,.5,.14],[.09,.09,.49,.12],[.02,.04,.63,.14],[-.05,.02,.79,.1],[.06,.03,.76,.095]];
const leaves=(x,y,z,r,c,k)=>{const [cx,cy]=P(x,y,z),R=r*K;return [[-.5,-.42],[-.12,-.62],[.3,-.4],[-.68,.02],[-.22,-.12],[.16,.08],[.58,.06],[-.4,.38],[.04,.5],[.42,.46]].map(([a,b],i)=>{const t=(i*47+k*31)%180,u=a+b*.6;return `<ellipse cx="${f1(cx+a*R)}" cy="${f1(cy+b*R)}" rx="${f1(R*.17)}" ry="${f1(R*.08)}" transform="rotate(${t} ${f1(cx+a*R)} ${f1(cy+b*R)})" fill="${u<-.1?mix(c,'#F3F0B4',.5):mix(c,'#1F4A3C',.35)}" opacity="${u<-.1?.75:.45}"/>`}).join('')};
const tree=(x,y,s,c)=>cyl(x,y,0,.02*s,.42*s,'#9A7650')+LEAF.map(([a,b,h,r],i)=>ball(x+a*s,y+b*s,h*s,r*s,mix(c,i%2?'#D8DB8C':'#3F7A5A',[.05,.12,.18,.24][i%4]))+leaves(x+a*s,y+b*s,h*s,r*s,c,i)).join('');
const mug=(x,y,z,c='#F4EBDB')=>cyl(x,y,z,.02,.04,c,{t:'#6B4A34'});
const fig=(x,y,z,c,s=1)=>{const [cx,cy]=P(x,y,z),[d,f]=lg(mix(c,'#FFF0D0',.22),mix(c,'#2C3A44',.34));const k=s*100;return `${d}<path d="M${f1(cx-.052*k)} ${f1(cy)}C${f1(cx-.075*k)} ${f1(cy-.2*k)} ${f1(cx-.06*k)} ${f1(cy-.27*k)} ${f1(cx)} ${f1(cy-.27*k)}S${f1(cx+.075*k)} ${f1(cy-.2*k)} ${f1(cx+.052*k)} ${f1(cy)}Q${f1(cx)} ${f1(cy+.035*k)} ${f1(cx-.052*k)} ${f1(cy)}Z" fill="${f}"/>`+ball(x,y,z+.33*s,.057*s,'#E7B78F')+`<path d="M${f1(cx-.06*k)} ${f1(cy-.335*k)}a${.06*k} ${.06*k} 0 0 1 ${.12*k} 0q${-.05*k} ${-.03*k} ${-.12*k} 0Z" fill="#463A36"/>`};
const lampDown=(x,y,zt,len,c,on)=>{const [a,b]=P(x,y,zt),t=b+len*K;return L(`M${f1(a)} ${f1(b)}V${f1(t)}`,'#4C5B5E',1)+`<path d="M${f1(a-3)} ${f1(t)}h6l6 9h-18z" fill="${c}"/><ellipse cx="${f1(a)}" cy="${f1(t+9)}" rx="9" ry="3.200" fill="${on?'#FFF3C4':mix(c,'#22302F',.3)}"/>`+(on?`<circle cx="${f1(a)}" cy="${f1(t+11)}" r="30" fill="url(#bulb)" style="mix-blend-mode:screen"/>`:'')};

const H1=.8, HT=.62, T0=.28, T1=1.9, TW=T1-T0;
const ROOMS={ // 原点、墙面颜色、地面颜色
  fe:{n:'前端',o:[0,2],w:'#E0AE55',fl:'#D9B07C'}, be:{n:'后台',o:[1,2],w:'#4F7F86',fl:'#A9BDB9'},
  ui:{n:'UI',o:[2,2],w:'#DE8A74',fl:'#EAD6C2'}, an:{n:'安卓',o:[2,1],w:'#86A35C',fl:'#CFB58B'}, ai:{n:'AI',o:[2,0],w:'#77699A',fl:'#A79BB4'}};

const planks=(c,n=7)=>Array.from({length:n-1},(_,i)=>L(`M0 ${(i+1)*100/n}H100`,mix(c,'#5B3C22',.28),.6)).join('')+[[18,0],[62,1],[35,2],[80,3],[50,4],[22,5],[70,6]].map(([x,r])=>L(`M${x} ${r*100/n}v${100/n}`,mix(c,'#5B3C22',.28),.6)).join('');
const tiles=c=>[1,2,3].map(i=>L(`M0 ${i*25}H100M${i*25} 0V100`,mix(c,'#FFFFFF',.35),.8)).join('');

const furnish={
fe(X,Y){
  const B=(x,y,...a)=>box(X+x,Y+y,...a);
  const s=sh(X+.24,Y+.05,.72,.34,.3)+sh(X+.52,Y+.52,.17,.17,.3)+sh(X+.08,Y+.78,.1,.1,.3)+sh(X+.06,Y+.08,.12,.3,.45);
  // 墙上：贴着的页面草图
  const wall=gY(X+.24,Y,.74,R(0,0,17,12,'#FFF8E8',1)+R(2,2,13,3,'#DE8A74')+R(2,6.5,6,3.5,'#9FBBB4')+R(9.5,6.5,5.500,3.500,'#E9D3A4'))
    +gX(X,Y+.86,.7,R(0,0,44,40,'#FBF3E2',1.500)+R(2.500,2.500,18.500,35,'url(#win)')+R(23,2.500,18.500,35,'url(#win)'));
  const patch=`<g clip-path="url(#cfe)">${poly([[X+.2,Y+.46,0],[X+.62,Y+.5,0],[X+.62,Y+.68,0],[X+.2,Y+.64,0]],'#FFF1C2','opacity=".55" filter="url(#b1)"')}${poly([[X+.2,Y+.68,0],[X+.62,Y+.72,0],[X+.62,Y+.9,0],[X+.2,Y+.86,0]],'#FFF1C2','opacity=".55" filter="url(#b1)"')}</g>`;
  return patch+shade(s,'cfe')+wall
    +B(.03,.06,0,.15,.3,.44,'#B98553')+gX(X+.18,Y+.34,.41,[0,1,2].map(r=>R(1,r*13.500,24,11.500,'#6E4C33')+[0,1,2,3,4,5].map(i=>R(2+i*3.700,r*13.500+2.500+(i%3),3,9-(i%3),['#E8DCC3','#DE8A74','#6E9A93','#E0AE55','#77699A','#F3EADA'][(i+r*2)%6])).join('')).join(''))
    +plant(X+.1,Y+.2,.44,.8)
    +desk(X+.26,Y+.06,.7,.34,.3)
    +B(.3,.1,.02,.17,.26,.24,'#EFE4CF')+gY(X+.3,Y+.36,.26,L('M1 8H16M1 16H16','#B7A78C',.8)+O(8.500,4,1,'#8E7F68')+O(8.500,12,1,'#8E7F68'))
    // 大屏幕，屏上是一张网页
    +B(.64,.15,.3,.07,.07,.012,'#5A6A6C')+B(.665,.175,.3,.02,.02,.08,'#5A6A6C')
    +B(.44,.17,.36,.48,.024,.31,'#2F3F45')
    +gY(X+.44,Y+.194,.67,R(1.500,1.500,45,28,'#FFFDF5',1)+R(1.500,1.500,45,4,'#33595A',1)+O(4,3.500,.8,'#F2B65A')+O(6.500,3.500,.8,'#E9E3D2')+R(4,8,20,3,'#33595A',.5)+R(4,12.500,16,1.600,'#B9C4BE',.5)+R(4,15.500,13,1.600,'#B9C4BE',.5)+R(4,19.500,9,4.200,'#F2A93E',1.500)+R(28,8,16,16,'#F3C9B5',1)+O(36,16,5,'#DE8A74')+R(4,26,40,1.500,'#E4E3D6'))
    +B(.5,.29,.3,.22,.07,.01,'#F8F1E2')+gZ(X+.51,Y+.3,.311,L('M1 1.500H19M1 3.500H19','#B9B09E',.7))
    +B(.76,.3,.3,.03,.045,.012,'#F8F1E2')+mug(X+.88,Y+.32,.3,'#DE8A74')
    +chair(X+.56,Y+.54,'y+','#3F7470')
    +plant(X+.13,Y+.84,0,1.250,'#F1E8D8');
},
be(X,Y){
  const B=(x,y,...a)=>box(X+x,Y+y,...a);
  const rack=(x,seed)=>B(x,.05,0,.27,.3,.7,'#31444C',{e:.25})+gY(X+x,Y+.35,.7,R(1.500,2,24,64,'#1E2E35',1)+Array.from({length:9},(_,i)=>R(3,4+i*6.800,21,5.200,i%4==seed?'#5F7F84':'#3D545C',.6)+[0,1,2].map(k=>O(5.500+k*2.600,6.600+i*6.800,.75,['#7BE0B0','#FFC45C','#7BE0B0','#4F6A70'][(i*2+k+seed)%4])).join('')+R(14,6+i*6.800,8,1.100,'#22333A')).join(''));
  const s=sh(X+.07,Y+.05,.56,.3,.5)+sh(X+.8,Y+.2,.18,.18,.3)+sh(X+.3,Y+.62,.4,.26,.24)+sh(X+.08,Y+.68,.14,.14,.2);
  return shade(s,'cbe')
    +L(`M${pts([[X+.5,Y+.38,0]])}`+`C${pts([[X+.55,Y+.56,0]])} ${pts([[X+.7,Y+.42,0]])} ${pts([[X+.84,Y+.42,0]])}`,'#E0AE55',1.800)
    +L(`M${pts([[X+.2,Y+.38,0]])}`+`C${pts([[X+.2,Y+.6,0]])} ${pts([[X+.28,Y+.55,0]])} ${pts([[X+.4,Y+.66,0]])}`,'#DE8A74',1.800)
    +rack(.06,1)+rack(.35,3)
    // 存数据的圆柱
    +[0,1,2].map(i=>cyl(X+.83,Y+.24,i*.13,.11,.12,['#6FA79C','#8CBDB2','#6FA79C'][i],{t:i==2?'#B5D8CD':'#5C9290'})+`<circle cx="${f1(P(X+.83,Y+.24)[0]-5)}" cy="${f1(P(X+.83,Y+.24,i*.13)[1]+1)}" r="1.300" fill="#FFE2A0"/>`).join('')
    +desk(X+.3,Y+.62,.42,.26,.24,'#D6A873')
    +B(.36,.68,.24,.2,.13,.01,'#C9D3CF')+box(X+.36,Y+.665,.25,.2,.012,.14,'#33444A',{e:.2})+gY(X+.36,Y+.678,.39,R(1,1,18,12,'#24373D',.8)+L('M3 3.500h7M3 6h10M5 8.500h8','#8FE0BE',.9)+L('M12 3.500h3','#FFC45C',.9))
    +mug(X+.65,Y+.8,.24)
    +cyl(X+.16,Y+.76,0,.07,.17,'#E0AE55',{t:'#F0C98A'});
},
an(X,Y){
  const B=(x,y,...a)=>box(X+x,Y+y,...a);
  const phone=(x,y,z,w,h,c)=>box(X+x,Y+y,z,.014,w,h,'#2F3F45',{e:.3})+gX(X+x+.014,Y+y+w,z+h,R(.7,.7,w*100-1.400,h*100-1.400,c,1)+R(w*24,h*100*.2,w*52,h*18,'#FFFDF5',.6)+R(w*24,h*100*.48,w*52,1.200,'#FFFDF5')+R(w*24,h*100*.6,w*36,1.200,'#FFFDF5'));
  const s=sh(X+.04,Y+.08,.3,.72,.3)+sh(X+.48,Y+.34,.17,.17,.3)+sh(X+.66,Y+.7,.24,.22,.16);
  const wall=gX(X,Y+.84,.74,R(0,0,20,34,'#2F3F45',3)+R(1.300,1.300,17.400,31.400,'#F7F1E1',2)+[0,1,2,3,4,5,6,7,8].map(i=>R(3+(i%3)*4.900,5+Math.floor(i/3)*5.500,3.900,3.900,['#DE8A74','#E0AE55','#86A35C','#5C9290','#77699A','#EBC98B','#4F7F86','#DE8A74','#86A35C'][i],1)).join('')+R(5,25,10,3.500,'#33595A',1.700)
     +R(28,2,14,24,'#2F3F45',2)+R(29,3,12,22,'#CFE0C2',1.300)+R(31,6,8,7,'#86A35C',1)+R(31,15,8,1.200,'#6D8250')+R(31,18,6,1.200,'#6D8250'));
  return shade(s,'can')+wall
    +desk(X+.05,Y+.06,.32,.76,.3,'#D9AC78')
    +B(.09,.1,.02,.24,.16,.24,'#EFE4CF')
    +phone(.13,.62,.3,.1,.19,'#E0AE55')+phone(.16,.5,.3,.08,.15,'#5C9290')+phone(.18,.4,.3,.07,.12,'#DE8A74')
    +B(.14,.13,.3,.15,.2,.01,'#C9D3CF')+box(X+.125,Y+.13,.31,.012,.2,.14,'#33444A',{e:.2})+gX(X+.137,Y+.33,.45,R(1,1,18,12,'#FFFDF5',.8)+R(3,3,5,8,'#86A35C',.8)+L('M10 4h6M10 6.500h6M10 9h4','#A9B5A8',1))
    +mug(X+.3,Y+.72,.3,'#E0AE55')
    +chair(X+.46,Y+.36,'x+','#DE8A74')
    +B(.68,.68,0,.24,.2,.14,'#C79763')+gZ(X+.68,Y+.68,.142,R(2,2,20,16,'#7B5836',.5)+R(4,4,4,10,'#33444A',.8)+R(9.500,4,4,10,'#33444A',.8)+R(15,4,4,10,'#E9DFCB',.8));
},
ai(X,Y){
  const B=(x,y,...a)=>box(X+x,Y+y,...a);
  const s=sh(X+.32,Y+.36,.34,.34,.26)+sh(X+.84,Y+.08,.1,.1,.3)+sh(X+.68,Y+.64,.2,.2,.14);
  const wall=gX(X,Y+.92,.72,R(0,0,66,40,'#2B2F42',1.500)+R(1.500,1.500,63,37,'#363B55',1)
      +L('M8 28L18 14L30 24L42 10L56 20M18 14L42 10M30 24L56 20M8 28L30 24','#8F9BD0',.9)+[[8,28,2.400,'#FFC45C'],[18,14,3,'#8FE0BE'],[30,24,3.200,'#F0A08C'],[42,10,2.600,'#FFC45C'],[56,20,3,'#A9B6F0']].map(a=>O(...a)).join('')
      +[10,14,9,17,21,16].map((h,i)=>R(6+i*4,36-h*.28,2.600,h*.28,'#8F9BD0')).join(''))
    +gY(X+.24,Y,.72,R(0,0,60,40,'#F6F0E2',1.500)+R(1.500,1.500,57,37,'#FFFDF6',1)+L('M8 6V32H52','#8D8698',1.100)+L('M9 30C20 29 24 12 50 8','#77699A',1.700)+[[13,27],[17,29],[21,22],[24,25],[29,17],[33,19],[38,11],[43,13],[47,7]].map(([a,b])=>O(a,b,1.500,'#E0AE55')).join(''));
  const n=[[0,0,.12],[-.1,.06,.2],[.1,-.03,.22],[.02,.1,.28],[-.05,-.08,.3],[.07,.02,.38]].map(([a,b,h])=>[X+.47+a,Y+.53+b,.26+h]);
  const e=[[0,1],[0,2],[1,3],[2,3],[1,4],[2,4],[3,5],[4,5],[2,5],[0,3]].map(([a,b])=>L(`M${pts([n[a]])}L${pts([n[b]])}`,'#F4ECDD',1.100)).join('');
  return shade(s,'cai')+wall
    +plant(X+.89,Y+.13,0,1.150,'#F1E8D8')
    +cyl(X+.47,Y+.53,0,.1,.02,'#4E4566')+cyl(X+.47,Y+.53,.02,.025,.2,'#4E4566')+cyl(X+.47,Y+.53,.22,.2,.03,'#E2BE8E')
    +cyl(X+.47,Y+.53,.25,.05,.03,'#4E4566')+e+n.map((q,i)=>ball(...q,.028,['#E0AE55','#DE8A74','#6FA79C','#E0AE55','#A79BD0','#DE8A74'][i])).join('')
    +cyl(X+.8,Y+.76,0,.1,.15,'#DE8A74',{t:'#EDA592'})+cyl(X+.2,Y+.82,0,.085,.15,'#E0AE55',{t:'#F0C98A'});
},
ui(X,Y){
  const B=(x,y,...a)=>box(X+x,Y+y,...a);
  const s=sh(X+.1,Y+.07,.62,.05,.4)+sh(X+.3,Y+.4,.46,.36,.3)+sh(X+.08,Y+.76,.1,.1,.3)+sh(X+.82,Y+.55,.14,.14,.2);
  const rug=gZ(X+.52,Y+.6,0,`<circle r="36" fill="#E7A08C"/><circle r="36" fill="none" stroke="#F6DCCB" stroke-width="2"/><circle r="29" fill="none" stroke="#F0BBA8" stroke-width="1.200"/><circle r="20" fill="none" stroke="#F0BBA8" stroke-width="1.200"/>`);
  // 斜面画桌
  const a=[X+.28,Y+.42,.3],w=.48,d=.3,r=.13; const top=[[a[0],a[1],a[2]+r],[a[0]+w,a[1],a[2]+r],[a[0]+w,a[1]+d,a[2]],[a[0],a[1]+d,a[2]]],lo=top.map(([x,y,z])=>[x,y,z-.028]);
  const [tx,ty]=P(...top[0]);
  const inv=(s)=>{const u=P(...top[1]),v=P(...top[3]);return `<g transform="matrix(${f1((u[0]-tx)/w)/100} ${f1((u[1]-ty)/w)/100} ${f1((v[0]-tx)/d)/100} ${f1((v[1]-ty)/d)/100} ${f1(tx)} ${f1(ty)})">${s}</g>`};
  const swatch=['#DE8A74','#E0AE55','#86A35C','#5C9290','#77699A','#33595A'];
  return rug+shade(s,'cui')
   // 立着的样板墙：色卡和图形
   +B(.1,.05,0,.03,.03,.1,'#B98553')+B(.66,.05,0,.03,.03,.1,'#B98553')+B(.07,.05,.08,.65,.035,.46,'#F5ECDC')
   +gY(X+.07,Y+.085,.54,R(3,4,18,17,'#DE8A74',1)+O(12,12.500,5.500,'#FBE3D3')+R(3,24,18,17,'#33595A',1)+`<path d="M12 27.500l6 10h-12z" fill="#F2B65A"/>`+R(24,4,18,37,'#FFFDF6',1)+R(26.500,7,13,12,'#F2CDBD',1)+R(26.500,22,13,2,'#B9B2A4')+R(26.500,26,9,2,'#D5CEC0')+R(26.500,33,8,4,'#5C9290',2)
      +swatch.map((c,i)=>R(46+(i%2)*8,4+Math.floor(i/2)*12.800,7,11.300,c,1)).join(''))
   // 落地灯
      
   // 画桌
   +B(.31,.44,0,.025,.025,.38,'#EDE4D2',{e:0})+B(.7,.44,0,.025,.025,.38,'#EDE4D2',{e:0})+B(.31,.67,0,.025,.025,.28,'#EDE4D2',{e:0})+B(.7,.67,0,.025,.025,.28,'#EDE4D2',{e:0})
   +face([lo[3],lo[2],top[2],top[3]],'#B98553',0)+face([lo[2],lo[1],top[1],top[2]],'#8F6440',0)+face(top,'#DDB07A',0)
   +inv(R(5,4,27,22,'#FFFDF6',.8)+R(7.500,6.500,9,17,'#33444A',1.500)+R(8.500,7.500,7,15,'#FBE9DC',.8)+O(12,12,2.200,'#DE8A74')+R(9.500,17,5,1.200,'#5C9290')+L('M20 8h9M20 11h7M20 14h9','#C9C1B2',1)+R(20,17,9,6,'#E0AE55',1)+R(35,5,9,3,'#DE8A74',.5)+R(35,9,9,3,'#E0AE55',.5)+R(35,13,9,3,'#86A35C',.5)+L('M35 21L43 25','#33595A',1.600))
   +cyl(X+.86,Y+.62,0,.075,.18,'#5C9290',{t:'#86B4AE'})
   +plant(X+.88,Y+.14,0,1.200,'#F1E8D8')
   +cyl(X+.13,Y+.82,0,.06,.015,'#4C5B5E')+L(`M${pts([[X+.13,Y+.82,.01]])}L${pts([[X+.13,Y+.82,.62]])}`,'#4C5B5E',1.500)+furnish.lamp(X+.13,Y+.82,.56);
},
lamp(x,y,z){const [a,b]=P(x,y,z),on=furnish.on;return `<path d="M${f1(a-6)} ${f1(b-13)}h12l5 14q-11 5 -22 0z" fill="${on?'url(#shadeOn)':'#F3E7CF'}"/><ellipse cx="${f1(a)}" cy="${f1(b-13)}" rx="6" ry="2" fill="${on?'#FFE9AE':'#FBF3E0'}"/>`}
};

// 一间房：地面、墙、陈设、灯光
const room=(k,lit,dim)=>{
  const r=ROOMS[k],[X,Y]=r.o,q=[[X,Y,0],[X+1,Y,0],[X+1,Y+1,0],[X,Y+1,0]];
  furnish.on=lit;
  let s=`<clipPath id="c${k}"><polygon points="${pts(q)}"/></clipPath>`+poly(q,r.fl)+gZ(X,Y,0,k=='be'||k=='ai'?tiles(r.fl):planks(r.fl))+poly(q,'url(#fl)');
  // 墙根的暗角
  s+=`<g clip-path="url(#c${k})"><g filter="url(#b3)" opacity=".3">${poly([[X,Y,0],[X+1,Y,0],[X+1,Y+.09,0],[X,Y+.09,0]],'#3A2B20')}${poly([[X,Y,0],[X+.09,Y,0],[X+.09,Y+1,0],[X,Y+1,0]],'#3A2B20')}</g></g>`;
  if(lit){const [px,py]=P(X+.42,Y+.62,0);s+=`<g clip-path="url(#c${k})"><ellipse cx="${f1(px)}" cy="${f1(py)}" rx="104" ry="62" fill="url(#pool)"/></g>`}
  s+=furnish[k](X,Y);
  if(lit){const [cx,cy]=P(X+.5,Y+.52,.1),[lx,ly]=P(X+.13,Y+.82,.58);
    s+=`<g clip-path="url(#c${k})"><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="96" ry="62" fill="url(#warm)" opacity=".25" style="mix-blend-mode:soft-light"/></g><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="116" ry="80" fill="url(#warm)" opacity=".6" style="mix-blend-mode:soft-light"/><circle cx="${f1(lx)}" cy="${f1(ly)}" r="52" fill="url(#bulb)" opacity=".9" style="mix-blend-mode:screen"/>`}
  return s;
};
// 玻璃隔断
const glassY=(x,y,w,h)=>{const g=[[x,y,0],[x+w,y,0],[x+w,y,h],[x,y,h]];return poly(g,'url(#gl)')+box(x,y-.012,0,w,.024,.05,'#F1E8D8',{ao:0})+box(x,y-.012,h,w,.024,.022,'#F7EFDF',{ao:0})+box(x+w-.02,y-.012,.05,.02,.024,h-.05,'#F1E8D8',{ao:0,e:0})+poly([[x+w*.3,y,.05],[x+w*.42,y,.05],[x+w*.6,y,h],[x+w*.48,y,h]],'#fff','opacity=".16"')};
const glassX=(x,y,d,h)=>{const g=[[x,y,0],[x,y+d,0],[x,y+d,h],[x,y,h]];return poly(g,'url(#gl)')+box(x-.012,y,0,.024,d,.05,'#F1E8D8',{ao:0})+box(x-.012,y,h,.024,d,.022,'#F7EFDF',{ao:0})+box(x-.012,y+d-.02,.05,.024,.02,h-.05,'#F1E8D8',{ao:0,e:0})+poly([[x,y+d*.5,.05],[x,y+d*.38,.05],[x,y+d*.2,h],[x,y+d*.32,h]],'#fff','opacity=".16"')};

// 楼上的一层。open 为真时掀开顶，能看到整间屋
const upper=(i,lit,open)=>{
  const z=H1+.06+i*HT,zf=z+.05,h=HT-.05,wall=['#DFA07F','#8FB0A6','#A99BC0'][i],fl=['#D9AE78','#CDB389','#C6A67E'][i];
  let s=box(T0-.04,T0-.04,z,TW+.08,TW+.08,.05,'#F4ECDD',{e:.8});
  const q=[[T0,T0,zf],[T1,T0,zf],[T1,T1,zf],[T0,T1,zf]],cu='cu'+i+(open?'o':'')+(lit?'l':'');
  s+=`<clipPath id="${cu}"><polygon points="${pts(q)}"/></clipPath>`+poly(q,fl)+`<g clip-path="url(#${cu})">${gZ(T0,T0,zf,`<g transform="scale(${TW})">${planks(fl,10)}</g>`)}</g>`+poly(q,'url(#fl)');
  s+=face([[T0,T1,zf],[T0,T0,zf],[T0,T0,zf+h],[T0,T1,zf+h]],mix(wall,'#34444C',.15))+face([[T0,T0,zf],[T1,T0,zf],[T1,T0,zf+h],[T0,T0,zf+h]],wall);
  s+=`<g clip-path="url(#${cu})"><g filter="url(#b3)" opacity=".34">${poly([[T0,T0,zf],[T1,T0,zf],[T1,T0+.1,zf],[T0,T0+.1,zf]],'#3A2B20')}${poly([[T0,T0,zf],[T0+.1,T0,zf],[T0+.1,T1,zf],[T0,T1,zf]],'#3A2B20')}</g></g>`;
  desk.z=zf;let S='',G='',A='';
  if(i==0){ // 面试：长桌一边两把椅子，对面一把空椅子
    A=gZ(.66,.8,zf,R(0,0,106,82,'#F2E6CF',2)+R(4,4,98,74,'#4E8A84',1.5)+R(6.500,6.500,93,69,'#F2E6CF',1)+R(9,9,88,64,'#F7EEDC',1)+R(9,9,88,64,'none',1,'stroke="#DE8A74" stroke-width="1.600"')+Array.from({length:27},(_,i)=>L(`M${1.5+i*4} 82v4M${1.5+i*4} 0v-3`,'#E3D3B6',1.1)).join(''))
      // 左墙窗，后墙白板、挂钟
      +gX(T0,1.52,zf+.46,R(0,0,62,32,'#FBF3E2',1.200)+[0,1,2].map(k=>R(2+k*20,2,18,28,'url(#win)',.5)).join(''))
      +gY(.52,T0,zf+.48,R(0,0,56,33,'#D9CDB8',1.200)+R(1.300,1.300,53.400,30.400,'#FFFDF6',.8)+L('M6 8h17M6 12.500h13M6 17h15','#8FA39B',1.100)+`<path d="M31 21l6-9 5 5 6-8" fill="none" stroke="#DE8A74" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"/>`+R(30,24,18,1.200,'#C9C1B2'))
      +gY(1.3,T0,zf+.5,O(8,8,7.500,'#33444A')+O(8,8,6.300,'#FFFDF6')+L('M8 8V3.200','#33444A',1)+L('M8 8H11.600','#33444A',1.300));
    S=sh(.87,1.03,.62,.34,.27,zf)+sh(.95,.8,.17,.17,.3,zf)+sh(1.24,.8,.17,.17,.3,zf)+sh(1.1,1.48,.17,.17,.3,zf)+sh(.32,.95,.24,.55,.2,zf)+sh(1.5,.33,.32,.17,.4,zf)+sh(.76,1.52,.1,.1,.3,zf)+sh(.36,.36,.12,.12,.4,zf);
    G=plant(.42,.42,zf,1.300,'#F1E8D8')
      +box(1.5,.33,zf,.33,.17,.3,'#C28D58')+gY(1.5,.5,zf+.28,R(1.500,1,14,25,'#7B5836',.5)+R(17.500,1,14,25,'#7B5836',.5)+[0,1,2,3].map(k=>R(2.500+k*3,14-(k%2)*2,2.500,11+(k%2)*2,['#E8DCC3','#DE8A74','#6E9A93','#E0AE55'][k])).join('')+R(19,17,10,8,'#E9DFCB',.6)+L('M1.500 13h14M17.500 11h14','#C28D58',1.200))+mug(1.58,.42,zf+.3,'#DE8A74')+plant(1.74,.41,zf+.3,.8,'#F1E8D8')
      // 沙发
      +box(.31,.92,zf,.09,.6,.27,'#3F7470')+box(.31,.86,zf,.27,.07,.19,'#3F7470')+box(.4,.93,zf+.04,.19,.56,.09,'#5C9290')+box(.42,.96,zf+.13,.05,.17,.13,'#E0AE55')+box(.31,1.49,zf,.27,.07,.19,'#3F7470')
      +chair(.95,.78,'y-','#E9DFCB',zf)+chair(1.24,.78,'y-','#E9DFCB',zf)+desk(.86,1.03,.64,.34,.27,'#C99763')
      +box(.95,1.08,zf+.27,.1,.14,.006,'#FFFDF5',{ao:0})+box(1.24,1.08,zf+.27,.1,.14,.006,'#FFFDF5',{ao:0})+mug(1.1,1.12,zf+.27,'#DE8A74')+mug(1.4,1.12,zf+.27,'#F4EBDB')+gZ(1.08,1.26,zf+.272,R(0,0,12,8,'#FFFDF5',.5)+L('M2 2.500h8M2 5h6','#B9B09E',.7))
      +chair(1.09,1.47,'y+','#DE8A74',zf)+cyl(.8,1.56,zf,.07,.015,'#4C5B5E')+L(`M${pts([[.8,1.56,zf+.01]])}L${pts([[.8,1.56,zf+.5]])}`,'#4C5B5E',1.600)+(furnish.on=lit,furnish.lamp(.8,1.56,zf+.46));
  }else if(i==1){ // 一轮考核：一排排小桌和电脑
    const one=(x,y)=>desk(x,y,.3,.22,.24,'#D6A873')+box(x+.06,y+.09,zf+.24,.18,.1,.01,'#C9D3CF',{ao:0})+box(x+.06,y+.07,zf+.25,.18,.012,.12,'#33444A',{ao:0})+chair(x+.07,y+.26,'y+','#E0AE55',zf),p=[[.62,.95],[1.05,.95],[1.48,.95],[.62,1.42],[1.05,1.42],[1.48,1.42]];
    S=p.map(([a,b])=>sh(a,b,.3,.22,.24,zf)).join('');G=one(1.48,.5)+p.map(a=>one(...a)).join('');
  }else{ // 二轮考核：大桌、展板、模型
    S=sh(.95,1.2,.75,.42,.28,zf);
    G=box(.42,1.2,zf,.03,.5,.44,'#F5ECDC')+gX(.45,1.68,zf+.4,R(0,0,44,30,'#FFFDF6',1)+R(4,4,16,12,'#DE8A74',1)+R(24,4,16,12,'#5C9290',1)+L('M4 21h30M4 25h22','#B9B2A4',1.200))+chair(1.05,1.0,'y-','#77699A',zf)+chair(1.4,1.0,'y-','#77699A',zf)+desk(.95,1.2,.75,.42,.26,'#C99763')+box(1.02,1.28,zf+.26,.14,.14,.1,'#DE8A74')+box(1.2,1.3,zf+.26,.1,.1,.16,'#E0AE55')+box(1.4,1.36,zf+.26,.2,.14,.01,'#FFFDF5',{ao:0})+chair(1.1,1.66,'y+','#77699A',zf)+chair(1.45,1.66,'y+','#77699A',zf);
  }
  desk.z=0;
  const pool=lit&&i==0?`<g clip-path="url(#${cu})"><ellipse cx="${f1(P(1,1.5,zf)[0])}" cy="${f1(P(1,1.5,zf)[1])}" rx="104" ry="60" fill="url(#pool)"/></g>`:'';
  s+=A+pool+shade(S,cu)+G;
  const top=zf+h,fl1=[[T0,T1,zf],[T1,T1,zf],[T1,T1,top],[T0,T1,top]],fr=[[T1,T1,zf],[T1,T0,zf],[T1,T0,top],[T1,T1,top]];
  const fc='#F6EEDF',m=.018;
  if(open){ // 掀开顶：墙头、横梁和吊灯
    const [lx,ly]=P(.8,1.56,zf+.48),[cx,cy]=P(1.1,1.2,zf);
    s+=`<ellipse cx="${f1(cx)}" cy="${f1(cy-14)}" rx="150" ry="96" fill="url(#warm)" opacity=".6" style="mix-blend-mode:soft-light"/><circle cx="${f1(lx)}" cy="${f1(ly)}" r="58" fill="url(#bulb)" opacity=".7" style="mix-blend-mode:screen"/>`;
    s+=box(T0-.05,T0-.05,top,TW+.1,.05,.03,fc,{ao:0,e:.9})+box(T0-.05,T0-.05,top,.05,TW+.1,.03,fc,{ao:0,e:.9});
  }else if(lit){
    s+=[.62,1.12,1.6].map(a=>lampDown(a,1.62,top,.08,'#E0AE55',1)).join('')+lampDown(1.62,.8,top,.08,'#E0AE55',1);
    s+=poly(fl1,'#FFC566','opacity=".75" style="mix-blend-mode:soft-light"')+poly(fr,'#FFB550','opacity=".75" style="mix-blend-mode:soft-light"')+poly(fl1,'url(#glowL)')+poly(fr,'url(#glowR)');
  }else s+=poly(fl1,'url(#gL)')+poly(fr,'url(#gR)');
  if(open){
    const hg=.17,p1=[[T0,T1,zf],[T1,T1,zf],[T1,T1,zf+hg],[T0,T1,zf+hg]],p2=[[T1,T1,zf],[T1,T0,zf],[T1,T0,zf+hg],[T1,T1,zf+hg]];
    s+=poly(p1,'url(#gl)')+poly(p2,'url(#gl)');
    for(let k=1;k<=4;k++)s+=box(T1-.012,T0+(TW-m)*k/4,zf,.02,m,hg,fc,{ao:0,e:0});
    for(let k=1;k<=4;k++)s+=box(T0+(TW-m)*k/4,T1-.012,zf,m,.02,hg,fc,{ao:0,e:0});
    return s+box(T1-.015,T0,zf+hg,.035,TW,.02,fc,{ao:0,e:.9})+box(T0,T1-.015,zf+hg,TW,.035,.02,fc,{ao:0,e:.9})
      +box(T0-.05,T1-.02,zf,.05,.05,h,fc,{ao:0,e:.6})+box(T1-.02,T0-.05,zf,.05,.05,h,fc,{ao:0,e:.6})
      +box(T0-.05,T1-.02,top,.05,.05,.03,fc,{ao:0,e:.9})+box(T1-.02,T0-.05,top,.05,.05,.03,fc,{ao:0,e:.9});
  }
  const g=lit?.09:.17;
  s+=[[.12,.3],[.36,.42]].map(([a,b])=>poly([[T0+TW*a,T1,zf],[T0+TW*b,T1,zf],[T0+TW*(b+.14),T1,top],[T0+TW*(a+.14),T1,top]],'#fff',`opacity="${g}"`)).join('')+poly([[T1,T0+TW*.5,zf],[T1,T0+TW*.34,zf],[T1,T0+TW*.2,top],[T1,T0+TW*.36,top]],'#fff',`opacity="${g*.7}"`);
  for(let k=0;k<=4;k++){const x=T0+(TW-m)*k/4;s+=box(T1-.012,x,zf,.02,k%4?m:.035,h,fc,{ao:0,e:0});}
  for(let k=0;k<=4;k++){const x=T0+(TW-m)*k/4;s+=box(x,T1-.012,zf,k%4?m:.035,.02,h,fc,{ao:0,e:0});}
  return s;
};
const roof=(lit)=>{
  const z=H1+.06+3*HT,a=T0-.04,b=T1+.04,w=b-a,zf=z+.06,t='#F4ECDD';
  let s=box(a,a,z,w,w,.06,t,{e:.8});
  const q=[[a+.05,a+.05,zf],[b-.05,a+.05,zf],[b-.05,b-.05,zf],[a+.05,b-.05,zf]];
  s+=box(a,a,zf,.05,w,.09,t)+box(a,a,zf,w,.05,.09,t)+poly(q,'#C9A273')+`<clipPath id="crf"><polygon points="${pts(q)}"/></clipPath><g clip-path="url(#crf)">${gZ(a,a,zf,`<g transform="scale(${w})">${planks('#C9A273',12)}</g>`)}</g>`;
  s+=shade(sh(.4,.42,.6,.5,.4,zf)+sh(1.5,.45,.28,.5,.16,zf)+sh(1.2,1.1,.4,.3,.14,zf),'crf');
  // 楼梯间
  s+=box(.42,.42,zf,.55,.48,.36,'#E9DDC8')+box(.38,.38,zf+.36,.63,.56,.035,'#5C8F87')+gY(.55,.9,zf+.28,R(0,0,17,28,'#5E4634',1)+R(2,2,13,13,lit?'#FFE2A0':'#8FB0A6',.6)+O(14,18,1,'#E0AE55'))+gX(.97,.82,zf+.27,R(0,0,26,14,'#F7F0E2',.8)+R(1.500,1.500,23,11,lit?'#FFE2A0':'#7F9E98',.4));
  // 花槽和小桌
  s+=box(1.56,.46,zf,.2,.62,.12,'#B98553')+[0,1,2,3].map(i=>ball(1.66,.54+i*.15,zf+.17,.075,['#5F8F63','#7DA468','#4F8060','#86A35C'][i])).join('')
    +cyl(1.2,1.18,zf,.03,.16,'#4C5B5E')+cyl(1.2,1.18,zf+.16,.13,.02,'#F1E8D8')+cyl(1.02,1.3,zf,.05,.11,'#DE8A74')+cyl(1.4,1.16,zf,.05,.11,'#E0AE55')+plant(.44,1.2,zf,1.500,'#F1E8D8')+plant(.44,1.44,zf,1.200,'#DE8A74');
  s+=box(b-.05,a,zf,.05,w,.09,t)+box(a,b-.05,zf,w,.05,.09,t);
  // 楼顶的字
  const tx=(dx,f)=>`<text font-family="Helvetica Neue,Arial" font-weight="800" font-size="50" letter-spacing="3" fill="${f}" ${dx}>RDC</text>`;
  const zz=zf+.09;let e='';for(let k=30;k>0;k--)e+=gY(.52,T1-k*.0034,zz,tx('',mix('#CB8130','#8E5526',k/30)));
  s+=e+gY(.52,T1,zz,tx('',lit?'#FFE7A8':'#FFC04A'))+`<g opacity=".5">${gY(.52,T1,zz,`<text font-family="Helvetica Neue,Arial" font-weight="800" font-size="50" letter-spacing="3" fill="none" stroke="#FFE9B8" stroke-width=".7">RDC</text>`)}</g>`;
  return s;
};

const DEFS=`
<filter id="dmA" color-interpolation-filters="sRGB"><feColorMatrix values=".9 .01 0 0 .012 0 .915 0 0 .014 0 .01 .9 0 0 0 0 0 1 0"/></filter>
<filter id="dmB" color-interpolation-filters="sRGB"><feColorMatrix values=".87 .02 0 0 .012 .01 .885 .01 0 .018 .01 .03 .86 0 .04 0 0 0 1 0"/></filter>
<linearGradient id="glowL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB637" stop-opacity=".62"/><stop offset=".6" stop-color="#FFC65E" stop-opacity=".2"/><stop offset="1" stop-color="#FFD98C" stop-opacity=".12"/></linearGradient>
<linearGradient id="glowR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59F22" stop-opacity=".66"/><stop offset=".6" stop-color="#FFB547" stop-opacity=".26"/><stop offset="1" stop-color="#FFC568" stop-opacity=".14"/></linearGradient>
<filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.200"/></filter>
<filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="b12" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>
<filter id="b24" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
<linearGradient id="ao1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DD" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#26313A" stop-opacity=".2"/></linearGradient>
<linearGradient id="fl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4D8" stop-opacity=".3"/><stop offset="1" stop-color="#3C3A4A" stop-opacity=".12"/></linearGradient>
<linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE3DD"/><stop offset="1" stop-color="#FFF1C9"/></linearGradient>
<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#CBE4DF" stop-opacity=".12"/></linearGradient>
<linearGradient id="gL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6F5F2" stop-opacity=".62"/><stop offset="1" stop-color="#8FC0BE" stop-opacity=".46"/></linearGradient>
<linearGradient id="gR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8CBCC0" stop-opacity=".6"/><stop offset="1" stop-color="#4A8288" stop-opacity=".56"/></linearGradient>
<linearGradient id="litL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC65E" stop-opacity=".46"/><stop offset="1" stop-color="#C46A1C" stop-opacity=".12"/></linearGradient>
<linearGradient id="litR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB84C" stop-opacity=".4"/><stop offset="1" stop-color="#B65E18" stop-opacity=".1"/></linearGradient>
<radialGradient id="bulb"><stop offset="0" stop-color="#FFE7A6" stop-opacity=".95"/><stop offset=".35" stop-color="#FFC45E" stop-opacity=".42"/><stop offset="1" stop-color="#FFB040" stop-opacity="0"/></radialGradient>
<radialGradient id="pool"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset=".5" stop-color="#FFD071" stop-opacity=".4"/><stop offset="1" stop-color="#FFC04E" stop-opacity="0"/></radialGradient><radialGradient id="warm"><stop offset="0" stop-color="#FFE9AF"/><stop offset=".6" stop-color="#FFC25A" stop-opacity=".75"/><stop offset="1" stop-color="#FFB040" stop-opacity="0"/></radialGradient>
<linearGradient id="shadeOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE39A"/><stop offset="1" stop-color="#FFF7DA"/></linearGradient>
<linearGradient id="plL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6156"/><stop offset="1" stop-color="#204A41"/></linearGradient>
<linearGradient id="plR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21493F"/><stop offset="1" stop-color="#16352E"/></linearGradient>`;

// 整栋楼拆成几层，各自存成一张透明图：back 底座和树，u1/u2/u3 楼上三层，roof 楼顶，front 一楼五间房
const PB=.12,PH=.28;
const back=()=>{
  const a=-PB,b=3+PB;
  return `<g filter="url(#b24)" opacity=".46">${poly([[a+.1,b-.1,-PH],[b+.1,b+.12,-PH],[b+.8,a+.35,-PH],[1.2,a,-PH],[a,1.2,-PH]],'#233B3A')}</g><g filter="url(#b12)" opacity=".5">${poly([[a,b,-PH],[b,b+.06,-PH],[b+.14,a+.1,-PH],[a,a,-PH]],'#1D3331')}</g>`
    +tree(-.42,1.02,1.25,'#5E8E66')+tree(-.36,1.62,1.02,'#7DA068')+tree(-.3,2.18,.8,'#4F8264')+tree(2.5,-.3,.82,'#5E8E66')
    +face([[a,b,-PH],[b,b,-PH],[b,b,0],[a,b,0]],'url(#plL)',0)+face([[b,b,-PH],[b,a,-PH],[b,a,0],[b,b,0]],'url(#plR)',0)+face([[a,a,0],[b,a,0],[b,b,0],[a,b,0]],'#E8DCC6',0)+`<polyline points="${pts([[a,b,0],[b,b,0],[b,a,0]])}" fill="none" stroke="#FFF6E0" stroke-width="1.600"/>`
    +poly([[-.07,-.07,H1],[2,-.07,H1],[2,2,H1],[-.07,2,H1]],'#E9DEC9')+`<g filter="url(#b3)" opacity=".28">${poly([[.24,1.94,H1],[1.94,1.94,H1],[2.06,.3,H1],[2.06,2,H1],[.2,2,H1]],'#2B2A33')}</g>`+plant(.1,1.8,H1,1.300,'#DE8A74')+plant(.12,1.55,H1,1.100,'#F1E8D8');
};
const front=(sel)=>{
  const dk=(x,k)=>!sel||sel==k?x:`<g filter="url(#dmA)">${x}</g>`,W=k=>ROOMS[k].w,cap='#F7EFDF',b=3+PB;
  return dk(box(-.07,1.93,H1,2.09,.09,.045,cap,{e:.9})+box(1.93,-.07,H1,.09,2.0,.045,cap,{e:.9}))
    +dk(face([[0,2,0],[1,2,0],[1,2,H1],[0,2,H1]],W('fe'))+face([[0,3,0],[0,2,0],[0,2,H1],[0,3,H1]],mix(W('fe'),'#34444C',.16))+box(-.07,2,H1-.001,.07,1,.001,cap,{ao:0})+box(-.07,2.999,0,.07,.001,H1,'#F1E6D2',{ao:0})+room('fe',sel=='fe')+glassX(1,2,1,.56),'fe')
    +dk(face([[1,2,0],[2,2,0],[2,2,H1],[1,2,H1]],W('be'))+room('be',sel=='be')+glassX(2,2,1,.56),'be')
    +dk(face([[2,1,0],[2,0,0],[2,0,H1],[2,1,H1]],mix(W('ai'),'#34444C',.14))+face([[2,0,0],[3,0,0],[3,0,H1],[2,0,H1]],mix(W('ai'),'#FFE9C8',.06))+box(2,-.07,H1-.001,1,.07,.001,cap,{ao:0})+box(2.999,-.07,0,.001,.07,H1,'#D9CBB3',{ao:0})+room('ai',sel=='ai')+glassY(2,1,1,.56),'ai')
    +dk(face([[2,2,0],[2,1,0],[2,1,H1],[2,2,H1]],mix(W('an'),'#34444C',.14))+room('an',sel=='an')+glassY(2,2,1,.56),'an')
    +dk(room('ui',sel=='ui'),'ui')
    +dk(shade(sh(b,2.18,.4,.48,.1,-PH))+[0,1].map(i=>box(b+i*.14,2.2,-PH,.14,.44,.185-i*.092,'#EFE4CF',{e:.9})).join(''));
};
const LAYERS={back,front:()=>front(null)};
Object.keys(ROOMS).forEach(k=>{LAYERS['front-'+k]=()=>front(k)});
[0,1,2].forEach(i=>{const n='u'+(i+1);LAYERS[n]=()=>upper(i,false,false);LAYERS[n+'-lit']=()=>upper(i,true,false);LAYERS[n+'-open']=()=>upper(i,true,true)});
LAYERS.roof=()=>roof(false);LAYERS['roof-lit']=()=>roof(true);
// 画布范围（单位和楼一致）
const BOX=[-340,-350,760,800];
const svgOf=name=>`<svg xmlns="http://www.w3.org/2000/svg" width="${BOX[2]}" height="${BOX[3]}" viewBox="${BOX.join(' ')}"><defs>${DEFS}</defs>${LAYERS[name]()}</svg>`;
