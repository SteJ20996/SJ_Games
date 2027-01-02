import numpy as np, sys, time
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
T=np.random.default_rng(5).random((64,64,64)).astype(np.float32)
@njit(fastmath=True,inline='always',cache=True)
def vn(T,x,y,z):
    i=np.floor(x);j=np.floor(y);k=np.floor(z);f=x-i;g=y-j;h=z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h)
    a=int(i)&63;b=int(j)&63;c=int(k)&63;A=(a+1)&63;B=(b+1)&63;C=(c+1)&63
    u=(T[a,b,c]*(1-f)+T[A,b,c]*f)*(1-g)+(T[a,B,c]*(1-f)+T[A,B,c]*f)*g
    v=(T[a,b,C]*(1-f)+T[A,b,C]*f)*(1-g)+(T[a,B,C]*(1-f)+T[A,B,C]*f)*g
    return u*(1-h)+v*h
@njit(fastmath=True,cache=True)
def fbm(T,x,y,z,o):
    s=0.;a=.5;t=0.
    for _ in range(o): s+=a*vn(T,x,y,z);t+=a;x=x*2.03+1.7;y=y*2.03+9.2;z=z*2.03+4.1;a*=.5
    return s/t
@njit(fastmath=True,cache=True)
def hash2(a,b,s):
    h=(a*374761393+b*668265263+s*1274126177)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; return ((h^(h>>16))&0xffffff)/16777216.
@njit(fastmath=True,cache=True)
def dens(T,x,y,z,F):
    # F: top, amp, cloud density, haze density, haze base, haze height, feature size, dist fade
    d=F[3]*np.exp(-max(0.,z-F[4])/F[5])
    if F[2]>0 and z<F[0]+F[1]*.8:
        q=1/F[6]; n=fbm(T,x*q,y*q,z*q*1.7,5); top=F[0]+F[1]*(n*2-1)+F[1]*.5*(2*vn(T,x*q*.23,y*q*.23,3.3)-1); e=(top-z)/(F[1]*.22)
        if e>0: d+=F[2]*min(1.,e)
    return d
