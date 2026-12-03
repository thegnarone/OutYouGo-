import sys, concurrent.futures as cf
from gen import gen
S="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
SI="Oil painting with rich saturated colors and lifelike detail, warm cozy indoor light, visible confident brushwork, classic storybook illustration style. "
P=" The object is shown alone from a straight side view, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No ground, no floor, no cast shadow on the background, no text, no people."
# name: (prompt, aspect, (w,h) of the game texture it replaces)
jobs={
 'sprinkler':(S+"A small brass garden lawn sprinkler head on a green metal spike base sitting in a little tuft of grass, not spraying."+P,'4:3',(80,60)),
 'bush':(S+"A big round leafy green garden bush, dense and full, wider than tall, with a few small white blossoms."+P,'3:2',(280,180)),
 'gate':(S+"A white wooden picket garden gate between two sturdy white square posts with pointed caps, closed, with a black iron latch and hinges, seen exactly from the front."+P,'1:1',(220,260)),
 'flatrock':(S+"A wide, low, flat-topped grey garden stone with a little moss, seen from the side at ground level."+P,'16:9',(120,64)),
 'mound':(S+"A small low heap of freshly dug loose brown garden soil, seen from the side at ground level."+P,'16:9',(110,44)),
 'pinwheel':(S+"A child's garden pinwheel toy on a tall thin wooden stick: four curled foil sails in red, yellow, blue and green around a center pin, seen from the front."+P,'9:16',(70,150)),
 'teddy':(S+"A well-loved soft brown teddy bear sitting upright, with button eyes, a stitched smile and a small red bow."+P,'1:1',(64,70)),
 'fridge':(SI+"A tall retro kitchen refrigerator in pale mint green with rounded corners, a chrome handle, and a few children's drawings and colorful magnets stuck on the door, seen exactly from the front."+P,'9:16',(170,320)),
 'stove':(SI+"A cozy cream-colored enamel kitchen stove with an oven door with a window, round knobs, and a steel kettle and a pan on the hob, seen exactly from the front."+P,'1:1',(200,210)),
 'table':(SI+"A sturdy rustic wooden kitchen table with four turned legs and a thick plank top, completely empty, seen exactly from the side so the top is a thin level line."+P,'16:9',(320,150)),
 'chest':(SI+"A wooden toy chest painted warm red with brass corners and a brass latch, lid closed, seen exactly from the front."+P,'4:3',(190,140)),
 'bookstand':(SI+"A low wooden book stand holding one big open children's sticker album facing the viewer, with colorful star and animal stickers on its pages, seen from the front."+P,'4:3',(170,150)),
 'basket':(SI+"A round woven wicker laundry basket with two handles, with a few colorful socks and a towel hanging over the rim, seen from the side."+P,'4:3',(170,130)),
 'sofa':(SI+"A comfy, slightly worn family sofa in warm mustard yellow fabric with fat cushions, a knitted blanket over one arm and a patterned pillow, seen exactly from the front."+P,'16:9',(380,200)),
 'lamp':(SI+"A tall floor lamp with a slender brass stand and a warm glowing cream fabric shade, switched on, seen from the side."+P,'9:16',(120,300)),
 'plant':(SI+"A leafy green houseplant with big glossy leaves in a terracotta pot, seen from the side."+P,'3:4',(120,190)),
 'vase_flowers':(SI+"A small blue ceramic vase holding a cheerful bunch of garden flowers: daisies, a sunflower and purple blooms."+P,'1:1',(90,90)),
 'frame':(SI+"A framed picture hanging flat, seen exactly from the front: a carved golden wooden frame around a small painting of green hills, a blue sky and a red kite."+P,'4:3',(130,110)),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar,_=jobs[n]
        for attempt in range(2):
            if gen(pr, f'b2/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, names): print(r)
