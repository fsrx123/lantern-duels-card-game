// deck.js — building, shuffling and drawing from a duelist's deck.

import { CARD_POOL, makeCard } from './cards.js';

// Small seeded RNG so screenshot presets and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// A full 35-card deck: every pool card in its printed copy count.
export function buildDeck(rng) {
  const deck = [];
  for (const def of CARD_POOL) {
    for (let i = 0; i < def.copies; i++) deck.push(makeCard(def.id));
  }
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Draw up to n cards into hand; reshuffles the discard pile when empty.
// Returns the cards actually drawn (for the deal animation).
export function drawCards(duelist, n, rng) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      duelist.deck = shuffle(duelist.discard, rng);
      duelist.discard = [];
    }
    if (duelist.hand.length >= 8) break;
    const card = duelist.deck.pop();
    duelist.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}
