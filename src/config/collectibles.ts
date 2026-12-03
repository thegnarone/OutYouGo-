// Data-driven collectibles. Add an entry here (plus an icon shape in art/icons.ts or a
// PNG with the key `col_<id>`) and place it in a scene with addPickup('<id>', x, y).

export type Category = 'bug' | 'rock' | 'trinket' | 'space' | 'cowboy' | 'car';
export type Display = 'jars' | 'shelf' | 'box' | 'garage';

export interface CollectibleDef {
  id: string;
  name: string;
  category: Category;
  fact: string;
  rare?: boolean;
  /** icon recipe for the procedural placeholder art */
  icon: { shape: string; colors: string[] };
}

export const COLLECTIBLES: CollectibleDef[] = [
  // ---- bugs (yard)
  { id: 'ladybug', name: 'Ladybug', category: 'bug', fact: 'Ladybugs eat the tiny bugs that hurt plants. Gardeners love them!', icon: { shape: 'ladybug', colors: ['#c94f3d'] } },
  { id: 'monarch', name: 'Monarch Butterfly', category: 'bug', fact: 'Monarch butterflies fly thousands of miles to stay warm in winter.', icon: { shape: 'butterfly', colors: ['#e8973f'] } },
  { id: 'rolypoly', name: 'Roly-Poly', category: 'bug', fact: 'Roly-polies curl into a ball when they feel shy. They breathe with gills, like a crab!', icon: { shape: 'rolypoly', colors: ['#7d8590'] } },
  { id: 'grasshopper', name: 'Grasshopper', category: 'bug', fact: 'A grasshopper can jump twenty times the length of its own body.', icon: { shape: 'grasshopper', colors: ['#8fae5b'] } },
  { id: 'snail', name: 'Garden Snail', category: 'bug', fact: 'A snail carries its house on its back and has thousands of tiny teeth.', icon: { shape: 'snail', colors: ['#c9a36b', '#e2c9a4'] } },
  { id: 'firefly', name: 'Firefly', category: 'bug', rare: true, fact: 'Fireflies make light in their tummies to say hello to each other. They come out at dusk.', icon: { shape: 'firefly', colors: ['#f4e07a'] } },
  { id: 'cicada', name: 'Cicada Shell', category: 'bug', rare: true, fact: 'When a cicada grows up it climbs out of its old skin and leaves it on a tree.', icon: { shape: 'cicada', colors: ['#c79a5a'] } },
  // ---- rocks (yard)
  { id: 'quartz', name: 'Quartz', category: 'rock', fact: 'Quartz is one of the most common crystals on Earth. It sparkles in the sun.', icon: { shape: 'crystal', colors: ['#efe6f2', '#d9c8e6'] } },
  { id: 'riverstone', name: 'River Stone', category: 'rock', fact: 'Water tumbled this stone for many, many years until it was smooth.', icon: { shape: 'rock', colors: ['#8b98a3', '#b9c3c9'] } },
  { id: 'granite', name: 'Granite', category: 'rock', fact: 'Granite is melted rock that cooled very slowly deep underground.', icon: { shape: 'speckle', colors: ['#c9a9a0', '#5a4a48'] } },
  { id: 'mica', name: 'Mica', category: 'rock', rare: true, fact: 'Mica peels into thin, shiny sheets like the pages of a book.', icon: { shape: 'layers', colors: ['#c8b98a', '#efe3b8'] } },
  { id: 'geode', name: 'Geode', category: 'rock', rare: true, fact: 'A geode looks plain on the outside but hides sparkly crystals inside.', icon: { shape: 'geode', colors: ['#8a7f78', '#a98fd0'] } },
  // ---- trinkets (yard)
  { id: 'marble', name: 'Glass Marble', category: 'trinket', fact: 'Glass is made by melting sand until it glows. This marble was sand once!', icon: { shape: 'marble', colors: ['#6fb3c9', '#f2b78f'] } },
  { id: 'dino', name: 'Toy Triceratops', category: 'trinket', fact: 'Triceratops means "three-horned face". It ate plants, not people.', icon: { shape: 'dino', colors: ['#8fae7a'] } },
  { id: 'oldkey', name: 'Old Key', category: 'trinket', rare: true, fact: 'Nobody knows what this old key opens. Maybe a treasure chest?', icon: { shape: 'key', colors: ['#b98f4a'] } },
  { id: 'bottlecap', name: 'Bottle Cap', category: 'trinket', fact: 'Count the bumps around the edge. Most bottle caps have exactly twenty-one.', icon: { shape: 'cap', colors: ['#c9785a', '#f4ead6'] } },
  { id: 'acorn', name: 'Acorn', category: 'trinket', rare: true, fact: 'One little acorn can grow into a giant oak tree that lives for hundreds of years.', icon: { shape: 'acorn', colors: ['#b98a5e', '#7a5a3c'] } },
  // ---- space world
  { id: 'moonrock', name: 'Moon Rock', category: 'space', fact: 'The real Moon is covered in gray dust and rocks. Astronauts brought some home.', icon: { shape: 'rock', colors: ['#b9b3c9', '#dcd6e8'] } },
  { id: 'starshard', name: 'Star Shard', category: 'space', fact: 'Stars look tiny, but they are giant balls of glowing gas, just like our Sun.', icon: { shape: 'star', colors: ['#f6d77a'] } },
  { id: 'spacecrystal', name: 'Space Crystal', category: 'space', rare: true, fact: 'Tiny green crystals have been found inside real rocks that fell from space.', icon: { shape: 'crystal', colors: ['#a8e0c0', '#6fc0a0'] } },
  { id: 'cometice', name: 'Comet Ice', category: 'space', rare: true, fact: 'Comets are giant snowballs of ice and dust. They grow long tails near the Sun.', icon: { shape: 'ice', colors: ['#bfe3ee', '#e8f6fa'] } },
  { id: 'glowpebble', name: 'Glow Pebble', category: 'space', rare: true, fact: 'A thank-you gift from a shy friend. Being gentle helps shy friends feel safe.', icon: { shape: 'pebble', colors: ['#9fe0c8'] } },
  { id: 'meteornugget', name: 'Meteor Nugget', category: 'space', rare: true, fact: 'Shooting stars are tiny space rocks that glow as they zoom through the air.', icon: { shape: 'speckle', colors: ['#7a6a66', '#f2b05a'] } },
  { id: 'ringcharm', name: 'Ring Charm', category: 'space', rare: true, fact: "Saturn's rings are made of ice and rock. Some pieces are as small as sand.", icon: { shape: 'ring', colors: ['#e8c98a', '#d9a8a0'] } },
  { id: 'stardust', name: 'Jar of Stardust', category: 'space', rare: true, fact: 'You are made of stardust! The stuff in your body was made inside old stars.', icon: { shape: 'jar', colors: ['#f6d77a'] } },
  { id: 'starmap', name: 'Star Map', category: 'space', rare: true, fact: 'Long ago, people connected the stars into pictures and told stories about them.', icon: { shape: 'map', colors: ['#3d4a78'] } },
  // ---- cowboy world
  { id: 'horseshoe', name: 'Lucky Horseshoe', category: 'cowboy', fact: 'Horseshoes protect a horse\'s hooves, like shoes protect your feet. People hang them up for luck.', icon: { shape: 'horseshoe', colors: ['#9aa0a8'] } },
  { id: 'sheriffstar', name: 'Sheriff Star', category: 'cowboy', fact: 'Long ago a sheriff wore a star badge so everyone knew who would help keep the town safe.', icon: { shape: 'badge', colors: ['#e2b84a'] } },
  { id: 'arrowhead', name: 'Arrowhead', category: 'cowboy', rare: true, fact: 'People who lived here long ago shaped stones like this by chipping them very carefully.', icon: { shape: 'arrowhead', colors: ['#8a8078', '#b8aea4'] } },
  { id: 'goldnugget', name: 'Gold Nugget', category: 'cowboy', rare: true, fact: 'Gold never rusts. Miners searched in rivers and dirt for little shiny nuggets like this.', icon: { shape: 'speckle', colors: ['#e8b83a', '#a87a1a'] } },
  { id: 'desertrose', name: 'Desert Rose', category: 'cowboy', rare: true, fact: 'A desert rose is a rock made of crystals that grew in the sand into the shape of a flower.', icon: { shape: 'layers', colors: ['#d9a07a', '#f2d0b0'] } },
  { id: 'feather', name: 'Hawk Feather', category: 'cowboy', fact: 'Hawks ride warm air high above the desert and can spot a mouse from far away.', icon: { shape: 'feather', colors: ['#8a5a3a', '#e2c9a0'] } },
  // ---- toy cars (hidden in every zone, raced down the ramp in the bedroom)
  { id: 'car_red', name: 'Red Zinger', category: 'car', fact: 'Race cars sit very low to the ground so the air slides over them and they can go faster.', icon: { shape: 'car', colors: ['#d23a2a'] } },
  { id: 'car_blue', name: 'Blue Hauler', category: 'car', fact: 'A pickup truck has an open bed in the back for carrying big things, like hay or a bicycle.', icon: { shape: 'car', colors: ['#2f55b8'] } },
  { id: 'car_yellow', name: 'Big Dumper', category: 'car', fact: 'A dump truck tips its bucket up so the load slides out the back all by itself.', icon: { shape: 'car', colors: ['#e8a81e'] } },
  { id: 'car_fire', name: 'Ladder Engine', category: 'car', fact: 'A fire engine carries its own water, hoses and a ladder that can reach high windows.', icon: { shape: 'car', colors: ['#c8372a'] } },
  { id: 'car_purple', name: 'Scoops Truck', category: 'car', fact: 'An ice cream truck has a freezer inside to keep everything cold, even on the hottest day.', icon: { shape: 'car', colors: ['#7a4aa8'] } },
  { id: 'car_white', name: 'Rescue Wagon', category: 'car', fact: 'When a rescue van turns on its light, the other cars move over to let it hurry past.', icon: { shape: 'car', colors: ['#f0ebe2'] } },
  { id: 'car_silver', name: 'Moon Dart', category: 'car', rare: true, fact: 'Heavy cars are slow to get going, but once they are rolling they are hard to stop.', icon: { shape: 'car', colors: ['#b9bec6'] } },
  { id: 'car_monster', name: 'Stomper', category: 'car', rare: true, fact: 'Monster trucks have giant bouncy tires, taller than a grown-up, to roll right over bumps.', icon: { shape: 'car', colors: ['#2a9a94'] } },
  { id: 'car_orange', name: 'Flame Rod', category: 'car', rare: true, fact: 'A hot rod is an old car with a big, loud engine that somebody rebuilt to go fast.', icon: { shape: 'car', colors: ['#e8782a'] } },
  { id: 'car_green', name: 'Pickle Truck', category: 'car', rare: true, fact: 'Delivery trucks bring food to the shops early in the morning, while you are still asleep.', icon: { shape: 'car', colors: ['#4f9a3a'] } },
];

