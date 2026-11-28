import type { Team } from "./types";

export interface BankItem {
  id: string;
  label: string;
  emoji: string;
}

/** Things you can usually spot at a Christmas market. */
export const ITEM_BANK: BankItem[] = [
  { id: "mulled-wine", label: "A mug of mulled wine", emoji: "🍷" },
  { id: "gingerbread-heart", label: "A gingerbread heart with writing on it", emoji: "💝" },
  { id: "nutcracker", label: "A nutcracker soldier", emoji: "💂" },
  { id: "chestnuts", label: "Roasted chestnuts", emoji: "🌰" },
  { id: "santa", label: "Santa (or someone dressed as him)", emoji: "🎅" },
  { id: "snow-globe", label: "A snow globe", emoji: "🔮" },
  { id: "big-tree", label: "A Christmas tree taller than your whole team", emoji: "🎄" },
  { id: "jumper", label: "A stranger in a Christmas jumper", emoji: "🧶" },
  { id: "carousel", label: "A carousel or big wheel", emoji: "🎠" },
  { id: "star-lantern", label: "A star-shaped lantern", emoji: "⭐" },
  { id: "pretzel", label: "A giant pretzel", emoji: "🥨" },
  { id: "festive-dog", label: "A dog in festive gear", emoji: "🐕" },
  { id: "stallholder-selfie", label: "Team selfie with a stallholder (ask first!)", emoji: "🤳" },
  { id: "bratwurst", label: "A bratwurst in a bun", emoji: "🌭" },
  { id: "hot-chocolate", label: "Hot chocolate with marshmallows or cream", emoji: "☕" },
  { id: "reindeer", label: "A reindeer (real, wooden or inflatable)", emoji: "🦌" },
  { id: "bauble", label: "A bauble bigger than your fist", emoji: "🔴" },
  { id: "wooden-toy", label: "A hand-made wooden toy", emoji: "🪀" },
  { id: "candles", label: "A stall selling candles", emoji: "🕯️" },
  { id: "pyramid", label: "A Christmas pyramid (spinning candle tower)", emoji: "🎡" },
  { id: "angel", label: "An angel decoration", emoji: "👼" },
  { id: "mistletoe", label: "Mistletoe", emoji: "🌿" },
  { id: "ice-rink", label: "An ice rink", emoji: "⛸️" },
  { id: "music", label: "Live music or carol singers", emoji: "🎺" },
  { id: "candy-cane", label: "A candy cane", emoji: "🍬" },
  { id: "crepe", label: "A crêpe or waffle being made", emoji: "🧇" },
  { id: "cheese", label: "Melted cheese (raclette or fondue)", emoji: "🧀" },
  { id: "advent", label: "An Advent calendar or wreath", emoji: "📅" },
  { id: "elf-hat", label: "Someone wearing an elf or Santa hat", emoji: "🧝" },
  { id: "snowman", label: "A snowman (any kind)", emoji: "⛄" },
  { id: "fairy-lights", label: "A tunnel or arch of fairy lights", emoji: "✨" },
  { id: "stollen", label: "Stollen or a Christmas cake", emoji: "🍰" },
  { id: "chocolate-fruit", label: "Chocolate-covered fruit", emoji: "🍓" },
  { id: "knitted", label: "Knitted hats, scarves or mittens for sale", emoji: "🧤" },
  { id: "nativity", label: "A nativity scene", emoji: "🌟" },
  { id: "sleigh", label: "A sleigh", emoji: "🛷" },
  { id: "penguin", label: "A penguin decoration", emoji: "🐧" },
  { id: "gift-wrap", label: "A pile of wrapped presents", emoji: "🎁" },
  { id: "souvenir-mug", label: "A souvenir market mug", emoji: "🍺" },
  { id: "bells", label: "Bells (jingling or otherwise)", emoji: "🔔" },
  { id: "honey", label: "A honey or beeswax stall", emoji: "🍯" },
  { id: "almonds", label: "Candied or roasted nuts in a paper cone", emoji: "🥜" },
  { id: "hearts-sign", label: "A sign with the word 'Christmas' in another language", emoji: "🪧" },
  { id: "doughnut", label: "Mini doughnuts or churros", emoji: "🍩" },
  { id: "team-pose", label: "Your team posing like a nativity scene", emoji: "🙏" },
  { id: "tallest-hat", label: "The silliest hat you can find", emoji: "🎩" },
];

export const TEAM_DEFS: Team[] = [
  { id: "reindeer", name: "Reindeer", emoji: "🦌", color: "#e2483d" },
  { id: "snowmen", name: "Snowmen", emoji: "⛄", color: "#2ec4f1" },
  { id: "elves", name: "Elves", emoji: "🧝", color: "#3ddc97" },
  { id: "gingerbread", name: "Gingerbread", emoji: "🍪", color: "#ff9f43" },
  { id: "penguins", name: "Penguins", emoji: "🐧", color: "#a66cff" },
  { id: "stars", name: "Stars", emoji: "⭐", color: "#ffd23f" },
];
