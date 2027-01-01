// The rooms of Tidy Rooms: colours, and the categories that can come up in each. The game is in tidy.js.
// A category is one type of thing: its name and the drawings it uses, in turns. `:*` gives each one another
// colour. A level takes some of the categories, more on later levels, with three or four things in each.
export const ROOMS = [
  {
    name: 'The bedroom', wall: '#BFD9EE', floor: '#DDB083',
    zones: [
      ['Books', 'book:*'], ['Teddies', 'teddy'], ['Clocks', 'clock:*'], ['Lamps', 'lamp:*'], ['Candles', 'candle:*'], ['Glasses', 'glasses:*'],
      ['Socks', 'sock:*'], ['Shirts', 'shirt:*'], ['Shorts', 'shorts:*'], ['Bags', 'bag:*'], ['Caps', 'cap:*'],
    ],
  },
  {
    name: 'The kitchen', wall: '#FFE2A8', floor: '#C7DAD6',
    zones: [
      ['Milk', 'milk'], ['Cheese', 'cheese'], ['Carrots', 'carrot'], ['Fish', 'fish'], ['Plates', 'plate'], ['Cups', 'cup:*'], ['Jam', 'jar'],
      ['Pans', 'pan'], ['Pots', 'pot:*'], ['Spoons', 'spoon'], ['Whisks', 'whisk'], ['Apples', 'apple'], ['Bananas', 'banana'], ['Oranges', 'orange'],
    ],
  },
  {
    name: 'The bathroom', wall: '#CDEBE3', floor: '#9CC3D1',
    zones: [
      ['Shampoo', 'shampoo:*'], ['Soap', 'soap:*'], ['Toothbrushes', 'toothbrush:*'], ['Toothpaste', 'toothpaste'], ['Towels', 'towel:*', 'roll:*'],
      ['Ducks', 'duck'], ['Boats', 'boat:*'], ['Balls', 'ball:*'], ['Candles', 'candle:*'], ['Scissors', 'scissors:*'], ['Cups', 'cup:*'],
    ],
  },
  {
    name: 'The study', wall: '#D8CDEB', floor: '#C99A78',
    zones: [
      ['Notes', 'note:*'], ['Photos', 'photo'], ['Books', 'book:*'], ['Pencils', 'pencil:*'], ['Brushes', 'brush'], ['Rulers', 'ruler'],
      ['Scissors', 'scissors:*'], ['Glasses', 'glasses:*'], ['Lamps', 'lamp:*'], ['Cups', 'cup:*'], ['Paper balls', 'paper'], ['Apple cores', 'core'],
    ],
  },
  {
    name: 'The playroom', wall: '#FBCFC2', floor: '#EBCB9C',
    zones: [
      ['Balls', 'ball:*'], ['Cars', 'car:*'], ['Stars', 'star:*'], ['Blocks', 'block:*'], ['Teddies', 'teddy'], ['Ducks', 'duck'],
      ['Boats', 'boat:*'], ['Books', 'book:*'], ['Pencils', 'pencil:*'], ['Caps', 'cap:*'],
    ],
  },
  {
    name: 'The garden shed', wall: '#C9D6B4', floor: '#CDAA84',
    zones: [
      ['Hammers', 'hammer'], ['Saws', 'saw'], ['Wrenches', 'wrench'], ['Spades', 'spade'], ['Scissors', 'scissors:*'], ['Plants', 'plant'],
      ['Cacti', 'cactus'], ['Sunflowers', 'flower'], ['Watering cans', 'can:*'], ['Carrots', 'carrot'], ['Pears', 'pear'], ['Apples', 'apple'],
    ],
  },
];
