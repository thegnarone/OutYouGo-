import sys, concurrent.futures as cf
from gen import gen
SC="Oil painting with rich saturated colors and lifelike detail, warm golden sunset light coming from the right, visible confident brushwork, classic storybook illustration style. "
SS="Oil painting with rich saturated colors and lifelike detail, soft magical glowing light, visible confident brushwork, classic storybook illustration style, a child's dream of outer space. "
SY="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
P=" Shown alone from a straight side view, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No ground, no cast shadow on the background, no text, no people."
PG=P.replace('magenta (#FF00FF)','green (#00FF00)')
jobs={
 # cowboy
 'hawk':(SC+"A red-tailed hawk gliding with its wings spread wide and level, seen from the side and slightly below, facing right."+P,'16:9',(150,70),'prop'),
 'jackrabbit':(SC+"A desert jackrabbit with very long upright ears in mid-leap, body stretched out, facing right."+P,'4:3',(90,70),'prop'),
 'prairie_dog':(SC+"A friendly prairie dog standing straight upright on its hind legs with its little paws held at its chest, looking curious, facing right."+P,'3:4',(54,76),'prop'),
 'train':(SC+"An old-fashioned Wild West steam train seen exactly from the side, facing right: a black and red steam locomotive with a big funnel chimney and a cowcatcher, a wooden tender, two green passenger carriages and a red caboose, all in one level line. No smoke."+P,'21:9',(640,110),'prop'),
 'longhorn':(SC+"A gentle brown and white Texas longhorn cow with very long curved horns standing calmly, head up, facing left."+P,'4:3',(230,170),'prop'),
 'saloon':(SC+"The wooden front of a small Wild West frontier store building seen exactly from the front: weathered plank walls, a tall false front, a covered porch with posts, two swinging half doors in the middle, two windows glowing warm from lamps inside, a barrel and a bench on the porch, and a blank wooden sign board with nothing written on it."+P,'4:3',(520,420),'prop'),
 'water_tower':(SC+"A tall Wild West wooden water tower: a big round wooden tank with iron bands and a conical roof on four tall crossed timber legs, with a ladder and a spout."+P,'9:16',(230,420),'prop'),
 'coyote':(SC+"A coyote sitting on a rock and howling with its nose pointed up at the sky, seen from the side facing right, as a dark warm silhouette with a glowing orange rim of sunset light along its back."+P,'3:4',(120,150),'prop'),
 # space
 'ufo':(SS+"A cute friendly toy-like flying saucer: a rounded silver disc with a row of little glowing colored lights around its rim and a clear glass dome on top with a tiny smiling green alien waving inside."+PG,'16:9',(200,110),'gprop'),
 'rover':(SS+"A small friendly six-wheeled moon rover robot with a boxy white body, a little dish antenna, a solar panel, and a camera head on a neck with two big round lens eyes, facing right."+PG,'4:3',(130,110),'gprop'),
 'space_whale':(SS+"A gentle giant space whale swimming through space, deep blue with glowing teal spots like stars along its back and soft luminous fins, smiling, facing left."+PG,'21:9',(520,220),'gprop'),
 'crystals':(SS+"A cluster of tall glowing moon crystals growing from a little mound of grey moon rock, in luminous pink, violet and aqua, shining softly from within."+PG,'1:1',(150,160),'gprop'),
 'satellite':(SS+"A small friendly old-fashioned satellite with a round golden body, two blue solar panel wings and a dish antenna, slightly tilted."+PG,'16:9',(150,84),'gprop'),
 'moon_flower':(SS+"A strange gentle alien moon plant: a curling silver stalk with one big bell-shaped flower glowing warm yellow from inside like a lantern, and two round blue leaves."+PG,'3:4',(90,130),'gprop'),
 'alien_house':(SS+"A tiny cozy alien house built into a round moon boulder: a small round door, two round windows glowing warm yellow, a crooked little chimney and a tiny mailbox."+PG,'4:3',(240,190),'gprop'),
 # yard
 'bird':(SY+"A small plump songbird, a bluebird with an orange chest, perched upright, facing right."+P,'1:1',(40,40),'prop'),
 'bird_fly':(SY+"A small bluebird with an orange chest flying with both wings raised high above its back, facing right."+P,'1:1',(54,48),'prop'),
 'squirrel':(SY+"A grey squirrel with a big fluffy curled tail, running with its body stretched out, facing right."+P,'16:9',(84,48),'prop'),
 'bunny':(SY+"A small brown wild cottontail rabbit sitting up alert with its ears up, facing right."+P,'1:1',(60,62),'prop'),
 'kite':(SY+"A child's diamond-shaped kite in bright red and yellow with a long tail of colored ribbon bows, flying, seen from below at an angle."+P,'3:4',(110,170),'prop'),
 'butterfly':(SY+"A small butterfly with open pale yellow wings seen from above."+P,'1:1',(34,30),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b6/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, names): print(r)