@njit(fastmath=True,cache=True)
def sky(T,dx,dy,dz,K,out):
    # K 0-2 zenith,3-5 horizon,6-8 glow col,9-11 glow dir,12 glow power,13 glow amt,14 stars,15 milky,16-18 milky normal,19-21 moon dir,22 moon size(rad),23 moon bright,24-26 comet head,27-29 comet tail dir,30 comet len,31 comet bright,32 aurora
    e=max(0.,dz); h=(1-min(1.,e*1.15))**3.2
    for c in range(3): out[c]=K[c]*(1-h)+K[3+c]*h
    g=max(0.,dx*K[9]+dy*K[10]+dz*K[11]); g=g**K[12]*K[13]
    for c in range(3): out[c]+=K[6+c]*g
    b=dx*K[16]+dy*K[17]+dz*K[18]; mw=np.exp(-(b/.21)**2)
    if K[15]>0:
        n=fbm(T,dx*5+9,dy*5,dz*5,6); m=fbm(T,dx*9,dy*9+3,dz*9,5); v=mw*max(0.,n*1.9-.55)*(1-.85*np.exp(-(b/.05)**2)*min(1.,m*1.5))*K[15]*min(1.,e*5)
        out[0]+=v*.60;out[1]+=v*.78;out[2]+=v*1.05
    if K[36]>0:
        pc=dx*K[33]+dy*K[34]+dz*K[35]; an=np.arccos(max(-1.,min(1.,pc))); ux,uy,uz=-K[35]*K[33],-K[35]*K[34],1-K[35]*K[35]; ul=np.sqrt(ux*ux+uy*uy+uz*uz)+1e-9; ux/=ul;uy/=ul;uz/=ul; vx,vy,vz=K[34]*uz-K[35]*uy,K[35]*ux-K[33]*uz,K[33]*uy-K[34]*ux; az=np.arctan2(dx*vx+dy*vy+dz*vz,dx*ux+dy*uy+dz*uz)+np.pi
        for l in range(2):
            s=(.0062,.0031)[l]; j=int(np.floor(an/s))
            for q in range(4):
                h0=hash2(j,q,l+50); pr=min(1.,(.14+an*.62)*(.5,.62)[l])
                if h0<pr:
                    r0=(j+.15+.7*hash2(j,q,l+60))*s; a0=hash2(j,q,l+70)*2*np.pi; da=(az-a0)%(2*np.pi); L=K[37]
                    if da<L:
                        mg=hash2(j,q,l+80)**4; sz=(.00052,.00040)[l]*(1+mg*1.1); e1=min(1.,min(da,L-da)*max(an,.02)/.002); v=K[36]*(.10+mg*1.5)*np.exp(-((an-r0)/sz)**2)*e1*min(1.,max(0.,dz)*14)*(.85+.3*hash2(int(da*260),j,q)); c0=hash2(j,q,l+90)
                        out[0]+=v*(.8+.4*c0);out[1]+=v*.95;out[2]+=v*(1.2-.35*c0)
    if K[14]>0:
        th=np.arctan2(dy,dx);ph=np.arcsin(max(-1.,min(1.,dz)))
        for l in range(3):
            s=(.011,.006,.0036)[l]; P=(.05,.10,.17+.35*mw)[l]; A=(5.,1.5,.5)[l]; j=int(np.floor(ph/s)); cw=s/max(.15,np.cos((j+.5)*s)); i=int(np.floor(th/cw))
            if hash2(i,j,l)<P:
                px=(i+.2+.6*hash2(i,j,l+9))*cw;py=(j+.2+.6*hash2(i,j,l+19))*s; r2=((th-px)*np.cos(ph))**2+(ph-py)**2; mg=hash2(i,j,l+29)**5; sz=(.00072,.0005,.0004)[l]*(1+mg*.7); v=K[14]*A*(.12+mg)*np.exp(-r2/(sz*sz))*min(1.,e*9); q=hash2(i,j,l+39)
                out[0]+=v*(.75+.45*q);out[1]+=v*.92;out[2]+=v*(1.2-.35*q)
    if K[23]>0:
        c=dx*K[19]+dy*K[20]+dz*K[21]; a=np.arccos(min(1.,c)); 
        if a<K[22]*1.05:
            n=fbm(T,dx*60,dy*60,dz*60,5); v=K[23]*min(1.,(K[22]*1.05-a)/(K[22]*.05))*(.62+.5*n); out[0]+=v;out[1]+=v*.97;out[2]+=v*.88
        v=K[23]*(.05*np.exp(-a/(K[22]*1.6))+.012*np.exp(-a/(K[22]*6))); out[0]+=v*.7;out[1]+=v*.9;out[2]+=v*1.15
    if K[31]>0:
        hx,hy,hz=K[24],K[25],K[26];tx,ty,tz=K[27],K[28],K[29]; rx,ry,rz=dx-hx,dy-hy,dz-hz; a=(rx*tx+ry*ty+rz*tz)/K[30]; px,py,pz=rx-a*K[30]*tx,ry-a*K[30]*ty,rz-a*K[30]*tz
        sx,sy,sz=hy*tz-hz*ty,hz*tx-hx*tz,hx*ty-hy*tx; w=px*sx+py*sy+pz*sz; r=np.sqrt(rx*rx+ry*ry+rz*rz); B=K[31]
        v=B*(3.*np.exp(-(r/.0042)**2)+.5*np.exp(-r/.011)+.09*np.exp(-r/.05)); out[0]+=v;out[1]+=v*.97;out[2]+=v*.86
        if a>0:
            wd=.0035+.055*a**1.1; bend=w+.10*K[30]*a*a; st=.55+.9*fbm(T,bend/wd*3.5+20,a*1.3,.5,4); v=B*.55*np.exp(-(bend/wd)**2)*np.exp(-a*2.3)*st*min(1.,a*30); out[0]+=v*1.0;out[1]+=v*.86;out[2]+=v*.66
            wd=.0022+.016*a; w2=w-.03*K[30]*a; v=B*.42*np.exp(-(w2/wd)**2)*np.exp(-a*1.5)*(.5+fbm(T,w2/wd*4,a*5,7.,3))*min(1.,a*30); out[0]+=v*.35;out[1]+=v*.72;out[2]+=v*1.15
