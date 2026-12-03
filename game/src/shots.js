// Deterministic screenshot scenes: fixed racks and forged words so every
// render of the game shows the same readable moment.
export function applyShot(name, api) {
  const { state, startRound, forge, render, seedRng } = api;
  seedRng(20261203);
  if (name === 'howto') {
    document.getElementById('game').classList.add('hidden');
    document.getElementById('howto').classList.remove('hidden');
    return;
  }
  startRound(0);
  // A rack with a star already minted, mid-chain.
  state.tiles = [
    { letter: 's', star: false }, { letter: 't', star: false },
    { letter: 'a', star: false }, { letter: 'r', star: true },
    { letter: 'f', star: false }, { letter: 'o', star: false },
    { letter: 'g', star: false }, { letter: 'e', star: false },
  ];
  state.forged = ['FORGE +42', 'STAR +18'];
  state.score = 168;
  state.timeLeft = 47;
  // Build "ST★R" on the word bar: the star is about to burn for a bonus.
  state.picked = [0, 1, 3, 5];
  document.getElementById('msg').textContent = 'A star tile is in the word: forge it for the +50% chain bonus.';
  render();
  if (name === 'results') {
    state.picked = [4, 5, 6, 7];
    forge();
    state.score = 342;
    state.forged.push('FLAME +96');
    state.over = true;
    document.getElementById('game').classList.add('hidden');
    const box = document.getElementById('results');
    box.classList.remove('hidden');
    document.getElementById('result-title').textContent = 'ROUND COMPLETE';
    document.getElementById('result-line').textContent = 'Round 1: 342 / 300 points — target reached!';
    document.getElementById('result-words').textContent =
      `Forged: ${state.forged.join(' · ')}. Total so far: 342.`;
    document.getElementById('next').textContent = 'NEXT ROUND';
  }
}
