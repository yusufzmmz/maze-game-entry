// The Gambit: a wager laid on your own run. In Gambit Run mode the keeper
// stakes 1,000 points before the first step: reach the Tide Gate before
// your echo ghost and the stake pays out in full; let the echo beat you
// home and half the stake is forfeit. It turns the echo race from a bonus
// into a bet you feel on every wrong turn — depth with a price tag.

export const GAMBIT_STAKE = 1000;
export const GAMBIT_FORFEIT = 500;

export function isGambitRun(state) {
  return state.mode === 'gambit';
}

export function gambitBanner(state) {
  if (!isGambitRun(state)) return null;
  if (state.echo?.finished) return `♠ GAMBIT LOST — echo home first, −${GAMBIT_FORFEIT} forfeit`;
  return `♠ GAMBIT — ${GAMBIT_STAKE.toLocaleString('en-US')} wagered: beat your echo home!`;
}

// Settle the wager at the finish. Returns the score delta and the line
// the finish screen prints; a non-gambit run settles for nothing.
export function settleGambit(state, escaped) {
  if (!isGambitRun(state)) return { delta: 0, label: null, won: false };
  const beatEcho = escaped && state.echo && !state.echo.finished;
  if (beatEcho) {
    return { delta: GAMBIT_STAKE, won: true, label: `♠ GAMBIT WON +${GAMBIT_STAKE.toLocaleString('en-US')} — you beat your echo home` };
  }
  return { delta: -GAMBIT_FORFEIT, won: false, label: `♠ GAMBIT LOST −${GAMBIT_FORFEIT} — your echo beat you home` };
}
