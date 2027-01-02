// The rooms of Tidy Rooms: colours, and the categories that always come up in each. The game is in tidy.js.
// A category is one type of thing: its name and the drawings it uses, in turns. `:*` gives each one another
// colour. Every level adds other categories from TOYS, until there are enough.
// Only toys and things to play with: no food and no tools.

/** Every category there is. */
export const TOYS = [
  ['Teddies', 'teddy'], ['Bunnies', 'bunny'], ['Ducks', 'duck'], ['Dinosaurs', 'dino:*'], ['Octopuses', 'octopus:*'], ['Elephants', 'elephant'],
  ['Turtles', 'turtle:*'], ['Penguins', 'penguin:*'], ['Frogs', 'frog'], ['Dolls', 'doll:*'], ['Robots', 'robot:*'], ['Cars', 'car:*'],
  ['Trains', 'train:*'], ['Planes', 'plane:*'], ['Helicopters', 'heli:*'], ['Boats', 'boat:*'], ['Rockets', 'rocket:*'], ['UFOs', 'ufo:*'],
  ['Skateboards', 'skate:*'], ['Balls', 'ball:*'], ['Kites', 'kite:*'], ['Balloons', 'balloon:*'], ['Pinwheels', 'pinwheel:*'], ['Yo-yos', 'yoyo:*'],
  ['Spinning tops', 'top:*'], ['Buckets', 'bucket:*'], ['Drums', 'drum:*'], ['Trumpets', 'trumpet:*'], ['Guitars', 'guitar:*'], ['Xylophones', 'xylo:*'],
  ['Blocks', 'block:*'], ['Ring towers', 'rings'], ['Puzzle pieces', 'puzzle:*'], ['Dice', 'dice'], ['Stars', 'star:*'], ['Castles', 'castle:*'],
  ['Crowns', 'crown:*'], ['Caps', 'cap:*'], ['Books', 'book:*'], ['Pencils', 'pencil:*'],
];
export const ROOMS = [
  {
    name: 'The bedroom', wall: '#BFD9EE', floor: '#DDB083',
    zones: [
      ['Teddies', 'teddy'], ['Bunnies', 'bunny'], ['Dolls', 'doll:*'], ['Books', 'book:*'], ['Stars', 'star:*'],
      ['Robots', 'robot:*'], ['Trains', 'train:*'], ['Rockets', 'rocket:*'], ['Puzzle pieces', 'puzzle:*'], ['Dinosaurs', 'dino:*'],
      ['Caps', 'cap:*'], ['Drums', 'drum:*'],
    ],
  },
  {
    name: 'The kitchen', wall: '#FFE2A8', floor: '#C7DAD6',
    zones: [
      ['Ducks', 'duck'], ['Ring towers', 'rings'], ['Drums', 'drum:*'], ['Blocks', 'block:*'], ['Trains', 'train:*'],
      ['Balloons', 'balloon:*'], ['Cars', 'car:*'], ['Dice', 'dice'], ['Spinning tops', 'top:*'], ['Bunnies', 'bunny'],
      ['Robots', 'robot:*'], ['Yo-yos', 'yoyo:*'], ['Buckets', 'bucket:*'],
    ],
  },
  {
    name: 'The bathroom', wall: '#CDEBE3', floor: '#9CC3D1',
    zones: [
      ['Ducks', 'duck'], ['Boats', 'boat:*'], ['Balls', 'ball:*'], ['Buckets', 'bucket:*'], ['Dinosaurs', 'dino:*'],
      ['Stars', 'star:*'], ['Ring towers', 'rings'], ['Planes', 'plane:*'], ['Teddies', 'teddy'], ['Yo-yos', 'yoyo:*'],
      ['Cars', 'car:*'], ['Balloons', 'balloon:*'],
    ],
  },
  {
    name: 'The study', wall: '#D8CDEB', floor: '#C99A78',
    zones: [
      ['Books', 'book:*'], ['Pencils', 'pencil:*'], ['Puzzle pieces', 'puzzle:*'], ['Dice', 'dice'], ['Rockets', 'rocket:*'],
      ['Robots', 'robot:*'], ['Planes', 'plane:*'], ['Yo-yos', 'yoyo:*'], ['Spinning tops', 'top:*'], ['Trains', 'train:*'],
      ['Dinosaurs', 'dino:*'], ['Blocks', 'block:*'],
    ],
  },
  {
    name: 'The playroom', wall: '#FBCFC2', floor: '#EBCB9C',
    zones: [
      ['Balls', 'ball:*'], ['Cars', 'car:*'], ['Stars', 'star:*'], ['Blocks', 'block:*'], ['Teddies', 'teddy'],
      ['Ducks', 'duck'], ['Ring towers', 'rings'], ['Drums', 'drum:*'], ['Dolls', 'doll:*'], ['Trains', 'train:*'],
      ['Rockets', 'rocket:*'], ['Dinosaurs', 'dino:*'], ['Puzzle pieces', 'puzzle:*'],
    ],
  },
  {
    name: 'The toy shed', wall: '#C9D6B4', floor: '#CDAA84',
    zones: [
      ['Kites', 'kite:*'], ['Balls', 'ball:*'], ['Buckets', 'bucket:*'], ['Planes', 'plane:*'], ['Caps', 'cap:*'],
      ['Boats', 'boat:*'], ['Balloons', 'balloon:*'], ['Spinning tops', 'top:*'], ['Cars', 'car:*'], ['Yo-yos', 'yoyo:*'],
      ['Bunnies', 'bunny'], ['Robots', 'robot:*'], ['Dolls', 'doll:*'],
    ],
  },
  {
    name: 'The living room', wall: '#F6DDC0', floor: '#D2A679',
    zones: [
      ['Dice', 'dice'], ['Puzzle pieces', 'puzzle:*'], ['Cars', 'car:*'], ['Teddies', 'teddy'], ['Balloons', 'balloon:*'],
      ['Trains', 'train:*'], ['Drums', 'drum:*'], ['Books', 'book:*'], ['Blocks', 'block:*'], ['Robots', 'robot:*'],
      ['Yo-yos', 'yoyo:*'], ['Dolls', 'doll:*'], ['Ring towers', 'rings'],
    ],
  },
  {
    name: 'The classroom', wall: '#D3E6F2', floor: '#D9CDB4',
    zones: [
      ['Pencils', 'pencil:*'], ['Books', 'book:*'], ['Blocks', 'block:*'], ['Dice', 'dice'], ['Puzzle pieces', 'puzzle:*'],
      ['Spinning tops', 'top:*'], ['Planes', 'plane:*'], ['Dinosaurs', 'dino:*'], ['Stars', 'star:*'], ['Bunnies', 'bunny'],
      ['Drums', 'drum:*'], ['Caps', 'cap:*'], ['Balls', 'ball:*'],
    ],
  },
  {
    name: 'The attic', wall: '#DCC7B0', floor: '#B98D68',
    zones: [
      ['Rockets', 'rocket:*'], ['Dolls', 'doll:*'], ['Drums', 'drum:*'], ['Kites', 'kite:*'], ['Trains', 'train:*'],
      ['Dice', 'dice'], ['Teddies', 'teddy'], ['Spinning tops', 'top:*'], ['Boats', 'boat:*'], ['Ring towers', 'rings'],
      ['Robots', 'robot:*'], ['Books', 'book:*'], ['Caps', 'cap:*'],
    ],
  },
  {
    name: 'The treehouse', wall: '#CFE3BC', floor: '#C99F6E',
    zones: [
      ['Kites', 'kite:*'], ['Planes', 'plane:*'], ['Yo-yos', 'yoyo:*'], ['Dinosaurs', 'dino:*'], ['Balls', 'ball:*'],
      ['Balloons', 'balloon:*'], ['Bunnies', 'bunny'], ['Rockets', 'rocket:*'], ['Caps', 'cap:*'], ['Buckets', 'bucket:*'],
      ['Stars', 'star:*'], ['Ducks', 'duck'], ['Boats', 'boat:*'],
    ],
  },
  {
    name: 'The music room', wall: '#F0D9E4', floor: '#C99A78',
    zones: [
      ['Drums', 'drum:*'], ['Spinning tops', 'top:*'], ['Stars', 'star:*'], ['Balloons', 'balloon:*'], ['Bunnies', 'bunny'],
      ['Robots', 'robot:*'], ['Dice', 'dice'], ['Dolls', 'doll:*'], ['Trains', 'train:*'], ['Yo-yos', 'yoyo:*'],
      ['Books', 'book:*'], ['Dinosaurs', 'dino:*'],
    ],
  },
  {
    name: 'The library', wall: '#E9DFC6', floor: '#B98662',
    zones: [
      ['Books', 'book:*'], ['Pencils', 'pencil:*'], ['Puzzle pieces', 'puzzle:*'], ['Teddies', 'teddy'], ['Dice', 'dice'],
      ['Blocks', 'block:*'], ['Planes', 'plane:*'], ['Rockets', 'rocket:*'], ['Dinosaurs', 'dino:*'], ['Cars', 'car:*'],
      ['Stars', 'star:*'], ['Caps', 'cap:*'], ['Ring towers', 'rings'],
    ],
  },
  {
    name: 'The toy shop', wall: '#D6EEF2', floor: '#F0D6C4',
    zones: [
      ['Robots', 'robot:*'], ['Ring towers', 'rings'], ['Dolls', 'doll:*'], ['Balls', 'ball:*'], ['Kites', 'kite:*'],
      ['Blocks', 'block:*'], ['Cars', 'car:*'], ['Teddies', 'teddy'], ['Trains', 'train:*'], ['Yo-yos', 'yoyo:*'],
      ['Drums', 'drum:*'], ['Puzzle pieces', 'puzzle:*'], ['Rockets', 'rocket:*'],
    ],
  },
  {
    name: 'The beach hut', wall: '#CFEAF0', floor: '#DDBB8C',
    zones: [
      ['Buckets', 'bucket:*'], ['Boats', 'boat:*'], ['Balls', 'ball:*'], ['Kites', 'kite:*'], ['Ducks', 'duck'],
      ['Caps', 'cap:*'], ['Stars', 'star:*'], ['Planes', 'plane:*'], ['Balloons', 'balloon:*'], ['Dinosaurs', 'dino:*'],
      ['Spinning tops', 'top:*'], ['Bunnies', 'bunny'], ['Cars', 'car:*'],
    ],
  },
  {
    name: 'The laundry room', wall: '#DCD3EE', floor: '#C9D3E0',
    zones: [
      ['Caps', 'cap:*'], ['Teddies', 'teddy'], ['Bunnies', 'bunny'], ['Ducks', 'duck'], ['Balls', 'ball:*'],
      ['Yo-yos', 'yoyo:*'], ['Boats', 'boat:*'], ['Blocks', 'block:*'], ['Dice', 'dice'], ['Pencils', 'pencil:*'],
      ['Ring towers', 'rings'], ['Dolls', 'doll:*'], ['Balloons', 'balloon:*'],
    ],
  },
];
