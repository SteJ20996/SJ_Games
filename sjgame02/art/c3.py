from atm import *
I=[]
for w in range(4):
    z=load('out/s3_%d'%w); col,dist,M,th,asp,_=z; H,W=col.shape[:2]; pole=cdir(M,th,asp,.5,.36)
    if w==3:
        K=skyp(zen=(.006,.006,.008),hor=(.05,.045,.04),stars=0,milky=.1,mn=(.72,.05,.5),pole=pole,trails=1.3,arc=.5); im=fog(z,(-99,1,0,.0004,0,40,50,0),K,(0,1,.3),(.05,.04,.05),(.01,.009,.008),[],far=500,N=8); im=snow(im,dist,M,th,asp,900,(-1.,0,-1.3),near=1.6,far=24,size=.011,bright=.30)
    else:
        K=skyp(zen=[(.10,.14,.18),(.55,.45,.40),(.03,.012,.012)][w],hor=[(.16,.22,.28),(.7,.5,.42),(.06,.02,.02)][w],stars=0,milky=0,pole=pole,trails=[2.2,0,1.6][w],arc=.5); im=fog(z,(-99,1,0,.00002,0,40,50,0),K,(0,1,.3),(0,0,0),(0,0,0),[],far=100,N=4)
        if w==0: im=snow(im,dist,M,th,asp,500,(.3,-.3,-.7),near=2,far=26,size=.009,bright=.35)
    I.append(im[:,W*w//4:W*(w+1)//4]*[2.1,1.0,1.0,1.7][w])
img=np.concatenate(I,1); W=img.shape[1]
def pr(o):
    out=[]
    for w in range(4):
        q=o[:,W*w//4:W*(w+1)//4]; H=q.shape[0]; big=np.zeros((H,W,3)); big[:,:q.shape[1]]=q
        t=tone(q,w,[.12,.30,.22,.14][w],[1.5,1.08,1.2,1.38][w],[1.35,1.08,.92,1.5][w]); pad=np.concatenate([t,np.zeros((H,W-t.shape[1],3))],1)
        n=t.shape[1]; s=surface(np.concatenate([t,t[:,::-1],t,t[:,::-1]],1)[:,:W],w,w*10+5,1,0)[:,:n]; y,x=np.mgrid[0:H,0:n]; k=W/1920; e=np.minimum(np.minimum(x,n-1-x)-5*k,np.minimum(y,H-1-y)-26*k)+(nf(H,n,60*k,60*k,w+3,3)-.5)*[14,6,6,20][w]*k; m=np.clip(e/(2.5*k)+.5,0,1)[...,None]; pool=np.exp(-np.clip(e,0,None)/(9*k))[...,None]; out.append((s*(1-pool*.35))*m+hx('#ece8db')*(1-m))
    return np.concatenate(out,1)
finish(img,sys.argv[1] if len(sys.argv)>1 else 'out/s3.png',exp=1.5,vig=.18,proc=pr)
