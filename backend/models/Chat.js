
import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  matchId: {
    type: String,
    required: true
  },

  username: {
    type: String,
    default: "Guest"
  },

  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
