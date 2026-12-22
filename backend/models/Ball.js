
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema({
  matchId: {
    type: String,
    required: true
  },

  innings: {
    type: Number,
    default: 1
  },

  seq: {
    type: Number,
    required: true
  },

  over: {
    type: Number,
    required: true
  },

  ball: {
    type: Number,
    required: true
  },

  batsman: {
    type: String,
    default: "Batsman"
  },

  bowler: {
    type: String,
    default: "Bowler"
  },

  runs: {
    type: Number,
    default: 0
  },

  extras: {
    type: Number,
    default: 0
  },

  totalRuns: {
    type: Number,
    default: 0
  },

  isWide: {
    type: Boolean,
    default: false
  },

  isNoBall: {
    type: Boolean,
    default: false
  },

  wicket: {
    type: Boolean,
    default: false
  },

  commentary: {
    type: String,
    default: ""
  }

}, { timestamps: true });

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;
