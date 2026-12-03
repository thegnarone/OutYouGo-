import numpy as np
from PIL import Image, ImageFilter
OUT='/home/user/out-you-go/public/art/'
def key(name, t0=70, t1=150):
    im=np.asarray(Image.open(name+'.png').convert('RGB')).astype(np.float32)
    R,G,B=im[...,0],im[...,1],im[...,2]
    k=np.minimum(R,B)-G
    a=1-np.clip((k-t0)/(t1-t0),0,1)
    # despill: where partly keyed, pull red and blue down toward green
    lim=G+(1-a)*0+a*255
    spill=np.clip(k-20,0,None)*(1-a)
    R2=R-spill; B2=B-spill
    edge=(a<0.98)
    R=np.where(edge,np.minimum(R2,np.maximum(G,R2)),R); B=np.where(edge,np.minimum(B2,np.maximum(G,B2)),B)
    out=np.dstack([R,G,B,a*255]).clip(0,255).astype(np.uint8)
    img=Image.fromarray(out,'RGBA')
    # shave one pixel of fringe
    al=img.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    img.putalpha(al)
    return img
def crop(img):
    bb=img.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()
    return img.crop(bb)
def save(img,name,w=None,h=None):
    if w and not h: h=round(img.height*w/img.width)
    if h and not w: w=round(img.width*h/img.height)
    img=img.resize((w,h),Image.LANCZOS)
    img.save(OUT+name+'.webp',quality=88,method=6); print(name,img.size)
save(crop(key('tree')),'tree',h=700)
save(crop(key('house')),'house',w=500)
save(crop(key('wagon',35,95)),'wagon',w=150)
save(crop(key('sandbox')),'sandbox',w=280)
save(crop(key('box',35,95)),'box',h=185)
t=crop(key('tire',35,95)); t=t.resize((67,round(t.height*67/t.width)),Image.LANCZOS)
rope=t.crop((0,3,67,42)); tyre=t.crop((0,42,67,t.height))
tot=327; comp=Image.new('RGBA',(67,tot),(0,0,0,0)); y=tot-tyre.height; comp.paste(tyre,(0,y))
while y>0:
    y-=rope.height; comp.paste(rope,(0,y))
comp.save(OUT+'tire.webp',quality=90,method=6); print('tire',comp.size, 'tyre h',tyre.height)
save(crop(key('dogbed',35,95)),'dogbed',w=150)
f=key('fence')
print('fence rows alpha', [int(np.asarray(f.getchannel('A'))[r].mean()) for r in range(0,768,64)])
save(f,'fence',w=round(1376*0.56))
far=Image.open('far.png').convert('RGB'); far.save(OUT+'far.webp',quality=86,method=6); print('far',far.size)
sky=far.crop((0,0,1584,250)).resize((1280,720),Image.BICUBIC).filter(ImageFilter.GaussianBlur(6)); sky.save(OUT+'sky.webp',quality=80)
