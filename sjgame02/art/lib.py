import bpy, math, sys, time, random, re, warnings
warnings.filterwarnings('ignore')
import numpy as np
from mathutils import Vector, noise as N
TAU=math.tau
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.view_settings.view_transform='Raw' if False else 'Standard'
    w=bpy.data.worlds.new('w'); s.world=w; MATS.clear(); return s
MATS={}
KIND={'col':'woodv','hc':'woodv','beam':'woodh','trim':'woodh','lat':'woodv','wall':'plaster','hw':'plaster','stone':'stone','floor':'floor','tilef':'floor','tile':'tile','ridge':'stone1','dome':'metal','brass':'metal','sheet':'metal','rock':'rock','coat':'cloth','scarf':'cloth','sc':'cloth','cloth':'cloth','ban':'cloth','rug':'cloth','hem':'metal','lan':'lan','snow':'snow'}
FINE=[1]
def mat(name,col='#888888',rough=.8,metal=0,emit=0,ecol=None,snow=0,var=.25,vs=1.2,bump=.25,bs=5,clear=0):
    """surface with grain, wear on the edges, dirt in the corners and snow on top"""
    if name in MATS: return MATS[name]
    kind=KIND.get(re.sub(r'\d+$','',name),''); m=bpy.data.materials.new(name); MATS[name]=m; m.use_nodes=True; t=m.node_tree; n=t.nodes; L=t.links.new
    p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); c=lin(col); geo=n.new('ShaderNodeNewGeometry')
    def val(v,i):
        if isinstance(v,(int,float)): i.default_value=v
        else: L(v,i)
    def math_(op,a,b=0.,c_=0.):
        q=n.new('ShaderNodeMath'); q.operation=op; val(a,q.inputs[0]); val(b,q.inputs[1]); val(c_,q.inputs[2]); return q.outputs[0]
    def pos(sc):
        q=n.new('ShaderNodeVectorMath'); q.operation='MULTIPLY'; L(geo.outputs['Position'],q.inputs[0]); q.inputs[1].default_value=sc; return q.outputs[0]
    def nz(sc,d=6,rg=.5):
        q=n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=1; q.inputs['Detail'].default_value=d; q.inputs['Roughness'].default_value=rg; L(pos(sc if isinstance(sc,tuple) else (sc,)*3),q.inputs['Vector']); return q.outputs[0]
    def vor(sc,feat='DISTANCE_TO_EDGE'):
        q=n.new('ShaderNodeTexVoronoi'); q.feature=feat; q.inputs['Scale'].default_value=1; L(pos(sc),q.inputs['Vector']); return q
    def mix(f,a,b):
        q=n.new('ShaderNodeMix'); q.data_type='RGBA'; val(f,q.inputs[0])
        for v,i in ((a,6),(b,7)):
            if isinstance(v,tuple): q.inputs[i].default_value=(*v,1)
            else: L(v,q.inputs[i])
        return q.outputs[2]
    def rng(v,a,b,lo=0,hi=1):
        q=n.new('ShaderNodeMapRange'); q.inputs[1].default_value=a; q.inputs[2].default_value=b; q.inputs[3].default_value=lo; q.inputs[4].default_value=hi; L(v,q.inputs[0]); return q.outputs[0]
    k_=lambda f: tuple(min(1,x*f) for x in c)
    base=mix(rng(nz(vs),.3,.7),k_(1-var),k_(1+var)); H=math_('MULTIPLY',nz(bs,8,.6),.5); R=rng(nz(bs*.6,5),.3,.7,rough*.82,min(1,rough*1.15)); wear=(.35,.33,.31); edge=.35; rad=.03
    if kind in ('woodv','woodh'):
        g=nz((26,26,1.3) if kind=='woodv' else (1.1,9,34),5,.65); base=mix(rng(g,.35,.65),mix(.45,base,(0.,0.,0.)),base); H=math_('ADD',math_('MULTIPLY',g,.7),math_('MULTIPLY',H,.5)); ch=rng(nz(2.6,9,.7),.60,.66); raw=mix(rng(g,.3,.7),(.030,.021,.016),(.11,.078,.055)); base=mix(math_('MULTIPLY',ch,.75),base,raw); H=math_('SUBTRACT',H,math_('MULTIPLY',ch,.5)); R=math_('ADD',R,math_('MULTIPLY',ch,.25)); wear=tuple(min(1,x*2.2+.05) for x in c); edge=.55; p.inputs['Coat Weight'].default_value=.25; p.inputs['Coat Roughness'].default_value=.3
    if kind in ('stone','stone1','floor','rock'):
        f=rng(nz(9,8,.7),.3,.72,.62,1.25); q=n.new('ShaderNodeVectorMath'); q.operation='SCALE'; L(base,q.inputs[0]); L(f,q.inputs[3]); base=q.outputs[0]; H=math_('ADD',H,math_('MULTIPLY',nz(1.3,10,.62),1.2)); wear=tuple(min(1,x*1.7+.03) for x in c); edge=.5; rad=.045
    if kind=='stone':
        v=vor((.62,.62,1.25)); cr=rng(v.outputs['Distance'],.0,.055); tone=vor((.62,.62,1.25),'F1'); sep=n.new('ShaderNodeSeparateColor'); L(tone.outputs['Color'],sep.inputs[0]); q=n.new('ShaderNodeVectorMath'); q.operation='SCALE'; L(base,q.inputs[0]); L(rng(sep.outputs[0],0,1,.68,1.28),q.inputs[3]); base=mix(cr,(.012,.013,.015),q.outputs[0]); H=math_('ADD',H,math_('MULTIPLY',cr,1.6))
    if kind=='floor':
        v=vor((.35,.35,.35)); cr=rng(v.outputs['Distance'],.0,.007); base=mix(math_('MULTIPLY',cr,1.),k_(.25),base); H=math_('MULTIPLY',H,.35); R=rng(nz(1.1,7,.65),.32,.68,rough*.45,min(1,rough*1.9))
    if kind=='rock':
        st=nz((.05,.05,1.5),7,.6); base=mix(rng(st,.38,.62),mix(.55,base,(.01,.012,.016)),base); H=math_('ADD',H,math_('MULTIPLY',st,2.0))
    if kind=='tile':
        sep=n.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'],sep.inputs[0]); w=math_('FRACT',math_('MULTIPLY',sep.outputs[2],4.2)); H=math_('ADD',H,math_('MULTIPLY',w,1.1)); base=mix(rng(w,.0,.25),k_(.35),base)
    if kind=='plaster':
        st=nz((3.2,3.2,.5),7,.65); base=mix(rng(st,.45,.72),base,k_(.5)); ck=rng(vor((.8,.8,.8)).outputs['Distance'],0,.006); base=mix(ck,k_(.4),base); H=math_('ADD',H,math_('MULTIPLY',ck,.5))
    if kind=='metal':
        pt=rng(nz(3.2,9,.68),.52,.64); base=mix(math_('MULTIPLY',pt,.6),base,tuple((x*.35+y)*.8 for x,y in zip(c,(.03,.075,.07)))); R=math_('ADD',rng(nz(7,7,.7),.3,.7,rough*.55,rough*1.3),math_('MULTIPLY',pt,.35)); wear=tuple(min(1,x*1.8+.1) for x in c); edge=.5
    if kind=='cloth':
        wv=n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=90; wv.inputs['Distortion'].default_value=1.5; L(pos((1,1,1)),wv.inputs['Vector']); H=math_('ADD',math_('MULTIPLY',nz(16,6,.6),.8),math_('MULTIPLY',wv.outputs[1],.18)); edge=0; p.inputs['Sheen Weight'].default_value=.6; p.inputs['Sheen Roughness'].default_value=.4; p.inputs['Sheen Tint'].default_value=(*k_(2.4),1)
    if kind=='snow': base=mix(rng(nz(.8,7),.3,.7),(.60,.68,.80),(.86,.90,.96)); H=math_('ADD',math_('MULTIPLY',nz(2.2,8,.6),1.3),math_('MULTIPLY',nz(40,3),.12)); edge=0
    bev=None
    if FINE[0] and not clear and kind and kind not in('snow','lan','rock'):
        ao=n.new('ShaderNodeAmbientOcclusion'); ao.samples=4; ao.inputs['Distance'].default_value=.45; q=n.new('ShaderNodeVectorMath'); q.operation='SCALE'; L(base,q.inputs[0]); L(rng(ao.outputs[1],.25,.95,.42,1.),q.inputs[3]); base=q.outputs[0]
        if edge:
            bv=n.new('ShaderNodeBevel'); bv.samples=4; bv.inputs[0].default_value=rad; bev=bv.outputs[0]; d=n.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; L(bev,d.inputs[0]); L(geo.outputs['True Normal'],d.inputs[1]); ed=math_('MULTIPLY',rng(d.outputs['Value'],.985,.86),rng(nz(6,8,.7),.38,.58)); base=mix(math_('MULTIPLY',ed,edge),base,wear)
    M0=metal
    if snow:
        sep=n.new('ShaderNodeSeparateXYZ'); L(geo.outputs['True Normal'],sep.inputs[0]); a=math_('MULTIPLY_ADD',nz(.9,9,.6),.9,sep.outputs[2]); f=rng(a,1.35-snow*.5,1.44-snow*.5); base=mix(f,base,mix(rng(nz(5,6),.3,.7),(.66,.74,.85),(.86,.90,.96))); H=math_('ADD',H,math_('MULTIPLY',f,1.8)); R=math_('ADD',math_('MULTIPLY',R,math_('SUBTRACT',1,f)),math_('MULTIPLY',f,.6))
        if metal: L(rng(f,0,1,metal,0),p.inputs['Metallic'])
    L(base,p.inputs['Base Color']); L(R,p.inputs['Roughness']); 
    if not (snow and metal): p.inputs['Metallic'].default_value=metal
    if bump or bev:
        q=n.new('ShaderNodeBump'); q.inputs['Strength'].default_value=min(1,bump*1.6+.05); q.inputs['Distance'].default_value={'rock':.5,'stone':.07,'tile':.06,'cloth':.012,'snow':.12,'metal':.01,'floor':.012,'woodv':.02,'woodh':.02,'plaster':.02}.get(kind,.05); L(H,q.inputs['Height']); bev and L(bev,q.inputs['Normal']); L(q.outputs[0],p.inputs['Normal'])
    if emit:
        p.inputs['Emission Strength'].default_value=emit; e=lin(ecol or col); col2=mix(rng(nz(.7,2),.3,.7),tuple(x*.5 for x in e),e)
        if kind=='lan':
            sep=n.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'],sep.inputs[0]); lw=n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.45; w=n.new('ShaderNodeTexWave'); w.bands_direction='Z'; w.inputs['Scale'].default_value=3.2; L(pos((1,1,1)),w.inputs['Vector']); q=n.new('ShaderNodeVectorMath'); q.operation='SCALE'; L(mix(rng(lw.outputs[1],.0,.8),tuple(min(1,x*1.0+y) for x,y in zip(e,(.0,.16,.03))),tuple(x*.32 for x in e)),q.inputs[0]); L(math_('MULTIPLY',rng(w.outputs[1],.0,.35,.45,1.),rng(sep.outputs[2],-1,1,1.25,.55)),q.inputs[3]); col2=q.outputs[0]
        L(col2,p.inputs['Emission Color'])
    if clear:
        out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=1-clear; L(tr.outputs[0],mx.inputs[1]); L(p.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0]); m['clear']=1
    return m
