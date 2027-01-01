// The rooms of Tidy Rooms: colours, and the categories that can come up in each. The game is in tidy.js.
// A category is one type of thing: its name and the drawings it uses, in turns. `:*` gives each one another
// colour. A level takes some of the categories, more on later levels, with five to eight things in each.
// Only toys and things to play with: no food and no tools.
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
];
