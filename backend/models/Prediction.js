
import mongoose from "mongoose";

const predictionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false
  },

  matchId: {
    type: String,
    required: true
  },

  predictedWinner: {
    type: String,
    required: true
  },

  predictedTossWinner: {
    type: String,
    required: true
  },

  // Prediction scoring details
  isScored: {
    type: Boolean,
    default: false
  },

  awardedPoints: {
    type: Number,
    default: 0
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Prediction = mongoose.model(
  "Prediction",
  predictionSchema
);

export default Prediction;