class M:
    def __init__(s): s.d={}; s.o=(0,0,0); s.r=0; s.k=1; s.rnd=random.Random(7)
    def at(s,x=0,y=0,z=0,r=0,k=1): s.o=(x,y,z); s.r=r; s.k=k; return s
    def add(s,mt,v,f,smooth=False):
        v=np.asarray(v,float).reshape(-1,3)*s.k; c,q=math.cos(s.r),math.sin(s.r)
        v=np.stack([v[:,0]*c-v[:,1]*q,v[:,0]*q+v[:,1]*c,v[:,2]],1)+np.array(s.o)
        e=s.d.setdefault(mt.name,[[],[],[],0]); e[0].append(v); n=e[3]; e[1].extend([tuple(i+n for i in g) for g in f]); e[2].extend([smooth]*len(f)); e[3]+=len(v)
    def box(s,mt,x,y,z,w,d,h,r=0,tilt=0):
        v=np.array([[a*w/2,b*d/2,c*h] for c in (0,1) for b in (-1,1) for a in (-1,1)])
        if tilt: c,q=math.cos(tilt),math.sin(tilt); v=np.stack([v[:,0]*c+v[:,2]*q,v[:,1],-v[:,0]*q+v[:,2]*c],1)
        if r: c,q=math.cos(r),math.sin(r); v=np.stack([v[:,0]*c-v[:,1]*q,v[:,0]*q+v[:,1]*c,v[:,2]],1)
        s.add(mt,v+np.array([x,y,z]),[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
    def tube(s,mt,pts,r,n=8,cap=True):
        P=np.asarray(pts,float); k=len(P); R=np.broadcast_to(np.asarray(r,float),(k,)); V=[]
        T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
        up=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0])
        for i in range(k):
            a=np.cross(T[i],up); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,T[i])
            for j in range(n): q=TAU*(j+.5)/n; V.append(P[i]+R[i]*(a*math.cos(q)+b*math.sin(q)))
        F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]
        if cap: F+= [tuple(range(n))[::-1],tuple((k-1)*n+j for j in range(n))]
        s.add(mt,V,F,n>5)
    def grid(s,mt,P,close=False,smooth=True,flip=False,skip=None):
        P=np.asarray(P,float); a,b=P.shape[:2]; F=[]
        for i in range(a-1):
            for j in range(b if close else b-1):
                if skip and skip(i,j): continue
                f=(i*b+j,i*b+(j+1)%b,(i+1)*b+(j+1)%b,(i+1)*b+j); F.append(f[::-1] if flip else f)
        s.add(mt,P.reshape(-1,3),F,smooth)
    def ball(s,mt,x,y,z,r,sz=1,n=16):
        u=np.linspace(0,math.pi,n//2+1)[:,None]; v=np.linspace(0,TAU,n,endpoint=False)[None]
        s.grid(mt,np.stack([x+r*np.sin(u)*np.cos(v),y+r*np.sin(u)*np.sin(v),np.broadcast_to(z+r*sz*np.cos(u),(n//2+1,n))],2),True,flip=True)
    def lathe(s,mt,x,y,prof,n=32,smooth=True,fn=None):
        v=np.linspace(0,TAU,n,endpoint=False); P=np.array([[(x+r*math.cos(q)*(fn(q,z) if fn else 1),y+r*math.sin(q)*(fn(q,z) if fn else 1),z) for q in v] for r,z in prof]); s.grid(mt,P,True,smooth)
    def flush(s,name='o'):
        for k,(v,f,sm,_) in s.d.items():
            me=bpy.data.meshes.new(name+k); me.from_pydata(np.concatenate(v).tolist(),[],f); me.polygons.foreach_set('use_smooth',sm); me.materials.append(MATS[k]); me.update()
            o=bpy.data.objects.new(name+k,me); bpy.context.scene.collection.objects.link(o)
        s.d={}
def roof(m,tile,ridge,x,y,z,a,b,h,up=1.2,step=.55,only_rafters=False,wood=None,hole=None):
    """hip roof with swept eaves: half sizes a,b, height h"""
    r=max(a-b*1.05,.3)
    def Z(px,py):
        t=min(1,max((abs(px)-r)/(a-r),abs(py)/b,0)); A=r+(a-r)*t; B=b*t+1e-6; c=min(abs(px)/A,abs(py)/B)
        return h*(1-t)**1.45+up*(c**7)*t*t
    def line(p,q,k=7): return [(x+p[0]+(q[0]-p[0])*i/k,y+p[1]+(q[1]-p[1])*i/k,z+Z(p[0]+(q[0]-p[0])*i/k,p[1]+(q[1]-p[1])*i/k)) for i in range(k+1)]
    if not only_rafters:
        P=[]; n=72
        for i in range(13):
            t=i/12; A=r+(a-r)*t; B=b*t+.001; row=[]
            for sx,sy,ex,ey in ((-A,-B,A,-B),(A,-B,A,B),(A,B,-A,B),(-A,B,-A,-B)):
                for j in range(18): q=j/18; q=.5-.5*math.cos(q*math.pi); px,py=sx+(ex-sx)*q,sy+(ey-sy)*q; row.append((x+px,y+py,z+Z(px,py)))
            P.append(row)
        P=np.array(P); m.grid(tile,P,True,flip=False)
        low=P.copy(); low[:,:,2]-=.28; m.grid(wood or ridge,low,True,flip=True); m.grid(ridge,np.stack([P[-1],low[-1]]),True,False)
    mt=wood if only_rafters else tile; rr=.13 if only_rafters else .085; stp=step*2.2 if only_rafters else step
    k=int(2*a/stp)
    for i in range(k+1):
        px=-a+2*a*i/k; y0=b*max(0,(abs(px)-r)/(a-r))
        if y0<b-.2:
            for s in (-1,1):
                if only_rafters and m.rnd.random()<.35: continue
                L=line((px,s*y0),(px,s*b),6); L=L[:2+m.rnd.randrange(6)] if only_rafters and m.rnd.random()<.4 else L; m.tube(mt,L,rr,4)
    k=int(2*b/stp)
    for i in range(k+1):
        py=-b+2*b*i/k; x0=r+(a-r)*abs(py)/b
        if x0<a-.2:
            for s in (-1,1):
                if only_rafters and m.rnd.random()<.35: continue
                m.tube(mt,line((s*x0,py),(s*a,py),5),rr,4)
    m.tube(ridge,line((-r,0),(r,0)),.3 if not only_rafters else .22,6)
    for sx in (-1,1):
        if not only_rafters: m.tube(ridge,[(x+sx*(r-.3),y,z+h),(x+sx*(r+.35),y,z+h+.5),(x+sx*(r+.1),y,z+h+1.15)],[.3,.24,.06],6)
        for sy in (-1,1):
            L=line((sx*r,0),(sx*a,sy*b),12); ex,ey,ez=L[-1]; L.append((ex+sx*.35,ey+sy*.35,ez+.45)); m.tube(ridge,L,[.22]*13+[.05],6)
def storey(m,S,x,y,z,w,d,h,bay=2.6,lit=lambda s,i:0,front=True,drop=0):
    """timber frame storey with lattice windows; lit gives pane material"""
    for s,(ln,ox,oy,rot) in enumerate(((w,0,-d/2,0),(d,w/2,0,math.pi/2),(w,0,d/2,math.pi),(d,-w/2,0,-math.pi/2))):
        k=max(1,round(ln/bay)); bw=ln/k; c,q=math.cos(rot),math.sin(rot)
        def P(u,v,zz): return (x+ox+u*c-v*q, y+oy+u*q+v*c, z+zz)
        def bx(mt,u,v,zz,ww,dd,hh): p=P(u,v,zz); m.box(mt,*p,ww,dd,hh,rot)
        for i in range(k+1): p=P(-ln/2+i*bw,0,0); m.tube(S['col'],[p,(p[0],p[1],p[2]+h)],.2,8)
        bx(S['beam'],0,0,h-.55,ln+.5,.34,.5); bx(S['trim'],0,-.1,h-.8,ln,.2,.14)
        for i in range(k):
            if drop and m.rnd.random()<drop: continue
            u=-ln/2+(i+.5)*bw; ww=bw-.4; pane=lit(s,i); z0=h*.26; z1=h-.95
            bx(S['wall'],u,.08,0,ww,.14,z0); bx(S['trim'],u,-.03,z0-.1,ww,.2,.12)
            bx(pane,u,.12,z0,ww,.05,z1-z0)
            n=max(3,int(ww/.42))
            for j in range(n+1): bx(S['lat'],u-ww/2+ww*j/n,.03,z0,.055,.07,z1-z0)
            for j in range(1,5): bx(S['lat'],u,.03,z0+(z1-z0)*j/5,ww,.07,.055)
            for j in range(3): bx(S['beam'],u-bw/3+j*bw/3,-.35,h-.28,.16,.7,.22); bx(S['trim'],u-bw/3+j*bw/3,-.62,h-.06,.34,.3,.2)
def rail(m,mt,pts,h=1,step=1.6):
    for a,b in zip(pts,pts[1:]):
        a,b=np.array(a,float),np.array(b,float); n=max(1,int(np.linalg.norm(b-a)/step))
        for i in range(n+1): p=a+(b-a)*i/n; m.box(mt,*p,.2,.2,h+.18,math.atan2(b[1]-a[1],b[0]-a[0]))
        for z in (h*.5,h): m.tube(mt,[a+[0,0,z],b+[0,0,z]],.07,4)
def dome(m,S,x,y,z,r,slit=-1.9,wid=.42,broken=False,inner=None,n=48):
    """observatory dome; broken leaves ribs and a few plates"""
    U=np.linspace(0,math.pi/2,13); 
    P=np.array([[(x+r*math.cos(u)*math.cos(v),y+r*math.cos(u)*math.sin(v),z+r*math.sin(u)) for v in np.linspace(0,TAU,n,endpoint=False)] for u in U])
    def sk(i,j):
        v=TAU*(j+.5)/n; u=(i+.5)/12*math.pi/2; dv=(v-slit+math.pi)%TAU-math.pi; wide=abs(dv)*math.cos(u)<wid*.5 and abs(dv)<1.6
        if broken: return wide or m.rnd.random()<.45+.5*(i/12)
        return wide
    m.grid(S['dome'],P,True,False,skip=sk)
    for j in range(0,n,4): m.tube(S['brass'],P[:,j]*1.0+(P[:,j]-np.array([x,y,z]))*.012,.09 if not broken else .13,6)
    for i in (0,4,8): m.tube(S['brass'],np.concatenate([P[i],P[i][:1]])+ (np.concatenate([P[i],P[i][:1]])-np.array([x,y,z]))*.012,.08 if i else .22,6)
    for e in (-1,1):
        L=[]
        for u in np.linspace(0,1.5,14): v=slit+e*wid*.5/max(math.cos(u),.25); L.append((x+r*1.02*math.cos(u)*math.cos(v),y+r*1.02*math.cos(u)*math.sin(v),z+r*1.02*math.sin(u)))
        m.tube(S['brass'],L,.16,6)
    c,s=math.cos(slit),math.sin(slit); a=np.array([x,y,z+r*.15]); d=np.array([c*.72,s*.72,.69])
    m.tube(S['brass'],[a-d*r*.3,a+d*r*.55,a+d*r*.56,a+d*r*1.25],[r*.07,r*.07,r*.1,r*.1],14)
def person(m,S,x,y,z,yaw=0,k=1,wind=(.6,-.2),lamp=(-.52,.42,1.02),seed=1,scarf='scarf'):
    """cloaked walker seen from behind when yaw=0 (faces +y). returns world lamp position"""
    o=(m.o,m.r,m.k); m.at(x,y,z,yaw,k); wx,wy=wind
    prof=[(.02,.06),(.36,.05),(.37,.12),(.33,.4),(.285,.75),(.25,1.0),(.235,1.18),(.215,1.3),(.15,1.39),(.085,1.44)]
    V=np.linspace(0,TAU,48,endpoint=False); P=[]
    for r,h in prof:
        f=max(0,1-h/1.25); P.append([(r*math.cos(v)*(1+.13*f*math.sin(7*v+seed)+.05*f*math.sin(13*v))+wx*f*f*.28,r*.82*math.sin(v)*(1+.13*f*math.sin(7*v+seed))+wy*f*f*.28,h+.03*f*math.sin(5*v+seed)) for v in V])
    m.grid(S['coat'],np.array(P),True)
    P=np.array(P); hem=S['hem']; m.grid(hem,(P[1:3]-[0,0,0])*[1.015,1.015,1]+[0,0,.0],True)
    cp=[]
    for r_,h in ((.345,.90),(.335,.93),(.30,1.08),(.262,1.22),(.215,1.33),(.14,1.41)): f=max(0,(1.33-h)/.43); cp.append([(r_*math.cos(v)*(1+.10*f*math.sin(6*v+seed*2)+.035*f*math.sin(15*v))+wx*f*.05,r_*.86*math.sin(v)*(1+.10*f*math.sin(6*v+seed*2))+wy*f*.05,h+.035*f*math.sin(3*v+1.5)) for v in V])
    cp=np.array(cp); m.grid(S['coat'],cp,True); m.grid(S['coat'],cp*[.985,.985,1],True,flip=True); m.grid(hem,cp[:2]*[1.012,1.012,1],True)
    for e in (-.1,.1): m.tube(S['boot'],[(e,.0,0),(e,0,.3)],.075,8); m.box(S['boot'],e,.06,0,.13,.3,.1)
    m.ball(S['skin'],0,.02,1.56,.115,1.12); m.ball(S['hair'],0,-.015,1.585,.135,1.08); m.ball(S['hair'],0,-.1,1.68,.066); m.tube(S['brass'],[(-.13,-.1,1.70),(.13,-.1,1.68)],.008,6)
    for i,(rr,h) in enumerate(((.13,1.4),(.145,1.445),(.12,1.49))): m.lathe(S[scarf],0,0.0,[(rr*.8,h-.035),(rr,h-.02),(rr*1.02,h+.02),(rr*.8,h+.035)],20)
    for t,(ln,ph,sx) in enumerate(((1.3,0,.06),(.9,1.9,-.05))):
        G=[]; d=np.array([wx,wy,0]); d=d/(np.linalg.norm(d)+1e-6); sp=min(1,math.hypot(wx,wy))
        for i in range(22):
            q=i/21; c=np.array([sx,-.13,1.43])+d*ln*q*sp+np.array([0,-.06*q,-ln*q*(1-sp*.92)+.13*math.sin(q*7+ph+seed)*q*sp]); side=np.array([-d[1],d[0],0])*.16*math.sin(q*6+ph)*q
            tw=.55*math.sin(q*4+ph+seed)*q; hw=(.10-.03*q)*np.array([-d[1]*math.sin(tw),d[0]*math.sin(tw),math.cos(tw)]); nr=np.array([-d[1],d[0],.2])
            G.append([c+side+hw*u+nr*(.018*math.sin(u*5+q*9+ph)*(.4+q)) for u in np.linspace(-1,1,9)])
        m.grid(S[scarf],np.array(G)); m.grid(S[scarf],np.array(G)+nr*.004,flip=True)
        for u in range(9): e=G[-1][u]; m.tube(S[scarf],[e,e+d*.07*sp+np.array([0,0,-.07*(1-sp)-.012])],.006,4)
    lx,ly,lz=lamp; sg=1 if lx>0 else -1
    m.tube(S['coat'],[(sg*.2,0,1.3),(sg*.3+lx*.1,ly*.3,1.16),(lx*.96,ly*.94,lz+.36)],[.085,.085,.055],10); m.ball(S['skin'],lx,ly,lz+.37,.045)
    m.tube(S['coat'],[(-sg*.2,0,1.3),(-sg*.3,.02,1.05),(-sg*.26,.12,.82)],[.085,.08,.05],10)
    lantern(m,S,lx,ly,lz); m.o,m.r,m.k=o
    c,s=math.cos(yaw),math.sin(yaw); return (x+k*(lx*c-ly*s),y+k*(lx*s+ly*c),z+k*(lz+.12))
GLOW=['#dff1ff','#ffc6bc','#ff5040','#ffc673']
def walker(m,S,x,y,z,yaw=0,k=1,w=0,step=.15,seed=1,ground=True):
    """short coat, boots, and a wooden plate box on the back with a round window that lets light out.
    faces +y at yaw 0; returns where the light is"""
    o=(m.o,m.r,m.k); m.at(x,y,z,yaw,k); cl=mat('coat7','#3a3f45',.85,bump=.2,bs=40); tro=mat('coat8','#24272b',.9,bump=.2,bs=40); sc=mat('scarf%d'%w,['#cfe3ee','#e9a79c','#b5182c','#b98a4e'][w],.9,bump=.3,bs=60); wood=mat('beam9','#7d5433',.45,bump=.2,bs=20); br=mat('brass9','#c79a4a',.3,.9,bump=.1); gl=mat('port%d'%w,GLOW[w],.4,emit=7,ecol=GLOW[w],bump=0,var=0); bt=S['boot']
    for e,t in ((-.095,step),(.095,-step)):
        m.tube(tro,[(e,0,.86),(e,t*.55+.02,.48),(e,t,.14)],[.105,.085,.07],14); m.tube(bt,[(e,t,.30),(e,t,.03)],[.085,.075],14); m.tube(bt,[(e,t-.09,.045),(e,t+.03,.05),(e,t+.17,.035)],[.052,.058,.035],10)
    V=np.linspace(0,TAU,56,endpoint=False); P=[]
    for r_,h in ((.285,.55),(.28,.57),(.262,.72),(.238,.90),(.222,1.0),(.235,1.14),(.238,1.28),(.205,1.38),(.12,1.45),(.085,1.47)):
        f=max(0,1-(h-.5)/.5); P.append([(r_*1.06*math.cos(v)*(1+.07*f*math.sin(5*v+seed)+.03*f*math.sin(11*v)),r_*.78*math.sin(v)*(1+.07*f*math.sin(5*v+seed))+step*.35*f*math.sin(v*1.0),h+.012*math.sin(4*v)*f) for v in V])
    P=np.array(P); m.grid(cl,P,True); m.grid(cl,P[:4]*[.96,.96,1],True,flip=True); m.lathe(bt,0,0,[(.243,.985),(.252,.99),(.252,1.03),(.243,1.035)],40)
    for e,t in ((-1,-step),(1,step)): m.tube(cl,[(e*.20,0,1.33),(e*.285,-.02+t*.2,1.12),(e*.30,t*.8+.03,.90),(e*.285,t*1.15+.08,.80)],[.078,.072,.062,.056],14); m.ball(S['skin'],e*.283,t*1.2+.09,.755,.047,1.2)
    for rr,h in ((.125,1.43),(.135,1.475),(.115,1.515)): m.lathe(sc,0,.005,[(rr*.8,h-.03),(rr,h-.018),(rr*1.02,h+.014),(rr*.8,h+.03)],28)
    G=[[(.06+u*.05,.13+.02*math.sin(q*5),1.45-.30*q) for u in (-1,0,1)] for q in np.linspace(0,1,8)]; m.grid(sc,np.array(G)); m.grid(sc,np.array(G),flip=True)
    m.ball(S['skin'],0,.02,1.615,.112,1.14,20); m.ball(mat('hair7','#1d1715',.95,bump=.3,bs=60),0,-.012,1.63,.124,1.0,22); m.lathe(sc,0,-.008,[(.140,1.625),(.150,1.635),(.152,1.665),(.143,1.68),(.140,1.70),(.126,1.745),(.092,1.785),(.045,1.805),(.001,1.81)],40,True,lambda q,z:1+.012*math.sin(q*22)); m.ball(sc,0,-.008,1.825,.03,1,10); m.grid(S['hair'],np.array([[(.126*math.cos(a)*q,-.012+.126*math.sin(a)*q,1.62-.085*(1-q)*0-h) for a in np.linspace(math.pi*.98,math.pi*2.02,20)] for q,h in ((1.0,0),(1.02,.06),(.90,.115))]))
    for e in (-1,1): m.tube(br,[(e*.045+.033*math.cos(a),.135,1.615+.033*math.sin(a)) for a in np.linspace(0,TAU,16)],.005,5); m.tube(br,[(e*.078,.13,1.62),(e*.116,.02,1.625)],.005,4)
    # the box
    bw,bd,bh,bz,by=.46,.20,.56,.93,-.33; m.box(wood,0,by,bz,bw,bd,bh)
    for a in (-1,1):
        m.box(br,a*(bw/2),by,bz-.008,.03,bd+.016,bh+.016)
        for zz in (bz-.006,bz+bh-.03): m.box(br,0,by,zz,bw+.02,bd+.016,.036)
        m.tube(bt,[(a*.15,by+.1,bz+bh-.05),(a*.155,-.02,1.475),(a*.165,.16,1.36),(a*.185,.19,1.15),(a*.20,.0,.98)],.021,8)
    Rw=.125; zc=bz+bh*.53; m.tube(br,[(Rw*1.12*math.cos(a),by-bd/2-.012,zc+Rw*1.12*math.sin(a)) for a in np.linspace(0,TAU,36)],.022,8); m.tube(gl,[(0,by-bd/2-.004,zc),(0,by-bd/2-.014,zc)],Rw,32)
    for a in (-1,1): m.box(gl,a*(bw/2+.017),by-.02,bz+.10,.006,.022,bh-.2)
    m.box(gl,0,by-.02,bz+bh+.012,bw-.14,.02,.006)
    for q in (0,1,2): m.tube(wood,[(-.43,by-.02-.035*(q%2),bz-.055-.03*(q==2)),(.43,by-.02-.035*(q%2),bz-.055-.03*(q==2))],.019,8); 
    for a in (-.43,-.2,.2,.43): m.tube(br,[(a-.02,by-.035,bz-.06),(a+.02,by-.035,bz-.06)],.045,10)
    m.o,m.r,m.k=o; c,q=math.cos(yaw),math.sin(yaw); ly=by-bd/2-.16; return (x-k*ly*q,y+k*ly*c,z+k*zc)
def plate(m,S,x,y,z,a,k=1,on=0,seed=0,w=0):
    """a glass plate on a brass stand; a finished one holds star trails"""
    br=mat('brass9','#c79a4a',.3,.9,bump=.1); gl=mat('gplate','#0d1c28',.06,bump=0); em=mat('trail%d'%w,GLOW[w],.4,emit=3.2,ecol=GLOW[w],bump=0,var=0); ba=mat('gback%d'%w,['#27597c','#8a4a42','#7a0f1c','#5e4426'][w],.2,emit=.16,bump=0); c,s=math.cos(a),math.sin(a); R=random.Random(seed)
    def Q(u,v,d=0): return (x+u*c*k+d*s,y+u*s*k-d*c,z+v*k)
    m.tube(br,[Q(0,0),Q(0,.98)],[.045*k,.03*k],10); m.lathe(br,x,y,[(.2*k,z),(.2*k,z+.03*k),(.07*k,z+.08*k),(.04*k,z+.16*k)],20); W,Ht=.42,.52; 
    for p,q in (((-W,1.0),(W,1.0)),((W,1.0),(W,1.0+2*Ht)),((W,1.0+2*Ht),(-W,1.0+2*Ht)),((-W,1.0+2*Ht),(-W,1.0))): m.tube(br,[Q(*p),Q(*q)],.028*k,8)
    m.box(ba if on else gl,x,y,z+1.0*k,2*W*k,.016*k,2*Ht*k,a)
    if on:
        u0,v0=R.uniform(-.2,.2),1.0+Ht*R.uniform(.5,1.3)
        for i in range(26):
            r=.03+i*.033; b=R.uniform(0,TAU); L=[]
            for q in np.linspace(0,R.uniform(.7,1.5),14):
                u,v=u0+r*math.cos(b+q),v0+r*math.sin(b+q)
                if abs(u)<W-.04 and 1.03<v<.97+2*Ht: L.append(Q(u,v,.016*k))
                else:
                    if len(L)>2: m.tube(em,L,.0042*k*R.uniform(.5,1.5),4)
                    L=[]
            if len(L)>2: m.tube(em,L,.0042*k*R.uniform(.5,1.5),4)
    return Q(0,1+Ht,.35)
def lantern(m,S,x,y,z,k=1,glow='flame'):
    b=S['brass']; m.tube(b,[(x,y,z+.36*k),(x,y,z+.3*k)],.008*k,6); m.lathe(b,x,y,[(.02*k,z+.32*k),(.05*k,z+.29*k),(.115*k,z+.245*k),(.115*k,z+.23*k)],6,False); m.lathe(b,x,y,[(.0,z),(.105*k,z),(.105*k,z+.03*k),(0,z+.03*k)],6,False)
    for j in range(6): a=TAU*j/6; m.tube(b,[(x+.1*k*math.cos(a),y+.1*k*math.sin(a),z+.02*k),(x+.1*k*math.cos(a),y+.1*k*math.sin(a),z+.24*k)],.007*k,4)
    m.ball(S[glow],x,y,z+.125*k,.05*k,1.5,12)
def cap(m,S,x,y,z,w,d,h=.1,r=0,seed=0):
    """a soft cushion of snow"""
    c,q=math.cos(r),math.sin(r); G=[]
    for i in np.linspace(-1,1,9):
        row=[]
        for j in np.linspace(-1,1,9): u,v=i*w/2,j*d/2; k=(1-abs(i)**4)*(1-abs(j)**4); row.append((x+u*c-v*q,y+u*q+v*c,z+h*k**.55*(.8+.5*N.noise(Vector((x*3+u*3,y*3+v*3,seed)))) if k>0 else z-.01))
        G.append(row)
    m.grid(S['snow'],np.array(G),False,True)
def light(kind,loc,e,col,size=.1,rot=None,to=None,**kw):
    l=bpy.data.lights.new('l',kind); l.energy=e; l.color=lin(col) if isinstance(col,str) else col
    if kind=='SUN': l.angle=size
    elif kind=='AREA': l.size=size
    else: l.shadow_soft_size=size
    for k,v in kw.items(): setattr(l,k,v)
    o=bpy.data.objects.new('l',l); o.location=loc; bpy.context.scene.collection.objects.link(o)
    if to is not None: o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def camera(loc,to,lens=28,ortho=None,roll=0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_end=20000; c.clip_start=.05
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    s=bpy.context.scene; s.collection.objects.link(o); s.camera=o; return o
def ambient(col,e):
    w=bpy.context.scene.world; w.use_nodes=True; b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=(*lin(col),1); b.inputs[1].default_value=e
def style(w,on=False):
    """materials for one of the four houses"""
    p=[dict(col='#3f4a55',beam='#333d48',wall='#59666f',trim='#5d7686',lat='#26303a',tile='#3a4854',ridge='#2b3742',dome='#5b8a93',pane='#0d1820',pe=0),
       dict(col='#6a3c3a',beam='#6b4440',wall='#d8b5aa',trim='#dcae8c',lat='#5a302e',tile='#54464e',ridge='#3f343c',dome='#d99a72',pane='#ffb0a4',pe=2.4),
       dict(col='#8e1f26',beam='#5d1a1e',wall='#a8482f',trim='#e0a040',lat='#401210',tile='#4a3338',ridge='#37262b',dome='#c98a3c',pane='#ff2e1e',pe=3.0),
       dict(col='#17130f',beam='#14100d',wall='#2a221d',trim='#2f261f',lat='#0f0c0a',tile='#221d1b',ridge='#171310',dome='#3d332c',pane='#050404',pe=0)][w]
    if on and w==0: p.update(pane='#cdeeff',pe=3.2)
    if on and w==3: p.update(pane='#e8b070',pe=2.6)
    k=str(w); S={a:mat(a+k,p[a],.75,snow={'tile':.95,'ridge':.7,'beam':.2,'trim':.3,'col':0,'wall':.1,'lat':0}[a]) for a in ('col','beam','wall','trim','lat','tile','ridge')}
    S['dome']=mat('dome'+k,p['dome'],.42,.75,snow=.75 if w!=2 else .5,bump=.08); S['brass']=mat('brass'+k,['#8b8a78','#dca060','#d9973f','#3c322b'][w],.35,.9,bump=.1)
    S['dark']=mat('dark'+k,'#0b1219',.25,bump=0); S['pane']=mat('pane'+k,p['pane'],.4,emit=p['pe'],bump=0) if p['pe'] else S['dark']
    S['stone']=mat('stone'+k,['#56646f','#8a6f6c','#6d4a44','#37302d'][w],.92,snow=.8,bump=.6,bs=2.2); S['rock']=mat('rock','#47505a',.95,snow=.72,bump=.9,bs=1.1,var=.45,vs=.35)
    S['glass']=mat('glass'+k,['#7fb4c4','#ffd6c2','#ffcf8a','#2a2a2a'][w],.1,emit=[0,.35,.7,0][w],ecol=['#000000','#ffb9a0','#ffb55a','#000000'][w],clear=[0,.45,.45,0][w],bump=0)
    S['coat']=mat('coat','#27425a',.85,bump=.15,bs=40); S['boot']=mat('boot','#17120f',.6); S['skin']=mat('skin','#d9a47c',.6,bump=0); S['hair']=mat('hair','#17121a',.45,bump=0); S['scarf']=mat('scarf','#d3202f',.8,var=.1,bump=.15,bs=60)
    S['hem']=mat('hem','#c9993f',.4,.8,bump=.1); S['flame']=mat('flame','#ffb45c',.5,emit=60,ecol='#ffae52',bump=0,var=0); S['snow']=mat('snow','#cfdbe8',.7,var=.06,bump=.5,bs=1.5); S['lan']=mat('lan','#ff5a2c',.6,emit=5.5,ecol='#ff4a20',bump=0); S['ember']=mat('ember','#ff5a1c',.6,emit=14,ecol='#ff5a1c',bump=0)
    S['pine']=mat('pine','#1c2f33',.9,snow=.85); S['w']=w; return S
def house(m,w,seed=1,on=False):
    S=style(w,on); m.rnd=random.Random(seed); R=m.rnd; burnt=w==3; pane,dark=S['pane'],S['dark']
    lit={0:lambda s,i:(pane if on and R.random()<.8 else dark),1:lambda s,i:pane if R.random()<.8 else dark,2:lambda s,i:pane if R.random()<.93 else dark,3:lambda s,i:(pane if on and R.random()<.7 else S['ember'] if R.random()<.05 else dark)}[w]; dr=.42 if burnt else 0
    def rf(x,y,z,a,b,h,up=1.1,bad=False): roof(m,S['tile'],S['ridge'],x,y,z,a,b,h,up,only_rafters=burnt and bad,wood=S['beam'])
    def hang(x,y,z):
        if w==2: m.tube(S['brass'],[(x,y,z),(x,y,z-.5)],.03,4); m.ball(S['lan'],x,y,z-1.05,.5,1.1,12)
    # podium
    st=S['stone']
    for (x,y,a,b,z0,z1) in ((-3,0,15.5,10.5,-9,0),(-18,1,9,8,-12,-1.2),(13,-.5,8,8,-14,0),(24,-1,6.5,6,-8,-1.5)):
        P=[[(x+sx*(a+t*1.6),y+sy*(b+t*1.6),z1+(z0-z1)*t) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))] for t in np.linspace(0,1,6)]; m.grid(st,np.array(P),True,False,flip=False); m.box(st,x,y,z1-.5,2*a+.7,2*b+.7,.5)
        for i in range(int(2*a/3.2)+1): m.box(st,x-a+i*3.2,y-b-.9,z0,.9,1.6,z1-z0-.8)
        rail(m,S['trim'],[(x-a,y-b,z1),(x+a,y-b,z1)]); 
    # main hall, three tiers
    storey(m,S,-3,0,0,21,13,5.2,lit=lit,drop=dr*.6); rf(-3,0,5,13.4,9.4,3.6,1.5)
    storey(m,S,-3,0,7.2,15.5,9.4,4.4,lit=lit,drop=dr); rf(-3,0,11.5,10.4,7.2,3.2,1.4,True); rail(m,S['trim'],[(-11.5,-5.6,7.2),(5.5,-5.6,7.2)],.9)
    if not burnt: storey(m,S,-3,0,13.5,10.4,6.6,4,lit=lit); rf(-3,0,17.4,7.8,5.6,4.6,1.5)
    else:
        for x in (-7.5,-5,-1,2): m.tube(S['col'],[(x,-3,12),(x+.2,-3,12+R.uniform(2,6))],.2,8)
    for x in (-15.6,9.6): hang(x,-8.8,5.6)
    for x in range(-12,8,3): hang(x,-8.6,4.6)
    for x in (-12.6,6.6): hang(x,-6.8,12)
    for x in (-10,4): hang(x,-5.2,18)
    # gate
    m.box(st,-3,-8.4,0,7,2.6,.5); 
    for x in (-5.6,-.4): m.tube(S['col'],[(x,-9.2,0),(x,-9.2,4.2)],.28,10)
    rf(-3,-8.8,4.1,4.3,2.5,1.7,.9)
    # left wing
    storey(m,S,-18,1,-1.2,13,10,4.6,lit=lit,drop=dr); rf(-18,1,3.3,8.7,7,3,1.3,True)
    if not burnt: storey(m,S,-18,1,5.2,8.5,6.4,3.8,lit=lit); rf(-18,1,8.9,6.3,5,3.2,1.2)
    m.box(st,-23,2,3,1.5,1.5,9 if not burnt else 11); m.box(st,-23,2,12 if not burnt else 14,1.9,1.9,.4)
    # observatory
    n=40; 
    for z0,z1,r in ((0,8.6,5.3),(9.6,17.5,4.7)):
        m.lathe(S['wall'],13,-.5,[(r,z0),(r,z1)],n,False); 
        for j in range(10):
            a=TAU*j/10; cx,cy=13+r*math.cos(a),-.5+r*math.sin(a); m.tube(S['col'],[(cx,cy,z0),(cx,cy,z1)],.24,8); a+=TAU/20
            for zz in ((z0+1.6,z0+3.9),(z0+5,z0+7)):
                if burnt and R.random()<.4: continue
                m.box(lit(0,0),13+r*.985*math.cos(a),-.5+r*.985*math.sin(a),zz[0],.16,1.5,zz[1]-zz[0],a)
                for q in (-.5,0,.5): m.box(S['lat'],13+(r*1.0)*math.cos(a)-q*math.sin(a),-.5+(r*1.0)*math.sin(a)+q*math.cos(a),zz[0],.1,.07,zz[1]-zz[0],a)
                m.box(S['lat'],13+r*math.cos(a),-.5+r*math.sin(a),(zz[0]+zz[1])/2,.1,1.5,.07,a)
        m.lathe(S['tile'],13,-.5,[(r-.1,z1+1.5),(r+.9,z1+.7),(r+2.1,z1+.15),(r+2.5,z1+.2),(r+2.4,z1-.1),(r,z1+.1)],n); 
        for j in range(44): a=TAU*j/44; m.tube(S['tile'],[(13+q*math.cos(a),-.5+q*math.sin(a),zz+.06) for q,zz in ((r+.1,z1+1.35),(r+.9,z1+.7),(r+2.1,z1+.15),(r+2.5,z1+.22))],.08,4)
        for j in range(8): a=TAU*(j+.5)/8; hang(13+(r+2)*math.cos(a),-.5+(r+2)*math.sin(a),z1)
    m.lathe(S['brass'],13,-.5,[(5.4,18.9),(5.5,19.1),(5.5,19.7),(5.3,19.9)],n,False); dome(m,S,13,-.5,19.6,5.3,slit=-2.05,broken=burnt)
    if w in (1,2): m.ball(S['lan'] if w==2 else pane,13,-.5,20.6,1.1)
    # greenhouse
    g=S['glass']; x0,x1,y0,y1,z0,z1,zt=19.3,29,-5.4,3.6,-1.5,3.6,6.8; fr=S['trim']; ym=(y0+y1)/2
    if not burnt:
        for v in ([(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)],[(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],[(x0,y0,z1),(x1,y0,z1),(x1,ym,zt),(x0,ym,zt)],[(x1,y1,z1),(x0,y1,z1),(x0,ym,zt),(x1,ym,zt)]): m.add(g,v,[(0,1,2,3)])
        m.add(g,[(x1,y0,z1),(x1,y1,z1),(x1,ym,zt)],[(0,1,2)])
        for i in range(26): m.ball(S['pine'],R.uniform(x0+1,x1-1),R.uniform(y0+1,y1-1),z0+R.uniform(.3,2.6),R.uniform(.4,1),1.2,8)
    for i in range(9):
        if burnt and R.random()<.3: continue
        x=x0+(x1-x0)*i/8; m.tube(fr,[(x,y0,z0),(x,y0,z1),(x,ym,zt),(x,y1,z1),(x,y1,z0)],.1,6)
    for (a,b) in ((y0,z1),(ym,zt),(y1,z1),(y0,(z0+z1)/2),((y0+ym)/2,(z1+zt)/2)): m.tube(fr,[(x0,a,b),(x1,a,b)],.1,6)
    for i in range(5): y=y0+(y1-y0)*i/4; zz=z1+(zt-z1)*(1-abs(y-ym)/(y1-ym)); m.tube(fr,[(x1,y,z0),(x1,y,zz)],.1,6)
    m.tube(fr,[(x1,y0,(z0+z1)/2),(x1,y1,(z0+z1)/2)],.1,6)
    # pavilions hung on the cliff, held by struts
    for (x,y,z,a,b) in ((-13,-13.5,-15,7,4.6),(3,-15,-22,6,4.4),(17,-13,-17,6.5,4.6),(-23,-10,-24,5.5,4)):
        m.box(S['beam'],x,y,z-.4,a+1.6,b+1.6,.4); rail(m,S['trim'],[(x-a/2-.6,y-b/2-.6,z),(x+a/2+.6,y-b/2-.6,z)],.9); storey(m,S,x,y,z,a,b,3.6,lit=lit,drop=dr); rf(x,y,z+3.5,a/2+1.8,b/2+1.7,2.1,1,True)
        for q in np.linspace(-a/2,a/2,4): m.tube(S['col'],[(x+q,y-b/2,z-.3),(x+q*.8,y+b/2+3,z-9)],.16,6); m.tube(S['col'],[(x+q,y+b/2,z-.3),(x+q,y+b/2+2,z-9)],.16,6)
        for q in (-a/2-1.2,a/2+1.2): hang(x+q,y-b/2-1.2,z+3.6)
    # stair galleries between them
    for (a,b) in (((-9,-13,-15),(-6,-11.5,-.5)),((-9.3,-13.5,-15),(.2,-15,-22)),((6,-15,-22),(13.5,-13,-17)),((-16.5,-13,-15),(-20.5,-10.5,-24))):
        a,b=np.array(a,float),np.array(b,float); k=int(abs(b[2]-a[2])/.32)
        for i in range(k+1):
            if burnt and R.random()<.2: continue
            p=a+(b-a)*i/k; m.box(S['beam'],*p,1.1,2.2,.16,math.atan2(b[1]-a[1],b[0]-a[0]))
        for dy in (-1,): m.tube(S['trim'],[a+[0,dy,1],b+[0,dy,1]],.07,4); [m.tube(S['trim'],[a+(b-a)*q+[0,dy,0],a+(b-a)*q+[0,dy,1]],.06,4) for q in np.linspace(0,1,9)]
    return S
def fb(p,o=5,lac=2.1,g=.5):
    a=1;s=0;v=Vector(p)
    for _ in range(o): s+=a*N.noise(v); v=v*lac; a*=g
    return s
def pinnacle(name,mt,x,y,z,ra,rb,depth,seed=0,nu=300,nv=230,flare=.5,lean=0):
    """rock column with its flat top at z, radii ra,rb"""
    V=np.zeros((nv+6,nu,3))
    for i in range(nv+6):
        if i<6: t=0; k=i/6; top=True
        else: t=(i-6)/(nv-1); k=1; top=False
        zz=z-depth*t
        for j in range(nu):
            a=TAU*j/nu; c,s=math.cos(a),math.sin(a)
            if top: r=k; e=.25*fb((c*k*3+seed,s*k*3,0),3)
            else:
                big=fb((c*1.5+seed,s*1.5,t*depth*.02),4); cr=1-abs(N.noise(Vector((c*5+seed,s*5,t*depth*.018)))*2.0); ledge=N.noise(Vector((c*1.2,s*1.2+seed,zz*.22)))
                r=1+flare*t**1.3+.20*big*min(1,t*8+.25)+.13*(cr-.6)*min(1,t*10+.2)+.05*ledge*min(1,t*20); e=0
                r+=.035*fb((c*18+seed,s*18,zz*.35),4)
            V[i,j]=(x+ra*r*c+lean*t*depth,y+rb*r*s,zz+e)
    m=M(); m.grid(mt,V,True,True,flip=True); m.flush(name)
def pine(m,S,x,y,z,h,seed=0):
    R=random.Random(seed); m.tube(S['boot'],[(x,y,z-1),(x,y,z+h*.9)],[h*.03,h*.008],6); k=9
    for i in range(k):
        t=i/k; r=h*.26*(1-t)**.85+.1; zz=z+h*(.14+.84*t); n=12; ph=R.random()*6
        P=[[(x+r*q*math.cos(TAU*j/n+ph)*(1+.28*(j%2)*(q>0.5)),y+r*q*math.sin(TAU*j/n+ph)*(1+.28*(j%2)*(q>.5)),zz+h*.12*(1-q)-h*.03*q*(j%2)) for j in range(n)] for q in (0,.5,1)]
        m.grid(S['pine'],np.array(P),True,False)
def save(scene,path,w,h,spp,ss=2):
    """colour (linear) and ray distance, as one npz for the atmosphere pass"""
    s=scene; r=s.render; c=s.cycles; r.resolution_x,r.resolution_y=w,h; r.resolution_percentage=100; r.film_transparent=True; c.samples=spp; c.use_denoising=True; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=2; c.transparent_max_bounces=12; c.sample_clamp_indirect=3; c.caustics_reflective=c.caustics_refractive=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; r.use_persistent_data=True
    im=r.image_settings; im.file_format='OPEN_EXR'; im.color_mode='RGBA'; im.color_depth='32'
    def go(fn,W,H):
        r.filepath=path+fn; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(path+fn); i.colorspace_settings.name='Non-Color'; i.alpha_mode='CHANNEL_PACKED'; a=np.empty(W*H*4,np.float32); i.pixels.foreach_get(a); return a.reshape(H,W,4)[::-1]
    t=time.time(); col=go('_c.exr',w,h); t1=time.time()
    dm=bpy.data.materials.new('dist'); dm.use_nodes=True; n=dm.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); cd=n.new('ShaderNodeCameraData'); o=n.new('ShaderNodeOutputMaterial'); dm.node_tree.links.new(cd.outputs['View Distance'],e.inputs[1]); dm.node_tree.links.new(e.outputs[0],o.inputs[0])
    for ob in s.objects:
        if ob.type=='MESH' and ob.data.materials and ob.data.materials[0].get('clear'): ob.hide_render=True
        if ob.type=='LIGHT': ob.hide_render=True
    s.view_layers[0].material_override=dm; c.samples=1; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.pixel_filter_type='BOX'; c.filter_width=.01; r.resolution_x,r.resolution_y=w*ss,h*ss; c.sample_clamp_indirect=0
    d=go('_d.exr',w*ss,h*ss); dist=np.where(d[...,3]>.5,d[...,0],1e9).astype(np.float32)
    cam=s.camera; Mx=np.array(cam.matrix_world); asp=w/h; th=cam.data.sensor_width/2/cam.data.lens
    np.savez(path+'.npz',col=col,dist=dist,M=Mx,th=th,asp=asp,ortho=cam.data.ortho_scale if cam.data.type=='ORTHO' else 0)
    print(path,'colour %.0fs depth %.0fs'%(t1-t,time.time()-t1),flush=True)
def size():
    f='final' in sys.argv; return (2560,1440,24) if f else (800,450,24)

def range_of_peaks(name,mt,x0,x1,y0,y1,base,high,scale,seed,nx=420,ny=170,mask=None):
    """a jagged mountain chain"""
    from atm import ridge,T
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny)); Z=ridge(T,X/scale,Y/scale,9,float(seed)); e=np.sin(np.clip((Y-y0)/(y1-y0),0,1)*math.pi)**.6
    Z=base+high*Z**1.25*e*(mask(X,Y) if mask else 1); m=M(); m.grid(mt,np.stack([X,Y,Z],2),False,True); m.flush(name)
def face(x,z,y0=-400):
    """first thing hit looking along +y"""
    dg=bpy.context.evaluated_depsgraph_get(); h,p,*_=bpy.context.scene.ray_cast(dg,(x,y0,z),(0,1,0)); return p[1] if h else None
def plankway(m,S,pts,y0,w=2.4,lit=0):
    """plank road pinned to a cliff; pts are (x,z); y comes from the rock"""
    Q=[]
    for (xa,za),(xb,zb) in zip(pts,pts[1:]):
        n=max(2,int(math.hypot(xb-xa,zb-za)/.42))
        for i in range(n): q=i/n; x=xa+(xb-xa)*q; z=za+(zb-za)*q; Q.append([x,face(x,z,y0) or Q[-1][1],z])
    Q=np.array(Q); k=13; pad=np.pad(Q[:,1],k,'edge'); ys=np.array([pad[i:i+2*k+1].min() for i in range(len(Q))]); ys=np.convolve(np.pad(ys,6,'edge'),np.ones(13)/13,'valid'); Q[:,1]=ys-w*.5
    for i,p in enumerate(Q):
        a=Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]; r=math.atan2(a[1],a[0]); m.box(S['beam'],p[0],p[1],p[2]-.12,.5,w,.14,r)
        if i%7==0:
            m.tube(S['col'],[(p[0],p[1]-w*.45,p[2]-.1),(p[0],p[1]+w*.9,p[2]-.1)],.11,6); m.tube(S['col'],[(p[0],p[1]-w*.35,p[2]-.2),(p[0],p[1]+w*.9,p[2]-2.4)],.1,6); m.tube(S['trim'],[(p[0],p[1]-w*.46,p[2]),(p[0],p[1]-w*.46,p[2]+1.05)],.07,5)
    for h in (.55,1.0): m.tube(S['trim'],Q+np.array([0,-w*.46,h]),.055,5)
    return Q