@njit(parallel=True,fastmath=True,cache=True)
def march(T,dist,M,th,asp,ortho,F,K,sunD,sunC,ambC,lamps,far,N):
    H,W=dist.shape; O=np.empty((H,W,4),np.float32); ox,oy,oz=M[0,3],M[1,3],M[2,3]; g=.72
    for y in prange(H):
        sk=np.zeros(3)
        for x in range(W):
            u=(2*(x+.5)/W-1)*th;v=(1-2*(y+.5)/H)*th/asp; a=u*M[0,0]+v*M[0,1]-M[0,2];b=u*M[1,0]+v*M[1,1]-M[1,2];c=u*M[2,0]+v*M[2,1]-M[2,2]; X,Y,Z=ox,oy,oz
            if ortho>0: X=ox+u/th*ortho/2*M[0,0]+v/th*ortho/2*M[0,1];Y=oy+u/th*ortho/2*M[1,0]+v/th*ortho/2*M[1,1];Z=oz+u/th*ortho/2*M[2,0]+v/th*ortho/2*M[2,1];a,b,c=-M[0,2],-M[1,2],-M[2,2]
            l=1/np.sqrt(a*a+b*b+c*c);a*=l;b*=l;c*=l; D=dist[y,x]; hit=D<1e8; tm=D if hit else far
            tr=1.;r=0.;gg=0.;bb=0.; j=hash2(x,y,3); t0=0.; cs=a*sunD[0]+b*sunD[1]+c*sunD[2]; ph=.25+.9*(1-g*g)/(1+g*g-2*g*cs)**1.5*.35
            for i in range(N):
                t1=tm*((i+1.)/N)**2.0 if tm>60 else tm*(i+1.)/N; ds=t1-t0; t=t0+ds*j; t0=t1; px,py,pz=X+a*t,Y+b*t,Z+c*t; d=dens(T,px,py,pz,F)
                if d<=1e-6: continue
                sh=1.
                if F[2]>0 and pz<F[0]+F[1]:
                    q=0.
                    for s in range(1,4): e=F[1]*.35*s; q+=dens(T,px+sunD[0]*e,py+sunD[1]*e,pz+sunD[2]*e,F)*F[1]*.35
                    sh=np.exp(-q*.55)*.92+.08
                k=np.exp(-d*ds); w=tr*(1-k); am=.55+.45*min(1.,max(0.,(pz-F[0]+F[1]*1.5)/(F[1]*2+1e-6))); lr=sunC[0]*ph*sh+ambC[0]*am;lg=sunC[1]*ph*sh+ambC[1]*am;lb=sunC[2]*ph*sh+ambC[2]*am
                for n in range(lamps.shape[0]):
                    L=lamps[n]; r2=(px-L[0])**2+(py-L[1])**2+(pz-L[2])**2; f=1/(r2+L[6]); lr+=L[3]*f;lg+=L[4]*f;lb+=L[5]*f
                r+=w*lr;gg+=w*lg;bb+=w*lb; tr*=k
                if tr<.004: break
            if not hit:
                sky(T,a,b,c,K,sk); r+=tr*sk[0];gg+=tr*sk[1];bb+=tr*sk[2]
            O[y,x,0]=r;O[y,x,1]=gg;O[y,x,2]=bb;O[y,x,3]=tr if hit else 0.
    return O
@njit(parallel=True,fastmath=True,cache=True)
def ridge(T,X,Y,o,seed):
    Z=np.empty(X.shape)
    for i in prange(X.shape[0]):
        for j in range(X.shape[1]):
            x,y=X[i,j],Y[i,j]; wx=fbm(T,x*1.3+seed,y*1.3,4.,4)-.5;wy=fbm(T,x*1.3,y*1.3+seed,8.,4)-.5; x+=wx*.9;y+=wy*.9; a=.5;s=0.;p=1.
            for k in range(o):
                n=1-abs(2*vn(T,x+seed,y+k*7.3,seed+k*1.7)-1); n=n*n; s+=a*n*p; p=min(1.,n*1.6); x=x*2.07+1.3;y=y*2.07+5.1;a*=.52
            Z[i,j]=s
    return Z
