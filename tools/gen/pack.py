# key the painted frames, fit each into the place of the game's own frame, pack sheets
import numpy as np, os, sys, face
from PIL import Image, ImageFilter
S='/home/user/gen/ch/src/'
OUT='/home/user/out-you-go/public/art/'
CH={'kid':(128,176,62),'toddler':(104,128,62),'dog':(176,132,30)}
SC=1
def key(im,t0=40,t1=100):
    a=np.asarray(im.convert('RGB')).astype(np.float32); R,G,B=a[...,0],a[...,1],a[...,2]
    k=np.minimum(R,B)-G; al=1-np.clip((k-t0)/(t1-t0),0,1)
    sp=np.clip(k-10,0,None)*(al<0.98)
    R=np.where(al<0.98,np.maximum(G,R-sp),R); B=np.where(al<0.98,np.maximum(G,B-sp),B)
    img=Image.fromarray(np.dstack([R,G,B,al*255]).clip(0,255).astype(np.uint8),'RGBA')
    img.putalpha(img.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2)))
    return img
def bbox(img,th):
    return img.getchannel('A').point(lambda v:255 if v>th else 0).getbbox()
OVERRIDE={}
FORCE={('kid',38):44,('kid',40):41,('kid',46):45,('kid',48):42,('kid',60):54,('kid',61):55,('toddler',28):29,('toddler',47):41,('toddler',33):0,('dog',8):0,('dog',17):1,('kid',6):12,('kid',26):19,('kid',20):19,('kid',27):21,('kid',31):28,('kid',29):28,('kid',30):28,('kid',22):16,('kid',23):17,('kid',37):36}
GROUND={'kid':(64,164,30,6),'toddler':(52,118,27,5.5),'dog':(82,116,54,8)}
NORM={'kid':1.17,'toddler':1.18,'dog':1.11}
PAD={'kid':(132,176),'toddler':(104,130),'dog':(176,132)}
def fit(k,f,src,p):
    """painted frame placed in the game frame: returns (rgba cell, iou with the game's own silhouette)"""
    w,h,n=CH[k]; cols=src.width//w
    x0,y0=(f%cols)*w,(f//cols)*h
    fr=src.crop((x0,y0,x0+w,y0+h)); sb=bbox(fr,150)
    sp=p.replace('ch/out/','ch/soft/')
    if k=='dog': raw=Image.open(p).convert('RGB')
    elif os.path.exists(sp): raw=Image.open(sp)
    else:
        os.makedirs('ch/soft',exist_ok=True); raw=face.soften(Image.open(p).convert('RGB'),k=='kid',headfrac=0.2 if k=='kid' else 0.3,newface=(k=='kid')); raw.save(sp)
    im=key(raw); pw,ph=PAD[k]
    sc=ph*SC/im.height/NORM[k]
    im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS)
    pb=bbox(im,128); im=im.crop(pb)
    if k=='dog' and f in (8,17):
        # no painted sitting pose: tip the standing dog back onto his haunches, hind feet tucked out of sight
        r=im.rotate(27,expand=True,resample=Image.BICUBIC); r=r.crop(bbox(r,128))
        a=np.asarray(r.getchannel('A'))>128; right=a[:,int(r.width*0.62):]
        low=np.where(right.any(axis=1))[0].max()
        im=r.crop((0,0,r.width,low+1)); im=im.crop(bbox(im,128))
    if (k,f)==('toddler',33):
        # no painted sitting pose for the little one: fold the standing figure at the hips
        hy=int(im.height*0.6); up=im.crop((0,0,im.width,hy+4)); lg=im.crop((0,hy,im.width,im.height))
        lg=lg.rotate(78,expand=True,resample=Image.BICUBIC)
        out=Image.new('RGBA',(im.width+lg.width,hy+lg.height),(0,0,0,0))
        out.paste(lg,(im.width//2-6,hy-lg.height//2+4),lg); out.alpha_composite(up)
        im=out.crop(bbox(out,128))
    cx=(sb[0]+sb[2])/2*SC; by=sb[3]*SC
    px,py=round(cx-im.width/2),round(by-im.height)
    if k!='dog':
        # hold the head where the game's own drawing has it, so the figure does not jitter from frame to frame
        hp,hs=headpos(im,k),headpos(fr,k)
        if hp and hs:
            px=round(hs[0]-hp[0])
            g=f if f<36 else (f-36 if f<38 else (f-38+4 if f<50 else f-50+16))
            if 16<=g<=30: py=round(hs[1]-hp[1])
            else: py=round(0.5*(hs[1]-hp[1])+0.5*py)
    tmp=Image.new('RGBA',(w*SC,h*SC),(0,0,0,0)); tmp.paste(im,(px,py))
    A=np.asarray(tmp.getchannel('A'))>128; B=np.asarray(fr.resize((w*SC,h*SC)).getchannel('A'))>150
    iou=(A&B).sum()/max(1,(A|B).sum())
    return tmp,fr,iou,im.height/((sb[3]-sb[1])*SC)
def headpos(img,k):
    a=np.asarray(img.convert('RGBA')).astype(np.float32); R,G,B,A=a[...,0],a[...,1],a[...,2],a[...,3]
    m=(A>128)&(R>120)&(R-B>85)&(G>70)&(G<R*0.82)
    ys=np.where((A>128).any(axis=1))[0]
    hy,hx=np.where(m)
    if len(hy)<25 or len(ys)==0: return None
    top=np.percentile(hy,3); sel=hy<top+(ys.max()-ys.min())*(0.2 if k=='kid' else 0.3)
    return (float(np.mean(hx[sel])),float(top))
def pack(k):
    w,h,n=CH[k]; src=Image.open(S+'sheet-%s.png'%k).convert('RGBA'); cols=src.width//w
    sheet=Image.new('RGBA',(src.width*SC,src.height*SC),(0,0,0,0)); rep=[]
    gx,gy,grx,gry=GROUND[k]
    for f in range(n):
        x0,y0=(f%cols)*w,(f//cols)*h
        tmp,fr,iou,hr=fit(k,f,src,'ch/out/%s_%02d.png'%(k,f)); use=f
        cands=[]
        if k!='dog':
            for a in (4,16,38,50):
                if a<=f<a+12: cands.append(a+(f-a+6)%12)
            # the carrying frames share their legs with the plain ones, and the other way round
            cands+=[c for c in OVERRIDE.get((k,f),[])]
        for g in cands:
            t2,_,i2,h2=fit(k,f,src,'ch/out/%s_%02d.png'%(k,g))
            if i2>iou+0.06: tmp,iou,hr,use=t2,i2,h2,g
        if (k,f) in FORCE:
            g=FORCE[(k,f)]; tmp,_,iou,hr=fit(k,f,src,'ch/out/%s_%02d.png'%(k,g)); use=g
        rep.append((f,round(iou,2),use))
        cell=Image.new('RGBA',(w*SC,h*SC),(0,0,0,0))
        a=np.asarray(fr)[gy+2:gy+7,:,3]
        if k!='dog' and ((a>20)&(a<140)).sum()>30:
            yy,xx=np.mgrid[0:h,0:w]; d=((xx-gx)/grx)**2+((yy-gy-1)/gry)**2
            sh=np.zeros((h,w,4),np.uint8); sh[...,:3]=(34,30,54); sh[...,3]=(np.clip(1-d,0,1)**0.8*120).astype(np.uint8)
            cell.alpha_composite(Image.fromarray(sh,'RGBA').resize((w*SC,h*SC)))
        if k=='dog':
            # a touch softer: gentler edges and highlights, same painting
            from PIL import ImageEnhance
            al0=tmp.getchannel('A'); rgb=tmp.convert('RGB')
            rgb=Image.blend(rgb,rgb.filter(ImageFilter.GaussianBlur(1.1)),0.8); rgb=ImageEnhance.Contrast(rgb).enhance(0.86); rgb=ImageEnhance.Brightness(rgb).enhance(1.06)
            tmp=rgb.convert('RGBA'); tmp.putalpha(al0.filter(ImageFilter.GaussianBlur(0.4)))
        al=tmp.getchannel('A').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.5)).point(lambda v:int(v*0.6))
        edge=Image.new('RGBA',tmp.size,(38,24,40,0)); edge.putalpha(al); cell.alpha_composite(edge)
        cell.alpha_composite(tmp)
        sheet.paste(cell,(x0*SC,y0*SC))
    sheet.save(OUT+'%s.webp'%k,quality=90,method=6); sheet.save('ch/sheet_%s.png'%k)
    bg=Image.new('RGB',sheet.size,(110,150,100)); bg.paste(sheet,(0,0),sheet); bg.save('ch/view_%s.png'%k)
    print(k,' '.join('%d:%.2f%s'%(f,i,'' if u==f else '<-%d'%u) for f,i,u in rep))
if __name__=='__main__':
    for k in sys.argv[1:] or CH: pack(k)
