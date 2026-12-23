# 把 out/ 里的分层图编码成网页用的 webp，写进 ../img/，位置和锚点写进 ../layers.js。要有 numpy、Pillow 和 cwebp
# 用法：python3 pack.py [图层名,图层名…]   不写就全部重做。先跑 bake.mjs。
# 编码：颜色 = 线性亮度取对数压进 8 位，e = ln(1+A·c)/ln(1+A·R)，A、R 每张图自己定（写在 layers.js 里），暗部的级差和亮部一样细。
#   颜色已除掉覆盖率并往外延了一圈，边缘缩放时不会发黑；覆盖率（楼挡住天空和地面的程度）单独存成无损的 a-*.webp。
import json,os,sys,subprocess,tempfile
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));B=f'{H}/out/';OUT=os.path.dirname(H);IMG=f'{OUT}/img'
def rd(n):
    d=np.fromfile(f'{B}{n}.f32',np.float32);w,h=int(d[0]),int(d[1]);a=d[2:].reshape(h,w,8).copy()
    if not np.isfinite(a).all(): sys.exit(f'{n} 里有无效像素，重渲这一层')
    return a,json.load(open(f'{B}{n}.json'))
lum=lambda c:c@np.array([.2126,.7152,.0722],np.float32)
def fire(c,k=1,lim=.02):  # 比周围 3×3 中位数亮很多的单点压回去；真正的灯泡（>3）留着
    for _ in range(k):
        p=np.pad(c,((1,1),(1,1),(0,0)),'edge');h,w=c.shape[:2]
        m=np.median(np.stack([p[y:y+h,x:x+w] for y in range(3) for x in range(3)]),0);l=c.max(-1);b=(l>m.max(-1)*1.6+lim)&(l<3);c=np.where(b[...,None],m,c)
    return c.astype(np.float32)
def fill(c,w):  # 往外延：空的地方用附近有颜色的地方补
    h0,w0=w.shape
    if min(h0,w0)<=2 or w.min()>.999: return np.where(w[...,None]>1e-4,c,0)
    p=((0,h0%2),(0,w0%2));cw=np.pad(c*w[...,None],p+((0,0),));ww=np.pad(w,p)
    f=lambda a:a[::2,::2]+a[1::2,::2]+a[::2,1::2]+a[1::2,1::2]
    s=f(ww);lo=fill(f(cw)/np.maximum(s,1e-6)[...,None],np.minimum(s,1));up=lo.repeat(2,0).repeat(2,1)[:h0,:w0];return c*w[...,None]+up*(1-w[...,None])
def gb(a,s):
    if a.ndim==2:return gb(a[...,None],s)[...,0]
    p=int(3*s)+1;q=np.pad(a.astype(np.float64),((p,p),(p,p),(0,0)),'edge');h,w=q.shape[:2]
    g=np.exp(-2*(np.pi*s)**2*(np.fft.fftfreq(h)[:,None]**2+np.fft.rfftfreq(w)[None]**2));return np.fft.irfft2(np.fft.rfft2(q,axes=(0,1))*g[...,None],s=(h,w),axes=(0,1))[p:-p,p:-p]
def save(name,e,q=None):
    im=Image.fromarray((np.clip(e,0,1)*255+.5).astype(np.uint8));f=tempfile.mktemp('.png');im.save(f)
    subprocess.run(['cwebp','-quiet','-m','6',*(['-lossless','-z','9'] if q is None else ['-q',str(q),'-sharp_yuv','-sns','30']),f,'-o',f'{IMG}/{name}.webp'],check=True);os.remove(f);return os.path.getsize(f'{IMG}/{name}.webp')
def logpack(name,c,w,q,cap=8):
    v=c[w>.5];v=v if len(v) else c.reshape(-1,3);R=float(min(cap,max(.05,np.quantile(v.max(-1),.9995)*1.02)));mid=float(np.quantile(lum(v),.5));A=float(np.clip(5/max(mid,.004),8,400))
    return dict(A=round(A,3),R=round(R,4)),save(name,np.log1p(A*np.clip(c,0,R))/np.log1p(A*R),q)
