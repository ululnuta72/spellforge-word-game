// Spellforge: forge words from letter tiles; forged words mint wildcard
// star tiles, and spending a star pays a chain bonus before it burns out.
import { WORDS } from './words.js';
import { applyShot } from './shots.js';

const VALUES = { a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10 };
const BAG = 'aaaaaaaaabbccddddeeeeeeeeeeeeffggghhiiiiiiiijkllllmmnnnnnnooooooooppqrrrrrrssssttttttuuuuvvwwxyyz';
const TARGETS = [300, 450, 650];
const ROUND_SECONDS = 90;

export const state = {
  round: 0, score: 0, total: 0, timeLeft: ROUND_SECONDS,
  tiles: [], picked: [], forged: [], over: false, won: false,
};

let rngState = 123456789;
export function seedRng(seed) { rngState = seed >>> 0; }
function rand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}
function drawLetter() { return BAG[Math.floor(rand() * BAG.length)]; }

export function newRack() {
  state.tiles = Array.from({ length: 8 }, () => ({ letter: drawLetter(), star: false }));
  state.picked = [];
}

export function startRound(round) {
  state.round = round;
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.forged = [];
  state.over = false;
  newRack();
  render();
}

export function wordFromPicks() {
  return state.picked.map((i) => (state.tiles[i].star ? '*' : state.tiles[i].letter)).join('');
}

// A word with one star slot is valid when some letter fills the star.
export function validWord(pattern) {
  if (!pattern.includes('*')) return WORDS.has(pattern);
  for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
    if (WORDS.has(pattern.replace('*', ch))) return pattern.replace('*', ch);
  }
  return null;
}

export function scoreWord(pattern, resolved) {
  let sum = 0;
  for (const ch of resolved) sum += VALUES[ch];
  if (resolved.length >= 7) sum *= 3;
  else if (resolved.length >= 5) sum *= 2;
  if (pattern.includes('*')) sum = Math.round(sum * 1.5);
  return sum;
}

export function forge() {
  const pattern = wordFromPicks();
  if (pattern.length < 3) return message('Words need at least 3 letters.');
  const resolved = validWord(pattern);
  if (!resolved) return message(`"${pattern.replace('*', '★').toUpperCase()}" is not in the forge dictionary.`);
  const gained = scoreWord(pattern, resolved);
  state.score += gained;
  state.forged.push(`${resolved.toUpperCase()} +${gained}`);
  // Mint a star: the most valuable plain tile used becomes a wildcard.
  // Spending a star burns it out and deals a plain letter instead.
  const usedStar = state.picked.some((i) => state.tiles[i].star);
  let mint = -1, best = -1;
  for (const i of state.picked) {
    const t = state.tiles[i];
    if (!t.star && VALUES[t.letter] > best) { best = VALUES[t.letter]; mint = i; }
  }
  for (const i of state.picked) {
    if (state.tiles[i].star) state.tiles[i] = { letter: drawLetter(), star: false };
    else if (i === mint && !usedStar) state.tiles[i] = { letter: state.tiles[i].letter, star: true };
    else state.tiles[i] = { letter: drawLetter(), star: false };
  }
  state.picked = [];
  message(usedStar ? `Star burned! ${resolved.toUpperCase()} pays ${gained}.` : `${resolved.toUpperCase()} forged for ${gained}. A star tile glows in your rack.`);
  if (state.score >= TARGETS[state.round]) return endRound(true);
  render();
}

export function endRound(reached) {
  state.over = true;
  state.total += state.score;
  state.won = reached && state.round === TARGETS.length - 1;
  document.getElementById('game').classList.add('hidden');
  const box = document.getElementById('results');
  box.classList.remove('hidden');
  document.getElementById('result-title').textContent =
    state.won ? 'MASTER OF THE FORGE' : reached ? 'ROUND COMPLETE' : 'THE FORGE COOLS';
  document.getElementById('result-line').textContent =
    `Round ${state.round + 1}: ${state.score} / ${TARGETS[state.round]} points` +
    (reached ? ' — target reached!' : ' — target missed.');
  document.getElementById('result-words').textContent =
    `Forged: ${state.forged.join(' · ') || 'nothing'}. Total so far: ${state.total}.`;
  document.getElementById('next').textContent =
    state.won || !reached ? 'PLAY AGAIN' : 'NEXT ROUND';
}

