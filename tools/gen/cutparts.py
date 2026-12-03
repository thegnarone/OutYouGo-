# key the painted body parts, trim them and save them for the game's puppets
# usage: python3 cutparts.py kid,toddler
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
from pack import key, bbox
OUT='/home/user/out-you-go/public/art/parts/'
SHOW=sys.argv[2] if len(sys.argv)>2 else None
PARTS=['head','torso','upper','fore','thigh','shin','shoe']
LONG={'head':240,'torso':260,'body':320,'headopen':240}
FEATHER={'thigh':(0,0.16),'shin':(0.14,0),'upper':(0,0.14),'fore':(0.1,0)}
DENIM={'kid':(66,104,158),'toddler':(70,112,168)}
DOGF={'body':(0,0.1),'fupper':(0.12,0.14),'flower':(0.1,0),'hthigh':(0.1,0.14),'hshank':(0.1,0.12),'hfoot':(0.1,0)}
DOGP=['body','head','headopen','tail','fupper','flower','hthigh','hshank','hfoot']
def seat(name):
    # the colour of the trouser seat on the body painting, so the legs match it
    t=key(Image.open('parts/%s_torso.png'%name)); t=t.crop(bbox(t,40)); a=np.asarray(t).astype(np.float32)
    a=a[int(a.shape[0]*0.84):]; m=(a[...,3]>200)&(a[...,2]>a[...,0]); return a[m][:,:3].mean(0)
