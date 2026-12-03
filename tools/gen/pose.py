# repaint game pose frames as the painted character
from gen import gen
from PIL import Image
import sys, os, threading
S='/home/user/gen/ch/src/'
CH={'kid':(128,176,'ch/ref_big.png','3:4',(132,176),"the 6 year old boy with short strawberry-blond hair, round glasses, red long-sleeve pullover, blue jeans and grey sneakers"),
    'toddler':(104,128,'ch/ref_little.png','4:5',(104,130),"the 3 year old toddler boy with tousled copper-red hair, striped short-sleeve t-shirt, blue jeans and tan sneakers"),
    'dog':(176,132,'ch/ref_dog.png','4:3',(176,132),"the black Staffordshire bull terrier with the white chest patch, white black-speckled front paws and red collar (smooth plain belly)")}
def frame(k,f):
    w,h,ref,asp,pad,desc=CH[k]
    im=Image.open(S+'sheet-%s.png'%k).convert('RGBA'); c=im.width//w
    fr=im.crop(((f%c)*w,(f//c)*h,(f%c)*w+w,(f//c)*h+h))
    bg=Image.new('RGBA',pad,(255,0,255,255)); bg.paste(fr,((pad[0]-w)//2,(pad[1]-h)//2),fr)
    os.makedirs('ch/in',exist_ok=True)
    p='ch/in/%s_%02d.png'%(k,f); bg.convert('RGB').resize((pad[0]*6,pad[1]*6),Image.LANCZOS).save(p); return p
def one(k,f,force=False):
    w,h,ref,asp,pad,desc=CH[k]
    out='ch/out/%s_%02d.png'%(k,f); os.makedirs('ch/out',exist_ok=True)
    if os.path.exists(out) and not force: return
    p=frame(k,f)
    prompt=("The first image is a character reference painting. The second image is a rough low-detail pose guide from a video game. "
     "Paint "+desc+" from the first image, in exactly the body pose of the second image: same position of every arm, leg, the head and the body, same size and same placement in the picture, facing right in side view. "
     "Keep the character's face, hair, clothes, colours and the oil painting style exactly the same as the first image: rich saturated oil paint, visible brushwork, warm sunlight from the upper right. "
     "Do not copy the blurry look of the pose guide and do not paint any ground shadow. Completely flat pure magenta (#FF00FF) background, nothing else in the picture, no text.")
    for a in range(3):
        if gen(prompt,out,aspect=asp,refs=(ref,p)): return
if __name__=='__main__':
    k=sys.argv[1]; fs=[int(x) for x in sys.argv[2].split(',')]
    ts=[threading.Thread(target=one,args=(k,f)) for f in fs]
    for i in range(0,len(ts),6):
        [t.start() for t in ts[i:i+6]]; [t.join() for t in ts[i:i+6]]
