// main.js — boots Lantern Duels, wires mouse and keyboard, runs the
// turn flow (you, then the Keeper card by card), and holds the
// ?shot= screenshot presets: honest frozen mid-game states.

import { SUITS, makeCard } from './cards.js';
import { newGame, startTurn, playCard, kindleCard, fadeShield, canPlay } from './state.js';
import { telegraphIntent, planKeeperTurn } from './ai.js';
import { renderAll, suitSvg, lanternSvg } from './render.js';
import { playSound, floatText, shake, flashHit, flyCard, lanternFlourish } from './effects.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let game = newGame(20261218);
const ui = { busy: false, focusIndex: -1, onPlay: null, onKindle: null };
let message = 'Light your lanterns.';

function render() { renderAll(game, ui, message); }

function anchorFor(who) {
  return $(who === 'player' ? 'player-portrait' : 'keeper-portrait');
}

// Turn engine events into motion, numbers and sound.
function showEvents(events) {
  for (const ev of events) {
    if (ev.type === 'damage' && ev.amount > 0) {
      floatText(anchorFor(ev.who), `-${ev.amount}`, 'bad');
      shake(anchorFor(ev.who)); flashHit(anchorFor(ev.who));
      playSound('hit');
    } else if (ev.type === 'soak') {
      floatText(anchorFor(ev.who), `shield -${ev.amount}`, 'shield');
      playSound('shield');
    } else if (ev.type === 'shield') {
      floatText(anchorFor(ev.who), `+${ev.amount} shield`, 'shield');
      playSound('shield');
    } else if (ev.type === 'heal' && ev.amount > 0) {
      floatText(anchorFor(ev.who), `+${ev.amount}`, 'good');
      playSound('heal');
    } else if (ev.type === 'lantern') {
      floatText(anchorFor(ev.who), `+${ev.amount} lantern`, 'gold');
      playSound(ev.kindled ? 'kindle' : 'resonate');
    } else if (ev.type === 'draw') {
      playSound('draw');
    } else if (ev.type === 'played' && ev.boost > 0) {
      floatText($('arena-slot'), 'RESONANCE +2', 'gold');
      playSound('resonate');
    }
  }
}

function checkGameOver() {
  if (game.phase !== 'won' && game.phase !== 'lost') return false;
  const won = game.phase === 'won';
  $('end-title').textContent = won ? 'VICTORY' : 'THE LIGHT GOES OUT';
  $('end-sub').textContent = won
    ? 'The Keeper bows and snuffs her last lantern. The night is yours.'
    : 'Your lanterns gutter and die. The Keeper keeps the night — this time.';
  $('end-stats').innerHTML =
    stat(game.round, 'ROUNDS') + stat(game.stats.dealt, 'DAMAGE DEALT') +
    stat(game.stats.cardsPlayed, 'CARDS PLAYED') + stat(game.stats.resonances, 'RESONANCES');
  $('end-screen').classList.remove('hidden');
  lanternFlourish($('end-lanterns'), !!shot, won ? { count: 34 } : { count: 10, dim: true });
  playSound(won ? 'win' : 'lose');
  render();
  return true;
}
function stat(num, lab) {
  return `<div class="end-stat"><div class="num">${num}</div><div class="lab">${lab}</div></div>`;
}

function beginPlayerTurn(first = false) {
  game.phase = 'player';
  fadeShield(game.player);
  if (!first) startTurn(game, 'player'); else {
    game.player.maxLanterns = 3; game.player.lanterns = 3; game.player.kindlesLeft = 1;
  }
  game.intent = telegraphIntent(game);
  message = game.intent.card
    ? `She will ${game.intent.verb.toLowerCase()} ${game.intent.amount}. Counter it.`
    : 'She waits. Press your advantage.';
  ui.busy = false;
  render();
}

ui.onPlay = (card, el) => {
  if (game.phase !== 'player' || ui.busy || !canPlay(game.player, card)) return;
  ui.busy = true;
  playSound('play');
  flyCard(el, $('arena-slot'), () => {
    const events = playCard(game, 'player', card);
    message = `You play ${card.name}.`;
    ui.busy = false;
    render();
    showEvents(events);
    checkGameOver();
  });
};

ui.onKindle = (card, el) => {
  if (game.phase !== 'player' || ui.busy) return;
  const events = kindleCard(game, 'player', card);
  if (events.length === 0) { message = 'No kindle left this turn.'; render(); return; }
  message = `You kindle ${card.name} for +1 lantern.`;
  render();
  showEvents(events);
};

