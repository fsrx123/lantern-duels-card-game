// state.js — the rules of Lantern Duels: turns, lanterns, resonance,
// kindling, damage through shield, and who has won. No DOM in here.

import { buildDeck, drawCards, makeRng } from './deck.js';

export const MAX_LIFE = 20;
export const RESONANCE_BONUS = 2; // 2nd+ card of a suit in one turn

function makeDuelist(name, rng) {
  return {
    name, life: MAX_LIFE, shield: 0,
    deck: buildDeck(rng), hand: [], discard: [],
    lanterns: 0, maxLanterns: 3, kindlesLeft: 1,
    suitsPlayed: {}, // suit -> count this turn, drives resonance
  };
}

export function newGame(seed = Date.now() % 100000) {
  const rng = makeRng(seed);
  const game = {
    rng, round: 1, phase: 'title', // title | player | keeper | won | lost
    player: makeDuelist('You', rng),
    keeper: makeDuelist('The Keeper', rng),
    intent: null, lastPlayed: null, log: [],
    stats: { dealt: 0, taken: 0, cardsPlayed: 0, resonances: 0 },
  };
  drawCards(game.player, 5, rng);
  drawCards(game.keeper, 5, rng);
  return game;
}

// Lanterns grow as the night deepens: 3, then 4 from round 3, 5 from round 5.
export function lanternsForRound(round) {
  return round >= 5 ? 5 : round >= 3 ? 4 : 3;
}

export function startTurn(game, who) {
  const d = game[who];
  d.maxLanterns = lanternsForRound(game.round);
  d.lanterns = d.maxLanterns;
  d.kindlesLeft = 1;
  d.suitsPlayed = {};
  drawCards(d, 1, game.rng);
}

// Would this card resonate if played right now?
export function resonanceFor(duelist, card) {
  return (duelist.suitsPlayed[card.suit] || 0) >= 1 ? RESONANCE_BONUS : 0;
}

export function canPlay(duelist, card) {
  return card.cost <= duelist.lanterns;
}

// Apply one card. Returns an event list the renderer turns into motion:
// {type:'damage'|'shield'|'heal'|'draw'|'lantern', who, amount, resonated}
export function playCard(game, who, card) {
  const me = game[who];
  const foe = who === 'player' ? game.keeper : game.player;
  const idx = me.hand.findIndex((c) => c.uid === card.uid);
  if (idx < 0 || !canPlay(me, card)) return [];
  me.hand.splice(idx, 1);
  me.discard.push(card);
  me.lanterns -= card.cost;
  const boost = resonanceFor(me, card);
  me.suitsPlayed[card.suit] = (me.suitsPlayed[card.suit] || 0) + 1;
  const v = card.value + boost;
  const events = [];
  const hit = (amount, pierce) => {
    let left = amount;
    if (!pierce && foe.shield > 0) {
      const soaked = Math.min(foe.shield, left);
      foe.shield -= soaked; left -= soaked;
      if (soaked) events.push({ type: 'soak', who: foe === game.player ? 'player' : 'keeper', amount: soaked });
    }
    foe.life = Math.max(0, foe.life - left);
    if (who === 'player') game.stats.dealt += left; else game.stats.taken += left;
    events.push({ type: 'damage', who: foe === game.player ? 'player' : 'keeper', amount: left, pierce });
  };
  const heal = (amount) => {
    const got = Math.min(MAX_LIFE - me.life, amount);
    me.life += got;
    events.push({ type: 'heal', who, amount: got });
  };
  switch (card.kind) {
    case 'strike': hit(v, false); break;
    case 'pierce': hit(v, true); break;
    case 'drain':  hit(v, false); heal(Math.ceil(v / 2)); break;
    case 'guard':
      me.shield += v;
      events.push({ type: 'shield', who, amount: v });
      break;
    case 'mend': heal(v); break;
    case 'draw': {
      const drawn = drawCards(me, v, game.rng);
      events.push({ type: 'draw', who, amount: drawn.length });
      break;
    }
    case 'surge':
      me.lanterns += v;
      drawCards(me, 1, game.rng);
      events.push({ type: 'lantern', who, amount: v });
      break;
  }
  if (card.bonus === 'draw1' && card.kind !== 'surge') {
    drawCards(me, 1, game.rng);
    events.push({ type: 'draw', who, amount: 1 });
  }
  if (who === 'player') {
    game.stats.cardsPlayed++;
    if (boost) game.stats.resonances++;
  }
  game.lastPlayed = { card, who, boost };
  events.push({ type: 'played', who, card, boost });
  checkEnd(game);
  return events;
}

// Kindle: burn a card from hand for +1 lantern. Every card has two uses.
export function kindleCard(game, who, card) {
  const me = game[who];
  const idx = me.hand.findIndex((c) => c.uid === card.uid);
  if (idx < 0 || me.kindlesLeft <= 0) return [];
  me.hand.splice(idx, 1);
  me.discard.push(card);
  me.kindlesLeft--;
  me.lanterns += 1;
  return [{ type: 'lantern', who, amount: 1, kindled: card }];
}

// Shield fades by half when its owner's next turn begins: no turtling.
export function fadeShield(duelist) {
  duelist.shield = Math.floor(duelist.shield / 2);
}

export function checkEnd(game) {
  if (game.keeper.life <= 0) game.phase = 'won';
  else if (game.player.life <= 0) game.phase = 'lost';
  return game.phase;
}
