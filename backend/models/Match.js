
import mongoose from "mongoose";

const matchSchema = new mongoose.Schema({
  matchId: {
    type: String,
    required: true,
    unique: true
  },

  teamA: {
    type: String,
    required: true
  },

  teamB: {
    type: String,
    required: true
  },

  battingTeam: {
    type: String,
    default: "teamA"
  },

  bowlingTeam: {
    type: String,
    default: "teamB"
  },

  innings: {
    type: Number,
    default: 1
  },

  status: {
    type: String,
    enum: ["Upcoming", "Live", "Completed"],
    default: "Upcoming"
  },

  venue: {
    type: String,
    default: "Demo Stadium"
  },

  matchType: {
    type: String,
    default: "T20"
  }

}, { timestamps: true });

const Match = mongoose.model("Match", matchSchema);

export default Match;
