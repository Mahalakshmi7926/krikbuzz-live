
import express from "express";
import Prediction from "../models/PredictionTemp.js";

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

// Get predictions for a match
router.get("/:matchId", async (req, res) => {
  try {
    const predictions = await Prediction.find({
      matchId: req.params.matchId
    });

    res.json({
      predictions
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve predictions"
    });
  }
});

export default router;
