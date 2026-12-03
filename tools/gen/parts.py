from gen import gen
import sys, os
from concurrent.futures import ThreadPoolExecutor
STYLE="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
END=" Painted in exactly the same style, colours and lighting as the reference image. One single isolated object, centred, large in the frame, on a completely flat pure magenta (#FF00FF) background with no shadow and no text."
K={'ref':'ch/ref_big.png','who':"the 6 year old boy from the reference image",
 'head':"his head and neck only, seen from the side in profile facing right: short neat strawberry-blond hair, fair skin, NO glasses, a calm simple softly painted face with very little detail. Nothing below the neck: no shoulders, no shirt.",
 'torso':"his body only, seen exactly from the side facing right, as a smooth armless shape like a tailor's dummy: the red knit pullover from its round collar down to the ribbed hem, and below it the seat and hips of his blue jeans, ending at the top of the thighs. A slim six-year-old's chest with a gently rounded front (right) and a smooth straight back (left). The pullover has NO sleeves and NO armholes: the red knit runs smoothly and unbroken over the shoulder and side, with no seam circle, no patch and no hole. Nothing sticks out from the back or the shoulder. No head, no neck, no arms, no legs.",
 'upper':"one upper arm only, hanging straight down vertically: a red knit pullover sleeve from the shoulder at the top to the elbow at the bottom, both ends rounded. No hand, no body.",
 'fore':"one forearm and hand only, hanging straight down vertically: a red knit pullover sleeve from the elbow at the top to the cuff, with a relaxed child's hand below the cuff at the bottom. No upper arm, no body.",
 'thigh':"one thigh only, straight and vertical: a blue denim jeans leg from the hip at the top to the knee at the bottom, both ends rounded. No lower leg, no body.",
 'shin':"one lower leg only, straight and vertical: a blue denim jeans leg from the knee at the top to the hem at the ankle at the bottom, the top end rounded. No foot, no shoe, no thigh.",
 'shoe':"one grey child's sneaker only, seen from the side with the toe pointing right, with a short piece of sock at the ankle opening. No leg."}
T={'ref':'ch/ref_little.png','who':"the 3 year old toddler boy from the reference image",
 'head':"his head and neck only, seen from the side in profile facing right: tousled bright copper-red hair with a fringe, fair skin with rosy cheeks, a happy simple softly painted face with very little detail. Nothing below the neck: no shoulders, no shirt.",
 'torso':"his body only, seen exactly from the side facing right, as a smooth armless and sleeveless shape like a tailor's dummy: the white t-shirt with blue and tan horizontal stripes and a blue collar, from the collar down to the hem, and below it the seat and hips of his blue elastic-waist jeans, ending at the top of the thighs. A round toddler tummy at the front (right), a smooth straight back (left). The shirt has NO sleeves and NO armholes: the striped cloth runs smoothly and unbroken over the shoulder and side. Nothing sticks out from the back or the shoulder. No head, no neck, no arms, no legs.",
 'upper':"one chubby toddler upper arm only, hanging straight down vertically: a short striped t-shirt sleeve at the shoulder at the top, then bare fair skin down to the elbow at the bottom, both ends rounded. No hand, no body.",
 'fore':"one chubby bare toddler forearm and hand only, hanging straight down vertically: fair skin from the elbow at the top to a small relaxed hand at the bottom, the top end rounded. No upper arm, no body.",
 'thigh':"one short toddler thigh only, straight and vertical: a blue denim jeans leg from the hip at the top to the knee at the bottom, both ends rounded. No lower leg, no body.",
 'shin':"one short toddler lower leg only, straight and vertical: a blue denim jeans leg from the knee at the top to the hem at the ankle at the bottom, the top end rounded. No foot, no shoe.",
 'shoe':"one small tan toddler sneaker with a velcro strap only, seen from the side with the toe pointing right, with a short piece of sock at the ankle opening. No leg."}
D={'ref':'ch/ref_dog.png','who':"the black Staffordshire terrier dog from the reference image",
 'body':"the dog's torso only, seen from the side with the chest to the right: a muscular trunk with a deep chest, level back, tucked waist and strong rump, short glossy black coat, and a white patch on the front of the chest at the right end. Absolutely no head, no neck, no legs and no tail: just the trunk, like a toy with the limbs removed, with smooth rounded black fur where they would join.",
 'head':"the dog's head and thick neck only, seen from the side in profile facing right: broad skull, short strong muzzle, mouth closed, small folded rose ear, warm brown eye, black nose, short glossy black coat, a red collar around the neck. The neck runs down and to the left and ends in a smooth rounded stump. No body, no legs.",
 'headopen':"the dog's head and thick neck only, seen from the side in profile facing right: broad skull, short strong muzzle, mouth wide open in a happy pant with the pink tongue hanging out, small folded rose ear, warm brown eye, black nose, short glossy black coat, a red collar around the neck. The neck runs down and to the left and ends in a smooth rounded stump. No body, no legs.",
 'tail':"the dog's tail only, hanging straight down vertically: a thin smooth black whip tail, thick at the top where it joins the body and tapering to a fine point at the bottom. No body.",
 'fupper':"the upper half of one front leg only, straight and vertical: muscular black-furred shoulder and upper leg from the shoulder at the top to the elbow joint at the bottom, both ends rounded. No paw, no body.",
 'flower':"the lower half of one front leg only, straight and vertical, with the paw at the bottom pointing right: black fur at the top below the elbow, then a white sock with small black speckles covering the lower leg and the whole paw. The top end is rounded. No body.",
 'hthigh':"one hind-leg thigh only, vertical: the broad muscular black-furred haunch, wide and round at the top where it joins the hip and narrowing to the knee at the bottom. No lower leg, no body.",
 'hshank':"the middle section of one hind leg only, straight and vertical: a slim black-furred leg section from the knee at the top to the hock joint at the bottom, both ends rounded. No paw, no body.",
 'hfoot':"the lowest section of one hind leg only, straight and vertical, with the paw at the bottom pointing right: a slim black-furred leg from the hock joint at the top down to a black paw. The top end is rounded. No body."}
SETS={'kid':K,'toddler':T,'dog':D}
DEF={'dog':['body','head','headopen','tail','fupper','flower','hthigh','hshank','hfoot']}
def job(a):
    name,part,force=a; S=SETS[name]; out='parts/%s_%s.png'%(name,part)
    if os.path.exists(out) and not force: return
    asp='1:1' if part in('head','shoe','headopen') else '4:3' if part=='body' else '3:4'
    for i in range(2):
        if gen(STYLE+("From " if name!="dog" else "Of ")+S['who']+", paint "+S[part]+END, out, aspect=asp, refs=(S['ref'],)): return
if __name__=='__main__':
    names=sys.argv[1].split(','); parts=sys.argv[2].split(',') if len(sys.argv)>2 else None
    force=len(sys.argv)>3
    with ThreadPoolExecutor(8) as ex: list(ex.map(job,[(n,p,force) for n in names for p in (parts or DEF.get(n,['head','torso','upper','fore','thigh','shin','shoe']))]))
