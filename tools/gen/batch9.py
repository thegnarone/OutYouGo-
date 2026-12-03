import sys, concurrent.futures as cf
from gen import gen
ST="Oil painting with rich saturated colors and lifelike detail, bright tropical sunlight, visible confident brushwork, classic storybook illustration style. Seen from directly above, a straight top-down bird's-eye view like a painted game map. "
SS="Oil painting with rich saturated colors and lifelike detail, warm golden tropical sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
P=" Shown alone, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No cast shadow on the background, no text."
PS=" Shown alone from a straight side view at eye level, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No water, no sea, no cast shadow on the background, no text, no people."
jobs={
 'sea_tile':(ST+"Open ocean water filling the whole picture edge to edge: deep turquoise and blue sea with gentle painted swells and small soft flecks of foam, even all over. No land, no boats, no horizon.",'1:1',(512,512),'full'),
 'isl_palm':(ST+"A small round tropical island: a ring of golden sand, a cluster of palm trees with coconuts in the middle, a few rocks, with a thin band of pale turquoise shallows and white surf all around its shore."+P,'4:3',(460,360),'prop'),
 'isl_shell':(ST+"A crescent-shaped sandbar island of pale golden sand covered with big colorful seashells and orange starfish, with a thin band of pale turquoise shallows and white surf around its shore."+P,'4:3',(420,310),'prop'),
 'isl_port':(ST+"A bigger green island with a tiny toy-like harbor town: a handful of red-roofed houses, market stalls with striped awnings, a white lighthouse, palm trees, a sandy beach and a long wooden dock sticking out into the water on the left side, with a thin band of pale turquoise shallows around its shore."+P,'4:3',(680,520),'prop'),
 'isl_rock':(ST+"Three craggy grey sea rocks close together with white surf foaming around them and two seagulls sitting on top."+P,'4:3',(240,190),'prop'),
 'ship_top':(ST+"A child's homemade toy pirate ship pointing to the right: a simple wooden boat hull made of planks with a pointed bow on the right, a plank deck, one white bedsheet sail on a broom mast seen from above, a tiny red flag and a little toy cannon at the bow. No people."+P,'3:2',(170,110),'prop'),
 'pirate_top':(ST+"A plush stuffed-toy pirate ship pointing to the left: a soft fabric boat hull in brown corduroy with stitched seams and button decorations, a pointed bow on the left, and patchwork fabric sails in purple and orange seen from above. No people."+P,'3:2',(170,110),'prop'),
 'bottle':(ST+"A green glass bottle with a cork and a rolled paper message inside, floating, lying on its side."+P,'3:2',(64,44),'prop'),
 'ship_side':(SS+"A child's homemade pirate ship facing right: the hull is built from a wooden backyard sandbox with plank sides and a pointed plank bow added on the right, a wooden broom stands as the mast with a big white bedsheet sail with a hand-painted red star, rope rigging, a tiny red flag on top and a little toy cannon at the bow. The flat deck is empty. The hull is cut off in a straight flat line along the bottom."+PS,'1:1',(540,500),'prop'),
 'pirate_side':(SS+"A plush stuffed-toy pirate ship facing left: a soft fabric hull of brown corduroy with stitched seams and big button portholes, a pointed bow on the left, patchwork fabric sails in purple and orange on a wooden mast, and a small flag with a teddy bear face on it. The flat deck is empty. The hull is cut off in a straight flat line along the bottom."+PS,'1:1',(540,500),'prop'),
 'teddy_captain':(SS+"A plush teddy bear stuffed toy dressed as a friendly pirate captain: soft brown fur with stitched seams, a big blue captain's hat with a gold button, a felt eye patch, a little red coat, holding a white bed pillow in one paw like a sword, standing upright, facing left with a cheeky smile."+PS,'3:4',(230,290),'prop'),
 'sock_monkey':(SS+"A sock monkey stuffed toy dressed as a pirate deckhand: grey knitted sock body with red lips, a red and white striped bandana on its head, a striped shirt, holding a small cushion in one hand, standing upright, facing left, cheeky and friendly."+PS,'3:4',(170,240),'prop'),
 'battle_bg':(SS+"A calm tropical sea seen from a boat at golden hour: a wide sky with big billowing clouds lit pink and gold, a far horizon with one tiny distant island, and gentle blue-green waves filling the lower third of the picture. No ships, no people.",'16:9',(1280,720),'full'),
 'port_bg':(SS+"A cheerful toy-like island harbor market seen from the wooden dock: in the middle a market stall with a red and white striped awning run by a friendly stuffed-toy elephant shopkeeper in an apron standing behind the counter, crates of coconuts, baskets of seashells and jars of cookies on the counter, palm trees, red-roofed houses and a white lighthouse behind, blue sea on the left. No text, no signs with writing, no people.",'16:9',(1280,720),'full'),
 'g_coconut':(SS+"One brown coconut with a little green palm leaf."+PS,'1:1',(72,72),'prop'),
 'g_shell':(SS+"One big spiral seashell in cream and orange."+PS,'1:1',(72,72),'prop'),
 'g_cookie':(SS+"One big round chocolate chip cookie. The background is one perfectly flat, even, solid magenta colour with no glow, no gradient and no light rays."+PS,'1:1',(72,72),'prop'),
 'g_coin':(SS+"One shiny gold coin with a star stamped on it, seen from the front."+PS,'1:1',(64,64),'prop'),
 'upg_sail':(SS+"A big white canvas ship's sail on a short wooden spar, billowing in the wind, with a red star painted on it."+PS,'1:1',(110,110),'prop'),
 'upg_cannon':(SS+"A small toy ship's cannon made of wood and brass on a little wheeled carriage, facing right, with three red rubber balls stacked beside it. The background is one perfectly flat, even, solid magenta colour with no glow, no gradient and no light rays."+PS,'4:3',(120,96),'prop'),
 'pirate_mast':(SS+"A wooden broom standing perfectly upright as a ship's mast, brush end at the bottom, with a white bedsheet tied to it as a square sail with a hand-painted red star, a short wooden crossbar, a few ropes and a tiny red paper flag at the very top."+PS,'3:4',(250,340),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b9/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(7) as ex:
        for r in ex.map(run,names): print(r)
