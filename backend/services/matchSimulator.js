
import Ball from "../models/Ball.js";

let sequence = 0;
let totalRuns = 0;
let wickets = 0;
let legalBalls = 0;
let innings = 1;

const outcomes = [
  { runs: 0, wicket: false },
  { runs: 1, wicket: false },
  { runs: 2, wicket: false },
  { runs: 3, wicket: false },
  { runs: 4, wicket: false },
  { runs: 6, wicket: false },
  { runs: 0, wicket: true }
];

export async function generateBall() {
  // Start a new innings after 10 wickets or 20 overs
  if (wickets >= 10 || legalBalls >= 120) {
    innings++;
    totalRuns = 0;
    wickets = 0;
    legalBalls = 0;
  }

  const outcome =
    outcomes[Math.floor(Math.random() * outcomes.length)];

  const isWide = Math.random() < 0.05;
  const isNoBall = !isWide && Math.random() < 0.03;

  const extras = isWide || isNoBall ? 1 : 0;
  const runs = outcome.runs;

  const wicket =
    outcome.wicket && !isWide && !isNoBall;

  const total = runs + extras;

  // Calculate delivery position before updating legal balls
  const over = Math.floor(legalBalls / 6);
  const ball = (legalBalls % 6) + 1;

  sequence++;
  totalRuns += total;

  if (wicket) wickets++;

  if (!isWide && !isNoBall) {
    legalBalls++;
  }

  const newBall = await Ball.create({
    matchId: "demo",
    innings,
    seq: sequence,
    over,
    ball,
    batsman: "Demo Batsman",
    bowler: "Demo Bowler",
    runs,
    extras,
    totalRuns: total,
    isWide,
    isNoBall,
    wicket,
    commentary: wicket
      ? "WICKET! The batter is out!"
      : `${total} run(s) scored!`
  });

  return {
    ball: newBall,
    score: {
      runs: totalRuns,
      wickets,
      overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
    }
  };
}

// Generate one ball every 3 seconds
export function startDemoMatchSimulator(io) {
  console.log("Demo match simulator started!");

  setInterval(async () => {
    try {
      const result = await generateBall();
        io.to("demo").emit("ballUpdate", {
        ball: result.ball,
        score: result.score
});
      console.log(
        `DEMO: ${result.score.runs}/${result.score.wickets} | Overs: ${result.score.overs} | ${result.ball.commentary}`
      );
    } catch (error) {
      console.error("Simulator error:", error.message);
    }
  }, 3000);
}