def U(v): v=np.array(v,float); return v/np.linalg.norm(v)
def skyp(**k):
    K=np.zeros(38); g=lambda n,d: k.get(n,d)
    K[0:3]=g('zen',(.004,.010,.022));K[3:6]=g('hor',(.03,.07,.11));K[6:9]=g('gcol',(0,0,0));K[9:12]=U(g('gdir',(0,1,.1)));K[12]=g('gpow',8);K[13]=g('gamt',0);K[14]=g('stars',1);K[15]=g('milky',.12);K[16:19]=U(g('mn',(.5,-.2,.6)));K[19:22]=U(g('moon',(0,1,.3)));K[22]=g('msize',.03);K[23]=g('mb',0)
    K[33:36]=U(g('pole',(0,1,.6)));K[36]=g('trails',0);K[37]=g('arc',.6)
    if 'head' in k: h=U(k['head']);t=np.array(k['tail'],float);t-=h*(t@h);K[24:27]=h;K[27:30]=U(t);K[30]=g('clen',.5);K[31]=g('cb',1)
    return K
def cdir(M,th,asp,x,y):
    """direction through a picture point, x and y from 0 to 1"""
    u,v=(2*x-1)*th,(1-2*y)*th/asp; return U(u*M[:3,0]+v*M[:3,1]-M[:3,2])
def project(M,th,asp,P,W,H):
    d=np.asarray(P,float)-M[:3,3]; x=d@M[:3,0];y=d@M[:3,1];z=-(d@M[:3,2]); return (x/z/th+1)/2*W,(1-y/z/th*asp)/2*H,z
def snow(img,dist,M,th,asp,n,vel,seed=0,near=1.5,far=60,size=.012,shut=.03,col=(.55,.65,.8),lamps=(),bright=1.,ss=2):
    """flakes in world space, streaked by the wind, hidden by nearer things"""
    H,W=img.shape[:2]; R=np.random.default_rng(seed); u,v,q=R.random(n)*2.2-1.1,R.random(n)*2.2-1.1,R.random(n); z=(near**3+(far**3-near**3)*q)**(1/3) if near>.9 else near+(far-near)*q**2
    P=M[:3,3]+(u*z*th)[:,None]*M[:3,0]+(v*z*th/asp)[:,None]*M[:3,1]-z[:,None]*M[:3,2]; V=np.asarray(vel,float)*(1+.5*(R.random((n,1))-.5))+R.normal(0,.25,(n,3))*np.linalg.norm(vel)*.25
    x0,y0,_=project(M,th,asp,P,W,H);x1,y1,_=project(M,th,asp,P+V*shut,W,H); rad=size*(.6+R.random(n))/z/th*W/2; lc=np.tile(np.array(col)*bright,(n,1))
    for L in lamps: r2=((P-np.array(L[:3]))**2).sum(1); lc+=np.array(L[3:6])[None]*(1/(r2+.5))[:,None]
    out=np.zeros((H,W,3),np.float32); splat(out,dist,x0,y0,x1,y1,np.maximum(rad,.55),np.minimum(1,(rad/.55)**2+.15),z,lc.astype(np.float64),ss); return img+out
@njit(fastmath=True,cache=True)
def splat(out,dist,x0,y0,x1,y1,r,al,z,lc,ss):
    H,W=out.shape[:2]
    for i in range(len(x0)):
        dx,dy=x1[i]-x0[i],y1[i]-y0[i]; L=np.sqrt(dx*dx+dy*dy); k=al[i]*min(1.,(2*r[i])/(L+2*r[i])*1.6); R=r[i]*1.6+1
        for y in range(max(0,int(min(y0[i],y1[i])-R)),min(H,int(max(y0[i],y1[i])+R)+1)):
            for x in range(max(0,int(min(x0[i],x1[i])-R)),min(W,int(max(x0[i],x1[i])+R)+1)):
                if dist[min(y*ss,H*ss-1),min(x*ss,W*ss-1)]<z[i]: continue
                t=0. if L<1e-6 else max(0.,min(1.,((x-x0[i])*dx+(y-y0[i])*dy)/(L*L))); d=np.sqrt((x-x0[i]-dx*t)**2+(y-y0[i]-dy*t)**2)/r[i]
                if d<1.6:
                    a=k*np.exp(-d*d*1.8)
                    for c in range(3): out[y,x,c]+=a*lc[i,c]
