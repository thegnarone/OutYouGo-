# key a batch of paintings and fit each into the game texture it replaces
# usage: python3 proc3.py <batch module> <folder> [names]
import numpy as np, sys, importlib
from PIL import Image, ImageFilter
OUT='/home/user/out-you-go/public/art/'
STRETCH={'ag_plank','pill','panel','card','slot','ui_bubble','ui_banner','shelf','rug','playmat','hay','boulder','moon_a','moon_b','moon_c','moon_s'}
TIGHT={'moon_a','moon_c','moon_s','alien_rock'}
def key(path,green=False,tight=False):
    im=np.asarray(Image.open(path).convert('RGB')).astype(np.float32); R,G,B=im[...,0],im[...,1],im[...,2]
    k=(G-np.maximum(R,B)) if green else (np.minimum(R,B)-G)
    kb=np.median(np.concatenate([k[:12].ravel(),k[:,:12].ravel(),k[:,-12:].ravel()]+([] if green else [k[-12:].ravel()])))
    a=1-np.clip((k-(0.06 if tight else 0.42)*kb)/((0.14 if tight else 0.3)*kb),0,1)
    sp=np.clip(k-10,0,None)*(a<0.98)
    if green: G=np.where(a<0.98,np.maximum(np.maximum(R,B),G-sp),G); G=np.minimum(G,np.maximum(R,B)+26)
    else: R=np.where(a<0.98,np.maximum(G,R-sp),R); B=np.where(a<0.98,np.maximum(G,B-sp),B)
    img=Image.fromarray(np.dstack([R,G,B,a*255]).clip(0,255).astype(np.uint8),'RGBA')
    img.putalpha(img.getchannel('A').filter(ImageFilter.MinFilter(7 if green else 3)).filter(ImageFilter.GaussianBlur(0.7)))
    return img
def mirror(im):
    out=Image.new(im.mode,(im.width*2,im.height)); out.paste(im,(0,0)); out.paste(im.transpose(Image.FLIP_LEFT_RIGHT),(im.width,0)); return out
def run(jobs,folder,names):
    for n in names:
        (w,h),mode=jobs[n][2],jobs[n][3]; src='%s/%s.png'%(folder,n)
        if mode=='full':
            im=Image.open(src).convert('RGB'); s=max(w/im.width,h/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
            x=(im.width-w)//2; out=im.crop((x,im.height-h,x+w,im.height))
        elif mode=='mfull':
            im=Image.open(src).convert('RGB'); s=max(w/im.width,h/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
            x=(im.width-w)//2; y=(im.height-h)//2; out=mirror(im.crop((x,y,x+w,y+h)))
        elif mode=='tile':
            im=Image.open(src).convert('RGBA'); s=h/im.height; im=im.resize((round(im.width*s),h),Image.LANCZOS); out=mirror(im)
            a=np.asarray(out).astype(np.float32).copy(); a[:12,:,3]*=np.linspace(0,1,12)[:,None]; out=Image.fromarray(a.astype(np.uint8),'RGBA')
        elif mode=='gstrip':
            im=key(src,True); bb=im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox(); im=im.crop((0,bb[1],im.width,im.height))
            s=h/im.height; out=mirror(im.resize((round(im.width*s),h),Image.LANCZOS))
        else:
            im=key(src,mode=='gprop',n in TIGHT); im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
            if n in STRETCH: out=im.resize((w,h),Image.LANCZOS)
            else:
                s=min(w/im.width,h/im.height); im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
                out=Image.new('RGBA',(w,h),(0,0,0,0)); out.paste(im,((w-im.width)//2,(h-im.height)//2 if n in CENTER else h-im.height))
        if n=='alien':
            # two frames side by side: standing, and a little hop
            sh=Image.new('RGBA',(w*2,h),(0,0,0,0)); sh.paste(out,(0,0)); sh.paste(out.crop((0,4,w,h)),(w,0)); out=sh
        out.save(OUT+n+'.webp',quality=90,method=6); print(n,out.size)
CENTER={'mill_wheel','star','tumbleweed'}
if __name__=='__main__':
    jobs=importlib.import_module(sys.argv[1]).jobs; run(jobs,sys.argv[2],sys.argv[3:] or list(jobs))
