// 几何小工具：材质、盒子、圆柱、管子、挤出、灯。每个网格的 userData.m 是材质，灯放在 userData.light
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {T};
export const lin=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};
export const mats=[];
const memo={};
export const M=(c,o={})=>{const k=c+JSON.stringify(o);if(memo[k])return memo[k];const m={id:mats.length,c:lin(c),rough:o.r??.6,spec:o.s??1,metal:o.m?1:0,e:o.e?lin(o.ec||c).map(v=>v*o.e):[0,0,0],glass:o.g??0,paired:o.p?1:0};mats.push(m);return memo[k]=m};
export const G=(p,x=0,y=0,z=0,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p&&p.add(g);return g};
const add=(g,geo,[x,y,z],m,o={})=>{const e=new T.Mesh(geo);e.position.set(x,y,z);e.rotation.set(o.rx||0,o.ry||0,o.rz||0);if(o.sc)e.scale.set(...o.sc);e.userData.m=m;g.add(e);return e};
export const raw=add;
const gc={};
// 盒子：y 是底面
export const B=(g,[w,h,d],[x,y,z],m,o={})=>{const r=Math.min(o.r??.03,w/2.01,h/2.01,d/2.01);const k=[w,h,d,r,o.seg].join();const geo=gc[k]||(gc[k]=r<.006?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,o.seg??(r>.08?4:2),r));return add(g,geo,[x,y+h/2,z],m,o)};
export const C=(g,rt,rb,h,[x,y,z],m,o={})=>{const b=Math.min(o.b??.02,rt*.5||.001,h/2.1);const pts=[];if(!o.open)pts.push(new T.Vector2(0,0));pts.push(new T.Vector2(rb-b,0),new T.Vector2(rb-b*.3,b*.3),new T.Vector2(rb,b),new T.Vector2(rt,h-b),new T.Vector2(rt-b*.3,h-b*.3),new T.Vector2(Math.max(0,rt-b),h));if(!o.open)pts.push(new T.Vector2(0,h));const e=add(g,flatten(new T.LatheGeometry(pts,o.seg||28)),[0,0,0],m,{});const w=new T.Group();w.position.set(x,y,z);w.rotation.set(o.rx||0,o.ry||0,o.rz||0);g.add(w);w.add(e);if(o.mid)e.position.y=-h/2;return w};
// 硬边保留、曲面平滑：按夹角重算法线
export function flatten(geo,ang=38){const g=geo.index?geo.toNonIndexed():geo;const p=g.attributes.position,n=p.count,fn=[],map=new Map();const a=new T.Vector3,b=new T.Vector3,c=new T.Vector3;const key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);b.sub(a);c.sub(a);const v=new T.Vector3().crossVectors(b,c);fn.push(v);for(let k=0;k<3;k++){const q=key(i+k);(map.get(q)||map.set(q,[]).get(q)).push(i/3)}}
 const N=new Float32Array(n*3),cs=Math.cos(ang*Math.PI/180),un=fn.map(v=>v.clone().normalize());for(let i=0;i<n;i++){const f=i/3|0,s=new T.Vector3;for(const q of map.get(key(i)))if(un[q].dot(un[f])>cs||q===f)s.add(fn[q]);s.normalize();N.set([s.x,s.y,s.z],i*3)}g.setAttribute('normal',new T.BufferAttribute(N,3));return g}
export const S=(g,r,p,m,o={})=>add(g,gc['s'+(o.d??5)]||(gc['s'+(o.d??5)]=new T.IcosahedronGeometry(1,o.d??5)),p,m,{...o,sc:[r*(o.sx||1),r*(o.sy||1),r*(o.sz||1)]});
export const Cap=(g,r,h,p,m,o={})=>add(g,new T.CapsuleGeometry(r,h,6,14),p,m,o);
export const Tube=(g,pts,r,m,o={})=>add(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),!!o.closed,'catmullrom',o.t??.5),o.n||pts.length*8,r,o.seg||8,!!o.closed),[0,0,0],m);
export const Stick=(g,a,b,r,m,seg=8)=>{const A=new T.Vector3(...a),Bb=new T.Vector3(...b),d=Bb.clone().sub(A);const e=add(g,new T.CylinderGeometry(r,r,d.length(),seg),A.clone().add(Bb).multiplyScalar(.5).toArray(),m);e.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return e};
export const Ex=(g,shape,depth,p,m,o={})=>{const b=o.b??0;return add(g,flatten(new T.ExtrudeGeometry(shape,{depth:depth-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:o.cs||14})),p,m,o)};
export const Tor=(g,R,r,p,m,o={})=>add(g,new T.TorusGeometry(R,r,o.a||10,o.n||40,o.arc||Math.PI*2),p,m,o);
export const Lat=(g,pts,p,m,o={})=>add(g,flatten(new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),o.n||32),o.ang||38),p,m,o);
export const light=(g,p,r,c,pw)=>{const e=new T.Object3D;e.position.set(...p);e.userData.light={r,c:lin(c).map(v=>v*pw)};g.add(e)};
export const rr=(w,h,r,x=0,y=0,S0=T.Shape)=>{const s=new S0();const a=x-w/2,b=y,c=x+w/2,d=y+h;s.moveTo(a+r,b);s.lineTo(c-r,b);s.quadraticCurveTo(c,b,c,b+r);s.lineTo(c,d-r);s.quadraticCurveTo(c,d,c-r,d);s.lineTo(a+r,d);s.quadraticCurveTo(a,d,a,d-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s};
let seed=7;export const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*(seed-1)/2147483646};export const reseed=n=>{seed=n};
const steel=M('#B9B3BE',{m:1,r:.35}),dark=M('#2C2130',{r:.5});
export const glow=(c,e,o={})=>M(c,{e,...o});
export function laptop(g,p,ry,on){const k=G(g,...p,ry);B(k,[.36,.022,.24],[0,0,0],steel,{r:.01,seg:1});B(k,[.31,.006,.12],[0,.021,-.03],dark,{r:.002});const s=G(k,0,.02,-.12);s.rotation.x=-.28;B(s,[.36,.24,.018],[0,0,0],steel,{r:.008,seg:1});B(s,[.33,.205,.006],[0,.018,.01],on,{r:.002});return k}
