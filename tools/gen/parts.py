from gen import gen
import sys, os
from concurrent.futures import ThreadPoolExecutor
STYLE="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
END=" Painted in exactly the same style, colours and lighting as the boy in the reference image. One single isolated object, centred, large in the frame, on a completely flat pure magenta (#FF00FF) background with no shadow and no text."
K={'ref':'ch/ref_big.png','who':"the 6 year old boy from the reference image",
 'head':"his head and neck only, seen from the side in profile facing right: short neat strawberry-blond hair, fair skin, NO glasses, a calm simple softly painted face with very little detail. Nothing below the neck: no shoulders, no shirt.",
 'torso':"his body only, seen from the side facing right: the red long-sleeve knit pullover from the collar down to the hem, and below it the seat and hips of his blue jeans, ending at the top of the thighs. No head, no neck, no arms (the sleeves are cut off at the shoulder so only a round shoulder patch shows), no legs.",
 'upper':"one upper arm only, hanging straight down vertically: a red knit pullover sleeve from the shoulder at the top to the elbow at the bottom, both ends rounded. No hand, no body.",
 'fore':"one forearm and hand only, hanging straight down vertically: a red knit pullover sleeve from the elbow at the top to the cuff, with a relaxed child's hand below the cuff at the bottom. No upper arm, no body.",
 'thigh':"one thigh only, straight and vertical: a blue denim jeans leg from the hip at the top to the knee at the bottom, both ends rounded. No lower leg, no body.",
 'shin':"one lower leg only, straight and vertical: a blue denim jeans leg from the knee at the top to the hem at the ankle at the bottom, the top end rounded. No foot, no shoe, no thigh.",
 'shoe':"one grey child's sneaker only, seen from the side with the toe pointing right, with a short piece of sock at the ankle opening. No leg."}
T={'ref':'ch/ref_little.png','who':"the 3 year old toddler boy from the reference image",
 'head':"his head and neck only, seen from the side in profile facing right: tousled bright copper-red hair with a fringe, fair skin with rosy cheeks, a happy simple softly painted face with very little detail. Nothing below the neck: no shoulders, no shirt.",
 'torso':"his body only, seen from the side facing right: the white short-sleeve t-shirt with blue and tan horizontal stripes and a blue collar, from the collar down to the hem, and below it the seat and hips of his blue elastic-waist jeans, ending at the top of the thighs. A round toddler tummy. No head, no neck, no arms (only a short striped sleeve patch at the shoulder), no legs.",
 'upper':"one chubby toddler upper arm only, hanging straight down vertically: a short striped t-shirt sleeve at the shoulder at the top, then bare fair skin down to the elbow at the bottom, both ends rounded. No hand, no body.",
 'fore':"one chubby bare toddler forearm and hand only, hanging straight down vertically: fair skin from the elbow at the top to a small relaxed hand at the bottom, the top end rounded. No upper arm, no body.",
 'thigh':"one short toddler thigh only, straight and vertical: a blue denim jeans leg from the hip at the top to the knee at the bottom, both ends rounded. No lower leg, no body.",
 'shin':"one short toddler lower leg only, straight and vertical: a blue denim jeans leg from the knee at the top to the hem at the ankle at the bottom, the top end rounded. No foot, no shoe.",
 'shoe':"one small tan toddler sneaker with a velcro strap only, seen from the side with the toe pointing right, with a short piece of sock at the ankle opening. No leg."}
SETS={'kid':K,'toddler':T}
def job(a):
    name,part,force=a; S=SETS[name]; out='parts/%s_%s.png'%(name,part)
    if os.path.exists(out) and not force: return
    asp='1:1' if part in('head','shoe') else '3:4'
    for i in range(2):
        if gen(STYLE+"From "+S['who']+", paint "+S[part]+END, out, aspect=asp, refs=(S['ref'],)): return
if __name__=='__main__':
    names=sys.argv[1].split(','); parts=sys.argv[2].split(',') if len(sys.argv)>2 else ['head','torso','upper','fore','thigh','shin','shoe']
    force=len(sys.argv)>3
    with ThreadPoolExecutor(8) as ex: list(ex.map(job,[(n,p,force) for n in names for p in parts]))
