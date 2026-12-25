import mongoose from "mongoose";

const leaderboardSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false
  },

  username: {
    type: String,
    default: "Guest"
  },

  points: {
    type: Number,
    default: 0
  },

  correctPredictions: {
    type: Number,
    default: 0
  },

  totalPredictions: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

const Leaderboard = mongoose.model(
  "Leaderboard",
  leaderboardSchema
);

export default Leaderboard;