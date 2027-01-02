from lib import *
def build():
    s=fresh(); m=M(); S=style(3); R=random.Random(11); m.rnd=R; st=S['stone']; RAD=15
    tile=mat('tilef','#3b332f',.55,snow=.42,bump=.5,bs=3)
    for i in range(7):
        r0,r1=i*2.2,(i+1)*2.2-.06; k=max(6,i*9+6)
        for j in range(k):
            if R.random()<.06 and i>2: continue
            a0,a1=TAU*j/k,TAU*(j+1)/k-.05/max(r1,1); z=R.uniform(-.05,.03); q=[(r*math.cos(a),r*math.sin(a)) for r,a in ((max(r0,.01),a0),(r1,a0),(r1,a1),(max(r0,.01),a1))]
            m.add(tile,[(x,y,z) for x,y in q]+[(x,y,z-.5) for x,y in q],[(0,1,2,3),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
    # broken drum wall
    n=72
    for j in range(n):
        a=TAU*(j+.5)/n; f=abs((a-math.pi/2+math.pi)%TAU-math.pi); h=5.2+1.8*N.noise(Vector((j*.33,2,0)))*2; h=h if f>.62 else .5+max(0,(f-.3)*7)+R.uniform(0,.5)
        if h<.3: continue
        k=int(h/.62)+1
        for i in range(k):
            if R.random()<.05: continue
            m.box(st,(RAD+.5)*math.cos(a+(i%2)*.02),(RAD+.5)*math.sin(a+(i%2)*.02),i*.62,1.1,1.32,.6,a+R.uniform(-.02,.02))
    # dome ribs
    br=S['brass']; D=mat('sheet','#4a3a30',.5,.7,snow=.8,bump=.3); nr=18; zb=5.6
    def P(a,u,r=RAD+.3): return np.array([r*math.cos(u)*math.cos(a),r*math.cos(u)*math.sin(a),zb+r*1.06*math.sin(u)])
    ends=[]
    for j in range(nr):
        a=TAU*(j+.5)/nr; f=abs((a-math.pi/2+math.pi)%TAU-math.pi); e=[1.46,1.46,1.46,1.46,.62,1.46,.95,1.46,1.46,1.46,1.46,1.2,1.46,1.46,1.46,.8,1.46,1.46][j]; ends.append(e)
        L=[P(a,u) for u in np.linspace(-.06,e,22)]; 
        for off in (-.16,.16): m.tube(br,[p+np.array([-math.sin(a),math.cos(a),0])*off for p in L],.11,6)
        L2=[P(a,u,RAD-.55) for u in np.linspace(-.06,e*.97,22)]; m.tube(br,L2,.1,6)
        for k in range(0,21): m.tube(br,[L[k],L2[k+1]],.05,4); m.tube(br,[L2[k],L[k]],.05,4)
    for u in (.02,.3,.58,.86,1.12):
        for j in range(nr):
            if min(ends[j],ends[(j+1)%nr])>u and R.random()<.9:
                a0,a1=TAU*(j+.5)/nr,TAU*(j+1.5)/nr; m.tube(br,[P(a0+(a1-a0)*q,u,RAD+.1) for q in np.linspace(0,1,6)],.08,5)
                if u<1.2 and R.random()<.92:
                    nu,nv=84,56; JR=np.random.default_rng(j*9+int(u*50)); jx=(JR.random((nv,nu))-.5)*1.25/nu; jy=(JR.random((nv,nu))-.5)*1.25/nv; jx[:,[0,-1]]=0; jy[[0,-1]]=0; G=[[P(a0+(a1-a0)*(q+jx[b,c]),u+.27*(v+jy[b,c]),RAD+.42+.06*fb((q*5+j,v*5,u*9),3)) for c,q in enumerate(np.linspace(0,1,nu))] for b,v in enumerate(np.linspace(0,1,nv))]; m.grid(D,np.array(G),False,False,skip=lambda i,k:fb((k/nu*1.9+j*3,i/nv*1.6,u*7),5)+.30*max(abs(2*k/nu-1)**3,abs(2*i/nv-1)**3)>.20+.12*(u<.2))
    m.tube(br,[(1.75*math.cos(q),1.75*math.sin(q),zb+(RAD+.3)*1.06*.993) for q in np.linspace(0,TAU,40)],.3,8)
    # fallen telescope and beams
    a=np.array([6.6,3.6,1.7]); d=U3((.42,-.12,.62)); m.tube(br,[a-d*2.0,a+d*.5,a+d*.55,a+d*5.4],[.34,.34,.56,.56],24); m.tube(S['dark'],[a+d*5.38,a+d*5.52],.5,20); m.tube(br,[a+d*5.0,a+d*5.5],[.66,.66],24,False)
    for q,rr in ((-1.9,.44),(-1,.42),(.6,.64),(2.2,.64),(3.6,.64)): m.tube(br,[a+d*q-d*.09,a+d*q+d*.09],rr,24)
    light('SPOT',(13,-6,9),900,'#cbbba8',1.5,to=(5,4,2.5),spot_size=.9,spot_blend=.9); light('AREA',(-3,-13,8),60,'#b8a898',10,to=(0,8,3))
    m.box(st,6.6,3.6,0,2.6,2.6,1.1,.3); m.lathe(br,6.6,3.6,[(1.0,1.1),(1.0,1.5),(.4,1.9)],20)
    for i in range(26):
        r,t=R.uniform(6,14.2),R.uniform(0,TAU)
        if abs(r*math.cos(t))<3.2: continue
        x,y=r*math.cos(t),r*math.sin(t); l=R.uniform(1.5,5); q=U3((R.uniform(-1,1),R.uniform(-1,1),R.uniform(0,.45))); m.tube(S['beam'] if i%2 else br,[(x,y,.12),tuple(np.array([x,y,.12])+q*l)],R.uniform(.08,.2),6)
    for i in range(150):
        r,t=R.uniform(4,14.4)**1,R.uniform(0,TAU); x,y=r*math.cos(t),r*math.sin(t); k=R.uniform(.1,.55)*(1 if abs(x)>3 else .4); m.box(st,x,y,-.05,k*1.4,k,k*.8,R.uniform(0,3),R.uniform(-.4,.4))
    for i in range(16):
        r,t=R.uniform(7,13.5),R.uniform(0,TAU); m.ball(S['ember'],r*math.cos(t),r*math.sin(t),.06,.06,.6,6)
    for (x,y,sx,h) in ((-11,5,4.4,1.5),(11.5,-1,4,1.3),(-11.5,-4,3.6,1.1),(5.5,11.5,4,.9)):
        G=np.array([[(x+sx*math.cos(v)*u,y+sx*.8*math.sin(v)*u,h*(1-u**1.7)+.10*fb((x+u*3*math.cos(v),y+u*3*math.sin(v),1),3)-.06) for v in np.linspace(0,TAU,40,endpoint=False)] for u in np.linspace(0,1,14)]); m.grid(S['snow'],G,True,True)
    L=walker(m,S,-1.5,-3.6,.03,-.30,1.15,3,.16); light('POINT',L,22,GLOW[3],.1)
    m.flush('ruin'); 
    pinnacle('c',S['rock'],0,0,-.55,16.6,16.6,120,seed=9,flare=.5,nu=160,nv=90)
    range_of_peaks('p1',S['rock'],-620,620,200,640,-230,330,230,8.8,mask=lambda X,Y:.55+.45*np.clip(np.abs(X+30)/240,0,1)); range_of_peaks('p2',S['rock'],-1300,1300,640,1300,-260,640,420,6.3)
    light('SUN',(0,0,0),11,'#ecdcc8',.012,to=(.46,-.62,-.64)); light('SUN',(0,0,0),.5,'#7f7ab0',.7,to=(-.6,.6,-.5)); ambient('#5a5048',.07)
    v=bpy.data.materials.new('vol'); v.use_nodes=True; n=v.node_tree.nodes; o=next(x for x in n if x.type=='OUTPUT_MATERIAL'); n.remove(next(x for x in n if x.type=='BSDF_PRINCIPLED')); vs=n.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value=.0065; vs.inputs['Anisotropy'].default_value=.45; v.node_tree.links.new(vs.outputs[0],o.inputs[1]); MATS['vol']=v; v['clear']=1; mm=M(); mm.lathe(v,0,0,[(.01,-.3),(15.1,-.3),(15.1,5.6),(13.9,11),(10.4,16),(5.2,20.3),(.01,21.6)],32); mm.flush('vol'); s.cycles.volume_bounces=0
    camera((1.7,-10.6,.95),(-.2,4,7.3),14); return s,[L]
def U3(v): v=np.array(v,float); return v/np.linalg.norm(v)
if __name__=='__main__':
    s,l=build(); w,h,n=size(); save(s,'out/s4',w,h,n); np.save('out/s4_l.npy',np.array(l))
