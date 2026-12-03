import sys, concurrent.futures as cf
from gen import gen
S="Oil painting with rich saturated colors and lifelike detail, warm morning sunlight, visible confident brushwork, classic storybook illustration style. "
PS=" Shown alone from a straight side view at eye level, centered, completely visible with a margin around it, on one perfectly flat, even, solid pure magenta (#FF00FF) background with no glow, no gradient and no light rays. No cast shadow on the background, no text, no people."
jobs={
 'pk_bg':(S+"A cozy farmhouse kitchen seen straight on at counter height: across the bottom third runs the flat top of a cream enamel stove with one black cast-iron burner grate in the middle and a wooden counter on each side; behind it a sage green tiled wall, a sunny window with gingham curtains on the left, a shelf with jars, a hanging whisk and ladle, a mixing bowl of batter on the right counter. The stove top is empty: no pan, no food on it. No people, no text.",'16:9',(1280,720),'full'),
 'pan':(S+"A black cast-iron frying pan, empty, with its long handle pointing to the right. No frame and no border around the picture."+PS,'21:9',(520,150),'prop'),
 'pancake':(S+"One single thick round pancake, pale cream-white and uncooked looking with no browning at all, seen from the side and slightly above so it is a wide flat oval."+PS,'21:9',(220,70),'prop'),
 'plate':(S+"An empty white china dinner plate with a thin blue rim, seen from the side and slightly above so it is a wide flat oval."+PS,'21:9',(300,64),'prop'),
 'sock_bg':(S+"Seen from directly above, a straight top-down view: a warm oak plank bedroom floor filling the whole picture, with a big round braided rug in rust red, cream and denim blue in the middle left, taking up most of the picture. A few clothes pegs near the edge. Nothing else on the rug. No people, no text.",'16:9',(1280,720),'full'),
 'big_basket':(S+"A big round woven wicker laundry basket with two handles, empty, seen from the front and slightly above so the open top shows."+PS,'4:3',(300,230),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b10/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(run,names): print(r)
