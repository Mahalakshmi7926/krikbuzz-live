
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import cricketRoutes from "./routes/cricketRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import predictionRoutes from "./routes/predictionRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

import Ball from "./models/Ball.js";
import Chat from "./models/Chat.js";

import connectDB from "./config/db.js";
import { startDemoMatchSimulator } from "./services/matchSimulator.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10kb" }));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/cricket", cricketRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/chat", chatRoutes);

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Krikbuzz Live backend is running"
  });
});

// Socket.IO Connection
io.on("connection", (socket) => {
  console.log("Frontend connected:", socket.id);

  // Join Fan Chat Room
  socket.on("joinChat", (matchId) => {
    if (
      typeof matchId !== "string" ||
      !matchId.trim() ||
      matchId.length > 128
    ) {
      return;
    }

    socket.join(matchId);
    console.log("Joined chat room:", matchId);
  });

  // Join Match and Replay Missed Balls
  socket.on("joinMatch", async (request) => {
    try {
      const matchId =
        typeof request === "string"
          ? request
          : request?.matchId;

      const since =
        typeof request === "string"
          ? 0
          : Number(request?.since ?? 0);

      if (
        typeof matchId !== "string" ||
        !matchId.trim() ||
        matchId.length > 128 ||
        !Number.isInteger(since) ||
        since < 0
      ) {
        socket.emit("replayError", {
          message: "Invalid match ID or sequence number"
        });
        return;
      }

      socket.join(matchId);

      console.log(`Joined ${matchId}`);

      const balls = await Ball.find({
        matchId,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean();

      socket.emit("ballHistory", { balls });

    } catch (error) {
      console.error("Replay error:", error.message);

      socket.emit("replayError", {
        message: "Could not retrieve previous deliveries"
      });
    }
  });

  // Send and Save Fan Chat Messages
  socket.on("sendMessage", async (data) => {
    try {
      const { matchId, username, message } = data || {};

      if (
        typeof matchId !== "string" ||
        !matchId.trim() ||
        !socket.rooms.has(matchId) ||
        typeof message !== "string" ||
        !message.trim() ||
        message.trim().length > 500
      ) {
        socket.emit("chatError", {
          message: "Invalid chat message"
        });
        return;
      }

      const chatMessage = await Chat.create({
        matchId,
        username:
          typeof username === "string" && username.trim()
            ? username.trim().slice(0, 30)
            : "Guest",
        message: message.trim()
      });

      io.to(matchId).emit("newMessage", chatMessage);

    } catch (error) {
      console.error("Chat error:", error.message);

      socket.emit("chatError", {
        message: "Unable to send message"
      });
    }
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log("Frontend disconnected:", socket.id);
  });
});

// Start Backend
const startServer = async () => {
  try {
    await connectDB();

    await startDemoMatchSimulator(io);

    server.listen(PORT, () => {
      console.log(
        `Krikbuzz Live server running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
  }
};

// Do not automatically start the server during tests
if (process.env.NODE_ENV !== "test") {
  startServer();
}

// Export for Jest and Supertest
export { app, server, io };
