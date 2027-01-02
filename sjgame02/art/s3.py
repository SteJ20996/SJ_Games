from lib import *
def ring(m,mt,c,r,r0,ax,n=64):
    ax=np.array(ax,float); ax/=np.linalg.norm(ax); a=np.cross(ax,[0,0,1.] if abs(ax[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(ax,a); m.tube(mt,[np.array(c)+r*(a*math.cos(t)+b*math.sin(t)) for t in np.linspace(0,TAU,n)],r0,8)
def hall(w):
    s=fresh(); m=M(); S=style(w); R=random.Random(20+w); m.rnd=random.Random(5); burnt=w==3
    fl=mat('floor%d'%w,['#56697a','#c9a198','#4a1a14','#332a25'][w],[.22,.16,.3,.6][w],snow=.55 if burnt else 0,var=.2,bump=.12,bs=2); wl=mat('hw%d'%w,['#5c6f7d','#d9b9ae','#6d1a1c','#2c2420'][w],.85,var=.22,vs=.5); co=mat('hc%d'%w,['#3d4f5e','#6a3c3a','#8a0f1c','#1b1613'][w],.38 if not burnt else .9,bump=.1); tr=S['trim']; be=S['beam']; br=S['brass']; gl=S['pane'] if w in (1,2) else S['dark']
    for i in range(-10,11):
        for j in range(-8,13): m.box(fl,i*1.6,j*1.6-4,-.5+(R.uniform(-.04,.03) if burnt else 0),1.575,1.575,.5)
    if w==2: m.box(mat('rug','#9c1022',.95,bump=.4,bs=30),0,-5,.0,3.4,26,.03); [m.box(br,e*1.6,-5,.031,.08,26,.006) for e in (-1,1)]
    H=13.2
    for sx in (-1,1):
        m.box(wl,sx*12,-2,0,.5,40,H+2)
        for j in range(2,8):
            y=-19+j*5.4
            if burnt and (sx,j) in ((1,4),(-1,5)): m.tube(co,[(sx*6.6,y,0),(sx*6.6+.1,y,R.uniform(3,6))],[.62,.5],20); continue
            m.tube(co,[(sx*6.6,y,0),(sx*6.6,y,H)],.58,24); m.lathe(S['stone'],sx*6.6,y,[(1.0,0),(1.0,.25),(.85,.5),(.62,.62)],24)
            for k,(a,b) in enumerate(((.7,.5),(1.15,.45),(1.6,.4))): m.box(br if k==1 else tr,sx*6.6,y,H-1.6+k*.5,a*1.6,.5,.34); m.box(tr,sx*6.6,y,H-1.6+k*.5,.5,a*1.6,.34)
            m.box(be,sx*9.2,y,6.1,5.6,.4,.5); m.box(be,sx*9.3,y,H-.5,5.6,.45,.6)
        for y0,y1 in ((-19,18.5),): 
            m.box(be,sx*9.3,(y0+y1)/2,6.55,5.4,y1-y0,.25); m.box(tr,sx*6.6,(y0+y1)/2,6.2,.36,y1-y0,.7)
            rail(m,tr,[(sx*6.6,y0,6.8),(sx*6.6,y1,6.8)],1.1,.9); m.box(tr,sx*6.6,(y0+y1)/2,H-.4,.5,y1-y0,.7)
        for j in range(7):
            y=-16.3+j*5.4
            for z0,z1 in ((1.2,5.2),(7.8,11.6)):
                if burnt and R.random()<.3: continue
                m.box(gl,sx*11.72,y,z0,.05,3.6,z1-z0)
                for q in range(9): m.box(S['lat'],sx*11.62,y-1.8+q*.45,z0,.1,.07,z1-z0)
                for q in range(9): m.box(S['lat'],sx*11.62,y,z0+(z1-z0)*q/8,.1,3.6,.07)
                m.box(tr,sx*11.6,y,z0-.2,.3,4,.2); m.box(tr,sx*11.6,y,z1,.3,4,.2)
    # roof structure
    for j in range(8):
        y=-19+j*5.4
        if burnt and j in (3,5,6): continue
        m.box(be,0,y,H,14,.7,.9); 
        if not burnt or j<3:
            for k in range(3): m.box(tr,0,y,H+1+k*1.1,9-k*2.8,.5,.5); [m.tube(co,[(e*(4-k*1.4),y,H+.9+k*1.1),(e*(4-k*1.4),y,H+2+k*1.1)],.2,8) for e in (-1,1)]
    if not burnt:
        for e in (-1,1): m.add(be,[(e*12.5,-22,H+.4),(e*12.5,20,H+.4),(0,20,H+6),(0,-22,H+6)],[(0,1,2,3)])
        for k in range(9):
            for e in (-1,1): q=k/8; m.box(tr,e*12.2*(1-q),-1,H+.35+5.5*q-.25,.22,40,.22)
    else:
        for e in (-1,1):
            for k in range(22):
                y=-20+k*1.8; q=R.uniform(.25,1) if k<8 else R.uniform(.05,.6)
                m.tube(be,[(e*12.5,y,H+.4),(e*12.5*(1-q),y,H+.4+5.6*q)],.14,5)
    # end wall with the round window
    Y=17; RW=4.7; ZW=8.9; V=np.linspace(0,TAU,97)
    def edge(a): c,q=math.cos(a),math.sin(a); k=min((12.2/abs(c)) if abs(c)>1e-6 else 99,((H+6-ZW)/q) if q>1e-6 else (ZW/-q) if q<-1e-6 else 99); return (k*c,Y,ZW+k*q)
    P=[[(rr*math.cos(a),Y,ZW+rr*math.sin(a)) for a in V] for rr in (RW,RW+.01)]+[[edge(a) for a in V]]; m.grid(wl,np.array(P),False,False,skip=(lambda i,j: i==1 and 14<j<26) if burnt else None); m.grid(wl,np.array([[(RW*math.cos(a),Y+d,ZW+RW*math.sin(a)) for a in V] for d in (0,.8)]),False,True)
    for rr,t in ((RW+.15,.28),(RW+.75,.12),(RW*.62,.09),(RW*.3,.08)): ring(m,br if rr>RW else S['lat'],(0,Y-.1,ZW),rr,t,(0,1,0),96)
    for k in range(16):
        if burnt and k in (2,3,5,9,12): continue
        a=TAU*k/16; m.tube(S['lat'],[(RW*.3*math.cos(a),Y,ZW+RW*.3*math.sin(a)),(RW*math.cos(a),Y,ZW+RW*math.sin(a))],.075,6)
    # stair
    for k in range(15): m.box(S['stone'] if not burnt else fl,0,6+k*.52,0,9.6-k*.1,.56,.235*(k+1)); 
    m.box(S['stone'],0,15.3,0,13,4,3.55)
    for e in (-1,1):
        m.tube(tr,[(e*4.9,5.6,1.15),(e*4.35,13.6,4.7)],.12,8); 
        for k in range(14): q=k/13; m.tube(tr,[(e*(4.9-.55*q),5.6+8*q,.1+3.4*q),(e*(4.9-.55*q),5.6+8*q,1.15+3.55*q)],.06,6)
        m.tube(co,[(e*4.95,5.4,0),(e*4.95,5.4,1.5)],.2,12); m.ball(br,e*4.95,5.4,1.7,.28)
    # armillary sphere
    c=(0,3.2,8.3) if not burnt else (6.9,-2.6,1.7); tl=0 if not burnt else .8
    for r,t,ax in ((3.0,.13,(0,.25,1)),(2.95,.11,(1,.2,0)),(2.72,.09,(.35,1,.3)),(2.5,.08,(.2,-.5,1)),(2.25,.08,(1,.6,.5)),(1.95,.06,(-.5,.4,1))): ax=np.array(ax,float); ax=ax+tl*np.array([.9,-.4,.3]); ring(m,br,c,r,t,ax)
    m.tube(br,[(c[0]-1.1,c[1]-.4,c[2]-2.8),(c[0]+1.1,c[1]+.4,c[2]+2.8)],.05,6); m.ball(br,*c,.62,1,24)
    if not burnt: [m.tube(br,[(c[0]+e*.9,c[1],c[2]+2.9),(c[0]+e*.5,c[1],H)],.04,6) for e in (-1,1)]
    # what each house has
    def sheet(x,y,a,b,h):
        G=[]
        for i in range(21):
            row=[]
            for j in range(21):
                u,v=i/10-1,j/10-1; e=max(abs(u),abs(v)); z=h*(1-max(0,e-.72)/.28)**.6 if e<1 else 0; z=z+.06*fb((x+u*3,y+v*3,0),3); g=1+.10*max(0,e-.72)/.28+.04*math.sin(math.atan2(v,u)*11)*max(0,e-.72)/.28; row.append((x+u*a*g,y+v*b*g,max(.01,z)))
            G.append(row)
        m.grid(mat('cloth','#9fb2bf',.9,var=.08,bump=.3,bs=6),np.array(G))
    if w==0:
        for q in ((-9.2,-7,1.5,1,1.5),(-8.6,-2.6,.8,.8,3.0),(-6.4,-6.4,1.25,.75,1.1),(-9.3,4,1.6,1,1.3),(-5.0,-1.0,.9,.9,1.5)): sheet(*q)
        G=np.array([[(3.6*u*math.cos(v)-1,13.6-9*u*abs(math.sin(v))+1.5,3.6+.4*(1-u)) for v in np.linspace(0,TAU,20)] for u in (0,1)])
    if w==1:
        gc=mat('case','#ffdcd2',.05,clear=.82,bump=0)
        for x,y in ((-3.6,-3.5),(-3.6,2)): m.box(co,x,y,0,1.5,1.1,1.05); m.box(br,x,y,1.05,1.56,1.16,.06); m.box(gc,x,y,1.11,1.4,1.0,1.0); m.box(br,x,y,2.1,1.46,1.06,.05); m.box(S['brass'],x,y,1.2,.6,.05,.45,.2); light('SPOT',(x,y-.4,6),900,'#ffd0c0',.1,to=(x,y,1),spot_size=.5,spot_blend=.5)
        for i in range(6): x,y=-2.0,-7.5+i*2.3; m.tube(br,[(x,y,0),(x,y,1)],.045,10); m.lathe(br,x,y,[(.2,0),(.2,.04),(.05,.08)],16); m.ball(br,x,y,1.04,.07); i<5 and m.tube(mat('rope','#8d1626',.7),[(x,y+2.3*q,.93-.28*(1-(2*q-1)**2)) for q in np.linspace(0,1,10)],.035,8)
        for j in range(3): y=-3.2+j*5.4; m.grid(mat('ban','#a8303a',.9,bump=.2),np.array([[(-6.0+.05*math.sin(v*5+j),y-.9+1.8*u,11.6-5.4*v) for u in (0,.5,1)] for v in np.linspace(0,1,12)])); m.grid(br,np.array([[(-5.96+.05*math.sin(v*5+j),y-.35+.7*u,10.9-1.1*v) for u in (0,1)] for v in np.linspace(.0,1,4)]))
    if w==2:
        for i in range(34):
            x,y,z=R.uniform(.9,6),R.uniform(-9,13),R.uniform(7.2,12.2); k=R.uniform(.28,.5); m.tube(br,[(x,y,z),(x,y,H+.2)],.015,4); m.lathe(S['lan'],x,y,[(k*.45,z-k*.95),(k*.9,z-k*.6),(k*1.1,z),(k*.9,z+k*.6),(k*.45,z+k*.95)],14); m.lathe(br,x,y,[(.01,z+k*.95),(k*.5,z+k*.95),(k*.5,z+k*1.08),(.01,z+k*1.08)],12); m.tube(mat('tas','#d8a038',.8),[(x,y,z-k),(x,y,z-k*2.1)],[.03,.06],6)
        m.box(be,4.2,0,.82,1.7,8.6,.12); [m.box(be,4.2+a,b,0,.14,.14,.85) for a in (-.7,.7) for b in (-4,0,4)]
        for i in range(22): x,y=4.2+R.uniform(-.55,.55),-4+i*.38; k=R.uniform(.11,.2); m.lathe(mat('dish','#e8dccb',.25,bump=0,var=.05),x,y,[(.02,.95),(k*.6,.95),(k,1.05),(k*.92,1.05)],14); m.ball(mat('food%d'%(i%3),['#c8541e','#7f9a2e','#e0b04a'][i%3],.5),x,y,1.05,k*.62,.6,8)
        for i in range(7): y=-3.8+i*1.25; m.tube(mat('wax','#f6e6c8',.5,bump=0),[(4.2,y,.94),(4.2,y,1.32)],.035,8); m.ball(S['flame'],4.2,y,1.39,.032,1.9,8)
        for y in (-3,0,3): light('POINT',(4.2,y,1.9),90,'#ff9a48',.3)
        for (x,y,z) in ((3,-5,9.5),(4,2,9.8),(2.6,8,9.6)): light('POINT',(x,y,z),520,'#ff7038',1.2)
    if burnt:
        for (a,b,r) in (((3.0,-2.4,.3),(9.6,2.6,7.4),.4),((7.2,-5,.3),(2.2,1.6,.5),.34),((5.4,4.2,.2),(11.2,6.5,5.2),.32),((4.3,-5.6,.2),(6.0,-2.2,.5),.2)): m.tube(be,[a,b],r,8)
        for i in range(120): x,y=R.uniform(2,11),R.uniform(-9,12); k=R.uniform(.08,.5); m.box(S['stone'] if i%3 else be,x,y,-.03,k*1.5,k,k*.8,R.uniform(0,3),R.uniform(-.5,.5))
        for (x,y,sx,h) in ((9.6,-1,3.0,1.3),(6,6,3.5,1.0),(3.2,1.4,2,.45),(10,8,3,1.6)): G=np.array([[(x+sx*math.cos(v)*u,y+sx*math.sin(v)*u,h*(1-u**1.7)+.1*fb((x+u*3*math.cos(v),y+u*3*math.sin(v),1),3)-.05) for v in np.linspace(0,TAU,40,endpoint=False)] for u in np.linspace(0,1,14)]); m.grid(S['snow'],G,True,True)
        for i in range(22): m.ball(S['ember'],R.uniform(3,10),R.uniform(-6,8),.06,.07,.6,6)
        for (x,y) in ((8.6,3.5),(6.2,-5.4),(9.6,-4.5)): light('POINT',(x,y,.7),420,'#ff5a1c',.4)
    L=walker(m,S,.02,-8.6,.03 if w==2 else 0,-math.pi/2+.22,1.3,w,.24)
    light('POINT',L,22,GLOW[w],.1); m.flush('hall')
    sun=[('#9fd0f5',26,(.0,-.90,-.44)),('#ffc0b0',9,(.0,-.9,-.44)),('#ffb27a',5,(.0,-.9,-.44)),('#e6cfd2',2.6,(.42,.10,-.80))][w]; light('SUN',(0,0,0),sun[1],sun[0],.012,to=sun[2])
    if w==1:
        for y in (-6,2,9): light('SPOT',(-3,y,12),1900,'#ffc4b6',.4,to=(-4.6,y+.5,0),spot_size=1.1,spot_blend=.8)
        light('AREA',(-2,-2,11.5),360,'#ffb0a4',8,to=(-2,0,0))
    if w==2: light('AREA',(2,0,11),120,'#ff6038',9,to=(2,0,0))
    if w==2: light('POINT',(1.7,-10.2,2.0),75,'#ffb070',.3); light('POINT',(1.2,-6.4,2.2),60,'#ff8a50',.3)
    if w==0:
        light('AREA',(-6,-15,9),420,'#7fb4dc',8,to=(-7,4,2))
        for y in (-5.5,-.1,5.3): light('SPOT',(-3.0,y+.6,12.6),9000,'#a9d6f7',.12,to=(-8.6,y,0),spot_size=.30,spot_blend=.25)
    if w==3: light('AREA',(5,-15,10),150,'#a8909c',8,to=(7,4,2))
    ambient(['#4f7c9c','#b56a62','#8c2a24','#57486a'][w],[.25,.3,.25,.45][w])
    v=bpy.data.materials.new('vol'); v.use_nodes=True; n=v.node_tree.nodes; o=next(x for x in n if x.type=='OUTPUT_MATERIAL'); n.remove(next(x for x in n if x.type=='BSDF_PRINCIPLED')); vs=n.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value=[.014,.007,.006,.014][w]; vs.inputs['Anisotropy'].default_value=.35; v.node_tree.links.new(vs.outputs[0],o.inputs[1]); MATS['vol']=v; v['clear']=1
    mm=M(); mm.box(v,0,0,-.2,23.4,33.8,20); mm.flush('vol'); camera((0,-15.2,2.3),(0,10,7.05),19); return s
if __name__=='__main__':
    w=int(sys.argv[1]); s=hall(w); W,H,n=size(); r=s.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x=w/4,(w+1)/4; r.border_min_y,r.border_max_y=0,1; s.cycles.volume_bounces=1; save(s,'out/s3_%d'%w,W,H,n)
