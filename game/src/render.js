// render.js — turns game state into the table: big readable cards,
// life and shield bars, lantern pips, the Keeper's telegraphed intent.

import { SUITS, SUIT_PATHS, cardText } from './cards.js';
import { MAX_LIFE, canPlay, resonanceFor } from './state.js';
import { isPlanned } from './ai.js';

const $ = (id) => document.getElementById(id);

export function suitSvg(suit, cls = 'suit-shape') {
  const s = SUITS[suit];
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">` +
    `<path d="${SUIT_PATHS[s.shape]}" fill="${s.color}" stroke="${s.glow}" stroke-width="3"/></svg>`;
}

export function lanternSvg(cls = 'lantern-icon') {
  return `<svg class="${cls}" viewBox="0 0 100 120" aria-hidden="true">` +
    `<rect x="38" y="2" width="24" height="10" rx="3" fill="#8a5a2b"/>` +
    `<ellipse cx="50" cy="62" rx="42" ry="48" fill="#ffb03a"/>` +
    `<ellipse cx="50" cy="62" rx="26" ry="48" fill="#ffd27a"/>` +
    `<ellipse cx="50" cy="62" rx="11" ry="44" fill="#fff3c4"/>` +
    `<rect x="38" y="108" width="24" height="10" rx="3" fill="#8a5a2b"/></svg>`;
}

// One card face. opts: {small, playable, resonating, planned, focused, index}
export function cardElement(card, opts = {}) {
  const s = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card suit-' + card.suit +
    (opts.small ? ' card-small' : '') +
    (opts.playable ? ' playable' : '') +
    (opts.dim ? ' dim' : '') +
    (opts.resonating ? ' resonating' : '') +
    (opts.planned ? ' planned' : '') +
    (opts.focused ? ' focused' : '');
  el.dataset.uid = card.uid;
  el.style.setProperty('--suit', s.color);
  el.style.setProperty('--suit-deep', s.deep);
  el.style.setProperty('--suit-glow', s.glow);
  const boost = opts.resonating ? 2 : 0;
  el.innerHTML =
    `<div class="card-cost">${lanternSvg()}<span>${card.cost}</span></div>` +
    (opts.resonating ? `<div class="resonance-badge">RESONANCE +2</div>` : '') +
    (opts.planned ? `<div class="planned-badge">SHE WILL PLAY</div>` : '') +
    `<div class="card-art">${suitSvg(card.suit)}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-suit-name">${s.name}</div>` +
    `<div class="card-value">${card.value + boost}</div>` +
    `<div class="card-text">${cardText(card, boost)}</div>` +
    (opts.index != null ? `<div class="card-key">${opts.index + 1}</div>` : '');
  return el;
}

function lifeBarHtml(duelist) {
  const pct = Math.max(0, Math.round((duelist.life / MAX_LIFE) * 100));
  return `<div class="life-wrap">
      <div class="life-heart">&#10084;</div>
      <div class="life-num">${duelist.life}</div>
      <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
      ${duelist.shield > 0 ? `<div class="shield-chip"><svg viewBox="0 0 100 110"><path d="M50 4 L92 16 V52 C92 82 72 98 50 106 C28 98 8 82 8 52 V16 Z" fill="#2ea6ff" stroke="#bfe3ff" stroke-width="5"/></svg>${duelist.shield}</div>` : ''}
    </div>`;
}

export function renderBars(game) {
  $('keeper-stats').innerHTML = lifeBarHtml(game.keeper);
  $('player-stats').innerHTML = lifeBarHtml(game.player);
  $('keeper-deck').textContent = `Deck ${game.keeper.deck.length}`;
  $('player-deck').textContent = `Deck ${game.player.deck.length} · Discard ${game.player.discard.length}`;
  $('round-label').textContent = `Round ${game.round}`;
  // Lantern pips: lit = energy left this turn.
  const p = game.player;
  let pips = '';
  for (let i = 0; i < p.maxLanterns; i++) {
    pips += `<span class="pip ${i < p.lanterns ? 'lit' : 'spent'}">${lanternSvg()}</span>`;
  }
  $('lantern-pips').innerHTML = pips +
    `<span class="lantern-count">${p.lanterns} lantern${p.lanterns === 1 ? '' : 's'}</span>`;
  $('kindle-hint').textContent = p.kindlesLeft > 0
    ? 'Right-click a card to kindle it: +1 lantern'
    : 'Kindle spent this turn';
}

export function renderIntent(game) {
  const box = $('intent');
  if (!game.intent || game.phase !== 'player') { box.innerHTML = ''; return; }
  const { verb, amount, card } = game.intent;
  if (!card) {
    box.innerHTML = `<span class="intent-label">THE KEEPER</span> waits and watches`;
    return;
  }
  const s = SUITS[card.suit];
  box.innerHTML =
    `<span class="intent-label">THE KEEPER WILL</span>` +
    `<span class="intent-verb" style="color:${s.color}">${verb} ${amount}</span>` +
    `<span class="intent-card">with ${card.name}</span>`;
}

export function renderHands(game, ui) {
  const keeperHand = $('keeper-hand');
  keeperHand.innerHTML = '';
  game.keeper.hand.forEach((card) => {
    keeperHand.appendChild(cardElement(card, {
      small: true,
      planned: game.phase === 'player' && isPlanned(game.intent, card),
    }));
  });
  if (game.keeper.hand.length === 0) {
    keeperHand.innerHTML = '<div class="empty-hand">her hand is empty</div>';
  }

  const playerHand = $('player-hand');
  playerHand.innerHTML = '';
  game.player.hand.forEach((card, i) => {
    const playable = game.phase === 'player' && !ui.busy && canPlay(game.player, card);
    const el = cardElement(card, {
      playable,
      dim: game.phase === 'player' && !canPlay(game.player, card),
      resonating: game.phase === 'player' && resonanceFor(game.player, card) > 0,
      focused: ui.focusIndex === i,
      index: i,
    });
    el.addEventListener('click', () => ui.onPlay(card, el));
    el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); ui.onKindle(card, el); });
    playerHand.appendChild(el);
  });
  if (game.player.hand.length === 0) {
    playerHand.innerHTML = '<div class="empty-hand">no cards — end your turn</div>';
  }
}

export function renderArena(game, message) {
  const slot = $('arena-slot');
  slot.innerHTML = '';
  if (game.lastPlayed) {
    const { card, who, boost } = game.lastPlayed;
    const el = cardElement(card, { small: true, resonating: boost > 0 });
    el.classList.add('arena-card', who === 'keeper' ? 'from-keeper' : 'from-player');
    slot.appendChild(el);
    const tag = document.createElement('div');
    tag.className = 'arena-tag';
    tag.textContent = who === 'keeper' ? 'The Keeper played' : 'You played';
    slot.appendChild(tag);
  } else {
    slot.innerHTML = `<div class="arena-empty">${lanternSvg('arena-lantern')}</div>`;
  }
  if (message != null) $('message').textContent = message;
}

export function renderAll(game, ui, message) {
  renderBars(game);
  renderIntent(game);
  renderHands(game, ui);
  renderArena(game, message);
  $('end-turn').disabled = game.phase !== 'player' || ui.busy;
  $('end-turn').textContent = game.phase === 'keeper' ? 'The Keeper plays…' : 'End Turn ▸';
}
