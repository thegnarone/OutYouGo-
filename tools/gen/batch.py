import sys, concurrent.futures as cf
from gen import gen
S="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
P=" The object is shown alone from a straight side view, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No ground, no cast shadow on the background, no text, no people."
jobs={
 'far': (S+"A wide panoramic landscape seen straight-on like a 2D side-scrolling game backdrop: deep blue sky with warm sunlit cumulus clouds in the top half, distant blue-green mountains, and below them a continuous line of full, leafy summer trees and garden shrubs filling the lower third all the way to the bottom edge. No fence, no lawn, no buildings, no people, no text. Evenly detailed from left to right, level horizon.", '21:9'),
 'fence': (S+"A long straight white wooden picket fence seen exactly from the front, running perfectly level across the entire width of the image at mid height, with a few flowering shrubs and hostas at its base, and a flat mown green lawn with soft dappled shadows filling the bottom third in front of it. Everything above and behind the fence, visible over it and between its pickets, is a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No sky, no trees behind, no people, no text. Evenly detailed left to right.", '16:9'),
 'tree': (S+"A big old oak tree with a thick textured trunk, strong roots, one sturdy horizontal branch reaching out to the right, and a broad, full, leafy green canopy with sunlit highlights."+P, '3:4'),
 'house': (S+"The back corner of a cozy two-storey family house with pale cream clapboard siding, seen flat from the front: a teal blue back door with a window and brass knob on the left with one stone step, a window with a flower box, a porch light, and the edge of a red shingle roof at the top. The wall fills most of the frame."+P, '4:3'),
 'wagon': (S+"A classic child's red metal pull wagon with four black rubber wheels and a long black handle tilted up."+P, '4:3'),
 'sandbox': (S+"A low square wooden children's sandbox filled with pale sand, seen from the side at ground level, with a small red bucket and a blue toy shovel in the sand."+P, '16:9'),
 'box': (S+"An ordinary large brown cardboard moving box standing open with its four top flaps sticking up, with a child's wobbly crayon drawing of a red rocket ship on the front, some packing tape, and a cardboard paper-towel tube taped to one side."+P, '1:1'),
 'tire': (S+"An old black rubber car tire hanging vertically from a single thick rope that goes straight up to the top edge of the image, as a tire swing, seen from the front so the round hole is visible."+P, '9:16'),
 'dogbed': (S+"A soft round plush dog bed in warm grey with a tartan blanket rumpled inside, seen from the side at ground level."+P, '16:9'),
}
names=sys.argv[1:] or list(jobs)
def run(n):
    pr,ar=jobs[n]
    for attempt in range(2):
        if gen(pr, f'{n}.png', 'gemini-3.1-flash-image', ar): return n
    return n+' FAILED'
with cf.ThreadPoolExecutor(5) as ex:
    for r in ex.map(run, names): print(r)
