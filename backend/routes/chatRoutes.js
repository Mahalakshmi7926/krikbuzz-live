
import express from "express";
import Chat from "../models/Chat.js";

const router = express.Router();

// Get chat messages for a match
router.get("/:matchId", async (req, res) => {
  try {
    const messages = await Chat.find({
      matchId: req.params.matchId
    })
      .sort({ createdAt: 1 })
      .limit(100);

    res.json({ messages });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      message: "Failed to retrieve chat messages"
    });
  }
});

export default router;
