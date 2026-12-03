# key the painted body parts, trim them and save them for the game's puppets
# usage: python3 cutparts.py kid,toddler
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from pack import key, bbox
OUT='/home/user/out-you-go/public/art/parts/'
PARTS=['head','torso','upper','fore','thigh','shin','shoe']
LONG={'head':240,'torso':260,'body':320,'headopen':240}
FEATHER={'thigh':(0,0.16),'shin':(0.14,0),'upper':(0,0.14),'fore':(0.1,0)}
DENIM={'kid':(66,104,158),'toddler':(70,112,168)}
DOGP=['body','head','headopen','tail','fupper','flower','hthigh','hshank','hfoot']
def seat(name):
    # the colour of the trouser seat on the body painting, so the legs match it
    t=key(Image.open('parts/%s_torso.png'%name)); t=t.crop(bbox(t,40)); a=np.asarray(t).astype(np.float32)
    a=a[int(a.shape[0]*0.84):]; m=(a[...,3]>200)&(a[...,2]>a[...,0]); return a[m][:,:3].mean(0)
def cut(name,part):
    src='parts/%s_%s.png'%(name,part)
    if not os.path.exists(src): print('missing',src); return False
    im=key(Image.open(src)); im=im.crop(bbox(im,40))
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
    if name!='dog' and part in FEATHER:
        # melt the joint ends into the next part instead of showing a hard round cap
        a=np.asarray(im).astype(np.float32).copy(); h=a.shape[0]; t,b=FEATHER[part]
        ramp=np.ones(h,np.float32)
        if t: n=int(h*t); ramp[:n]=np.linspace(0,1,n)**0.8
        if b: n=int(h*b); ramp[h-n:]=np.linspace(1,0,n)**0.8
        a[...,3]*=ramp[:,None]; im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    if name!='dog' and part in('thigh','shin'):
        # both halves of a trouser leg share one colour
        a=np.asarray(im).astype(np.float32).copy(); m=a[...,3]>128; mean=a[m][:,:3].mean(0); tgt=seat(name)
        a[...,:3]=a[...,:3]+(tgt-mean)*0.9; im=Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
    s=LONG.get(part,180)/max(im.size)
    im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
    os.makedirs(OUT,exist_ok=True); im.save(OUT+'%s_%s.webp'%(name,part),quality=92); print(name,part,im.size); return True
if __name__=='__main__':
    for n in sys.argv[1].split(','):
        for p in (DOGP if n=='dog' else PARTS): cut(n,p)