def fillholes(im):
    # an armhole painted as a see-through hole: close it with the cloth beside it, slightly shaded
    A=im.getchannel('A').point(lambda v:255 if v>90 else 0); pad=Image.new('L',(im.width+2,im.height+2),0); pad.paste(A,(1,1))
    ImageDraw.floodfill(pad,(0,0),128); hole=np.asarray(pad)[1:-1,1:-1]==0
    if hole.sum()<200: return im
    a=np.asarray(im).astype(np.float32).copy(); solid=np.asarray(A)>0
    for y in np.where(hole.any(1))[0]:
        xs=np.where(hole[y])[0]; x0,x1=xs[0],xs[-1]; n=x1-x0+1
        src=[x for x in range(x1+3,a.shape[1]) if solid[y,x] and not hole[y,x]][:n]
        if len(src)<4: src=[x for x in range(x0-3,-1,-1) if solid[y,x]][:n]
        if len(src)<4: continue
        idx=[src[min(i,len(src)-1)] if (i//len(src))%2==0 else src[len(src)-1-(i%len(src))] for i in range(n)][::-1]
        a[y,x0:x1+1,:3]=a[y,idx,:3]*0.9; a[y,x0:x1+1,3]=255
    out=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    m=Image.fromarray((hole*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4))
    bl=out.filter(ImageFilter.GaussianBlur(3)); al=out.getchannel('A'); out=Image.composite(bl,out,m); out.putalpha(al); return out
def waist(name):
    t=key(Image.open('parts/%s_torso.png'%name)); t=fillholes(t); t=t.crop(bbox(t,40)); a=np.asarray(t).astype(np.float32)
    op=a[...,3]>128; den=op&(a[...,2]>a[...,0]*1.08)&(a[...,2]>a[...,1]); frac=den.sum(1)/np.maximum(op.sum(1),1); h=a.shape[0]
    rows=[y for y in range(h//2,h-12) if frac[y:y+12].min()>0.6]; return (rows[0] if rows else int(h*0.75))/h
FITS={}
def cut(name,part,outfit=''):
    tag=name+('_'+outfit if outfit else '')
    src='parts/%s_%s.png'%(tag,part)
    if not os.path.exists(src): return False
    im=key(Image.open(src))
    if part=='torso': im=fillholes(im)
    bb=bbox(im,40)
    if outfit and part in('head','headopen'):
        # how the outfit head sits compared with the plain one, so hats and helmets need no hand fitting
        b0=key(Image.open('parts/%s_%s.png'%(name,part))); sc=b0.width/im.width; B=bbox(b0,40); N=[v*sc for v in bb]
        bw,bh=B[2]-B[0],B[3]-B[1]
        FITS['%s_%s'%(tag,part)]={'sx':round((N[2]-N[0])/bw,4),'sy':round((N[3]-N[1])/bh,4),'ox':round((N[0]-B[0])/bw,4),'oy':round((N[1]-B[1])/bh,4)}
    im=im.crop(bb)
    if part=='torso':
        a=np.asarray(im).astype(np.float32).copy(); op=a[...,3]>128; den=op&(a[...,2]>a[...,0]*1.08)&(a[...,2]>a[...,1])
        frac=den.sum(1)/np.maximum(op.sum(1),1); h=a.shape[0]
        y0=int(waist(name)*h)
        if name=='kid' and not outfit:
            # the pullover body takes the colour of its sleeves
            u=key(Image.open('parts/kid_upper.png')); ua=np.asarray(u).astype(np.float32); tgt=ua[ua[...,3]>200][:,:3].mean(0)
            m=op&~den; m[y0:]=False; mean=a[m][:,:3].mean(0); a[m,:3]+= (tgt-mean)*0.8
        # keep the waistband and the top of the seat; the thighs make the hips
        y1=min(h,int(y0/0.8)); a=a[:y1]; n=int((y1-y0)*0.5); a[y1-n:,:,3]*=np.linspace(1,0,n)[:,None]
        im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA'); print(name,'waist at',round(y0/y1,3))
    if part=='shoe' and name=='kid': im=im.crop((0,int(im.height*0.26),im.width,im.height)); im=im.crop(bbox(im,40))
    if part=='head' and name!='dog':
        # keep the face soft: blur the skin of the face, leave the hair crisp
        a=np.asarray(im).astype(np.float32); R,G,B=a[...,0],a[...,1],a[...,2]
        m=((B>0.56*R)&(R>120)).astype(np.float32); m[:, :int(im.width*0.42)]=0
        m=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(im.width*0.02))
        r=im.width*0.022; bl=im.filter(ImageFilter.GaussianBlur(r)); al=im.getchannel('A')
        im=Image.composite(bl,im,m.point(lambda v:int(v*0.9))); im.putalpha(al)
    if part in('thigh','shin') and name!='dog':
        # calm the streaky denim highlights so the legs read as one cloth at game size
        al=im.getchannel('A'); bl=im.filter(ImageFilter.GaussianBlur(im.width*0.06)); im=Image.blend(im,bl,0.3)
        im=ImageEnhance.Contrast(im).enhance(0.82); im.putalpha(al)
    if part in('upper','fore','thigh','shin','tail','fupper','flower','hshank','hfoot') and im.width>im.height: im=im.rotate(-90,expand=True)
    if name=='dog' and part=='body':
        # drop the leg stumps below the belly line; the jointed legs take their place
        im=im.crop((0,0,im.width,int(im.height*0.8)))
    if name=='dog' and part not in('head','headopen'):
        # tame the golden rim light on his coat so the joints do not show as bright streaks
        a=np.asarray(im).astype(np.float32).copy(); rgb=a[...,:3]; v=rgb.max(2); mn=rgb.min(2); sat=(v-mn)/np.maximum(v,1)
        cap=62 if part!='body' else 95
        k=np.where((sat>0.22)&(v>cap),(cap+(v-cap)*0.25)/np.maximum(v,1),1.0)
        g=rgb.mean(2,keepdims=True); rgb=(rgb*k[...,None]); rgb=np.where((sat>0.22)[...,None],rgb*0.7+rgb.mean(2,keepdims=True)*0.3,rgb)
        if part=='body': x0=int(a.shape[1]*0.8); rgb[:,x0:]=a[:,x0:,:3]
        a[...,:3]=rgb; im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    F=DOGF if name=='dog' else FEATHER
    if part in F:
        # melt the joint ends into the next part instead of showing a hard round cap
        a=np.asarray(im).astype(np.float32).copy(); h=a.shape[0]; t,b=F[part]
        ramp=np.ones(h,np.float32)
        if t: n=int(h*t); ramp[:n]=np.linspace(0,1,n)**0.8
        if b: n=int(h*b); ramp[h-n:]=np.linspace(1,0,n)**0.8
        a[...,3]*=ramp[:,None]; im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    if name!='dog' and part in('thigh','shin') and outfit!='space':
        # both halves of a trouser leg share one colour
        a=np.asarray(im).astype(np.float32).copy(); m=a[...,3]>128; mean=a[m][:,:3].mean(0); tgt=seat(name)
        a[...,:3]=a[...,:3]+(tgt-mean)*0.9; im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    s=LONG.get(part,180)/max(im.size)
    im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
    os.makedirs(OUT,exist_ok=True); im.save(OUT+'%s_%s.webp'%(tag,part),quality=92); print(tag,part,im.size); return True
if __name__=='__main__':
    import json
    outfits=sys.argv[2].split(',') if len(sys.argv)>2 else ['']
    for n in sys.argv[1].split(','):
        for o in outfits:
            for p in (DOGP if n=='dog' else PARTS): cut(n,p,o)
    if FITS:
        f='/home/user/out-you-go/src/art/puppetFits.json'
        old=json.load(open(f)) if os.path.exists(f) else {}
        old.update(FITS); json.dump(old,open(f,'w'),indent=1); print(FITS)
