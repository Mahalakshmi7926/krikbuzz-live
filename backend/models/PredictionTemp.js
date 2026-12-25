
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
