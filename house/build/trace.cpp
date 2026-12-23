// 分层出图用的光线追踪：读三角形和灯，出线性亮度：每个像素 8 个数：物体颜色×覆盖、覆盖率、地面颜色、离镜头的距离。
// 材质最后一个数 matte：1 = 这里是地面，物体层到此为止；2 = 地面继续算光，结果写进地面颜色
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <cstdint>
#include <cstring>
using namespace std;
struct V{float x,y,z;V(float a=0):x(a),y(a),z(a){}V(float a,float b,float c):x(a),y(b),z(c){}
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}V operator*(float s)const{return{x*s,y*s,z*s};}float operator[](int i)const{return (&x)[i];}};
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline float len(V a){return sqrtf(dot(a,a));}static inline V norm(V a){return a*(1.f/max(1e-20f,len(a)));}static inline float mx(V a){return max(a.x,max(a.y,a.z));}
static inline V vmin(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}static inline V vmax(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Rng{uint64_t s;uint32_t n(){uint64_t o=s;s=o*6364136223846793005ULL+1442695040888963407ULL;uint32_t x=((o>>18)^o)>>27,r=o>>59;return(x>>r)|(x<<((-r)&31));}float f(){return (n()>>8)*(1.f/16777216.f);}};
struct Mat{V c;float rough,spec,metal;V e;float glass,paired,matte;};
struct Tri{V a,e1,e2;V n0,n1,n2;int m;};
struct Light{V p;float r;V c;};
struct Node{V lo;int l;V hi;int n;};
vector<Mat>M;vector<Tri>T;vector<Light>L;vector<Node>B;vector<int>ord;
static void build(vector<V>&lo,vector<V>&hi,vector<V>&ce){int n=T.size();ord.resize(n);for(int i=0;i<n;i++)ord[i]=i;B.reserve(2*n);B.push_back({});
 struct S{int nd,a,b;};vector<S>st{{0,0,n}};
 while(!st.empty()){S s=st.back();st.pop_back();V l(1e30),h(-1e30),cl(1e30),ch(-1e30);for(int i=s.a;i<s.b;i++){int k=ord[i];l=vmin(l,lo[k]);h=vmax(h,hi[k]);cl=vmin(cl,ce[k]);ch=vmax(ch,ce[k]);}
  B[s.nd].lo=l;B[s.nd].hi=h;int c=s.b-s.a;int ax=-1,sp=0;float best=1e30;
  if(c>2){for(int a=0;a<3;a++){float w=ch[a]-cl[a];if(w<1e-9)continue;V bl[16],bh[16];int bn[16]={0};for(int i=0;i<16;i++){bl[i]=V(1e30);bh[i]=V(-1e30);}
    for(int i=s.a;i<s.b;i++){int k=ord[i];int q=min(15,(int)((ce[k][a]-cl[a])/w*16));bn[q]++;bl[q]=vmin(bl[q],lo[k]);bh[q]=vmax(bh[q],hi[k]);}
    float ra[16];int rn[16];V x(1e30),y(-1e30);int m=0;auto ar=[](V a,V b){V d=b-a;return d.x*d.y+d.y*d.z+d.z*d.x;};
    for(int i=15;i>0;i--){x=vmin(x,bl[i]);y=vmax(y,bh[i]);m+=bn[i];ra[i]=m?ar(x,y):0;rn[i]=m;}x=V(1e30);y=V(-1e30);m=0;
    for(int i=0;i<15;i++){x=vmin(x,bl[i]);y=vmax(y,bh[i]);m+=bn[i];if(!m||!rn[i+1])continue;float co=ar(x,y)*m+ra[i+1]*rn[i+1];if(co<best){best=co;ax=a;sp=i+1;}}}
   V d=h-l;float A=d.x*d.y+d.y*d.z+d.z*d.x;if(ax>=0&&c<=4&&best>=A*c*1.0f)ax=-1;}
  if(ax<0){if(c>8){int md=(s.a+s.b)/2;int k=B.size();B.push_back({});B.push_back({});B[s.nd].l=k;B[s.nd].n=0;st.push_back({k,s.a,md});st.push_back({k+1,md,s.b});}else{B[s.nd].l=s.a;B[s.nd].n=c;}continue;}
  float w=ch[ax]-cl[ax];int md=partition(ord.begin()+s.a,ord.begin()+s.b,[&](int k){return min(15,(int)((ce[k][ax]-cl[ax])/w*16))<sp;})-ord.begin();
  int k=B.size();B.push_back({});B.push_back({});B[s.nd].l=k;B[s.nd].n=0;st.push_back({k,s.a,md});st.push_back({k+1,md,s.b});}}
struct Hit{float t,u,v;int i;};
static inline bool hb(const Node&n,V o,V id,float t,float&tn){float a=(n.lo.x-o.x)*id.x,b=(n.hi.x-o.x)*id.x;float l=min(a,b),h=max(a,b);a=(n.lo.y-o.y)*id.y;b=(n.hi.y-o.y)*id.y;l=max(l,min(a,b));h=min(h,max(a,b));a=(n.lo.z-o.z)*id.z;b=(n.hi.z-o.z)*id.z;l=max(l,min(a,b));h=min(h,max(a,b));tn=l;return h>=max(l,0.f)&&l<t;}
static inline bool ti(const Tri&t,V o,V d,float tm,Hit&h){V p=cross(d,t.e2);float de=dot(t.e1,p);if(fabsf(de)<1e-12f)return 0;float iv=1/de;V s=o-t.a;float u=dot(s,p)*iv;if(u<0||u>1)return 0;V q=cross(s,t.e1);float v=dot(d,q)*iv;if(v<0||u+v>1)return 0;float r=dot(t.e2,q)*iv;if(r<=1e-4f||r>=tm)return 0;h.t=r;h.u=u;h.v=v;return 1;}
static inline V safeinv(V d){auto f=[](float x){return 1.f/(fabsf(x)<1e-9f?(x<0?-1e-9f:1e-9f):x);};return{f(d.x),f(d.y),f(d.z)};}
static bool trace(V o,V d,Hit&h){V id=safeinv(d);int st[64],sp=0;st[sp++]=0;h.i=-1;h.t=1e30;float tn;if(!hb(B[0],o,id,1e30,tn))return 0;
 while(sp){const Node&n=B[st[--sp]];if(n.n){for(int i=0;i<n.n;i++){Hit k;int id2=ord[n.l+i];if(ti(T[id2],o,d,h.t,k)){h=k;h.i=id2;}}}else{float a,b;bool x=hb(B[n.l],o,id,h.t,a),y=hb(B[n.l+1],o,id,h.t,b);if(x&&y){if(a<b){st[sp++]=n.l+1;st[sp++]=n.l;}else{st[sp++]=n.l;st[sp++]=n.l+1;}}else if(x)st[sp++]=n.l;else if(y)st[sp++]=n.l+1;}}return h.i>=0;}
static V shadow(V o,V d,float tm){V id=safeinv(d);int st[64],sp=0;st[sp++]=0;V tr(1);float tn;
 while(sp){const Node&n=B[st[--sp]];if(!hb(n,o,id,tm,tn))continue;if(n.n){for(int i=0;i<n.n;i++){Hit k;const Tri&t=T[ord[n.l+i]];const Mat&m=M[t.m];if(m.paired>0)continue;if(ti(t,o,d,tm,k)){if(m.glass>0){tr=tr*(V(m.glass)+m.c*(1-m.glass)*.6f)*.94f;}else return V(0);}}}else{st[sp++]=n.l;st[sp++]=n.l+1;}}return tr;}
int W,H,spp,sky2;V cp,cr,cu,cf;float tanh_,aper,focd,fog0,fog1,fogH;V sund,sunc;float suna;V sz,sh,sg;float clampI=6,shx=0,shy=0;
static V sky(V d){if(d.y>0){float t=powf(d.y,.55f);return sh*(1-t)+sz*t;}float t=min(1.f,-d.y*4);return sh*(1-t)+sg*t;}
static void basis(V n,V&t,V&b){if(fabsf(n.x)>.5f)t=norm(cross(n,V(0,1,0)));else t=norm(cross(n,V(1,0,0)));b=cross(n,t);}
static V cosd(V n,Rng&r){float a=6.2831853f*r.f(),u=r.f(),s=sqrtf(u);V t,b;basis(n,t,b);return norm(t*(cosf(a)*s)+b*(sinf(a)*s)+n*sqrtf(1-u));}
static V cone(V n,float ca,Rng&r){float a=6.2831853f*r.f(),c=1-r.f()*(1-ca),s=sqrtf(max(0.f,1-c*c));V t,b;basis(n,t,b);return norm(t*(cosf(a)*s)+b*(sinf(a)*s)+n*c);}
static V direct(V p,V n,Rng&r){V o=p+n*2e-3f;V res(0);
 if(mx(sunc)>0){V d=cone(sund,suna,r);float c=dot(n,d);if(c>0)res=res+shadow(o,d,1e20)*sunc*c;}
 int N=L.size();if(N){static thread_local vector<float>w;w.resize(N);float s=0;for(int i=0;i<N;i++){V d=L[i].p-p;float d2=dot(d,d);float c=dot(d,n);w[i]=(c>-L[i].r)?mx(L[i].c)/(d2+.05f):0;s+=w[i];}
  if(s>1e-5f){float u=r.f()*s;int k=0;while(k<N-1&&u>=w[k]){u-=w[k];k++;}if(w[k]>0){V q=L[k].p;V rd=norm(V(r.f()-.5f,r.f()-.5f,r.f()-.5f));q=q+rd*L[k].r;V d=q-o;float d2=dot(d,d),l=sqrtf(d2);d=d*(1/l);float c=dot(n,d);if(c>0)res=res+shadow(o,d,l-1e-3f)*L[k].c*(c/(d2+.02f))*(s/w[k]);}}}
 return res;}
struct Px{V c;V al;V n;float a,z;V g;float t;};
static void radiance(V o,V d,Rng&r,Px&P){V thr(1);V C(0);V Cg(0);bool specB=true;float alpha=1;bool first=true,mat=false;int gl=0;float tot=0;V Co(0);
 for(int b=0;b<7;b++){Hit h;if(!trace(o,d,h)){if(first){P.t=(thr.x+thr.y+thr.z)/3;alpha=0;P.al=V(0);P.n=V(0,0,0);P.z=1e4;C=V(0);}else{V s=thr*sky(d);float m=mx(s);if(m>clampI)s=s*(clampI/m);C=C+s;}break;}
  const Tri&t=T[h.i];const Mat&m=M[t.m];V p=o+d*h.t;V ng=norm(cross(t.e1,t.e2));V n=norm(t.n0*(1-h.u-h.v)+t.n1*h.u+t.n2*h.v);if(dot(ng,d)>0){ng=ng*-1;}if(dot(n,ng)<0)n=n*-1;tot+=h.t;
  if(first&&m.matte>0){P.t=(thr.x+thr.y+thr.z)/3;P.al=V(0);P.n=n;P.z=tot;first=false;Co=C+Cg;C=V(0);Cg=V(0);mat=true;if(m.matte<1.5f)break;}
  if(m.glass>0){float c=fabsf(dot(ng,d));float fr=.04f+.96f*powf(1-c,5);if(first){fr=min(.5f,fr);V rd=d-ng*(2*dot(d,ng));V k=thr*sky(rd)*(fr*.8f)+thr*direct(p,n,r)*m.c*(.32f*(1-m.glass))+thr*m.e*(1-m.glass);Cg=Cg+k;thr=thr*(V(m.glass)+m.c*(1-m.glass))*(1-fr);o=p+d*2e-3f;if(gl++<14)b--;continue;}if(r.f()<min(.9f,fr*1.6f)){d=d-ng*(2*dot(d,ng));o=p+ng*2e-3f;specB=true;if(first){first=false;P.al=V(1);P.n=n;P.z=tot;float f=(tot-fog0)/(fog1-fog0);f=max(0.f,min(1.f,f));alpha=1-f*f*(3-2*f);}continue;}
   if(r.f()<1-m.glass){/* 玻璃自身的一点颜色 */V s=direct(p,n,r)*m.c*.32f;C=C+thr*s+thr*m.e;thr=thr*m.c;}o=p+d*2e-3f;b-=(b>0&&r.f()<.7f);continue;}
  if(first){first=false;P.al=m.metal>0?V(1):m.c;P.n=n;P.z=tot;float f=(tot-fog0)/(fog1-fog0);f=max(0.f,min(1.f,f));alpha=1-f*f*(3-2*f);if(fogH>0){}}
  if(mx(m.e)>0&&(specB||m.paired==0)){V s=thr*m.e;float q=mx(s);if(!specB&&q>clampI)s=s*(clampI/q);C=C+s;}
  float cs=max(0.f,-dot(n,d));float F=m.metal>0?1.f:m.spec*(.04f+.96f*powf(1-cs,5)*(1-m.rough*.7f));
  if(r.f()<F){V rf=d-n*(2*dot(d,n));float ca=1-m.rough*m.rough*.55f;V nd=cone(rf,ca,r);if(dot(nd,ng)<=0)nd=rf;if(dot(nd,ng)<=0)break;if(m.metal>0)thr=thr*m.c;
    /* 粗糙高光里补上太阳 */ if(mx(sunc)>0){float k=dot(rf,sund);float w=1-ca;if(k>ca&&m.rough>.12f){V s=thr*shadow(p+n*2e-3f,sund,1e20)*sunc*(min(4.f,.16f/w)*(k-ca)/w);float q=mx(s);if(q>clampI)s=s*(clampI/q);C=C+s;}}
    d=nd;o=p+ng*2e-3f;specB=true;continue;}
  thr=thr*m.c;V s=thr*direct(p,n,r);if(b>0){float q=mx(s);if(q>clampI)s=s*(clampI/q);}C=C+s;
  if(b>2){float q=min(.95f,mx(thr)*1.4f);if(r.f()>q)break;thr=thr*(1/q);}
  d=cosd(n,r);if(dot(d,ng)<=0)d=d-ng*(2*dot(d,ng));o=p+ng*2e-3f;specB=false;}
 if(mat){P.g=C+Cg;P.c=Co;}else P.c=C*alpha+Cg;P.a=alpha;}
static inline bool ok(V a){return fabsf(a.x)<1e20f&&fabsf(a.y)<1e20f&&fabsf(a.z)<1e20f;}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");auto R=[&](void*p,int n){if(fread(p,4,n,f)!=(size_t)n){puts("short");exit(1);}};auto F=[&]{float x;R(&x,1);return x;};auto Vr=[&]{V a;R(&a,3);return a;};
 W=F();H=F();spp=F();cp=Vr();cr=Vr();cu=Vr();cf=Vr();tanh_=F();aper=F();focd=F();fog0=F();fog1=F();sund=norm(Vr());sunc=Vr();suna=cosf(F());sz=Vr();sh=Vr();sg=Vr();shx=F();shy=F();
 int nm=F(),nl=F(),nt=F();M.resize(nm);for(auto&m:M){R(&m,12);}L.resize(nl);for(auto&l:L){l.p=Vr();l.r=F();l.c=Vr();}
 T.resize(nt);vector<V>lo(nt),hi(nt),ce(nt);for(int i=0;i<nt;i++){Tri&t=T[i];V a=Vr(),b=Vr(),d=Vr();t.n0=Vr();t.n1=Vr();t.n2=Vr();t.a=a;t.e1=b-a;t.e2=d-a;t.m=F();lo[i]=vmin(a,vmin(b,d));hi[i]=vmax(a,vmax(b,d));ce[i]=(lo[i]+hi[i])*.5f;}fclose(f);
 build(lo,hi,ce);fprintf(stderr,"tris %d nodes %zu lights %d\n",nt,B.size(),nl);
 vector<Px>I(W*H);atomic<int>y0{0};vector<thread>th;int nth=c>3?atoi(v[3]):9;
 for(int k=0;k<nth;k++)th.emplace_back([&]{int y;while((y=y0++)<H)for(int x=0;x<W;x++){Rng r{(uint64_t)(y*W+x)*7919ULL*2654435761ULL+12345};r.n();r.n();Px A{};float w=1.f/spp;
   for(int s=0;s<spp;s++){float sx=(x+r.f()*1.1f-.05f)/W*2-1+shx,sy=1-(y+r.f()*1.1f-.05f)/H*2+shy;V d=norm(cf+cr*(sx*tanh_*W/H)+cu*(sy*tanh_));V o=cp;if(aper>0){float t=focd/dot(d,cf);V fp=o+d*t;float a=6.2831853f*r.f(),q=aper*sqrtf(r.f());o=o+cr*(cosf(a)*q)+cu*(sinf(a)*q);d=norm(fp-o);}
     Px P{};radiance(o,d,r,P);/* 无穷大和无效数都丢掉：漏一个，去噪会把它扩散成一块黑方块 */if(!(ok(P.c)&&ok(P.al)&&ok(P.n)&&fabsf(P.z)<1e30f))continue;float q=mx(P.c);if(q>12)P.c=P.c*(12/q);A.c=A.c+P.c*w;A.al=A.al+P.al*w;A.n=A.n+P.n*w;A.a+=P.a*w;A.g=A.g+P.g*w;A.t+=P.t*w;A.z+=min(P.z,1e3f)*w;}
   I[y*W+x]=A;}});for(auto&t:th)t.join();
 // 按颜色拆开后去噪
 vector<V>X(W*H),Y(W*H);for(int i=0;i<W*H;i++){V a=I[i].al;X[i]={I[i].c.x/(a.x+.03f),I[i].c.y/(a.y+.03f),I[i].c.z/(a.z+.03f)};}
 float sig=c>4?atof(v[4]):.35f;const float kw[3]={.375f,.25f,.0625f};
 for(int it=0;it<4&&sig>0;it++){int st=1<<it;atomic<int>q{0};vector<thread>t2;for(int k=0;k<nth;k++)t2.emplace_back([&]{int y;while((y=q++)<H)for(int x=0;x<W;x++){int i=y*W+x;V s(0);float ws=0;V c0=X[i];float l0=mx(c0);for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){int xx=x+dx*st,yy=y+dy*st;if(xx<0||yy<0||xx>=W||yy>=H)continue;int j=yy*W+xx;V da=I[j].al-I[i].al,dn=I[j].n-I[i].n;float dz=fabsf(I[j].z-I[i].z)/(.02f*I[i].z+.02f);float dl=fabsf(mx(X[j])-l0)/(sig/(1<<it)*(l0+.08f));float w=kw[abs(dx)]*kw[abs(dy)]*expf(-dot(da,da)*900-dot(dn,dn)*14-dz*dz*.25f/(st*st)-dl*dl);s=s+X[j]*w;ws+=w;}Y[i]=s*(1/ws);}});for(auto&t:t2)t.join();swap(X,Y);}
 f=fopen(v[2],"wb");float hd[2]={(float)W,(float)H};fwrite(hd,4,2,f);for(int i=0;i<W*H;i++){V a=I[i].al;float o[8]={X[i].x*(a.x+.03f),X[i].y*(a.y+.03f),X[i].z*(a.z+.03f),1-I[i].t,I[i].g.x,I[i].g.y,I[i].g.z,I[i].z};fwrite(o,4,8,f);}fclose(f);}