/** how each toy car behaves on the track: zip = how quickly it gets going, weight = how hard it hits the blocks */
export const CAR_STATS: Record<string, { zip: number; weight: number }> = {
  car_red: { zip: 1.15, weight: 0.8 }, car_blue: { zip: 1.0, weight: 1.05 }, car_yellow: { zip: 0.88, weight: 1.35 }, car_fire: { zip: 0.92, weight: 1.3 },
  car_purple: { zip: 0.95, weight: 1.15 }, car_white: { zip: 1.02, weight: 1.0 }, car_silver: { zip: 1.2, weight: 0.85 }, car_monster: { zip: 0.9, weight: 1.45 },
  car_orange: { zip: 1.12, weight: 0.95 }, car_green: { zip: 0.97, weight: 1.1 },
};
export const CARS = COLLECTIBLES.filter((c) => c.category === 'car');

export const COLLECTIBLE_BY_ID: Record<string, CollectibleDef> = Object.fromEntries(COLLECTIBLES.map((c) => [c.id, c]));

export function displayOf(c: CollectibleDef): Display {
  return c.category === 'car' ? 'garage' : c.category === 'bug' ? 'jars' : c.category === 'rock' ? 'shelf' : 'box';
}

export const DISPLAY_TITLES: Record<Display, string> = { jars: 'Bug Jars', shelf: 'Rock Shelf', box: 'Treasure Box', garage: 'Toy Cars' };

