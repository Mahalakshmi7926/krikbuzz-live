
import Ball from "../models/Ball.js";
import Match from "../models/Match.js";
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

// Restore the previous match state from MongoDB
async function restoreMatchState() {

  // Create demo match if it does not exist
  await Match.findOneAndUpdate(
    { matchId: "demo" },
    {
      $setOnInsert: {
        teamA: "Demo XI",
        teamB: "Practice XI",
        battingTeam: "Demo XI",
        bowlingTeam: "Practice XI",
        innings: 1,
        status: "Live",
        venue: "Demo Stadium",
        matchType: "T20"
      }
    },
    { upsert: true, new: true }
  );

  const savedBalls = await Ball.find({
    matchId: "demo"
  }).sort({ seq: 1 });

  if (savedBalls.length === 0) {
    console.log("No previous demo deliveries found.");
    return;
  }

  // Continue from the highest saved sequence number
  sequence = Math.max(...savedBalls.map(ball => ball.seq));

  // Find the latest innings
  innings = Math.max(...savedBalls.map(ball => ball.innings));

  // Get deliveries from the latest innings
  const currentInningsBalls = savedBalls.filter(
    ball => ball.innings === innings
  );

  totalRuns = currentInningsBalls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  wickets = currentInningsBalls.filter(
    ball => ball.wicket
  ).length;

  legalBalls = currentInningsBalls.filter(
    ball => !ball.isWide && !ball.isNoBall
  ).length;

  console.log("Previous match restored!");
  console.log(
    `Score: ${totalRuns}/${wickets} | Overs: ${Math.floor(legalBalls / 6)}.${legalBalls % 6} | Innings: ${innings}`
  );
}

export async function generateBall() {
  // Start a new innings after 10 wickets or 20 overs
  if (wickets >= 10 || legalBalls >= 120) {
  innings++;

  await Match.findOneAndUpdate(
    { matchId: "demo" },
    { innings: innings }
  );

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
export async function startDemoMatchSimulator(io) {
  await restoreMatchState();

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