function endTurn() {
  if (game.phase !== 'player' || ui.busy) return;
  game.phase = 'keeper';
  game.intent = null;
  ui.busy = true;
  fadeShield(game.keeper);
  startTurn(game, 'keeper');
  message = 'The Keeper plays…';
  render();
  playSound('turn');
  const plan = planKeeperTurn(game);
  let i = 0;
  const step = () => {
    if (game.phase === 'won' || game.phase === 'lost') return;
    if (i >= plan.length) {
      game.round++;
      setTimeout(() => beginPlayerTurn(), 420);
      return;
    }
    const card = plan[i++];
    const el = document.querySelector(`#keeper-hand .card[data-uid="${card.uid}"]`);
    const play = () => {
      const events = playCard(game, 'keeper', card);
      message = `The Keeper plays ${card.name}.`;
      render();
      showEvents(events);
      if (!checkGameOver()) setTimeout(step, 780);
    };
    if (el) { playSound('play'); flyCard(el, $('arena-slot'), play); }
    else play();
  };
  setTimeout(step, 560);
}

function startGame() {
  game = newGame((Date.now() % 90000) + 7);
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  game.lastPlayed = null;
  beginPlayerTurn(true);
}

function fitStage() {
  const scale = shot ? 1 : Math.min(innerWidth / 1300, innerHeight / 760, 1.15);
  $('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

// ---------- screenshot presets: real states, frozen motion ----------
function shotState(kind) {
  document.body.classList.add('shot');
  game = newGame(4242);
  const P = game.player, K = game.keeper;
  const hand = (ids) => ids.map(makeCard);
  if (kind === 'title') {
    game.phase = 'title';
    P.hand = hand(['flare-lance', 'bark-shield', 'tide-dart', 'star-shard', 'sap-mend']);
    K.hand = hand(['pyre-blast', 'ember-ward', 'undertow', 'wish-light']);
    P.lanterns = P.maxLanterns = 3;
    message = 'Light your lanterns.';
    render();
    return;
  }
  // A tense round 4: you are ahead on life, she is about to strike hard,
  // and your Ember cards are resonating after a Cinder Jab.
  game.round = 4;
  P.life = 14; P.shield = 6; K.life = 11; K.shield = 4;
  P.hand = hand(['flare-lance', 'cinder-jab', 'bark-shield', 'tide-dart', 'comet-fall', 'wish-light']);
  K.hand = hand(['pyre-blast', 'ember-ward', 'undertow', 'star-shard', 'moonwell']);
  P.maxLanterns = 4; P.lanterns = 3; P.kindlesLeft = 1;
  P.suitsPlayed = { ember: 1 };
  game.lastPlayed = { card: makeCard('cinder-jab'), who: 'player', boost: 0 };
  game.phase = 'player';
  game.intent = telegraphIntent(game);
  message = 'She will strike 11. Counter it.';
  $('title-screen').classList.add('hidden');
  if (kind === 'win' || kind === 'loss') {
    K.life = kind === 'win' ? 0 : 9;
    P.life = kind === 'win' ? 9 : 0;
    P.shield = 0; K.shield = 0;
    game.phase = kind === 'win' ? 'won' : 'lost';
    game.stats = { dealt: 27, taken: kind === 'win' ? 11 : 20, cardsPlayed: 14, resonances: 4 };
    game.round = 7;
    render();
    checkGameOver();
    return;
  }
  render();
}

// ---------- boot ----------
$('keeper-portrait').innerHTML = lanternSvg();
$('player-portrait').innerHTML = lanternSvg();
$('title-suits').innerHTML = Object.entries(SUITS).map(([key, s]) =>
  `<div class="title-suit" style="color:${s.color}">${suitSvg(key)}<span>${s.name.toUpperCase()}</span></div>`).join('');
lanternFlourish($('title-lanterns'), !!shot, { count: 20 });
fitStage();

if (shot) shotState(shot);
else { game.phase = 'title'; game.player.lanterns = game.player.maxLanterns = 3; render(); }

$('start-button').addEventListener('click', startGame);
$('again-button').addEventListener('click', startGame);
$('end-turn').addEventListener('click', endTurn);

addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') { startGame(); return; }
  if (game.phase === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { startGame(); return; }
  if (game.phase !== 'player' || ui.busy) return;
  if (ev.key === ' ' || ev.key === 'Enter' && ui.focusIndex < 0) { ev.preventDefault(); endTurn(); return; }
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
    const n = game.player.hand.length;
    if (n === 0) return;
    ui.focusIndex = (ui.focusIndex + (ev.key === 'ArrowRight' ? 1 : -1) + n) % n;
    render();
    return;
  }
  if (ev.key === 'Enter' && ui.focusIndex >= 0) {
    const card = game.player.hand[ui.focusIndex];
    const el = document.querySelectorAll('#player-hand .card')[ui.focusIndex];
    if (card && el) ui.onPlay(card, el);
    return;
  }
  if ((ev.key === 'k' || ev.key === 'K') && ui.focusIndex >= 0) {
    const card = game.player.hand[ui.focusIndex];
    if (card) ui.onKindle(card, null);
    return;
  }
  const num = parseInt(ev.key, 10);
  if (num >= 1 && num <= 8) {
    const card = game.player.hand[num - 1];
    const el = document.querySelectorAll('#player-hand .card')[num - 1];
    if (!card) return;
    if (ev.shiftKey) ui.onKindle(card, el);
    else if (el) ui.onPlay(card, el);
  }
});
