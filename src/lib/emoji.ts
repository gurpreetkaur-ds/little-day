/** Curated emoji set for the searchable icon picker: [emoji, keywords]. */
export const EMOJI: Array<[string, string]> = [
  ["🌷", "tulip flower spring pink"], ["🌸", "blossom flower cherry"], ["🌼", "daisy flower"], ["🌻", "sunflower"],
  ["🌿", "herb leaf plant green"], ["🪴", "potted plant"], ["🍀", "clover luck"], ["🌱", "seedling grow"],
  ["🍃", "leaves wind calm"], ["🌙", "moon night sleep"], ["⭐", "star favorite"], ["✨", "sparkles magic"],
  ["🌈", "rainbow"], ["☀️", "sun morning"], ["☁️", "cloud"], ["🌧️", "rain"], ["❄️", "snow winter"],
  ["🔥", "fire streak hot"], ["💧", "water drop drink hydrate"], ["🫧", "bubbles bath"],
  ["❤️", "heart love red"], ["🩷", "pink heart love"], ["💜", "purple heart"], ["💙", "blue heart"],
  ["💚", "green heart"], ["🤍", "white heart"], ["💖", "sparkling heart"], ["🎀", "ribbon bow"],
  ["📚", "books study school"], ["📖", "book read"], ["✏️", "pencil write homework"], ["📝", "memo notes write"],
  ["🎓", "graduation school class"], ["🧠", "brain think learn"], ["💡", "idea light"], ["📌", "pin important"],
  ["📎", "paperclip attach"], ["🗂️", "folder files organise"], ["📅", "calendar date"], ["⏰", "alarm clock time"],
  ["⏳", "hourglass timer"], ["✅", "check done"], ["☑️", "checkbox"], ["🎯", "target goal focus"],
  ["💼", "briefcase work job"], ["💻", "laptop computer work"], ["📱", "phone call"], ["📧", "email mail"],
  ["✉️", "letter envelope"], ["📞", "telephone call"], ["🤝", "meeting handshake"], ["🗣️", "talk speak presentation"],
  ["☕", "coffee cafe"], ["🍵", "tea matcha"], ["🧋", "bubble tea boba"], ["🥐", "croissant breakfast"],
  ["🍜", "noodles food ramen"], ["🍱", "bento lunch"], ["🥗", "salad healthy"], ["🍎", "apple fruit"],
  ["🍓", "strawberry"], ["🍒", "cherries"], ["🍰", "cake dessert"], ["🎂", "birthday cake"],
  ["🧁", "cupcake"], ["🍪", "cookie"], ["🛒", "cart groceries shopping"], ["🧺", "basket groceries laundry"],
  ["🛍️", "shopping bags"], ["🎁", "gift present"], ["🎉", "party celebrate"], ["🎈", "balloon party"],
  ["🏡", "home house"], ["🧹", "broom clean chores"], ["🧽", "sponge clean dishes"], ["🧼", "soap wash"],
  ["🛁", "bath relax self-care"], ["🛏️", "bed sleep rest"], ["🧸", "teddy bear cozy"], ["🕯️", "candle cozy"],
  ["🧘", "yoga meditate calm"], ["🏃", "run exercise"], ["🚶", "walk"], ["🚴", "bike cycle"],
  ["🏋️", "gym lift workout"], ["🩺", "doctor appointment health"], ["💊", "medicine pill"], ["🦷", "dentist tooth"],
  ["💆", "massage relax"], ["💅", "nails self-care"], ["🪥", "toothbrush"], ["🌞", "sunny happy"],
  ["🚌", "bus transport"], ["🚗", "car drive"], ["🚆", "train travel"], ["✈️", "plane travel flight"],
  ["⛽", "fuel gas"], ["🗺️", "map trip"], ["🧳", "luggage trip"], ["🏖️", "beach holiday vacation"],
  ["💰", "money bag savings"], ["💵", "dollar cash money"], ["💳", "card payment"], ["🧾", "receipt bill"],
  ["🐷", "piggy bank savings"], ["📈", "chart up growth"], ["📉", "chart down"], ["🏦", "bank"],
  ["🔁", "repeat subscription recurring"], ["🎬", "movie film entertainment"], ["🎮", "game play"], ["🎵", "music song"],
  ["🎧", "headphones music podcast"], ["📺", "tv show"], ["🎨", "art paint creative"], ["📷", "camera photo"],
  ["🐶", "dog pet"], ["🐱", "cat pet"], ["🐰", "bunny rabbit"], ["🐻", "bear"], ["🐥", "chick cute"],
  ["🦋", "butterfly"], ["🐝", "bee busy"], ["🐢", "turtle slow steady"], ["🍄", "mushroom"],
  ["😊", "smile happy"], ["🥰", "love happy"], ["😌", "relieved calm"], ["😴", "sleepy tired"],
  ["🤯", "overwhelmed mind blown"], ["😤", "frustrated"], ["🥲", "bittersweet"], ["💪", "strong effort"],
  ["🙌", "celebrate yay"], ["👏", "clap well done"], ["🫶", "heart hands care"], ["🌍", "earth world"],
];

export function searchEmoji(q: string): string[] {
  const query = q.trim().toLowerCase();
  if (!query) return EMOJI.map(([e]) => e);
  return EMOJI.filter(([e, k]) => k.includes(query) || e === query).map(([e]) => e);
}
