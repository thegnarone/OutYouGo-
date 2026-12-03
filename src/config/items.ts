// Things the kids keep in their pockets and can use anywhere. To add one: put it in this
// list, draw its `itm_<id>` icon in art/icons.ts, and handle it in PlayScene.useItem.
export interface Item {
  id: string;
  name: string;
  text: string;
}

export const ITEMS: Item[] = [
  { id: 'bubbles', name: 'Bubble Wand', text: 'Blow a cloud of bubbles. The dog loves to pop them.' },
  { id: 'treat', name: 'Dog Biscuit', text: 'Hold it up and the dog comes running to do a trick.' },
  { id: 'plane', name: 'Paper Plane', text: 'Throw it and watch it glide. Run after it and throw again!' },
];
export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
