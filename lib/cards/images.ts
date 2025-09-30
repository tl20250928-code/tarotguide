export function getCardImageSrc(cardName: string): string | null {
  const major = MAJOR_EN_TO_PATH[cardName];
  if (major) return encodeURI(major);

  const minor = tryMapMinor(cardName);
  return minor ? encodeURI(minor) : null;
}

const MAJOR_EN_TO_PATH: Record<string, string> = {
  "The Fool": "/cards/愚者（The Fool）.png",
  "The Magician": "/cards/魔术师（The Magician）.png",
  "The High Priestess": "/cards/女祭司（The High Priestess）.png",
  "The Empress": "/cards/女皇（The Empress）.png",
  "The Emperor": "/cards/皇帝（The Emperor）.png",
  "The Hierophant": "/cards/教皇（The Hierophant）.png",
  "The Lovers": "/cards/恋人（The Lovers）.png",
  "The Chariot": "/cards/战车（The Chariot）.png",
  "Strength": "/cards/力量（Strength）.png",
  "The Hermit": "/cards/隐者（The Hermit）.png",
  "Wheel of Fortune": "/cards/命运之轮（The Wheel of Fortune）.png",
  "Justice": "/cards/正义（Justice）.png",
  "The Hanged Man": "/cards/倒吊人（The Hanged Man）.png",
  "Death": "/cards/死神（Death）.png",
  "Temperance": "/cards/节制（Temperance）.png",
  "The Devil": "/cards/恶魔（The Devil）.png",
  "The Tower": "/cards/高塔（The Tower）.png",
  "The Star": "/cards/星星（The Star）.png",
  "The Moon": "/cards/月亮（The Moon）.png",
  "The Sun": "/cards/太阳（The Sun）.png",
  "Judgement": "/cards/审判（Judgment）.png",
  "Judgment": "/cards/审判（Judgment）.png", // alias
  "The World": "/cards/世界（The World）.png",
};

function tryMapMinor(cardName: string): string | null {
  // Expect format like "Ace of Wands", "Two of Cups", "Page of Swords", "King of Pentacles"
  const m = cardName.match(/^(Ace|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Page|Knight|Queen|King) of (Wands|Cups|Swords|Pentacles)$/);
  if (!m) return null;
  const rank = m[1];
  const suit = m[2];

  const num = RANK_TO_NUM[rank as keyof typeof RANK_TO_NUM];
  if (typeof num === 'number') {
    // numbered cards
    switch (suit) {
      case 'Wands':
        return `/cards/z_quanzhang${num}@2x.png`;
      case 'Cups':
        return `/cards/z_shengbei${num}_.png`;
      case 'Swords':
        return `/cards/z_baojian${num}@2x.png`;
      case 'Pentacles':
        return `/cards/z_xingbi${num}@2x.png`;
      default:
        return null;
    }
  }

  // court cards
  const court = rank as 'Page' | 'Knight' | 'Queen' | 'King';
  switch (suit) {
    case 'Wands':
      if (court === 'King') return `/cards/z_quanzhangguowang@2x.png`;
      if (court === 'Queen') return `/cards/z_quanzhanghuanghou@2x.png`;
      if (court === 'Knight') return `/cards/z_quanzhangqishi@2x.png`;
      if (court === 'Page') return `/cards/z_quanzhangquanshicong@2x.png`; // filename as provided
      return null;
    case 'Cups':
      if (court === 'King') return `/cards/z_shengbeiguowang_.png`;
      if (court === 'Queen') return `/cards/z_shengbeihuanggou_.png`; // filename as provided
      if (court === 'Knight') return `/cards/z_shengbeiqishi_.png`;
      if (court === 'Page') return `/cards/z_shengbeishicong_.png`;
      return null;
    case 'Swords':
      if (court === 'King') return `/cards/z_baojianguowang@2x.png`;
      if (court === 'Queen') return `/cards/z_baojianhuanghou@2x.png`;
      if (court === 'Knight') return `/cards/z_baojianqishi@2x.png`;
      if (court === 'Page') return `/cards/z_baojianshicong@2x.png`;
      return null;
    case 'Pentacles':
      if (court === 'King') return `/cards/z_xingbiguowang@2x.png`;
      if (court === 'Queen') return `/cards/z_xingbihuanghou@2x.png`;
      if (court === 'Knight') return `/cards/z_xingbiqishi@2x.png`;
      if (court === 'Page') return `/cards/z_xingbishicong@2x.png`;
      return null;
    default:
      return null;
  }
}

const RANK_TO_NUM = {
  Ace: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Seven: 7,
  Eight: 8,
  Nine: 9,
  Ten: 10,
} as const;


