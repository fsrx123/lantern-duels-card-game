// ai.js — The Keeper: she plays with an open hand and telegraphs her
// biggest planned card, so her choices can be read and countered.

import { canPlay, lanternsForRound, resonanceFor } from './state.js';
import { intentVerb } from './cards.js';

// Score one card for the Keeper in the current position.
function keeperValue(game, card, lanterns, suitsPlayed) {
  const boost = (suitsPlayed[card.suit] || 0) >= 1 ? 2 : 0;
  const v = card.value + boost;
  const me = game.keeper, foe = game.player;
  switch (card.kind) {
    case 'strike': return v * 1.0 + (foe.life <= v + foe.shield ? 30 : 0);
    case 'pierce': return v * 1.15 + (foe.shield >= 4 ? 2 : 0) + (foe.life <= v ? 30 : 0);
    case 'drain':  return v * 1.0 + (me.life <= 12 ? 3 : 0);
    case 'guard':  return v * (me.life <= 10 ? 0.95 : 0.55);
    case 'mend':   return Math.min(v, 20 - me.life) * 1.05;
    case 'draw':   return 3.2;
    case 'surge':  return 3.6;
    default: return 0;
  }
}

// Greedy plan: repeatedly take the best affordable card, favouring
// same-suit sequences for resonance. Returns cards in play order.
export function planKeeperTurn(game) {
  const me = game.keeper;
  let lanterns = lanternsForRound(game.round);
  const suitsPlayed = {};
  const hand = [...me.hand];
  const plan = [];
  for (;;) {
    let best = null, bestScore = 0.4; // threshold: don't waste weak cards
    for (const card of hand) {
      if (card.cost > lanterns) continue;
      // Efficiency matters: a 1-cost 4 beats a 3-cost 7 early.
      const score = keeperValue(game, card, lanterns, suitsPlayed) / (0.55 + card.cost * 0.5);
      if (score > bestScore) { bestScore = score; best = card; }
    }
    if (!best) break;
    plan.push(best);
    lanterns -= best.cost;
    suitsPlayed[best.suit] = (suitsPlayed[best.suit] || 0) + 1;
    hand.splice(hand.indexOf(best), 1);
    if (best.kind === 'surge') lanterns += best.value;
    if (plan.length >= 5) break;
  }
  return plan;
}

// The telegraph shown during the player's turn: her single biggest
// planned card, named plainly — "STRIKE 11" — so you can guard, race
// her mend, or kindle for the shield you need.
export function telegraphIntent(game) {
  const plan = planKeeperTurn(game);
  if (plan.length === 0) return { verb: 'WAIT', amount: 0, card: null, plan };
  const suits = {};
  let biggest = plan[0], biggestValue = -1;
  for (const card of plan) {
    const boost = (suits[card.suit] || 0) >= 1 ? 2 : 0;
    suits[card.suit] = (suits[card.suit] || 0) + 1;
    if (card.value + boost > biggestValue) { biggestValue = card.value + boost; biggest = card; }
  }
  return { verb: intentVerb(biggest.kind), amount: biggestValue, card: biggest, plan };
}

// Is this Keeper card part of her telegraphed plan? (for the highlight)
export function isPlanned(intent, card) {
  return !!intent && intent.plan.some((c) => c.uid === card.uid);
}

export { canPlay, resonanceFor };
