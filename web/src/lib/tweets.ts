// Tweets "buzz" autour des skins CS2.
// ⚠️ PLACEHOLDER : contenu d'exemple, éditable ici. Brancher une vraie source plus tard
// (API X payante, ou curation manuelle / liste de comptes). Voir context.md.

export interface Tweet {
  id: string;
  author: string;
  handle: string;
  text: string;
  likes: number;
  date: string;
  url?: string;
}

export const SAMPLE_TWEETS: Tweet[] = [
  {
    id: "1",
    author: "ohnePixel",
    handle: "ohnePixel",
    text: "Une AK-47 Gold Arabesque Factory New vient de partir pour plus de 40 000 $. Le marché haut de gamme ne ralentit pas.",
    likes: 18400,
    date: "il y a 2 h",
  },
  {
    id: "2",
    author: "CSGO Skins",
    handle: "csgoskins",
    text: "Drop rare : un Karambit Doppler Sapphire Factory New a changé de mains aujourd'hui. Les phases bleues s'arrachent.",
    likes: 9200,
    date: "il y a 5 h",
  },
  {
    id: "3",
    author: "Skin Watch",
    handle: "skinwatch",
    text: "L'AWP Dragon Lore Souvenir continue de grimper. +12 % sur les ventes de la semaine.",
    likes: 7600,
    date: "il y a 8 h",
  },
  {
    id: "4",
    author: "Float God",
    handle: "floatgod",
    text: "Une M4A4 Howl Factory New low float vient de se vendre. Les contraband restent les reines du marché.",
    likes: 6100,
    date: "hier",
  },
  {
    id: "5",
    author: "Trade Up",
    handle: "tradeup",
    text: "Nouveau record pour une Sport Gloves Pandora's Box. Les gants premium n'ont jamais été aussi demandés.",
    likes: 4800,
    date: "hier",
  },
];

export function topTweets(n = 5): Tweet[] {
  return [...SAMPLE_TWEETS].sort((a, b) => b.likes - a.likes).slice(0, n);
}
