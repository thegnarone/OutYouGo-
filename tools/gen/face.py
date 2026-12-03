# take the glasses off and soften the faces a little, working on the raw painted frames
import numpy as np
from PIL import Image, ImageFilter
def blur(a,s):
    # separable gaussian in numpy
    r=int(s*3); x=np.arange(-r,r+1); k=np.exp(-x*x/(2*s*s)); k/=k.sum()
    a=a.astype(np.float32); p=np.pad(a,((0,0),(r,r)),mode='edge')
    a=sum(k[i]*p[:,i:i+a.shape[1]] for i in range(2*r+1))
    p=np.pad(a,((r,r),(0,0)),mode='edge')
    return sum(k[i]*p[i:i+a.shape[0],:] for i in range(2*r+1))
def grow(m,n): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n)))>127
def shrink(m,n): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(n)))>127
def soften(im,glasses=True,amount=0.9,sig=7,headfrac=0.2,newface=False):
    full=np.asarray(im.convert('RGB')).copy()
    a=full.astype(np.float32); R,G,B=a[...,0],a[...,1],a[...,2]
    H,W=R.shape
    fig=(np.minimum(R,B)-G)<60
    ys=np.where(fig.any(axis=1))[0]
    if len(ys)==0: return im
    figH=ys.max()-ys.min()
    hair=shrink((R>120)&(R-B>85)&(G>70)&(G<R*0.82)&fig,5)
    hy,hx=np.where(hair)
    if len(hy)<300: return im
    top=np.percentile(hy,1); sel=hy<top+figH*headfrac; hy,hx=hy[sel],hx[sel]
    x0,x1,y0,y1=np.percentile(hx,2),np.percentile(hx,98),np.percentile(hy,2),np.percentile(hy,98)
    hh=y1-y0; hw=x1-x0
    bx0,bx1=int(max(0,x0-hw*0.15)),int(min(W,x1+hw*0.45)); by0,by1=int(max(0,y0)),int(min(H,y1+hh*0.75))
    m=40
    cx0,cx1,cy0,cy1=max(0,bx0-m),min(W,bx1+m),max(0,by0-m),min(H,by1+m)
    a=a[cy0:cy1,cx0:cx1]; fig=fig[cy0:cy1,cx0:cx1]; R,G,B=a[...,0],a[...,1],a[...,2]
    box=np.zeros(R.shape,bool); box[by0-cy0:by1-cy0,bx0-cx0:bx1-cx0]=True
    lum=R*0.3+G*0.59+B*0.11; sat=a.max(axis=2)-a.min(axis=2)
    out=a.copy()
    if glasses:
        g=box&fig&(lum<170)&(sat<60)
        g=grow(g,13)&box
        keep=(~g)&fig
        wsum=blur(keep.astype(np.float32),11)
        skin0=box&fig&(R>150)&(R-B>25)&(R-B<120)&(G>R*0.6)
        hair0=(R>120)&(R-B>85)&(G>70)&(G<R*0.82)&fig
        inside=shrink(grow(skin0|hair0,25),25)
        ok=g&inside&(wsum>0.01)
        front=np.zeros(R.shape,bool); front[:,(bx0+bx1)//2-cx0+int((bx1-bx0)*0.15):]=True
        gone=g&~inside&front
        g2=g&~inside&~front; ok=ok|(g2&(lum<170)&(sat<60)&(wsum>0.05))
        for c in range(3):
            fill=blur(out[...,c]*keep,11)/(wsum+1e-4)
            out[...,c]=np.where(ok,fill,np.where(gone,(255,0,255)[c],out[...,c]))
    R,G,B=out[...,0],out[...,1],out[...,2]
    fig=(np.minimum(R,B)-G)<60
    skin=box&fig&(R>150)&(R-B>25)&(R-B<120)&(G>R*0.6)
    face=shrink(grow(skin,21),17)&box&fig
    w=blur(face.astype(np.float32),4)*amount
    fs=blur(face.astype(np.float32),sig)+1e-4
    for c in range(3):
        sm=blur(out[...,c]*face,sig)/fs
        out[...,c]=out[...,c]*(1-w)+sm*w
    full[cy0:cy1,cx0:cx1]=out.clip(0,255).astype(np.uint8)
    res=Image.fromarray(full)
    if newface:
        # a quiet, simple face in place of the blurred one: an eye, a brow and a small mouth
        from PIL import ImageDraw
        figF=(np.minimum(full[...,0].astype(int),full[...,2].astype(int))-full[...,1].astype(int))<60
        def front(yy):
            row=np.where(figF[int(yy),bx0:bx1])[0]
            return bx0+row.max() if len(row)>hw*0.3 else None
        hs=min(hw,hh*1.1)
        ey=y0+hh*0.66; my=y0+hh*0.93
        fe,fm=front(ey) or int(x1+hs*0.08),front(my) or int(x1+hs*0.05)
        if True:
            ov=Image.new('RGBA',res.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
            ex=fe-hs*0.17; r=hs*0.036
            d.ellipse((ex-r,ey-r*1.25,ex+r,ey+r*1.25),fill=(62,40,34,215))
            d.line((ex-r*2.6,ey-r*3.0,ex+r*1.6,ey-r*3.3),fill=(150,96,52,150),width=max(2,int(hs*0.022)))
            mx=fm-hs*0.13
            d.line((mx-hs*0.07,my+hs*0.004,mx+hs*0.02,my-hs*0.012),fill=(150,78,70,170),width=max(2,int(hs*0.02)))
            ov=ov.filter(ImageFilter.GaussianBlur(1.6))
            a2=np.asarray(ov).copy(); a2[...,3]=np.where(figF,a2[...,3],0)
            res=Image.alpha_composite(res.convert('RGBA'),Image.fromarray(a2,'RGBA')).convert('RGB')
    return res
if __name__=='__main__':
    import sys
    rows=[]
    for p,gl in [('ch/out/kid_00.png',True),('ch/out/kid_18.png',True),('ch/out/kid_28.png',True),('ch/out/kid_21.png',True),('ch/out/toddler_00.png',False),('ch/out/toddler_20.png',False)]:
        im=Image.open(p).convert('RGB'); o=soften(im,gl,newface=gl)
        rows.append((im.crop((250,0,750,420)),o.crop((250,0,750,420))))
    bg=Image.new('RGB',(500*len(rows),840))
    for i,(x,y) in enumerate(rows): bg.paste(x,(i*500,0)); bg.paste(y,(i*500,420))
    bg.resize((bg.width*2//3,bg.height*2//3)).save('ch/face_test.jpg')
