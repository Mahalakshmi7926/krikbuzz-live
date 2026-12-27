
import express from "express";
import Prediction from "../models/Prediction.js";
import Leaderboard from "../models/Leaderboard.js";

const router = express.Router();

// Submit a prediction
router.post("/", async (req, res) => {
  try {
    const {
      matchId,
      predictedWinner,
      predictedTossWinner
    } = req.body;

    if (!matchId || !predictedWinner || !predictedTossWinner) {
      return res.status(400).json({
        message: "Please provide all prediction details"
      });
    }

    const prediction = await Prediction.create({
      matchId,
      predictedWinner,
      predictedTossWinner
    });

    await Leaderboard.findOneAndUpdate(
      { username: "Guest" },
      {
        $inc: {
          totalPredictions: 1
        }
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
      }
    );

    res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    console.error("Prediction error:", error);

    res.status(500).json({
      message: "Failed to submit prediction"
    });
  }
});

// Score predictions for a completed match
router.post("/score-completed", async (req, res) => {
  try {
    const { matchId, teams, status, matchEnded } = req.body;

    if (
      !matchId ||
      !Array.isArray(teams) ||
      !status ||
      matchEnded !== true
    ) {
      return res.status(400).json({
        message: "Valid completed match details are required"
      });
    }

    // Find the winner from the match status
    const winner = teams.find(team =>
      status.toLowerCase().startsWith(
        `${team.toLowerCase()} won`
      )
    );

    if (!winner) {
      return res.json({
        message: "Winner could not be determined. No scores updated."
      });
    }

    const predictions = await Prediction.find({
      matchId,
      $or: [
        { isScored: false },
        { isScored: { $exists: false } }
      ]
    });

    let correctCount = 0;

    for (const prediction of predictions) {
      const isCorrect =
        prediction.predictedWinner.toLowerCase() ===
        winner.toLowerCase();

      const points = isCorrect ? 10 : 0;

      // Mark prediction as scored only once
      const updated = await Prediction.findOneAndUpdate(
        {
          _id: prediction._id,
          $or: [
            { isScored: false },
            { isScored: { $exists: false } }
          ]
        },
        {
          $set: {
            isScored: true,
            awardedPoints: points
          }
        },
        { new: true }
      );

      if (updated && isCorrect) {
        correctCount++;

        await Leaderboard.findOneAndUpdate(
          { username: "Guest" },
          {
            $inc: {
              points: 10,
              correctPredictions: 1
            }
          },
          {
            upsert: true,
            setDefaultsOnInsert: true
          }
        );
      }
    }

    res.json({
      message: "Prediction scoring completed",
      winner,
      predictionsScored: predictions.length,
      correctPredictions: correctCount
    });

  } catch (error) {
    console.error("Scoring error:", error);

    res.status(500).json({
      message: "Failed to score predictions"
    });
  }
});

// Get predictions for a match
router.get("/:matchId", async (req, res) => {
  try {
    const predictions = await Prediction.find({
      matchId: req.params.matchId
    });

    res.json({ predictions });

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve predictions"
    });
  }
});

export default router;
