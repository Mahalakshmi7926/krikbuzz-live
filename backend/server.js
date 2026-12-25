import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import cricketRoutes from "./routes/cricketRoutes.js";
import Ball from "./models/Ball.js";
import matchRoutes from "./routes/matchRoutes.js";
import connectDB from "./config/db.js";
import { startDemoMatchSimulator } from "./services/matchSimulator.js";
import predictionRoutes from "./routes/predictionRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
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

app.use(cors());
app.use(express.json());

app.use("/api/matches", matchRoutes);
app.use("/api/cricket", cricketRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Socket.IO connection
io.on("connection", (socket) => {
  console.log("Frontend connected:", socket.id);

  socket.on("joinMatch", async (request) => {
    try {
      const matchId =
        typeof request === "string"
          ? request
          : request.matchId;

      const since =
        typeof request === "string"
          ? 0
          : Number(request.since || 0);

      if (
        !matchId ||
        !Number.isInteger(since) ||
        since < 0
      ) {
        socket.emit("replayError", {
          message: "Invalid match ID or sequence number"
        });
        return;
      }

      socket.join(matchId);

      console.log(
        `Joined ${matchId}, replaying after sequence ${since}`
      );

      const balls = await Ball.find({
        matchId,
        seq: { $gt: since }
      }).sort({ seq: 1 }).lean();

      socket.emit("ballHistory", { balls });

      console.log(
        `Sent ${balls.length} previous deliveries`
      );

    } catch (error) {
      console.error("Replay error:", error.message);

      socket.emit("replayError", {
        message: "Could not retrieve previous deliveries"
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("Frontend disconnected:", socket.id);
  });
});

// Start server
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

startServer();
