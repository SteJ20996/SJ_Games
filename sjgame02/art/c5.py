from atm import *
z=load('out/s5'); col,dist,M,th,asp,_=z; q=np.load('out/s5_l.npz')
sd=cdir(M,th,asp,.60,.70); hd=cdir(M,th,asp,.515,.315); tl=cdir(M,th,asp,.215,-.16)-hd
K=skyp(zen=(.006,.026,.085),hor=(.30,.26,.20),stars=1.0,milky=.14,mn=(.72,.05,.5),gcol=(1.0,.46,.14),gdir=sd,gpow=16,gamt=.75,head=hd,tail=tl,clen=.66,cb=1.35)
img=fog(z,(-99,20,0,.00048,-30,55,80,0),K,sd,(.36,.22,.14),(.030,.050,.085),[],far=2300,N=40)
img=snow(img,dist,M,th,asp,900,(.7,-.2,-.6),near=2,far=45,bright=.3,col=(.8,.8,.85))
mx=img.max(2)[...,None]; img=img+(mx-img)*np.clip((mx-.35)/2.5,0,.15)
def pr(o):
    H,W=o.shape[:2]; s=W/1920; o=surface(o,1,31,.5,0); out=np.empty_like(o); y,x=np.mgrid[0:H,0:W]; mk=[]
    for c,(dx,dy,sd_) in enumerate(((9,-7,1),(-8,6,2),(2,13,3))):
        e=np.minimum(np.minimum(x-dx*s,W-1-x+dx*s),np.minimum(y-dy*s,H-1-y+dy*s))-30*s+(nf(H,W,110*s,110*s,sd_,3)-.5)*12*s; mk.append(np.clip(e/(3*s)+.5,0,1))
        k=.00045*np.array([1,-1,0])[c]; X=np.clip((x-W/2)*(1+k)+W/2,0,W-1).astype(int); out[...,c]=o[y,X,c]
    m=np.stack(mk,2); P=hx('#f1ece0'); c=P*(1-m)+m*hx('#8c8478'); a=m.min(2)[...,None]; return np.where(a>.999,out,out*a+(1-a)*(.45*P+.55*c))
finish(img,sys.argv[1] if len(sys.argv)>1 else 'out/s5.png',exp=1.45,sat=1.12,proc=pr)
