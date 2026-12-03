import sys, concurrent.futures as cf
from gen import gen
S="Oil painting with rich saturated colors and lifelike detail, soft magical glowing light, visible confident brushwork, classic storybook illustration style, a child's dream of outer space. "
P=" The object is shown alone from a straight side view, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure green (#00FF00) background. No ground, no cast shadow on the background, no text, no people."
ISL="A small floating moon-rock island for a storybook space world, seen exactly from the side: a perfectly flat level top surface dusted with pale moon dust and tiny craters, and a rounded rocky bowl-shaped underside tapering down, %s. Wider than tall."
jobs={
 'space_sky':(S+"A dreamy deep-space sky filling the whole picture, seen straight-on like a 2D side-scrolling game backdrop: rich indigo and violet space with glowing pink and teal nebula clouds, hundreds of twinkling stars, a big peach-colored ringed planet in the upper right, a pale lavender moon in the upper left and a small blue planet. The lower third is calmer and darker with only stars. No ground, no rockets, no people, no text.",'16:9',(1280,720),'full'),
 'moon_ground':(S+"A flat seamless texture of the moon's surface seen from the side at ground level, filling the whole picture edge to edge: soft pale lavender-grey moon dust with small shallow craters and pebbles, gently lit from above, slightly darker and more violet toward the bottom. No sky, no horizon, no stars, no objects, no text.",'4:3',(512,420),'tile'),
 'moon_a':(S+ISL%"in soft rose pink rock"+P,'21:9',(330,130),'gprop'),
 'moon_b':(S+ISL%"in soft mint and teal rock"+P,'21:9',(250,112),'gprop'),
 'moon_c':(S+ISL%"in soft lavender purple rock"+P,'21:9',(450,140),'gprop'),
 'moon_s':(S+ISL%"in warm golden sand-colored rock"+P,'16:9',(170,92),'gprop'),
 'dream_rocket':(S+"A charming retro toy rocket ship standing upright on three fins, ready for launch: a rounded white body with a red nose cone, red fins, one round blue porthole window with a brass rim, and a blue stripe. A child's cardboard rocket imagined real."+P,'3:4',(220,300),'gprop'),
 'alien_rock':(S+"A low rounded purple-blue moon boulder with small craters, wide and flat enough for a small creature to hide behind, seen from the side."+P,'16:9',(200,100),'gprop'),
 'lantern':(S+"A tall magical lantern on a slender brass stand with a round base: at the top a glass lantern house with a pointed brass roof holding a large five-pointed crystal star inside. The star is dark and unlit, the glass is dim grey-blue."+P,'9:16',(220,320),'gprop'),
 'lantern_lit':('', '9:16', (220,320), 'gprop'),
 'alien':(S+"A small, shy, friendly storybook alien creature standing upright facing the viewer: a round soft mint-teal body, big dark kind eyes, a tiny smile, two short antennae with little round tips, stubby arms and feet. Cute and gentle, not scary."+P,'1:1',(90,92),'gprop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b4/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, names): print(r)
