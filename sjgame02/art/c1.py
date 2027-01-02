from atm import *
z=load('out/s1'); col,dist,M,th,asp,_=z; l=np.load('out/s1_l.npy')
px,py,_=project(M,th,asp,np.array([[24+16.9,105.3,77.5]]),1.,1.); px,py=float(px[0]),float(py[0]); pole=cdir(M,th,asp,px,py)
K=skyp(zen=(.0025,.004,.007),hor=(.030,.040,.050),stars=0,milky=.10,mn=(.72,.05,.5),pole=pole,trails=1.0,arc=.62,gcol=(.06,.08,.1),gdir=pole,gpow=10,gamt=.5)
img=fog(z,(-99,15,0,.0010,-10,46,58,0),K,(.5,.4,.5),(.10,.13,.17),(.006,.009,.013),[(*l[-1],.10,.11,.12,.25)],far=1700,N=40)
img=snow(img,dist,M,th,asp,1100,(.9,0,-1.0),near=1.6,far=45,lamps=[(*l[-1],.2,.22,.24)],bright=.16)
def notes(d,u):
    W,H=1920*u,1080*u; w=int(2.2*u)
    for x,y in ((.5,.046),(.5,.954),(.036,.5),(.964,.5)): d.line((W*x-14*u,H*y,W*x+14*u,H*y),fill=255,width=w); d.line((W*x,H*y-14*u,W*x,H*y+14*u),fill=255,width=w)
    write(d,86*u,66*u,'No. 1   2026 . 12 . 31',44*u); write(d,86*u,112*u,'exp. 4 h',36*u); x,y=W*px,H*py; d.arc((x-44*u,y-40*u,x+46*u,y+42*u),20,350,fill=255,width=int(3*u)); d.line((x+44*u,y-22*u,x+150*u,y-74*u),fill=255,width=w); write(d,x+156*u,y-104*u,'N',50*u)
pr=lambda o: ink(surface(tone(o,0,.14,1.12,1.06),0,1),notes,al=.85)
finish(img,sys.argv[1] if len(sys.argv)>1 else 'out/s1.png',exp=1.9,proc=pr,bloom=.09)
