import express from "express";
import Leaderboard from "../models/Leaderboard.js";

const router = express.Router();

// Get leaderboard sorted by points
router.get("/", async (req, res) => {
  try {
    const leaderboard = await Leaderboard.find()
      .sort({ points: -1 })
      .limit(20);

    res.json({
      leaderboard
    });

  } catch (error) {
    console.error("Leaderboard error:", error);

    res.status(500).json({
      message: "Failed to retrieve leaderboard"
    });
  }
});

export default router;