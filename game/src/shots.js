// Deterministic screenshot scenes: fixed racks and forged words so every
// render of the game shows the same readable moment. Scores below are the
// game's own: FORGE pays 18 (9 x2 for 5 letters) and mints the star on F;
// STORAGE with that star pays 36 (8 x3 for 7 letters, x1.5 chain bonus).
export function applyShot(name, api) {
  const { state, startRound, forge, render, seedRng } = api;
  seedRng(20261203);
  if (name === 'howto') {
    document.getElementById('game').classList.add('hidden');
    document.getElementById('howto').classList.remove('hidden');
    return;
  }
  startRound(0);
  // FORGE is already forged; its F tile minted into the star now in play.
  state.tiles = [
    { letter: 'f', star: true }, { letter: 's', star: false },
    { letter: 't', star: false }, { letter: 'o', star: false },
    { letter: 'a', star: false }, { letter: 'g', star: false },
    { letter: 'e', star: false }, { letter: 'l', star: false },
  ];
  state.forged = ['FORGE +18'];
  state.score = 18;
  state.timeLeft = 47;
  // Build "STO★AGE" on the word bar: the star stands for R and is about
  // to burn for the +50% chain bonus.
  state.picked = [1, 2, 3, 0, 4, 5, 6];
  document.getElementById('msg').textContent = 'A star tile is in the word: forge it for the +50% chain bonus.';
  render();
  if (name === 'results') {
    // Forge it for real: 18 + 36 = 54 reaches the 50 target and the
    // game's own end-of-round screen reports the round.
    forge();
  }
}
