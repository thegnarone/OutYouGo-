import sys, concurrent.futures as cf
from gen import gen
SI="Oil painting with rich saturated colors and lifelike detail, warm cozy indoor light, visible confident brushwork, classic storybook illustration style. "
S="Oil painting with rich saturated colors and lifelike detail, warm golden late-afternoon sunlight coming from the upper right, visible confident brushwork, classic storybook illustration style. "
P=" The object is shown alone, centered, completely visible with a margin around it, on a perfectly flat, uniform, solid pure magenta (#FF00FF) background. No floor, no cast shadow on the background, no text, no people, no logos."
CAR=SI+"A small original die-cast metal toy car for a child's collection, %s. Chunky friendly toy proportions with slightly oversized black rubber wheels and shiny metal hubs, glossy enamel paint with small chips from play. Seen exactly from the side in profile, facing right, perfectly level. No brand names, no logos, no badges, no numbers, no lettering."+P
jobs={
 'box_closed':(S+"A big cardboard moving box that children have turned into a play rocket ship: the box stands upright and its four top flaps are folded up and taped together with brown packing tape into a pointed pyramid nose cone pointing straight up. A child's red crayon drawing of a rocket on the front side, two triangular cardboard fins taped to the bottom corners, a round porthole window cut into the side. Seen from a straight side view."+P,'3:4',(200,270),'prop'),
 'house_floor':(SI+"A seamless texture of a warm honey oak hardwood floor seen from a low side angle, filling the whole picture edge to edge: the floor is shown flat and straight-on like a 2D game ground tile, with every plank running exactly horizontally from the left edge to the right edge in perfectly parallel level rows, about six rows of boards, staggered end joints, visible oak grain, a few knots and thin dark gaps between boards, a soft satin sheen. No perspective, no diagonal lines. Evenly lit, no furniture, no walls, no objects, no rug, no text.",'21:9',(768,200),'mfull'),
 'house_wall':(SI+"A seamless flat texture of an old-fashioned cozy living room wallpaper filling the whole picture edge to edge, seen exactly straight-on: warm cream wallpaper with a soft, pale, small repeating leaf-and-sprig pattern in muted sage green and butter yellow. Evenly lit, completely flat, no furniture, no frames, no windows, no floor, no shadows, no text.",'1:1',(512,512),'mfull'),
 'house_wall_low':(SI+"A seamless straight-on texture of the lower part of a cozy living room wall, filling the whole picture edge to edge: white painted wooden wainscot panelling with evenly spaced recessed rectangular panels, a rounded chair rail moulding along the very top edge and a plain baseboard along the very bottom edge. Evenly lit, completely flat and level, no floor, no furniture, no text.",'21:9',(640,150),'mfull'),
 'window':(SI+"A cozy house window seen exactly from the front from inside the room: a white painted wooden frame with four panes and a deep sill, simple pale yellow curtains tied back at both sides, and through the glass a sunny garden with a green tree and blue sky. A small potted plant on the sill."+P,'1:1',(250,240),'prop'),
 'rug':(SI+"A large oval braided rag rug in warm reds, creams and soft blues, lying flat on the floor and seen from a very low side angle so it appears as a wide thin flattened oval."+P,'21:9',(420,40),'prop'),
 'door_in':(SI+"The inside of a house back door seen exactly from the front: a sturdy wooden door painted soft sage green with a nine-pane glass window in its top half showing a sunny garden, a brass doorknob, set in a white painted door frame, with a small coir doormat at its foot."+P,'9:16',(190,320),'prop'),
 'shelf':(SI+"A sturdy low wooden bookcase in warm oak seen exactly from the front: an open rectangular frame with exactly two wide open shelves, one above the other, both completely empty, with a plain pale back panel. Wider than tall."+P,'4:3',(300,230),'prop'),
 'doorway':(SI+"An open interior doorway of a cozy house seen exactly from the front: a white painted wooden door frame with no door in it, and through the opening a dim, warm hallway with a honey oak floor and a little framed picture on the far wall."+P,'9:16',(190,330),'prop'),
 'bunk':(SI+"A sturdy wooden bunk bed for two young brothers seen exactly from the front long side: warm oak frame, a ladder at the right end, safety rail on the top bunk. The top bunk has a red blanket with a rocket pattern and a pillow at the left; the bottom bunk has a blue striped blanket, a pillow at the left and a small teddy bear. Both beds are neatly made and empty."+P,'4:3',(460,380),'prop'),
 'car_shelf':(SI+"A child's wooden wall-mounted display case for a toy car collection, seen exactly from the front: an oak frame with three rows of small square cubbyholes, completely empty, with a warm painted back panel. Below it a low wooden toy table."+P,'3:4',(260,330),'prop'),
 'dresser':(SI+"A child's bedroom dresser seen exactly from the front: a chunky wooden chest of three drawers painted soft blue with round wooden knobs, and on top a small globe, a glowing star-shaped night light and a stack of picture books."+P,'3:4',(210,260),'prop'),
 'toybin':(SI+"A big canvas toy bin overflowing with toys: wooden blocks, a toy dinosaur, a ball, a toy train and a stuffed rabbit, seen from the side."+P,'4:3',(190,150),'prop'),
 'poster':(SI+"A child's bedroom wall poster pinned up with four thumbtacks, seen exactly from the front: a hand-painted picture of a red rocket flying past a yellow moon and stars on deep blue. No words, no letters."+P,'3:4',(130,170),'prop'),
 'playmat':(SI+"A child's play rug with grey roads, a roundabout, green fields and little painted houses printed on it, lying flat on the floor and seen from a very low side angle so it appears as a wide thin flattened rectangle."+P,'21:9',(460,44),'prop'),
 'race_bg':(SI+"A boys' bedroom seen from a small child's eye level near the floor, as a wide backdrop for a toy car race: a warm honey oak plank floor filling the lower third, a cream wall with white wainscot behind, a wooden bunk bed far at the left, a blue dresser and a toy bin far at the right, a sunny window, soft and slightly out of focus so toys in front will stand out. The middle of the picture is open and uncluttered. No people, no cars, no track, no text.",'16:9',(1280,720),'full'),
 'blocks':(SI+"A small wobbly tower of colorful wooden toy building blocks: cubes, a cylinder, a triangle and an arch in red, blue, yellow and green, stacked five high, seen from the side."+P,'3:4',(120,170),'prop'),
 'car_red':(CAR%"a bright red open-wheel style race car with a low pointed nose and a small rear wing",'16:9',(110,56),'prop'),
 'car_blue':(CAR%"a sturdy royal blue pickup truck with a short open bed",'16:9',(110,56),'prop'),
 'car_yellow':(CAR%"a sunny yellow dump truck with a tipping bucket at the back",'16:9',(110,60),'prop'),
 'car_green':(CAR%"a leaf green boxy little delivery truck with a square cargo box and a roof rack, an invented design that does not look like any real vehicle model",'16:9',(110,56),'prop'),
 'car_orange':(CAR%"an orange hot rod with a big exposed chrome engine at the front and painted yellow flames along its side",'16:9',(110,56),'prop'),
 'car_purple':(CAR%"a purple ice cream truck with a striped pink awning over a side serving window and a big plastic ice cream cone on its roof, an invented design that does not look like any real vehicle model",'16:9',(110,60),'prop'),
 'car_white':(CAR%"a white and red ambulance-style rescue van with a small red light on the roof",'16:9',(110,60),'prop'),
 'car_silver':(CAR%"a silver futuristic wedge-shaped rocket car with a clear bubble canopy, tail fins and a round jet nozzle at the back, an invented design that does not look like any real car model",'16:9',(110,56),'prop'),
 'car_fire':(CAR%"a red fire engine with a silver ladder on top",'16:9',(120,60),'prop'),
 'car_monster':(CAR%"a teal monster truck with huge knobbly tires and a high body",'4:3',(110,84),'prop'),
}
if __name__=='__main__':
    names=sys.argv[1:] or list(jobs)
    def run(n):
        pr,ar=jobs[n][:2]
        for attempt in range(2):
            if gen(pr, f'b5/{n}.png', 'gemini-3.1-flash-image', ar): return n
        return n+' FAILED'
    with cf.ThreadPoolExecutor(8) as ex:
        for r in ex.map(run, names): print(r)