def finish(img,path,exp=1.,bloom=.10,vig=.35,sat=1.08,tint=(1,1,1),grain=.008,lift=(0,0,0),clar=.14,sharp=.5,proc=None):
    H,W=img.shape[:2]; img=np.maximum(img,0)*exp*np.array(tint); s=W/1920; hi=np.minimum(img,12); b=0
    for r,w in ((3,.35),(12,.3),(45,.22),(150,.13)):
        k=max(1,int(r*s/3)); a=hi[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k,3).mean((1,3)); a=gaussian_filter(a,(r*s/k,r*s/k,0)); a=zoom(a,(H/a.shape[0],W/a.shape[1],1),order=1); b=b+w*a
    img=img*(1-bloom)+b*bloom*1.6; l=np.log(1e-3+img@[.2126,.7152,.0722]); k=max(1,int(6*s)); q=l[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k).mean((1,3)); q=zoom(gaussian_filter(q,38*s/k),(H/q.shape[0],W/q.shape[1]),order=1); img=img*np.exp(np.clip(l-q,-1.2,1.2)*clar+np.clip(l-gaussian_filter(l,1.1*s),-.5,.5)*sharp)[...,None]; y,x=np.mgrid[0:H,0:W]; d=((x/W-.5)**2*1.1+(y/H-.5)**2*1.3)*2; img*=(1-vig*d**1.2)[...,None]
    img+=np.array(lift); l=(img@[.2126,.7152,.0722])[...,None]; img=np.maximum(0,l+(img-l)*sat); a=img*.9; o=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14); o=np.clip(o,0,1)**(1/2.2)
    if proc is not None: o=proc(np.clip(o,0,1))
    o=o+np.random.default_rng(1).normal(0,grain,(H,W,1)); Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(path)
def load(p):
    z=np.load(p+'.npz'); return z['col'].astype(np.float64),z['dist'],z['M'],float(z['th']),float(z['asp']),float(z['ortho'])
def fog(z,F,K,sunD,sunC,ambC,lamps,far=900,N=64,ss=2):
    col,dist,M,th,asp,ortho=z; L=np.array(lamps,float).reshape(-1,7) if len(lamps) else np.zeros((0,7))
    O=march(T,dist,M,th,asp,ortho,np.array(F,float),K,U(sunD),np.array(sunC,float),np.array(ambC,float),L,float(far),N); H,W=col.shape[:2]; O=O.reshape(H,ss,W,ss,4).mean((1,3)); nh=(dist>1e8).reshape(H,ss,W,ss).mean((1,3)); O[...,:3]*=np.where(nh>0,np.clip((1-np.clip(col[...,3],0,1)+.02)/np.maximum(nh,.01),0,1),1)[...,None]; return col[...,:3]*O[...,3:]/np.maximum(O[...,3:]*0+1,1)+O[...,:3]

# ---- four ways of printing a photograph: one for each house
hx=lambda h: np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
TONE=[[(0,'#040d18'),(.16,'#0a2743'),(.38,'#1a5682'),(.62,'#5f9fc2'),(.84,'#c3dbe2'),(1,'#f6f5ea')],   # cyanotype
      [(0,'#1d0d12'),(.16,'#522a30'),(.40,'#a9675f'),(.64,'#e0a592'),(.85,'#f8dcc6'),(1,'#fff8ea')],   # hand-tinted albumen
      [(0,'#0a0103'),(.18,'#3f0610'),(.42,'#9c0f1d'),(.66,'#e5402e'),(.86,'#ffa76a'),(1,'#fff0cf')],   # under the safelight
      [(0,'#080605'),(.18,'#2b2018'),(.42,'#6f5236'),(.66,'#b98f5c'),(.86,'#e8cd9c'),(1,'#fbf1d8')]]   # scorched plate
PAPER=['#efeee2','#f3e6d6','#16060a','#0c0907']
def nf(H,W,sx,sy,seed,o=4):
    """noise with its own grain direction, 0 to 1"""
    R=np.random.default_rng(seed); z=np.zeros((H,W)); t=0; a=1
    for k in range(o):
        gx,gy=max(2,int(W/sx*2**k)),max(2,int(H/sy*2**k)); gx,gy=min(gx,W),min(gy,H); g=R.random((gy+3,gx+3)); q=zoom(g,((H+2)/(gy+1),(W+2)/(gx+1)),order=1)[:H,:W]; z+=a*q; t+=a; a*=.55
    z/=t; return (z-z.min())/(z.max()-z.min())
def tone(o,w,keep=.25,gain=1.,gam=1.):
    l=np.clip(o@[.30,.59,.11]*gain,0,1)**gam; T_=TONE[w]; x=[t[0] for t in T_]; C=np.array([hx(t[1]) for t in T_]); d=np.stack([np.interp(l,x,C[:,i]) for i in range(3)],2); m=(o@[.30,.59,.11])[...,None]; return np.clip(d+(o-m)*keep,0,1)
