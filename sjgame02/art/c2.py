from atm import *
from PIL import ImageDraw
z=load('out/s2'); col,dist,M,th,asp,_=z; l=np.load('out/s2_l.npy'); px,py,_=project(M,th,asp,np.array([[0,.2,19.4]]),1.,1.); pole=cdir(M,th,asp,float(px[0]),float(py[0]))
K=skyp(zen=(.0025,.004,.007),hor=(.030,.040,.050),stars=0,milky=.1,mn=(.72,.05,.5),pole=pole,trails=1.2,arc=.6,gcol=(.06,.08,.1),gdir=pole,gpow=10,gamt=.4)
img=fog(z,(-99,14,0,.0007,-10,40,46,0),K,(.5,.4,.5),(.10,.13,.17),(.006,.009,.013),[],far=1200,N=36)
img=snow(img,np.where(dist<70,np.minimum(dist,37.5),dist),M,th,asp,1500,(.8,0,-1.4),near=14,far=37.5,size=.016,bright=.20)
p=sys.argv[1] if len(sys.argv)>1 else 'out/s2.png'; finish(img,p,exp=2.1,proc=lambda o: surface(tone(o,0,.14,1.15,1.0),0,21,.6,0))
# the only controls: four plates to choose from, and arrows where a way is open
im=Image.open(p).convert('RGBA'); W,H=im.size; k=2; u=W*k/1920; ov=Image.new('RGBA',(W*k,H*k)); d=ImageDraw.Draw(ov); cx,cy=W*k/2,H*k-66*u; T3=lambda w,i: tuple(int(v*255) for v in hx(TONE[w][i][1]))
for i in range(4):
    on=i==0; x=cx+(i-1.5)*98*u; a,b=(40,50) if on else (30,38); a*=u;b*=u; al=255 if on else 215
    d.rectangle((x-a-5*u,cy-b-5*u,x+a+5*u,cy+b+5*u),fill=(240,237,224,al)); d.rectangle((x-a,cy-b,x+a,cy+b),fill=(*T3(i,2),al)); d.rectangle((x-a,cy+b*.45,x+a,cy+b),fill=(*T3(i,1),al))
    for q in range(3): r=(.22+.17*q)*a; d.arc((x+a*.25-r,cy-b*.42-r,x+a*.25+r,cy-b*.42+r),20+70*q,150+80*q,fill=(*T3(i,4),al),width=int(2.4*u))
    s=a*.52; f=(*T3(i,5 if on else 4),al); d.polygon([(x-s*1.2,cy+b*.12),(x,cy-b*.30),(x+s*1.2,cy+b*.12)],fill=f); d.rectangle((x-s*.85,cy+b*.12,x+s*.85,cy+b*.66),fill=f); d.rectangle((x-s*.2,cy+b*.32,x+s*.2,cy+b*.66),fill=(*T3(i,1),al))
h,w=img.shape[:2]; px,py,_=project(M,th,asp,np.array([l[0]]),w,h); px,py=px[0]*k,py[0]*k
for dx,dy,a in ((120,20,0),(-112,-132,1)):
    x,y=px+dx*u,py+dy*u; s=17*u; P=[(-.5,-1),(.5,0),(-.5,1)] if a==0 else [(-1,.5),(0,-.5),(1,.5)]; d.ellipse((x-s*1.8,y-s*1.8,x+s*1.8,y+s*1.8),fill=(246,245,234,235)); d.line([(x+s*q[0]*.8,y+s*q[1]*.8) for q in P],fill=(*T3(0,1),255),width=int(6*u),joint='curve')
im.alpha_composite(ov.resize((W,H),Image.LANCZOS)); im.convert('RGB').save(p)
