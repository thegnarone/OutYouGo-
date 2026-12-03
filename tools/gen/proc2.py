# key the second batch of props and fit each into the size of the game texture it replaces
import numpy as np, sys
from PIL import Image, ImageFilter
from batch2 import jobs
OUT='/home/user/out-you-go/public/art/'
def key(path):
    im=np.asarray(Image.open(path).convert('RGB')).astype(np.float32); R,G,B=im[...,0],im[...,1],im[...,2]
    k=np.minimum(R,B)-G
    kb=np.median(np.concatenate([k[:12].ravel(),k[-12:].ravel(),k[:,:12].ravel(),k[:,-12:].ravel()]))
    a=1-np.clip((k-0.42*kb)/(0.3*kb),0,1)
    sp=np.clip(k-10,0,None)*(a<0.98); R=np.where(a<0.98,np.maximum(G,R-sp),R); B=np.where(a<0.98,np.maximum(G,B-sp),B)
    img=Image.fromarray(np.dstack([R,G,B,a*255]).clip(0,255).astype(np.uint8),'RGBA')
    img.putalpha(img.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)))
    return img
for n in (sys.argv[1:] or jobs):
    w,h=jobs[n][2]; im=key('b2/%s.png'%n); im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
    s=min(w/im.width,(134 if n=='table' else h)/im.height); im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
    out=Image.new('RGBA',(w,h),(0,0,0,0)); out.paste(im,((w-im.width)//2,(h-im.height)//2 if n=='frame' else h-im.height))
    out.save(OUT+n+'.webp',quality=90,method=6)
