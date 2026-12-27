export const PICTURE_RECORD = 'minigame:coral-picture-hunt';
export const PICTURES = [
  'A quiet morning',
  'The kite picnic',
  'Rock pool rescue',
  'Pirate pudding party',
  'The great duck race',
  'Sunset surf school',
  'Moonlight market',
  'Disco dinosaurs',
  'Visitors from space',
  'The midnight beach festival',
];

export const WIDTH = 1536,
  HEIGHT = 510,
  BOARD_HEIGHT = 634;
type Find = [x: number, y: number, size: number, label: string];
// Coordinates refer to the original pair of paintings before the panorama is framed.
const pages: { top: number; bottom: number; finds: Find[] }[] = [
  {
    top: 0,
    bottom: 510,
    finds: [
      [98, 303, 125, 'Treasure chest'],
      [1048, 395, 98, 'Pink beach ball'],
      [647, 440, 84, 'Yellow bucket'],
      [795, 395, 102, 'Red crab'],
      [344, 152, 96, 'Reading owl'],
      [936, 137, 106, 'Snorkelling bunny'],
      [202, 327, 76, 'Pineapple'],
      [933, 414, 116, 'Sea turtle'],
      [1317, 100, 78, 'Life ring'],
      [605, 303, 94, 'Purple sunglasses'],
      [745, 293, 100, 'Picnic basket'],
      [427, 343, 77, 'Fish bucket'],
    ],
  },
  {
    top: 512,
    bottom: 1023,
    finds: [
      [1007, 891, 72, 'Butterfly'],
      [1411, 787, 140, 'Red bicycle'],
      [1427, 966, 88, 'Watering can'],
      [385, 869, 82, 'Teapot'],
      [399, 964, 85, 'Cupcakes'],
      [683, 768, 116, 'Running puppy'],
      [536, 623, 60, 'Little sailboat'],
      [1461, 648, 72, 'Surfboard'],
      [540, 840, 73, 'Sandwich'],
      [659, 551, 73, 'Heart kite'],
      [971, 751, 78, 'Butterfly net'],
      [1079, 846, 76, 'Strawberry basket'],
    ],
  },
  {
    top: 0,
    bottom: 511,
    finds: [
      [274, 196, 68, 'First aid kit'],
      [972, 204, 89, 'Penguin in a hat'],
      [867, 368, 78, 'Seahorse'],
      [742, 285, 102, 'Seal pup'],
      [210, 453, 65, 'Orange starfish'],
      [1085, 265, 73, 'Ring on the jetty'],
      [729, 146, 57, 'Starfish on a rock'],
      [711, 396, 94, 'Pink octopus'],
      [248, 367, 84, 'Rope coil'],
      [1406, 318, 61, 'Blue bucket by the raccoon'],
      [1434, 163, 97, 'Pelican'],
      [879, 454, 117, 'Swimming turtle'],
    ],
  },
  {
    top: 512,
    bottom: 1023,
    finds: [
      [1041, 910, 66, 'Treasure crown'],
      [626, 563, 109, 'Parrot'],
      [858, 1000, 54, 'Purple starfish'],
      [252, 691, 91, 'Ship\u2019s wheel'],
      [1090, 601, 112, 'Pirate chef'],
      [1429, 771, 68, 'Cart wheel'],
      [656, 666, 60, 'Hanging lantern'],
      [724, 775, 73, 'Strawberry basket'],
      [1323, 744, 68, 'Plate of strawberries'],
      [1177, 809, 93, 'Pirate penguin'],
      [511, 846, 88, 'Pudding pot'],
      [1280, 803, 93, 'Turtle guest'],
    ],
  },
  {
    top: 0,
    bottom: 511,
    finds: [
      [390, 349, 110, 'Sailor duck'],
      [250, 416, 77, 'Turtle on the rocks'],
      [1221, 361, 86, 'Life ring'],
      [151, 255, 99, 'Watermelon bunny'],
      [1390, 268, 99, 'Gold trophy'],
      [651, 167, 112, 'Raccoon guitarist'],
      [843, 259, 84, 'Snorkelling duck'],
      [1065, 364, 120, 'Cheerleader'],
      [421, 193, 75, 'Camera on a tripod'],
      [941, 400, 65, 'Little sandcastle'],
      [181, 402, 85, 'Mouse with binoculars'],
    ],
  },
  {
    top: 514,
    bottom: 1022,
    finds: [
      [193, 807, 86, 'Smiling shark'],
      [668, 937, 78, 'Pink flip-flops'],
      [1130, 729, 88, 'Pineapple basket'],
      [60, 877, 135, 'Flamingo'],
      [1412, 755, 104, 'Green-maned pony'],
      [1043, 772, 61, 'Volleyball'],
      [92, 653, 94, 'Surfing squirrel'],
      [936, 971, 54, 'Blue shell'],
      [621, 793, 79, 'Otter in sunglasses'],
      [563, 886, 80, 'Striped bag'],
      [833, 853, 118, 'Raccoon on a lounger'],
    ],
  },
  {
    top: 0,
    bottom: 472,
    finds: [
      [323, 98, 68, 'Purple crystals'],
      [1262, 437, 64, 'Beach ball'],
      [451, 38, 88, 'Brass telescope'],
      [1116, 282, 79, 'Market mouse'],
      [766, 236, 55, 'Crystal ball'],
      [930, 350, 88, 'Turtle in a hat'],
      [41, 125, 65, 'Owl by the waterfall'],
      [1351, 294, 65, 'Basket of fruit'],
      [1504, 32, 46, 'Seagull'],
      [478, 237, 59, 'Pink cake'],
      [329, 388, 61, 'Pinwheel'],
      [1322, 395, 80, 'Sleeping bunny'],
    ],
  },
  {
    top: 475,
    bottom: 1022,
    finds: [
      [356, 623, 84, 'Hedgehog guitarist'],
      [149, 621, 74, 'Pineapple sign'],
      [984, 546, 80, 'Snorkelling turtle'],
      [1383, 692, 75, 'Popcorn'],
      [525, 793, 105, 'Dancing deer'],
      [1190, 835, 61, 'Tiki torch'],
      [1406, 518, 92, 'Dolphin in shades'],
      [1134, 817, 83, 'Badger in a hat'],
      [370, 916, 50, 'Lantern on the path'],
      [663, 876, 88, 'Dancer in a turquoise jacket'],
      [1386, 903, 81, 'Star glasses'],
      [525, 899, 60, 'Table lantern'],
    ],
  },
  {
    top: 1,
    bottom: 482,
    finds: [
      [1146, 428, 76, 'Little crab'],
      [340, 268, 64, 'Purple suitcase'],
      [1097, 104, 81, 'Duck rider'],
      [872, 316, 53, 'Castle star'],
      [112, 210, 85, 'Raccoon scientist'],
      [1285, 115, 100, 'Telescope'],
      [627, 325, 79, 'Space bunny'],
      [787, 208, 78, 'Secret agent'],
      [997, 206, 54, 'Space cactus'],
      [1119, 364, 83, 'Space turtle'],
      [52, 242, 83, 'Panda with a parcel'],
      [1036, 40, 73, 'Pink sailboat'],
    ],
  },
  {
    top: 485,
    bottom: 1022,
    finds: [
      [715, 594, 61, 'Boat bunny'],
      [650, 847, 102, 'Unicycling fox'],
      [1000, 777, 81, 'Hoop bunny'],
      [1254, 590, 72, 'Heart balloon'],
      [557, 853, 101, 'Balancing hedgehog'],
      [1322, 746, 79, 'Parade drummer'],
      [176, 977, 68, 'Pink present'],
      [916, 802, 106, 'Accordion player'],
      [1244, 875, 79, 'Pink festival jacket'],
      [781, 792, 92, 'Conductor'],
      [581, 558, 80, 'Dolphin rider'],
      [1052, 900, 86, 'Bear with lemonade'],
    ],
  },
];

