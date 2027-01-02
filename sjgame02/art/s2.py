from lib import *
from s1 import toro
"""the playing view: the house cut open, set in the cliff"""
CX=(-8,0,8); CZ=(0,5.2,10.4); RW,RH,RD=7.5,4.8,6.2
LIT={(2,0):1,(1,0):1,(1,1):1}; HERO=(0,1)
def build():
    s=fresh(); m=M(); S=style(0); R=random.Random(8); m.rnd=random.Random(2); wd,tr,st,br=S['beam'],S['trim'],S['stone'],S['brass']
    wp=mat('hw0','#6f8796',.9,var=.15,vs=.5); fl=mat('floor0','#5d6f7c',.3,var=.2,bump=.12,bs=2); dk=S['dark']; lights=[]
    def room(i,k,back=True,ceil=True):
        x,z=CX[i],CZ[k]; cel=k==0
        m.box(fl if not cel else st,x,RD/2,z-.4,RW+.5,RD,.4); 
        if back: m.box(wp if not cel else st,x,RD+.15,z,RW+.5,.3,RH)
        if back and not cel:
            m.box(wd,x,RD-.02,z,RW,.12,1.15); m.box(tr,x,RD-.08,z+1.15,RW,.16,.1); m.box(tr,x,RD-.06,z,RW,.14,.2)
            for q in range(9): m.box(tr,x-RW/2+RW*(q+.5)/9,RD-.1,z+.2,.06,.06,.95)
        if ceil:
            for q in range(5): m.box(wd,x-RW/2+RW*(q+.5)/5,RD/2,z+RH-.3,.26,RD,.3)
    for i in range(3):
        for k in range(3):
            if (i,k)==(2,2): continue
            room(i,k,ceil=not (i==1 and k==2))
    # walls between rooms, with open doorways
    for k in range(3):
        for j,x in enumerate((-12,-4,4,12)):
            if x==12 and k==2: continue
            mt=wd if k else st; h=RH+.4 if not(x==4 and k==2) else RH
            if x in(-12,12) : m.box(mt,x,RD/2,CZ[k]-.4,.5,RD,h+.4 if k<2 else h)
            else: m.box(mt,x,RD-.9,CZ[k]-.4,.5,1.8,h); m.box(mt,x,.55,CZ[k]-.4,.5,1.1,h); m.box(mt,x,RD/2,CZ[k]+3.0,.5,RD,h-3.4); m.box(mt,x,RD/2,CZ[k]-.4,.5,RD,.4); [m.box(tr,x,y,CZ[k],.66,.16,3.05) for y in (1.15,RD-1.85)]; m.box(tr,x,(RD-.7)/2,CZ[k]+3.0,.66,RD-2.9,.18)
    for z in (-.45,4.78,9.98): m.box(tr,0,-.06,z,24.6,.3,.42)
    for x in (-12,-4,4,12): m.box(tr,x,-.05,-.4,.62,.3,15.4 if x<4 else 15.2 if x==4 else 10.5)
    def win(x,z,w,h,mt=dk,round_=0):
        y=RD-.06
        if round_:
            m.tube(mt,[(x,y-.02,z),(x,y+.02,z)],w,40); m.tube(tr,[(x+w*math.cos(a),y-.05,z+w*math.sin(a)) for a in np.linspace(0,TAU,41)],.12,8); [m.tube(S['lat'],[(x-w*math.cos(a),y-.06,z-w*math.sin(a)),(x+w*math.cos(a),y-.06,z+w*math.sin(a))],.05,6) for a in (0,math.pi/4,math.pi/2,3*math.pi/4)]; return
        m.box(mt,x,y,z,w,.05,h); [m.box(S['lat'],x-w/2+w*q/6,y-.06,z,.06,.08,h) for q in range(7)]; [m.box(S['lat'],x,y-.06,z+h*q/5,w,.08,.06) for q in range(6)]; m.box(tr,x,y-.08,z-.14,w+.4,.2,.14); m.box(tr,x,y-.08,z+h,w+.4,.2,.14)
    moon=mat('moonpane','#9fd0f0',.3,emit=.55,ecol='#8cc4ee',bump=0)
    # study (0,1) where the walker is: shelves, desk, hearth
    x,z=CX[0],CZ[1]; 
    for a in (-2.35,2.55):
        m.box(wd,x+a,RD-.35,z,2.0,.6,3.9)
        for r in range(5):
            m.box(tr,x+a,RD-.68,z+.25+r*.72,1.86,.1,.06); u=-.88
            while u<.84: t=R.uniform(.05,.12); m.box(mat('bk%d'%R.randrange(6),['#7a3b34','#a88a4a','#35556b','#3f5e48','#6a4a72','#b8a98a'][R.randrange(6)] ,.8),x+a+u,RD-.72,z+.31+r*.72,t*.92,.3,R.uniform(.38,.56)); u+=t
    m.box(st,x+.1,RD-.3,z,2.3,.7,1.75); m.box(dk,x+.1,RD-.64,z+.05,1.3,.08,1.2); m.box(tr,x+.1,RD-.4,z+1.75,2.6,.9,.14); win(x+.1,z+3.15,.78,0,moon,1)
    m.box(wd,x-2.1,2.2,z+.95,1.9,1.0,.1); [m.box(wd,x-2.1+a,2.2+b,z,.1,.1,.95) for a in (-.85,.85) for b in (-.4,.4)]; m.box(S['cloth'] if 'cloth' in S else tr,x-2.1,2.2,z+1.05,.7,.5,.03); m.tube(br,[(x-2.7,2.3,z+1.05),(x-2.7,2.3,z+1.4)],.04,8)
    # hall (1,1): clock, door, stair
    x=CX[1]; m.box(wd,x-2.4,RD-.4,z,.9,.6,3.3); m.tube(mat('dialp','#dfe6e4',.4),[(x-2.4,RD-.72,z+2.7),(x-2.4,RD-.78,z+2.7)],.33,28); m.box(br,x-2.4,RD-.72,z+.7,.1,.05,1.3); m.ball(br,x-2.4,RD-.74,z+.75,.15)
    m.box(tr,x+.2,RD-.02,z,2.3,.2,3.5); [m.box(wd,x+.2+e*.5,RD-.12,z+.06,.96,.1,3.2) for e in (-1,1)]; [m.box(tr,x+.2+e*.5,RD-.18,z+a,.7,.05,1.2) for e in (-1,1) for a in (.3,1.75)]; win(x+2.6,z+1.4,1.3,2.0,moon)
    # greenhouse (2,1)
    x=CX[2]; win(x,z+.9,6.6,3.3,moon); m.box(wd,x,RD-1.5,z+.9,5.2,.9,.1); [m.box(wd,x+a,RD-1.5,z,.12,.7,.9) for a in (-2.3,0,2.3)]
    for i in range(11):
        a,b=x-2.6+i*.52,RD-1.5; m.lathe(mat('pot','#8a5844',.85),a,b,[(.1,z+1),(.16,z+1.28),(.18,z+1.3)],14); 
        for q in range(9): t=R.uniform(0,TAU); l=R.uniform(.3,.8); m.tube(mat('leaf','#3d6b55',.6),[(a,b,z+1.28),(a+l*.4*math.cos(t),b+l*.3*math.sin(t),z+1.3+l*.7),(a+l*.75*math.cos(t),b+l*.5*math.sin(t),z+1.25+l*.75)],[.02,.05,.01],5)
    # below: cellar, water tunnel, dark room
    x,z=CX[0],CZ[0]; 
    for a,b,k in ((-2.4,4,1.1),(-1.1,4.6,.9),(.3,4.3,1.15),(1.8,4.7,.85),(2.7,3.8,1.0),(-2.9,2.2,.8)): m.lathe(mat('jar','#5b4438',.4,bump=.15),x+a,b,[(.01,z),(.42*k,z),(.62*k,z+.5*k),(.58*k,z+.95*k),(.3*k,z+1.25*k),(.33*k,z+1.35*k)],26); m.ball(mat('seal','#8f2a30',.8),x+a,b,z+1.4*k,.34*k,.5)
    for i in range(5): m.box(wd,x-2.6+i*1.3,RD-.4,z+3.1,1.25,.7,.1)
    x=CX[1]; m.tube(dk,[(x+.3,RD-.1,z+1.7),(x+.3,RD+.1,z+1.7)],1.65,40); m.tube(st,[(x+.3+1.75*math.cos(a),RD-.15,z+1.7+1.75*math.sin(a)) for a in np.linspace(-.5,math.pi+.5,30)],.26,8); m.box(mat('water','#12303c',.04,bump=.25,bs=3),x,RD/2,z-.05,7.2,RD,.12)
    for i in range(6): m.box(st,x-3+i*1.2,2.3+.3*(i%2),z,.9,.9,.2,R.uniform(-.2,.2))
    x=CX[2]; m.box(wd,x,RD-.9,z+.95,5,1,.1); [m.box(wd,x+a,RD-.9,z,.12,.8,.95) for a in (-2.3,2.3)]; m.tube(wd,[(x-3.4,RD-.8,z+3.2),(x+3.4,RD-.8,z+3.2)],.03,5); [m.box(mat('print','#b8c7cf',.5),x-2.7+i*.9,RD-.82,z+2.45,.56,.02,.72,0,R.uniform(-.08,.08)) for i in range(7)]; m.box(br,x-1.5,RD-.9,z+1.05,.5,.5,.5); m.tube(br,[(x-1.5,RD-.9,z+1.5),(x-1.5,RD-.9,z+2.1)],.18,14)
    # above: attic, observatory, terrace
    x,z=CX[0],CZ[2]; win(x+.6,z+2.5,1.05,0,moon,1); m.box(wd,x-2.2,4.4,z,1.7,1.0,.85); m.box(br,x-2.2,3.88,z+.35,.25,.05,.25); m.box(wd,x+2.5,4.6,z,1.2,1.2,1.0,.3); m.box(wd,x+2.4,4.6,z+1,.9,.9,.7,-.1); [m.tube(wd,[(x-3.4,a,z),(x-3.0,a+.7,z+4.6)],.06,6) for a in (1.5,2.1)]; [m.tube(wd,[(x-3.4+.05*q,1.5+.09*q,z+.5*q+.3),(x-3.4+.05*q,2.1+.09*q,z+.5*q+.3)],.04,5) for q in range(8)]
    x=CX[1]; zd=z+RH-.2; dm=S['dome']; V=np.linspace(0,math.pi,40); U=np.linspace(0,math.pi/2,14); rd=3.95
    P=np.array([[(x+rd*math.cos(u)*math.cos(v),.2+rd*1.35*math.cos(u)*math.sin(v),zd+rd*math.sin(u)) for v in V] for u in U]); sk=lambda i,j:18<j<22; m.grid(dm,P,False,False,skip=sk); m.grid(wp,P*1-np.array([0,0,.08]),False,False,flip=True,skip=sk)
    m.tube(br,[(x+rd*math.cos(a),.15,zd+rd*math.sin(a)) for a in np.linspace(0,math.pi,40)],.2,8); [m.tube(br,P[:,j],.09,6) for j in (4,10,16,22,28,34)]; m.tube(br,[(x-rd,.2,zd),(x-rd,RD-.5,zd)],.14,6)
    a=np.array([x+.3,3.2,z+2.1]); d=np.array([-.12,.42,.90]); d/=np.linalg.norm(d); m.tube(br,[a-d*1.5,a+d*.4,a+d*.45,a+d*3.6],[.2,.2,.32,.34],20); m.tube(br,[a+d*3.3,a+d*3.65],.42,20,False); m.lathe(st,x+.3,3.2,[(1.0,z),(.9,z+.3),(.45,z+.5),(.35,z+1.5),(.6,z+1.7)],20); m.box(wd,x-2.5,4.2,z,1.5,.9,1.05)
    for q in range(3): m.tube(br,[(x-2.5+.45*math.cos(t)*(1,.7,.95)[q],4.2+.45*math.sin(t)*(.3,1,.8)[q],z+1.65+.45*math.sin(t+q)) for t in np.linspace(0,TAU,30)],.025,6)
    x=CX[2]; m.box(st,x,RD/2,z-.4,RW+1,RD+1,.45); rail(m,tr,[(x-3.4,.1,z),(x+4,.1,z),(x+4,RD,z),(x-3.4,RD,z)],1.05,.9); cap(m,S,x+.3,3.3,z+.03,7,5.8,.26); plate(m,S,x+2.6,2.4,z+.1,.1,1.25,0,5)
    # roof over the attic, snow along every ledge
    roof(m,S['tile'],S['ridge'],CX[0]-.3,RD/2+.3,z+RH-.1,6.1,5.0,3.4,1.5,step=.42); [cap(m,S,-10.8+i*2.4,-.1,14.95 if False else 10.38,2.3,.3,.1,0,i) for i in range(7)]; m.box(st,CX[0]-2.6,4.2,z+6.2,1.1,1.1,3.3); cap(m,S,CX[0]-2.6,4.2,z+9.5,1.2,1.2,.22)
    lamps=[]
    L=walker(m,S,CX[0]+1.0,1.7,CZ[1],-math.pi/2+.75,1.6,0,.2); light('POINT',L,30,GLOW[0],.1); light('POINT',(CX[0]+.2,1.0,CZ[1]+3.9),330,'#e6f2ff',.5); lamps.append((CX[0]+1.0,2.2,CZ[1]+1.7))
    for (i,k) in LIT:
        x,z=CX[i]+{(2,0):-3.0,(1,0):2.6,(1,1):-.95}[(i,k)],CZ[k]; L=plate(m,S,x,3.0,z,.0,1.15,1,i*3+k); light('POINT',(L[0],L[1]-.3,L[2]),30,GLOW[0],.15); light('POINT',(CX[i],1.2,z+3.9),240,'#dcecff',.6); lamps.append(L)
    m.flush('house')
    # the mountain, cut by the same plane as the house
    from atm import ridge,T
    X,Yg=np.meshgrid(np.linspace(-85,85,430),np.linspace(0,1,120)**1.5*75); n=ridge(T,X/42,Yg/42,8,4.2); ax=np.abs(X)-12.3
    left=6.2+np.clip(ax,0,99)**.92*.50; right=5.2+np.clip(ax-3,0,99)*.10-np.clip(ax-16,0,99)*.55; Z=np.where(X<0,left,right)+(n-.42)*np.clip(ax/10+.06,0,1)*15+Yg*.10+.35*np.sin(X*.9)*np.clip(ax/4,0,1)
    Z=np.where((ax<0),np.where(Yg<RD+1.2,-.9,np.minimum(2+Yg*.12,7)),Z); m.grid(S['rock'],np.stack([X,Yg,Z],2),False,True)
    cut=mat('cut','#1b2228',.95,bump=.5,bs=1.2,var=.5,vs=.5); xs,top=X[0],Z[0]; m.grid(cut,np.array([[(a,-.02,b+(-70-b)*q) for a,b in zip(xs,top)] for q in np.linspace(0,1,14)]),False,False)
    for sg in (-1,1):
        P=[(a,.06,b+.10) for a,b in zip(xs,top) if sg*a>12.35]; m.tube(S['snow'],P,.24,8)
    for i in range(16):
        x=R.choice([-1,1])*R.uniform(13,80); z=R.uniform(-20,3); k=R.uniform(.5,2.2); m.add(S['stone'],[(x+k*(1+.3*R.random())*math.cos(a),-.06,z+k*.7*(1+.3*R.random())*math.sin(a)) for a in np.linspace(0,TAU,9,endpoint=False)],[tuple(range(9))])
    m.flush('rock')
    for i in range(44):
        a=R.choice([-1,1]); x=a*R.uniform(14.5,60); g=R.uniform(1.5,26); ii=int(np.argmin(np.abs(xs-x))); jj=int(np.argmin(np.abs(Yg[:,0]-g))); pine(m,S,x,g,Z[jj,ii]-.6,R.uniform(4,9),i)
    m.flush('pines')
    range_of_peaks('p1',S['rock'],-420,460,210,520,-130,150,190,7.7,mask=lambda X,Y:.45+.55*np.clip(np.abs(X-40)/220,0,1)); range_of_peaks('p2',S['rock'],-900,900,520,950,-220,330,380,9.9)
    light('SUN',(0,0,0),3.2,'#b4d2f2',.02,to=(-.50,.50,-.66)); light('SUN',(0,0,0),.5,'#7fa8d8',.6,to=(.6,.6,-.3)); ambient('#3f6484',.30)
    for (x,z) in ((-8,12.6),(0,12.8),(8,7.6),(8,2.4)): light('AREA',(x,.4,z),70,'#a8d0f0',3.4,to=(x,6,z-1))
    camera((7.0,-39,11.5),(.9,0,8.9),33); return s,lamps
if __name__=='__main__':
    s,l=build(); w,h,n=size(); save(s,'out/s2',w,h,n); np.save('out/s2_l.npy',np.array(l))
