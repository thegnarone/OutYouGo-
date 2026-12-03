import sys
from PIL import Image
CH={'kid':(128,176),'toddler':(104,128),'dog':(176,132)}
k=sys.argv[1]; w,h=CH[k]; sc=float(sys.argv[2])
p=Image.open('ch/sheet_%s.png'%k); s=Image.open('ch/src/sheet-%s.png'%k).convert('RGBA'); c=p.width//w
rows=[[int(x) for x in r.split(',')] for r in sys.argv[3:]]
bg=Image.new('RGB',(w*max(len(r) for r in rows),h*2*len(rows)),(110,150,100))
for j,r in enumerate(rows):
    for n,f in enumerate(r):
        box=((f%c)*w,(f//c)*h,(f%c)*w+w,(f//c)*h+h)
        a=p.crop(box); b=s.crop(box); bg.paste(b,(n*w,j*2*h),b); bg.paste(a,(n*w,j*2*h+h),a)
bg.resize((int(bg.width*sc),int(bg.height*sc)),Image.LANCZOS).save('ch/strip.png')
