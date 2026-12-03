import pose, pack, os, sys, shutil
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from gen import gen
TH=float(sys.argv[1]) if len(sys.argv)>1 else 0.5
def ptext(k,f):
    if k=='dog':
        if f<=1: return "standing still on all four legs"
        if 2<=f<=7: return "galloping at full speed, one moment of the stride"
        if f in (8,17): return "sitting on his haunches with the front legs straight"
        if f in (9,10): return "digging: chest and head low, rump up, front paws scratching at the ground"
        if f in (11,12): return "rolling on his back, belly up, all four legs in the air"
        if f in (13,14): return "standing and shaking his body, eyes closed"
        if f==15: return "standing with the head dipped low, sneezing"
        if f==16: return "standing with the head raised, barking, mouth open"
        if 18<=f<=23: return "walking, one moment of the stride"
        return "sprinting with the back rounded, the rump tucked low under the body, the hind legs reaching far forward under the belly and the tail clamped down"
    carry=" Both forearms are held out in front at waist height, hands empty." if f>=36 else ""
    g=f if f<36 else (f-36 if f<38 else (f-38+4 if f<50 else f-50+16))
    if g<=3: t="standing relaxed"
    elif g<=15: t="walking, one moment of the stride, legs apart exactly as in the guide"
    elif g<=27: t="running fast, one moment of the stride, leaning forward, legs spread wide exactly as in the guide, elbows bent"
    else: t={28:"leaping up off the ground, front knee raised high, one arm reaching up",29:"in mid-air at the top of a jump, both knees tucked up, arms spread",30:"falling through the air, arms raised up and out, legs slightly bent",31:"landing in a deep crouch, both knees fully bent, body low and leaning forward, arms back",32:"standing, with the near arm stretched straight out forward",33:"sitting down, thighs horizontal, knees bent, lower legs hanging, hands on the knees, as if on a low seat that is not shown",34:"standing with both arms raised high above the head, cheering, mouth open",35:"standing, with one arm stretched back behind the body"}[g]
    return t+"."+carry
def attempt(job):
    k,f,best=job
    w,h,ref,asp,pad,desc=pose.CH[k]
    src=Image.open(pack.S+'sheet-%s.png'%k).convert('RGBA')
    p=pose.frame(k,f); out='ch/out/%s_%02d.png'%(k,f)
    prompt=("The first image is a character reference painting. The second image is a rough pose guide from a video game: a simple figure on magenta. "
     "Paint "+desc+" from the first image in exactly the pose of the guide. The pose: "+ptext(k,f)+" "
     "Trace the guide: the head, body and every arm and leg must lie right on top of the guide's, at the same angles, the same size and the same place in the picture, facing right in side view. "
     "Keep the face, hair, clothes, colours and oil painting style exactly as in the first image: rich saturated oil paint, visible brushwork, warm sunlight from the upper right. "
     "Do not copy the blurry look of the guide. No ground shadow, no objects, nothing held. Completely flat pure magenta (#FF00FF) background, no text.")
    for a in range(3):
        tmp='ch/tmp_%s_%02d_%d.png'%(k,f,a)
        if not gen(prompt,tmp,aspect=asp,refs=(ref,p)): continue
        try: iou=pack.fit(k,f,src,tmp)[2]
        except Exception as e: print('fit fail',e); continue
        if iou>best: best=iou; shutil.copy(tmp,out)
        os.remove(tmp)
        if best>=TH+0.08: break
    return (k,f,round(best,2))
jobs=[]
for k in pack.CH:
    w,h,n=pack.CH[k]; src=Image.open(pack.S+'sheet-%s.png'%k).convert('RGBA')
    for f in range(n):
        iou=pack.fit(k,f,src,'ch/out/%s_%02d.png'%(k,f))[2]
        if iou<TH: jobs.append((k,f,iou))
print(len(jobs),'to redo')
with ThreadPoolExecutor(8) as ex: res=list(ex.map(attempt,jobs))
print(res)