export function pictureGoal(level: number): number {
  return 4 + Math.floor(level / 2);
}

// Hints describe a region. The player still has to recognise and tap the item.
export function findClue(picture: Picture, observed: ReadonlySet<number>): string | null {
  const item = picture.targets.find((_, index) => !observed.has(index));
  if (!item) return null;
  const across = item.x < WIDTH / 3 ? 'left' : item.x < (2 * WIDTH) / 3 ? 'centre' : 'right';
  const down = item.y < HEIGHT / 3 ? 'top' : item.y < (2 * HEIGHT) / 3 ? 'middle' : 'bottom';
  return item.label + ' · ' + down + ' ' + across;
}

export function makePicture(level: number, random = Math.random) {
  const { top, bottom, finds } = pages[level];
  const items = finds.map(([x, sy, size, label]) => ({
    x,
    y: Math.round(((sy - top) * HEIGHT) / (bottom - top)),
    size,
    label,
    sy,
  }));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return {
    items,
    targets: items.slice(0, pictureGoal(level)),
    top,
    bottom,
    src: '/art/coral/bay-' + (1 + Math.floor(level / 2)) + '.webp',
  };
}
export type Picture = ReturnType<typeof makePicture>;
export function hitSize(size: number) {
  return Math.max(88, size + 12);
}

export function paintPicture(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  picture: Picture,
  found: Set<number>,
  focus: number,
) {
  ctx.clearRect(0, 0, WIDTH, BOARD_HEIGHT);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 32);
  ctx.clip();
  ctx.drawImage(image, 0, picture.top, WIDTH, picture.bottom - picture.top, 0, 0, WIDTH, HEIGHT);
  const ring = (x: number, y: number, r: number, colour: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#fffdf2';
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = colour;
    ctx.stroke();
  };
  for (const index of found) {
    const { x, y, size } = picture.targets[index];
    ring(x, y, size * 0.62 + 5, '#09765b');
  }
  if (focus >= 0) ring(focus % WIDTH, Math.floor(focus / WIDTH), 30, '#6a2b94');
  ctx.restore();
  picture.targets.forEach(({ x, sy, size }, index) => {
    const cx = WIDTH / 2 + (index - (picture.targets.length - 1) / 2) * 134,
      cy = 574;
    // Leave room for the corners of the subject and the inner edge of the gold rim.
    const span = Math.min(size * 1.55, picture.bottom - picture.top);
    const sx = Math.max(0, Math.min(WIDTH - span, x - span / 2));
    const y = Math.max(picture.top, Math.min(picture.bottom - span, sy - span / 2));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, sx, y, span, span, cx - 48, cy - 48, 96, 96);
    if (found.has(index)) {
      ctx.fillStyle = '#056247d9';
      ctx.fillRect(cx - 50, cy - 50, 100, 100);
      ctx.beginPath();
      ctx.moveTo(cx - 21, cy);
      ctx.lineTo(cx - 6, cy + 15);
      ctx.lineTo(cx + 23, cy - 16);
      ctx.strokeStyle = 'white';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.restore();
    ring(cx, cy, 52, found.has(index) ? '#35cd97' : '#ffcf65');
  });
}
