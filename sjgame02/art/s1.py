from lib import *
HX,HY,HZ=24,106,45
def toro(m,S,x,y,z,a,on,k=1):
    """stone lantern"""
    st=S['stone']; m.box(st,x,y,z,.5*k,.5*k,.22*k,a); m.tube(st,[(x,y,z+.2*k),(x,y,z+1.05*k)],[.13*k,.11*k],8); m.box(st,x,y,z+1.05*k,.46*k,.46*k,.1*k,a); m.box(S['flame'] if on else S['dark'],x,y,z+1.15*k,.24*k,.24*k,.28*k,a)
    for i in (-1,1):
        for j in (-1,1): m.box(st,x+k*(i*.15*math.cos(a)-j*.15*math.sin(a)),y+k*(i*.15*math.sin(a)+j*.15*math.cos(a)),z+1.15*k,.06*k,.06*k,.3*k,a)
    P=[[(x+k*r*(1+.16*(j%2==0)*(r>.3))*math.cos(a+TAU*j/8+TAU/8),y+k*r*(1+.16*(j%2==0)*(r>.3))*math.sin(a+TAU*j/8+TAU/8),z+k*(h+.05*(j%2==0)*(r>.3))) for j in range(8)] for r,h in ((.02,1.86),(.06,1.74),(.2,1.6),(.42,1.5),(.42,1.43),(.1,1.43))]; m.grid(st,np.array(P),True,False); m.ball(st,x,y,z+1.88*k,.06*k,1.3,8)
    for q in range(4): b=a+TAU*q/4; cap(m,S,x+.23*k*math.cos(b),y+.23*k*math.sin(b),z+1.535*k,.30*k,.62*k,.10*k,b,q)
    cap(m,S,x,y,z+1.66*k,.34*k,.34*k,.16*k,a)
def C(t): return np.array([-1+19*t**1.5, -24+112*t, 0+19*t**1.5])
def build():
    s=fresh(); m=M(); m.at(HX,HY,HZ,0,1.3); S=house(m,0); m.at(); m.flush('house')
    pinnacle('cliff',S['rock'],HX+3,HY+5,HZ-2,40,17.5,170,seed=3,flare=.55)
    st=S['stone']; n=300; R=random.Random(4)
    for i in range(n):
        t=i/n; p=C(t); q=C(t+1/n); a=math.atan2(q[1]-p[1],q[0]-p[0])-math.pi/2; w=4.6-1.2*t
        m.box(st,p[0],p[1],p[2]-1.4+R.uniform(-.015,.015),w,.56,1.4,a+R.uniform(-.01,.01))
        for e in (-1,1): m.box(st,p[0]+e*(w/2+.12)*math.cos(a),p[1]+e*(w/2+.12)*math.sin(a),p[2]-1.6,.42,.6,1.95,a); i<170 and cap(m,S,p[0]+e*(w/2+.12)*math.cos(a),p[1]+e*(w/2+.12)*math.sin(a),p[2]+.34,.44,.66,.13,a,i); i<120 and cap(m,S,p[0]+e*(w/2-.42)*math.cos(a),p[1]+e*(w/2-.42)*math.sin(a),p[2]-.01,.95+.3*math.sin(i*1.7),.6,.10,a,i+50)
    lamps=[]
    for i in range(15):
        t=.035+i*.066; p=C(t); q=C(t+.004); a=math.atan2(q[1]-p[1],q[0]-p[0])-math.pi/2; w=4.6-1.2*t
        for e in (-1,1):
            x,y=p[0]+e*(w/2+.12)*math.cos(a),p[1]+e*(w/2+.12)*math.sin(a); on=i<2; L=plate(m,S,x,y,p[2]+.42,a-e*.20,1.15,on,i*2+(e>0)); on and lamps.append(L)
    for i in range(1,11):
        t=i*.09; p=C(t); q=C(t+.01); a=math.atan2(q[1]-p[1],q[0]-p[0])-math.pi/2; m.box(st,p[0],p[1],p[2]-80,3.2,2.4,78.8,a)
        if i<10:
            pts=[C(t+.09*k/10)+np.array([0,0,-1.6-3.6*(abs(k/10-.5)*2)**2.2]) for k in range(11)]
            for e in (-1.2,0,1.2): m.tube(st,[x+np.array([e,0,0]) for x in pts],.7,6)
    p=C(.105); L=walker(m,S,p[0]-.05,p[1],p[2],-.16,1.12); lamps.append(L)
    E=C(1); W=plankway(m,S,[(E[0]-3,E[2]-.3),(E[0]+6,E[2]+1),(HX+19,HZ-17),(HX-9,HZ-7.5),(HX-17,HZ-5),(HX-5,HZ-1)],HY-60)
    for j in range(8,len(W),16): m.tube(S['col'],[W[j]+[0,-1.05,0],W[j]+[0,-1.05,2.2]],.07,5); plate(m,S,W[j][0],W[j][1]-1.0,W[j][2],0,1.1,0,j)
    m.flush('way')
    for q,(x,y,z) in enumerate(lamps): light('POINT',(x,y,z),5 if q<len(lamps)-1 else 7,'#e4f2ff',.08)
    for i in range(46):
        R2=random.Random(i); a=R2.uniform(-3.1,0); x,y=HX+3+38*math.cos(a),HY+5+15*math.sin(a)
        if abs(x-HX+4)<21 or abs(x-HX-17)<11: continue
        pine(m,S,x,y,HZ-2.2,R2.uniform(5,11),i)
    m.flush('pines')
    gap=lambda X,Y: .55+.45*np.clip(np.abs(X-20)/260,0,1)
    range_of_peaks('p0',S['rock'],-260,330,40,300,-150,120,120,5.5); range_of_peaks('p1',S['rock'],-520,620,260,620,-190,420,210,3.3,mask=gap); range_of_peaks('p2',S['rock'],-1100,1200,640,1300,-260,760,420,11.7)
    light('SUN',(0,0,0),2.0,'#a9cdf2',.03,to=(-.55,-.70,-.46)); light('SUN',(0,0,0),1.5,'#86b4e6',.25,to=(.80,.50,-.34)); ambient('#3f6484',.22)
    camera((p[0]-1.6,p[1]-8.6,p[2]+1.55),(15.5,60,23.0),21)
    return s,lamps
if __name__=='__main__':
    s,l=build(); w,h,n=size(); save(s,'out/s1',w,h,n); np.save('out/s1_l.npy',np.array(l))