def surface(o,w,seed=0,scr=1.,edge=1.,sides='lrtb'):
    """paper, glass, dust, scratches, and the ragged edge of the emulsion"""
    H,W=o.shape[:2]; s=W/1920; R=np.random.default_rng(seed+77); f=nf(H,W,3*s,3*s,seed+1,2)-.5; c=nf(H,W,420*s,420*s,seed+2,4)-.5; o=o*(1+f[...,None]*[.10,.08,.07,.10][w])*(1+c[...,None]*[.20,.12,.22,.30][w])
    if w==0: b=nf(H,W,900*s,7*s,seed+3,3)-.5; o=o*(1+b[...,None]*.13)
    lay=Image.new('L',(W,H),0); from PIL import ImageDraw as D; d=D.Draw(lay)
    for i in range(int(90*scr)):
        x,y=R.random()*W,R.random()*H; r=(.5+R.random()**4*2.4)*s; d.ellipse((x-r,y-r,x+r,y+r),fill=int(60+120*R.random()))
    for i in range(int([5,7,10,26][w]*scr)):
        x,y=R.random()*W,R.random()*H; a=R.normal(1.5,.25); L=(40+R.random()**2*500)*s; d.line([(x+np.cos(a)*L*t+np.sin(t*5+i)*3*s,y+np.sin(a)*L*t) for t in np.linspace(0,1,14)],fill=int(25+70*R.random()),width=max(1,round(s)))
    k=np.asarray(lay.filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(.5*s)),float)/255; hi=hx(TONE[w][-1][1]); o=o+(hi-o)*k[...,None]*.55
    if w==3:
        v=nf(H,W,700*s,700*s,seed+9,6); ck=np.abs(v-.5); ck=np.exp(-(ck/.0016)**2)*(nf(H,W,900*s,900*s,seed+5,3)>.56); o=o*(1-.8*ck[...,None])
    if edge:
        y,x=np.mgrid[0:H,0:W]; A=34*s*edge; nx=(nf(H,W,700*s,[46,90,90,80][w]*s,seed+11,3)-.45)*[46,14,20,70][w]*s*edge+(nf(H,W,90*s,7*s,seed+13,2)-.5)*[6,2,3,7][w]*s*edge; ny=(nf(H,W,[150,90,90,90][w]*s,300*s,seed+12,3)-.45)*[30,14,20,70][w]*s*edge+(nf(H,W,60*s,8*s,seed+14,2)-.5)*[5,2,3,7][w]*s*edge; e=np.full((H,W),1e9)
        for q,dd in (('l',x+nx),('r',W-1-x+nx),('t',y+ny),('b',H-1-y+ny)):
            if q in sides: e=np.minimum(e,dd-A)
        m=np.clip(e/(5*s)+.5,0,1)[...,None]; pool=np.exp(-np.clip(e,0,None)/(16*s))[...,None]
        o=o*(1-pool*[.38,.15,.5,.9][w]); P=hx(PAPER[w])*(1+f[...,None]*.06)
        if w==3: g=np.exp(-np.abs(e-9*s)/(7*s))[...,None]; o=np.clip(o+g*np.array([.55,.20,.03])*.55,0,1)
        o=o*m+P*(1-m)
    return np.clip(o,0,1)
def ink(o,draw,col='#f4f6ee',al=.8):
    """notes written on the glass"""
    from PIL import ImageDraw as D, ImageFilter as F
    H,W=o.shape[:2]; im=Image.new('L',(W*2,H*2)); draw(D.Draw(im),W*2/1920); k=np.asarray(im.resize((W,H),Image.LANCZOS),float)/255*al; k*=.75+.5*nf(H,W,26*W/1920,26*W/1920,3,2); k=np.clip(k,0,1)[...,None]; return o*(1-k)+hx(col)*k
def font(t,px):
    from PIL import ImageFont; import json; mp=json.load(open('fonts/map.json')); return ImageFont.truetype(mp.get(t[0],'fonts/caveat.ttf'),int(px))
def write(d,x,y,t,px,f=255):
    for ch in ([t] if ord(t[0])<256 else list(t)): q=font(ch,px); d.text((x,y),ch,font=q,fill=f); x+=q.getlength(ch)
