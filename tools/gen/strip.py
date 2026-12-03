import sys
from PIL import Image
CH={'kid':(128,176),'toddler':(104,128),'dog':(176,132)}
k=sys.argv[1]; fs=[int(x) for x in sys.argv[2].split(',')]; w,h=CH[k]
p=Image.open('ch/sheet_%s.png'%k); s=Image.open('ch/src/sheet-%s.png'%k).convert('RGBA'); c=p.width//w
bg=Image.new('RGB',(w*len(fs),h*2),(110,150,100))
for n,f in enumerate(fs):
    box=((f%c)*w,(f//c)*h,(f%c)*w+w,(f//c)*h+h)
    a=p.crop(box); b=s.crop(box); bg.paste(b,(n*w,0),b); bg.paste(a,(n*w,h),a)
sc=float(sys.argv[3]) if len(sys.argv)>3 else 1.5
bg.resize((int(bg.width*sc),int(bg.height*sc)),Image.LANCZOS).save('ch/strip.png')
