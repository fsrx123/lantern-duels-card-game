// cards.js — the four suits and the card pool of Lantern Duels.
// Every suit is told apart by shape AND colour: Ember is a red flame,
// Tide a blue droplet, Leaf a green leaf, Star a gold star.

export const SUITS = {
  ember: { name: 'Ember', shape: 'flame', color: '#ff5a3c', deep: '#7a1d10', glow: '#ffb03a' },
  tide:  { name: 'Tide',  shape: 'drop',  color: '#2ea6ff', deep: '#0d3f6e', glow: '#7fe3ff' },
  leaf:  { name: 'Leaf',  shape: 'leaf',  color: '#3fd96b', deep: '#14532a', glow: '#b6ff8f' },
  star:  { name: 'Star',  shape: 'star',  color: '#ffc93c', deep: '#6e4d05', glow: '#fff3a6' },
};

// Inline SVG path for each suit shape, drawn on a 100x100 box.
export const SUIT_PATHS = {
  flame: 'M50 4 C58 26 84 38 84 64 a34 30 0 1 1 -68 0 C16 42 34 34 40 20 C44 30 50 34 54 36 C50 24 48 14 50 4 Z',
  drop:  'M50 4 C62 30 84 48 84 68 a34 30 0 1 1 -68 0 C16 48 38 30 50 4 Z',
  leaf:  'M88 12 C50 14 18 40 14 84 C20 88 26 88 30 86 C34 60 52 40 78 26 C52 44 34 66 28 88 C60 90 88 58 88 12 Z',
  star:  'M50 2 L62 38 L99 38 L69 60 L80 97 L50 74 L20 97 L31 60 L1 38 L38 38 Z',
};

// kind: strike (damage), pierce (damage through shield), guard (shield),
// mend (heal), draw, drain (damage + heal), surge (energy + draw).
// value is the headline number; resonance adds +2 to it (see state.js).
export const CARD_POOL = [
  { id: 'cinder-jab',    name: 'Cinder Jab',    suit: 'ember', cost: 1, kind: 'strike', value: 4,  copies: 3 },
  { id: 'flare-lance',   name: 'Flare Lance',   suit: 'ember', cost: 2, kind: 'strike', value: 7,  copies: 3 },
  { id: 'pyre-blast',    name: 'Pyre Blast',    suit: 'ember', cost: 3, kind: 'strike', value: 11, copies: 2 },
  { id: 'ember-ward',    name: 'Ember Ward',    suit: 'ember', cost: 1, kind: 'guard',  value: 5,  copies: 2 },
  { id: 'tide-dart',     name: 'Tide Dart',     suit: 'tide',  cost: 1, kind: 'strike', value: 3,  copies: 3, bonus: 'draw1' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  cost: 2, kind: 'drain',  value: 5,  copies: 2 },
  { id: 'moonwell',      name: 'Moonwell',      suit: 'tide',  cost: 1, kind: 'draw',   value: 2,  copies: 2 },
  { id: 'deep-current',  name: 'Deep Current',  suit: 'tide',  cost: 3, kind: 'drain',  value: 8,  copies: 1 },
  { id: 'bark-shield',   name: 'Bark Shield',   suit: 'leaf',  cost: 1, kind: 'guard',  value: 6,  copies: 3 },
  { id: 'thorn-volley',  name: 'Thorn Volley',  suit: 'leaf',  cost: 2, kind: 'strike', value: 6,  copies: 2 },
  { id: 'sap-mend',      name: 'Sap Mend',      suit: 'leaf',  cost: 2, kind: 'mend',   value: 7,  copies: 2 },
  { id: 'old-oak',       name: 'Old Oak',       suit: 'leaf',  cost: 3, kind: 'guard',  value: 12, copies: 1 },
  { id: 'star-shard',    name: 'Star Shard',    suit: 'star',  cost: 1, kind: 'pierce', value: 3,  copies: 3 },
  { id: 'comet-fall',    name: 'Comet Fall',    suit: 'star',  cost: 3, kind: 'pierce', value: 9,  copies: 2 },
  { id: 'wish-light',    name: 'Wish Light',    suit: 'star',  cost: 0, kind: 'surge',  value: 1,  copies: 2 },
  { id: 'dawn-prayer',   name: 'Dawn Prayer',   suit: 'star',  cost: 2, kind: 'mend',   value: 5,  copies: 2, bonus: 'draw1' },
];

const BY_ID = new Map(CARD_POOL.map((c) => [c.id, c]));
let uid = 0;

// A fresh physical card instance from a pool definition.
export function makeCard(id) {
  const def = BY_ID.get(id);
  if (!def) throw new Error('unknown card ' + id);
  return { ...def, uid: ++uid };
}

// The one-line rules text printed on a card face, value included.
export function cardText(card, boosted = 0) {
  const v = card.value + boosted;
  switch (card.kind) {
    case 'strike': return `Deal ${v}` + (card.bonus === 'draw1' ? ', draw 1' : '');
    case 'pierce': return `Deal ${v} through shield`;
    case 'guard':  return `Gain ${v} shield`;
    case 'mend':   return `Heal ${v}` + (card.bonus === 'draw1' ? ', draw 1' : '');
    case 'drain':  return `Deal ${v}, heal ${Math.ceil(v / 2)}`;
    case 'draw':   return `Draw ${v} cards`;
    case 'surge':  return `+${v} lantern, draw 1`;
    default:       return '';
  }
}

// Short verb used in the Keeper's telegraphed intent.
export function intentVerb(kind) {
  return { strike: 'STRIKE', pierce: 'PIERCE', guard: 'GUARD', mend: 'MEND', drain: 'DRAIN', draw: 'DRAW', surge: 'SURGE' }[kind];
}
