import sys, concurrent.futures as cf
from gen import gen
S="A real wax crayon drawing made by a happy six year old child on cream construction paper, then cut out neatly with scissors so it is one flat paper shape. Thick waxy crayon strokes with visible grain, bold wobbly outlines, uneven colouring-in that goes a little outside the lines. Charming and bright. Photographed flat from directly above in even light. "
P=" The cut-out paper shape is shown alone, centered, completely visible with a margin, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No drop shadow, no text, no letters, no numbers, no hands, no crayons or other objects in view."
C="A round paper circle with a thick wobbly orange crayon ring drawn around its edge"
jobs={
 'ui_btn':(S+C+" and pale yellow crayon scribbled lightly inside. Nothing else drawn on it."+P,'1:1',(128,128),'prop'),
 'ui_btn_pause':(S+C+", pale yellow scribble inside, and two thick dark brown crayon upright bars side by side in the middle like a pause sign."+P,'1:1',(128,128),'prop'),
 'ui_btn_sound':(S+C+", pale yellow scribble inside, and in the middle a simple dark brown crayon drawing of a loudspeaker with three curved sound lines coming out of it."+P,'1:1',(128,128),'prop'),
 'ui_btn_mute':(S+C+", pale yellow scribble inside, and in the middle a simple dark brown crayon drawing of a loudspeaker with a red crayon X next to it."+P,'1:1',(128,128),'prop'),
 'ui_btn_full':(S+C+", pale yellow scribble inside, and in the middle four small dark brown crayon arrows pointing outward to the four corners."+P,'1:1',(128,128),'prop'),
 'ui_btn_jump':(S+"A round paper circle coloured in with sky blue crayon scribble, with a thick dark blue wobbly crayon ring around its edge and one big fat white-and-yellow crayon arrow pointing straight up in the middle."+P,'1:1',(160,160),'prop'),
 'ui_btn_act':(S+"A round paper circle coloured in with sunny yellow crayon scribble, with a thick wobbly red crayon ring around its edge. Nothing else drawn on it."+P,'1:1',(168,168),'prop'),
 'ui_btn_heart':(S+"A round paper circle coloured in with light pink crayon scribble, with a thick wobbly red crayon ring around its edge and one big red crayon heart in the middle."+P.replace('magenta (#FF00FF)','green (#00FF00)'),'1:1',(112,112),'gprop'),
 'ui_hand':(S+"A child's hand print shape, an open hand with five spread fingers, coloured in red crayon with a dark red outline."+P,'1:1',(120,120),'prop'),
 'ui_star':(S+"A big five-pointed star coloured in bright yellow crayon with an orange crayon outline and a simple smiling face drawn on it."+P,'1:1',(160,160),'prop'),
 'arrow':(S+"A fat arrow pointing to the right, coloured in yellow crayon with an orange crayon outline."+P,'3:2',(70,50),'prop'),
 'pill':(S+"A long horizontal strip of paper with fully rounded ends like a pill, plain cream inside, with a thick wobbly orange crayon line drawn all the way around its edge. Nothing else drawn on it."+P,'21:9',(320,90),'prop'),
 'ui_bubble':(S+"A paper rectangle with rounded corners, plain cream inside, with a thick wobbly dark brown crayon line drawn all the way around its edge. Nothing else drawn on it."+P,'16:9',(320,180),'prop'),
 'panel':(S+"A large rectangular sheet of cream construction paper. A thick wobbly crayon border runs all the way around near its edge in bands of red, orange, yellow, green and blue. Small crayon doodles sit only in the corners: a sun, a star, a flower and a heart. Two short strips of beige masking tape hold the top corners. The whole middle is plain empty cream paper."+P,'16:9',(960,600),'prop'),
 'card':(S+"A tall rectangular paper card with rounded corners, plain white inside, with a thick wobbly sky blue crayon line drawn all the way around its edge. Nothing else drawn on it."+P,'3:4',(260,320),'prop'),
 'slot':(S+"A small square of paper with rounded corners, plain pale cream inside, with a wobbly green crayon line drawn around its edge. Nothing else drawn on it."+P,'1:1',(120,120),'prop'),
 'ui_stick':(S+"A round paper circle, plain cream inside, with a thick wobbly sky blue dashed crayon ring around its edge and four small blue crayon arrows near the edge pointing up, down, left and right. The middle is empty."+P,'1:1',(180,180),'prop'),
 'ui_knob':(S+"A round smiling sun face: a paper circle coloured in bright yellow crayon with an orange outline, two dot eyes, a big smile and rosy cheeks. No rays."+P,'1:1',(84,84),'prop'),
 'ui_banner':(S+"A wide paper ribbon banner with swallow-tail ends, plain cream in the middle, with a thick wobbly red crayon outline and little yellow crayon stars drawn only at the two ends. The middle is empty."+P,'21:9',(620,170),'prop'),
 'ui_map':("A real wax crayon treasure map drawn by a happy six year old child, filling a whole sheet of cream construction paper, seen flat from directly above. Thick waxy crayon strokes, bold wobbly shapes, bright colours. From left to right, with clear space between them and joined by one dotted red crayon path: a little house with a red roof; a bedroom bunk bed; a green back yard with a big tree and a picket fence; a rocket flying by a yellow moon with stars on a dark blue scribbled patch; and an orange desert with a green cactus and a brown cowboy hat. A compass rose doodle in one corner. No text, no letters, no numbers anywhere.",'16:9',(900,506),'full'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b7/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(run,names): print(r)
