from atm import *
z=load('out/s4'); col,dist,M,th,asp,_=z; l=np.load('out/s4_l.npy'); pole=cdir(M,th,asp,.40,.30)
K=skyp(zen=(.012,.011,.010),hor=(.06,.052,.045),stars=0,milky=.1,mn=(.72,.05,.5),pole=pole,trails=1.5,arc=.5,gcol=(.14,.12,.10),gdir=pole,gpow=7,gamt=.5)
img=fog(z,(-99,12,0,.0008,-6,34,50,0),K,(-.4,.6,.6),(.09,.08,.07),(.008,.007,.006),[],far=1700,N=40)
img=snow(img,dist,M,th,asp,1300,(6,-1.0,-1.7),near=1.8,far=30,size=.010,shut=.035,bright=.22,col=(.8,.75,.7))
pr=lambda o: surface(tone(o,3,.16,1.22,1.28),3,7)
finish(img,sys.argv[1] if len(sys.argv)>1 else 'out/s4.png',exp=1.45,proc=pr)
