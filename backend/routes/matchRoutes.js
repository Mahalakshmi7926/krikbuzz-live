
import express from "express";
import Ball from "../models/Ball.js";
import Match from "../models/Match.js";

const router = express.Router();

// Get all matches
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find();
    res.json(matches);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve matches"
    });
  }
});

// Get match by ID
router.get("/:id", async (req, res) => {
  try {
    const match = await Match.findOne({
      matchId: req.params.id
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    res.json(match);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve match"
    });
  }
});

// Get ball-by-ball history
router.get("/:id/balls", async (req, res) => {
  try {
    const matchId = req.params.id;
    const since = Number(req.query.since || 0);

    if (!Number.isInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number"
      });
    }

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since }
    }).sort({ seq: 1 });

    res.json({ balls });
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve ball history"
    });
  }
});

export default router;