function message(text) {
  document.getElementById('msg').textContent = text;
  render();
}

export function render() {
  document.getElementById('round').textContent = `${state.round + 1} / ${TARGETS.length}`;
  document.getElementById('score').textContent = state.score;
  document.getElementById('target').textContent = TARGETS[state.round];
  document.getElementById('time').textContent = Math.max(0, Math.ceil(state.timeLeft));
  const bar = document.getElementById('wordbar');
  bar.innerHTML = '';
  const pattern = wordFromPicks();
  for (let i = 0; i < Math.max(3, pattern.length); i += 1) {
    const slot = document.createElement('div');
    slot.className = 'slot' + (pattern[i] ? ' filled' : '') + (pattern[i] === '*' ? ' star' : '');
    slot.textContent = pattern[i] ? (pattern[i] === '*' ? '★' : pattern[i].toUpperCase()) : '';
    bar.appendChild(slot);
  }
  const rack = document.getElementById('rack');
  rack.innerHTML = '';
  state.tiles.forEach((tile, i) => {
    const el = document.createElement('button');
    el.className = 'tile' + (tile.star ? ' star' : '') + (state.picked.includes(i) ? ' used' : '');
    el.innerHTML = `${tile.star ? '★' : tile.letter.toUpperCase()}<span class="pts">${tile.star ? 'any' : VALUES[tile.letter]}</span>`;
    el.onclick = () => { if (!state.picked.includes(i)) { state.picked.push(i); render(); } };
    rack.appendChild(el);
  });
  document.getElementById('forged').textContent =
    state.forged.length ? `Forged: ${state.forged.join(' · ')}` : '';
}

document.getElementById('forge').onclick = forge;
document.getElementById('clear').onclick = () => { state.picked = []; render(); };
document.getElementById('shuffle').onclick = () => {
  state.tiles.sort(() => rand() - 0.5);
  state.picked = [];
  render();
};
document.getElementById('start').onclick = () => {
  document.getElementById('howto').classList.add('hidden');
  document.getElementById('game').classList.remove('hidden');
  startRound(0);
};
document.getElementById('next').onclick = () => {
  document.getElementById('results').classList.add('hidden');
  document.getElementById('game').classList.remove('hidden');
  if (state.won || state.score < TARGETS[state.round]) { state.total = 0; startRound(0); }
  else startRound(state.round + 1);
};
document.addEventListener('keydown', (e) => {
  if (state.over) return;
  if (e.key === 'Enter') forge();
  else if (e.key === 'Backspace') { state.picked.pop(); render(); }
  else if (/^[a-z]$/i.test(e.key)) {
    const letter = e.key.toLowerCase();
    const idx = state.tiles.findIndex((t, i) => !state.picked.includes(i) && !t.star && t.letter === letter);
    const starIdx = state.tiles.findIndex((t, i) => !state.picked.includes(i) && t.star);
    if (idx >= 0) state.picked.push(idx);
    else if (starIdx >= 0) state.picked.push(starIdx);
    render();
  }
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(shot, { state, startRound, forge, render, seedRng });
} else {
  document.getElementById('game').classList.add('hidden');
  document.getElementById('howto').classList.remove('hidden');
  startRound(0);
  document.getElementById('game').classList.add('hidden');
  setInterval(() => {
    if (!state.over && !document.getElementById('game').classList.contains('hidden')) {
      state.timeLeft -= 0.25;
      if (state.timeLeft <= 0) endRound(state.score >= TARGETS[state.round]);
      else render();
    }
  }, 250);
}
