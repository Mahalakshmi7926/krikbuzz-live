
export function calculateScore(balls) {
  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const delivery of balls) {
    totalRuns += delivery.totalRuns || 0;

    if (delivery.wicket) {
      wickets++;
    }

    // Wides and no-balls do not count as legal balls
    if (!delivery.isWide && !delivery.isNoBall) {
      legalBalls++;
    }
  }

  const overs = Math.floor(legalBalls / 6);
  const remainingBalls = legalBalls % 6;

  return {
    runs: totalRuns,
    wickets,
    overs: `${overs}.${remainingBalls}`,
    legalBalls
  };
}
