import sys, concurrent.futures as cf
from gen import gen
SY="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
SH="Oil painting with rich saturated colors and lifelike detail, warm cozy indoor lamp light, visible confident brushwork, classic storybook illustration style. "
P=" Shown alone from a straight side view at eye level, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No ground, no grass, no floor, no cast shadow on the background, no text, no people, no animals."
jobs={
 'ag_hoop':(SY+"A backyard dog agility tire jump seen exactly from the front of its frame so the hoop is edge-on to travel: a big red and white striped ring hanging in the middle of a simple blue wooden frame with two feet."+P,'3:4',(150,200),'prop'),
 'ag_tunnel':(SY+"A blue fabric dog agility play tunnel with yellow hoops, lying straight like one long horizontal tube seen exactly from the side, the dark round openings at the far left and far right ends."+P,'21:9',(320,112),'prop'),
 'ag_hurdle':(SY+"A dog agility bar jump: two short white upright posts with red stripes and one red and white striped horizontal pole resting between them, low to the ground."+P,'1:1',(130,110),'prop'),
 'ag_plank':(SY+"One long flat wooden plank painted sunny yellow with blue painted ends, seen exactly from the side so it is a long thin perfectly horizontal bar."+P,'21:9',(330,34),'prop'),
 'ag_poles':(SY+"Dog agility weave poles: six tall slim upright poles with red and white stripes standing evenly spaced in one straight row on a thin flat base bar."+P,'16:9',(280,150),'prop'),
 'ag_table':(SY+"A low square dog agility pause table: a sturdy low wooden platform painted bright blue with short legs."+P,'16:9',(160,64),'prop'),
 'ag_flag':(SY+"A black and white checkered racing flag waving on a tall wooden pole."+P,'3:4',(100,170),'prop'),
 'ag_kit':(SY+"A tidy pile of backyard dog agility gear: a red and white striped hoop leaning up, three orange cones, a folded blue fabric tunnel and a few striped poles."+P,'4:3',(230,160),'prop'),
 'ft_cushion':(SH+"One square sofa seat cushion in mustard yellow woven fabric with piped edges, seen straight from the front, plump."+P,'1:1',(118,108),'prop'),
 'ft_cushion2':(SH+"One rectangular sofa back cushion in dusty blue fabric, seen straight from the front, plump, wider than tall."+P,'16:9',(150,88),'prop'),
 'ft_pillow':(SH+"One soft white bed pillow with a pale striped pillowcase, seen from the side, plump."+P,'16:9',(130,76),'prop'),
 'ft_chair':(SH+"A simple wooden dining chair with a ladder back, seen exactly from the side, facing right."+P,'9:16',(110,200),'prop'),
 'ft_broom':(SH+"A household broom with a long straight wooden handle and a straw brush head, standing perfectly upright with the brush at the bottom."+P,'9:16',(52,250),'prop'),
 'ft_flashlight':(SH+"A chunky red plastic kid's flashlight seen from the side, pointing to the right, switched on with a warm glowing lens."+P,'16:9',(96,54),'prop'),
 'ft_lights':(SH+"A string of warm glowing fairy lights with little round coloured bulbs, hanging in one gentle swag from left to right."+P,'21:9',(320,70),'prop'),
 'ft_pile':(SH+"A cozy heap of sofa cushions, bed pillows and a folded red plaid blanket piled on top of each other, with a flashlight on top."+P,'4:3',(240,160),'prop'),
 'ft_couch':(SH+"A cozy old three-seat sofa in olive green fabric with rolled arms and wooden feet, seen straight from the front, with its seat cushions and back cushions taken off so the bare frame shows."+P,'16:9',(440,210),'prop'),
 'ft_blanket_a':(SH+"A flat close-up of red and cream tartan plaid wool blanket fabric filling the whole picture edge to edge, seen straight on, with a fringe of tassels along the bottom edge only. No background visible.",'21:9',(512,150),'full'),
 'ft_blanket_b':(SH+"A flat close-up of a child's bed sheet fabric in deep blue with yellow stars and moons printed on it, filling the whole picture edge to edge, seen straight on, with a neat hem along the bottom edge only. No background visible.",'21:9',(512,150),'full'),
 'tb_finish':(SH+"A toy race track finish gate: an arch made of two red plastic posts with a black and white checkered banner across the top, seen straight from the front."+P,'1:1',(170,170),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b8/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(7) as ex:
        for r in ex.map(run,names): print(r)