export interface StickerDef {
  id: string;
  name: string;
  how: string;
  color: string;
  shape: string;
}
export const STICKERS: StickerDef[] = [
  { id: 'space', name: 'Moon Explorer', how: 'Light the Star Lantern on the moon.', color: '#a99cc5', shape: 'rocket' },
  { id: 'pancakes', name: 'Pancake Pro', how: 'Flip a stack of pancakes.', color: '#e2b46a', shape: 'pancake' },
  { id: 'socks', name: 'Sock Sorter', how: 'Match all the socks.', color: '#d98f8f', shape: 'sock' },
  { id: 'dog', name: 'Best Friend', how: 'Give the dog a pet.', color: '#8fa58a', shape: 'paw' },
  { id: 'fetch', name: 'Fetch Champ', how: 'Play fetch three times.', color: '#7fa3b8', shape: 'ball' },
  { id: 'rainbow', name: 'Rainbow Maker', how: 'Make a rainbow in the yard.', color: '#f2b78f', shape: 'rainbow' },
  { id: 'cowboy', name: 'Trail Boss', how: 'Light the campfire at the end of the trail.', color: '#d9905a', shape: 'hat' },
  { id: 'agility', name: 'Top Dog', how: 'Lead the dog through a five-part course without a miss.', color: '#7fa3b8', shape: 'paw' },
  { id: 'fort', name: 'Fort Builder', how: 'Build a blanket fort and put on a shadow show.', color: '#c86a5a', shape: 'ball' },
  { id: 'builder', name: 'Track Star', how: 'Build a track with a loop and a jump, and land them both.', color: '#f08a2a', shape: 'ball' },
  { id: 'pirate', name: 'Sea Captain', how: 'Win a pillow fight with the stuffed-animal pirates.', color: '#3a8fb0', shape: 'hat' },
  { id: 'cars', name: 'Smash Champ', how: 'Send six toy cars into the pile-up.', color: '#e8782a', shape: 'ball' },
];