LIN=lambda h:np.array([(v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4) for v in(int(h[i:i+2],16)/255 for i in(1,3,5))])
def pack(n,meta):
    a,j=rd(n);k=j['kind'];o=dict(win=[round(v,2) for v in j['win']]);c=a[...,:3];cov=a[...,3];sz=0
    if k=='lift': o['z']=save('lift',a[...,:3]);return o          # 红=第 1 层以上，绿=第 2 层以上，蓝=楼顶
    if k in('base','lamp'):
        c=fire(c/np.maximum(cov,.06)[...,None],1 if k=='base' else 2);w=np.clip((cov-.04)/.1,0,1);c=fill(c,w)
        if k=='lamp': c=np.maximum(c-.0008,0)
        e,sz=logpack(n,c,cov,94 if k=='base' else 91);o.update(e)
        if k=='base': o['m']=[round(float(v),4) for v in a[...,:3][cov>.9].mean(0)]
        if n in('base-day','party-0','party-1') or n.startswith('open') and n in('open1-day','open2-blue','open3-blue'):
            t='house' if n=='base-day' else n.split('-')[0] if n[0]=='o' else n;sz+=save('a-'+t,cov);meta['cov'][t]=o['win']
        if n.startswith('fbase-'):  # 带小人的远近，和整栋楼用同一把尺
            z=np.where(cov>.9,a[...,7],0);lo,hi=meta['depth'];z=fill(z[...,None].astype(np.float32),(cov>.9)*1.)[...,0];z=gb(z,.8);sz+=save('fdepth'+n[5:],(z-lo)/(hi-lo),96)
        if n=='base-day':  # 远近：只给推近那一幕虚化用；先抹匀一点再缩小，清楚和虚的交界才没有锯齿
            z=np.where(cov>.9,a[...,7],0);w=(cov>.9)*1.;z=gb(fill(z[...,None].astype(np.float32),w.astype(np.float32))[...,0],2.2)[::2,::2];lo,hi=float(z.min()),float(z.max());sz+=save('depth',(z-lo)/(hi-lo),96);meta['depth']=[round(lo,3),round(hi,3)]
    else:
        full=(cov<.004)*1.;g=fire(a[...,4:7],2,.0005).astype(np.float64);K=a.shape[1]/j['win'][2];sg=.45 if k=='ground' and K>1.9 else 1;near=gb(full,sg*K);G=g*full[...,None]
        s1=gb(G,sg*K)/np.maximum(near,1e-4)[...,None];s2=gb(G,5*K)/np.maximum(gb(full,5*K),1e-4)[...,None];t=np.clip(near*4,0,1)[...,None];g=s1*t+s2*(1-t);s3=gb(G,22*K)/np.maximum(gb(full,22*K),1e-6)[...,None];t=np.clip(gb(full,5*K)*60,0,1)[...,None];g=g*t+s3*(1-t)
        if k=='ground':  # 影子 = 这里的亮度 / 没有遮挡处的亮度
            h,w=full.shape;ref=np.median(g[int(h*.86):,:int(w*.3)].reshape(-1,3),0);t=['day','dusk','blue','night'].index(n.split('-')[1]);g=g/ref;hi=float(max(1.1,np.quantile(g,.9995)*1.02))
            if n.startswith('gnd-'): meta['gs'][t]=[round(float(v),4) for v in LIN(meta['time'][t]['gc'])/ref]
            o['hi']=round(hi,4);sz=save(n,g/hi,94)
        else:  # 灯照到地面：减掉远处那一点普照的，远处的地面颜色才跟着天空走
            g=g/LIN('#BCBCBC');h,w=full.shape;u,v,ww,hh=j['win'];far=np.median(g[int((590-v)/hh*h):,int(-u/ww*w):int((375-u)/ww*w)].reshape(-1,3),0);o['far']=[round(float(q),5) for q in far]
            e,sz=logpack(n,np.maximum(g-far,0).astype(np.float32),np.ones(full.shape),90,30);o.update(e)
    o['z']=sz;return o
if __name__=='__main__':
    os.makedirs(IMG,exist_ok=True);m=json.load(open(B+'meta.json'));f=B+'packed.json';P=json.load(open(f)) if os.path.exists(f) else dict(layers={},cov={},gs=[[1,1,1]]*4)
    P['time']=m['time'];ns=sys.argv[1].split(',') if len(sys.argv)>1 else [x[:-5] for x in sorted(os.listdir(B)) if x.endswith('.json') and os.path.exists(B+x[:-5]+'.f32')]
    if len(sys.argv)<2: P.update(layers={},cov={})
    for n in ns: P['layers'][n]=pack(n,P);print(n,P['layers'][n])
    json.dump(P,open(f,'w'));L={k:{a:b for a,b in v.items() if a!='z'} for k,v in P['layers'].items()}
    out=dict(anchors=m['anchors'],layers=L,cov=P['cov'],depth=P.get('depth'),gs=P['gs'])
    open(f'{OUT}/layers.js','w').write('// 由 build/pack.py 生成，不要手改。图里坐标 = 楼底座宽 336 的那一屏的坐标，win 是 [左,上,宽,高]\nwindow.HOUSE_META = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
    z=sum(v['z'] for v in P['layers'].values());first=sum(P['layers'][n]['z'] for n in('base-day','gnd-day') if n in P['layers']);print(f'共 {len(L)} 层 {z/1e6:.2f}MB，首屏 {first/1e6:.2f}MB')
