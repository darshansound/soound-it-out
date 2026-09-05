export type Sticker = {
  id: string;
  emoji: string;
  name: string;
  /** Shiny stickers are rarer and drawn last. */
  shiny?: boolean;
};

/** The sticker book: 30 collectibles kids earn one at a time. */
export const STICKERS: Sticker[] = [
  { id: "lion", emoji: "🦁", name: "Brave Lion" },
  { id: "tiger", emoji: "🐯", name: "Little Tiger" },
  { id: "elephant", emoji: "🐘", name: "Ellie" },
  { id: "monkey", emoji: "🐵", name: "Cheeky Monkey" },
  { id: "penguin", emoji: "🐧", name: "Waddle Penguin" },
  { id: "turtle", emoji: "🐢", name: "Slow Turtle" },
  { id: "whale", emoji: "🐳", name: "Big Whale" },
  { id: "butterfly", emoji: "🦋", name: "Flutter Wings" },
  { id: "rocket", emoji: "🚀", name: "Zoom Rocket" },
  { id: "planet", emoji: "🪐", name: "Ring Planet" },
  { id: "astronaut", emoji: "👩‍🚀", name: "Space Explorer" },
  { id: "ufo", emoji: "🛸", name: "Mystery Saucer" },
  { id: "icecream", emoji: "🍦", name: "Ice Cream Swirl" },
  { id: "donut", emoji: "🍩", name: "Sprinkle Donut" },
  { id: "pizza", emoji: "🍕", name: "Pizza Slice" },
  { id: "watermelon", emoji: "🍉", name: "Juicy Melon" },
  { id: "cupcake", emoji: "🧁", name: "Party Cupcake" },
  { id: "rainbow", emoji: "🌈", name: "Rainbow" },
  { id: "sun", emoji: "🌞", name: "Sunny Day" },
  { id: "snowflake", emoji: "❄️", name: "Snowflake" },
  { id: "cloud", emoji: "⛅", name: "Fluffy Cloud" },
  { id: "soccer", emoji: "⚽", name: "Football" },
  { id: "basketball", emoji: "🏀", name: "Hoop Ball" },
  { id: "skate", emoji: "🛹", name: "Skateboard" },
  { id: "medal", emoji: "🏅", name: "Gold Medal" },
  { id: "guitar", emoji: "🎸", name: "Rock Guitar" },
  { id: "dragon", emoji: "🐲", name: "Shiny Dragon", shiny: true },
  { id: "unicorn", emoji: "🦄", name: "Shiny Unicorn", shiny: true },
  { id: "crown", emoji: "👑", name: "Shiny Crown", shiny: true },
  { id: "trophy", emoji: "🏆", name: "Shiny Trophy", shiny: true },
];

export function stickerById(id: string): Sticker | undefined {
  return STICKERS.find((s) => s.id === id);
}

/**
 * Surprise draw: pick a random sticker the child does not own yet. Ordinary
 * stickers come first so the shiny ones stay special, and once everything is
 * collected there is nothing left to draw.
 */
export function drawSticker(owned: Set<string>): Sticker | null {
  const pool = STICKERS.filter((s) => !owned.has(s.id) && !s.shiny);
  const shinyPool = STICKERS.filter((s) => !owned.has(s.id) && s.shiny);
  const from = pool.length > 0 ? pool : shinyPool;
  if (from.length === 0) return null;
  return from[Math.floor(Math.random() * from.length)] ?? null;
}
