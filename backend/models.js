import mongoose from "mongoose";
const model = (name, def, index) => {
  const s = new mongoose.Schema(def, { timestamps: true, versionKey: false });
  if (index) s.index(index, { unique: true });
  return mongoose.model(name, s);
};
export const User = model("KUser", { email: String, name: String, password: String, role: { type: String, default: "fan" } }, { email: 1 });
export const Ball = model("KBall", { matchId: String, seq: Number, innings: Number, over: Number, ball: Number, batter: String, bowler: String,
  runs: Number, extras: Number, totalRuns: Number, isWide: Boolean, isNoBall: Boolean, wicket: Boolean, commentary: String, score: Object }, { matchId: 1, seq: 1 });
export const Pick = model("KPick", { matchId: String, userId: String, name: String, innings: Number, over: Number, bucket: String,
  points: { type: Number, default: null } }, { matchId: 1, userId: 1, innings: 1, over: 1 });
export const Msg = model("KMsg", { matchId: String, name: String, text: String });
