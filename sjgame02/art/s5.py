from lib import *
from s1 import toro
COL=['#a9dcff','#ff9f98','#ff3a34','#e0a35c']
SP=[(-128,205,20,.16),(-54,178,38,.07),(51,178,43,-.06),(132,208,26,-.16)]
def build():
    s=fresh(); glow=[]
    for w,(x,y,z,r) in enumerate(SP):
        m=M(); m.at(x,y,z,-r,1.25); S=house(m,w,on=True); m.at(); m.flush('h%d'%w); pinnacle('c%d'%w,S['rock'],x+3,y+5,z-2,37,18,230,seed=3+w*5,flare=.42,nu=220,nv=170)
        for (a,b,c,e) in ((-4,-22,8,9000),(17,-17,10,5000),(-16,-24,-14,3500),(4,-26,-22,3500)): light('POINT',(x+a,y+b,z+c),e*(1 if w else .8),COL[w],1.5)
        glow.append((x-2,y-16,z+8,w))
    m=M(); S=style(0); chain=[mat('ch%d'%i,COL[i],.5,emit=14,ecol=COL[i],bump=0,var=0) for i in range(4)]
    for i in range(3):
        a=np.array(SP[i][:3],float)+[36,-6,2]; b=np.array(SP[i+1][:3],float)+[-31,-8,2]; n=26
        P=[a+(b-a)*k/n-np.array([0,0,11*(1-(2*k/n-1)**2)]) for k in range(n+1)]; m.tube(S['dark'],P,.12,5)
        for k in range(1,n): m.ball(chain[i if k<n/2 else i+1],*(P[k]-np.array([0,0,.9])),.5,1.2,8)
    # foreground terrace with four walkers
    st=S['stone']; R=random.Random(3)
    for i in range(12):
        for j in range(9): m.box(st,-13.2+j*3.3+(i%2)*.6,2.3-1.5*i,-1+R.uniform(-.025,.025),3.26,1.46,1)
    for e in (-1,1):
        rail(m,st,[(e*3.1,3.2,0),(e*15,3.2,0)],.82,1.5); m.box(st,e*9,3.2,.80,12,.34,.16); [cap(m,S,e*(3.4+.62*q),3.2,.95,.72,.36,.13,0,q) for q in range(19)]; [cap(m,S,e*(3.2+1.25*q),2.55,-.02,1.9,1.3,.22,0,q) for q in range(10)]
        for q,x in enumerate((3.9,8.6)): w_=(1-q) if e<0 else 2+q; L0=plate(m,S,e*x,2.2,0,e*-.12,1.35,True,q*3+e+4,w_); light('POINT',L0,8,GLOW[w_],.1)
    lamps=[]
    for w,(x,y,yaw,sp) in enumerate(((-3.15,-.5,-.16,.10),(-1.05,.1,-.05,-.08),(1.1,.05,.07,.12),(3.2,-.55,.17,-.1))): L=walker(m,S,x,y,0,yaw,1.1,w,sp,seed=w*2+1); lamps.append(L); light('POINT',L,20,GLOW[w],.1)
    m.flush('fg')
    for x in (-16,16):
        for i in range(5): pine(m,S,x+R.uniform(-3,3)*1,R.uniform(-3,8),-3,R.uniform(7,12),i+int(x))
    m.flush('fp')
    range_of_peaks('p0',S['rock'],-420,420,60,420,-210,150,150,8.1)
    gap=lambda X,Y: .5+.5*np.clip(np.abs(X)/420,0,1)
    range_of_peaks('p1',S['rock'],-900,900,420,900,-250,430,300,5.1,mask=gap); range_of_peaks('p2',S['rock'],-1700,1700,900,1700,-300,760,520,2.9)
    light('SUN',(0,0,0),2.2,'#ffb27a',.02,to=(-.35,-.9,-.12)); light('SUN',(0,0,0),1.0,'#8fb4ee',.5,to=(.45,.72,-.5)); ambient('#4f78b4',.42)
    camera((0,-10.9,2.55),(0,60,13.2),21); return s,lamps,glow
if __name__=='__main__':
    s,l,g=build(); w,h,n=size(); save(s,'out/s5',w,h,n); np.savez('out/s5_l.npz',l=np.array(l),g=np.array(g))
