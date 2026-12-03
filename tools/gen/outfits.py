# repaint puppet parts as world outfits, using each plain part as the reference so shape and size stay the same
# usage: python3 outfits.py [name_outfit_part ...]
import sys, os
from gen import gen
from concurrent.futures import ThreadPoolExecutor
E="Edit this painting. Keep the object exactly the same shape, size, angle and position in the frame, the same oil painting style and lighting, and the same completely flat pure magenta (#FF00FF) background. Change only this: "
H=" The head and face stay exactly where they are and exactly the same size; the face stays soft and simple."
J={
 # cowboy, older boy
 ('kid','cowboy','head'):"he now wears a brown felt cowboy hat with a curled brim, and a red bandana tied around his neck."+H,
 ('kid','cowboy','torso'):"the red pullover becomes a blue and white checked western shirt with a tan suede vest over it and a sheriff's star badge on the vest. The jeans get a brown leather belt with a brass buckle.",
 ('kid','cowboy','upper'):"the red knit sleeve becomes a blue and white checked western shirt sleeve.",
 ('kid','cowboy','fore'):"the red knit sleeve becomes a blue and white checked western shirt sleeve with a buttoned cuff. The hand stays the same.",
 ('kid','cowboy','shoe'):"the sneaker becomes a brown leather cowboy boot with a low heel and stitched pattern, the toe still pointing right.",
 # cowboy, younger boy
 ('toddler','cowboy','head'):"he now wears a small straw-colored cowboy hat with a curled brim, and a blue bandana tied around his neck."+H,
 ('toddler','cowboy','torso'):"he now wears a small brown leather vest, open at the front, over the same striped t-shirt, with a little tin star badge on the vest.",
 ('toddler','cowboy','shoe'):"the sneaker becomes a small tan leather cowboy boot, the toe still pointing right.",
 # space, older boy
 ('kid','space','head'):"he now wears a round clear glass bubble space helmet over his whole head, with a white collar ring at the neck and a small red antenna on top. His face and hair are clearly visible through the clear glass."+H,
 ('kid','space','torso'):"the clothes become a white padded space suit body with red trim, a small control panel with colored buttons on the chest, and a round mission patch. The jeans seat becomes white space suit trousers with a red belt.",
 ('kid','space','upper'):"the sleeve becomes a white padded space suit sleeve with a red band.",
 ('kid','space','fore'):"the sleeve becomes a white padded space suit sleeve ending in a red cuff ring and a chunky grey space glove instead of the bare hand.",
 ('kid','space','thigh'):"the denim becomes a white padded space suit trouser leg with a red knee band at the bottom.",
 ('kid','space','shin'):"the denim becomes a white padded space suit trouser leg.",
 ('kid','space','shoe'):"the sneaker becomes a chunky white and red moon boot with a thick grey sole, the toe still pointing right.",
 # space, younger boy
 ('toddler','space','head'):"he now wears a round clear glass bubble space helmet over his whole head, with a white collar ring at the neck and a small blue antenna on top. His face and hair are clearly visible through the clear glass."+H,
 ('toddler','space','torso'):"the clothes become a white padded toddler space suit body with blue trim, a small control panel with colored buttons on the chest, and a star patch. The jeans seat becomes white space suit trousers with a blue belt.",
 ('toddler','space','upper'):"the arm becomes a white padded space suit sleeve with a blue band.",
 ('toddler','space','fore'):"the bare arm becomes a white padded space suit sleeve ending in a blue cuff ring and a chunky grey space mitten instead of the bare hand.",
 ('toddler','space','thigh'):"the denim becomes a white padded space suit trouser leg with a blue knee band at the bottom.",
 ('toddler','space','shin'):"the denim becomes a white padded space suit trouser leg.",
 ('toddler','space','shoe'):"the sneaker becomes a chunky white and blue moon boot with a thick grey sole, the toe still pointing right.",
 # pirate
 ('kid','pirate','head'):"he now wears a red pirate bandana tied over his hair with the knot and tails at the back, and a small black felt eye patch pushed up on his forehead above his eyes."+H,
 ('kid','pirate','torso'):"the red pullover becomes a cream and navy blue striped pirate shirt with a brown leather belt worn across the chest and a red cloth sash tied around the waist over the jeans.",
 ('kid','pirate','upper'):"the red knit sleeve becomes a cream and navy blue striped shirt sleeve.",
 ('kid','pirate','fore'):"the red knit sleeve becomes a cream and navy blue striped shirt sleeve. The hand stays the same.",
 ('toddler','pirate','head'):"he now wears a blue pirate bandana with white dots tied over his hair with the knot and tails at the back."+H,
 ('toddler','pirate','torso'):"he now wears a small open brown pirate vest over the same striped t-shirt, and a red cloth sash tied around the waist over the jeans.",
 # dog
 ('dog','cowboy','head'):"the red collar becomes a red paisley bandana tied around his neck, and he wears a small brown cowboy hat tilted on his head between his ears. The head stays exactly where it is and the same size.",
 ('dog','cowboy','headopen'):"the red collar becomes a red paisley bandana tied around his neck, and he wears a small brown cowboy hat tilted on his head between his ears. The head stays exactly where it is and the same size, mouth still open with the tongue out.",
 ('dog','pirate','head'):"the red collar becomes a red bandana tied around his neck, and he wears a small black pirate captain's hat with gold trim tilted on his head between his ears. The head stays exactly where it is and the same size.",
 ('dog','pirate','headopen'):"the red collar becomes a red bandana tied around his neck, and he wears a small black pirate captain's hat with gold trim tilted on his head between his ears. The head stays exactly where it is and the same size, mouth still open with the tongue out.",
 ('dog','space','head'):"he now wears a round clear glass bubble space helmet over his whole head with a white collar ring around the neck where the red collar was. His head is clearly visible through the clear glass and stays exactly where it is and the same size.",
 ('dog','space','headopen'):"he now wears a round clear glass bubble space helmet over his whole head with a white collar ring around the neck where the red collar was. His head is clearly visible through the clear glass and stays exactly where it is and the same size, mouth still open with the tongue out.",
}
def job(k):
    n,o,p=k; out='parts/%s_%s_%s.png'%(n,o,p)
    if os.path.exists(out) and not FORCE: return
    asp='1:1' if p in('head','shoe','headopen') else '3:4'
    for i in range(2):
        if gen(E+J[k], out, aspect=asp, refs=('parts/%s_%s.png'%(n,p),)): return
if __name__=='__main__':
    want=[a for a in sys.argv[1:] if a!='force']; FORCE='force' in sys.argv
    ks=[k for k in J if not want or '_'.join(k) in want]
    with ThreadPoolExecutor(8) as ex: list(ex.map(job,ks))
