import sys, concurrent.futures as cf
from gen import gen
S="Oil painting with rich saturated colors and lifelike detail, warm glowing golden-hour sunset light coming from the right, visible confident brushwork, classic storybook illustration style. "
P=" The object is shown alone from a straight side view, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No ground, no cast shadow on the background, no text, no people."
G=" Everything above the rock skyline is a perfectly flat, uniform, solid pure green (#00FF00) background: no sky, no clouds, no sun. No text, no people."
# name: (prompt, aspect, (w,h), mode)   mode: prop | full | tile | gstrip
jobs={
 'desert_sky':(S+"A glorious wild-west desert sunset sky filling the whole picture, seen straight-on like a 2D side-scrolling game backdrop: deep violet at the top melting through magenta-pink and orange to glowing gold at the horizon, with long streaks of lit clouds. Along the very bottom, a low line of small, very distant hazy purple mesas. No ground in front, no cactus, no buildings, no people, no text. Evenly detailed from left to right, level horizon.",'16:9',(1280,720),'full'),
 'buttes':(S+"A long row of wild-west desert sandstone buttes and mesas seen straight-on like a 2D side-scrolling game layer: tall flat-topped red and orange rock towers with sunlit faces and purple shadows, joined by low rocky slopes, running across the full width of the image and filling it right down to the bottom edge."+G,'21:9',(1600,360),'gstrip'),
 'sand':(S+"A flat seamless texture of wild-west desert ground seen from the side at ground level, filling the whole picture edge to edge: packed warm orange-tan trail dirt with small pebbles, a few cracks and faint wagon ruts, lit by warm sunset light, slightly darker toward the bottom. No sky, no horizon, no plants, no objects, no text.",'21:9',(512,220),'tile'),
 'cactus':(S+"A tall green saguaro cactus with two upturned arms and a small pink flower on top."+P,'9:16',(150,280),'prop'),
 'cactus_small':(S+"A small round green barrel cactus with a few prickly-pear pads and tiny yellow flowers."+P,'1:1',(90,110),'prop'),
 'tumbleweed':(S+"A round dry tumbleweed, a loose ball of tangled pale brown twigs."+P,'1:1',(110,100),'prop'),
 'hay':(S+"One rectangular golden hay bale tied with two strings, seen exactly from the side so it is a neat box shape with flat top and flat sides."+P,'3:2',(170,110),'prop'),
 'cabin':(S+"A small old wild-west log cabin seen exactly from the front: round stacked logs, a plank door on the left, one window glowing warm yellow from a lamp inside, a wooden shingle gable roof and a stone chimney."+P,'4:3',(460,360),'prop'),
 'pony':(S+"A friendly chestnut-brown pony with a cream mane and tail, a white blaze, a small western saddle and a red saddle blanket, standing still, seen exactly from the side facing right."+P,'4:3',(230,200),'prop'),
 'campfire':(S+"A campfire ready to light: a ring of round grey stones with a neat stack of logs and kindling in the middle, not burning, no flames."+P,'4:3',(180,150),'prop'),
 'mill_tower':(S+"The tall wooden lattice tower of an old western farm windmill water pump, with crossed timber braces, standing on four legs, seen from the front. Only the tower: no wheel, no blades, no tail vane on top."+P,'9:16',(200,420),'prop'),
 'mill_wheel':(S+"The round metal fan wheel of an old western farm windmill, seen exactly from the front as a perfect circle: many pale weathered metal blades radiating from a central hub with an outer ring. Only the wheel, no tower."+P,'1:1',(220,220),'prop'),
 'wagon_west':(S+"An old-west covered wagon (prairie schooner) seen exactly from the side: wooden box body, four big spoked wooden wheels, a tall arched cream canvas cover on wooden hoops, and a wooden tongue pole at the front."+P,'4:3',(400,290),'prop'),
 'trough':(S+"A long weathered wooden water trough for horses, full of blue water to the brim, with an old iron hand pump standing at its left end, seen from the side."+P,'3:2',(240,150),'prop'),
 'boulder':(S+"A big rounded desert sandstone boulder with a flat top, warm orange with purple shadows, seen from the side at ground level."+P,'16:9',(260,150),'prop'),
 'rocking_horse':(S+"A child's old-fashioned wooden rocking horse seen exactly from the side facing right: a white dappled horse with a brown mane and tail, a red saddle, on curved wooden rockers."+P,'1:1',(260,230),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b3/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, names): print(r)
