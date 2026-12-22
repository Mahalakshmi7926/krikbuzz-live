
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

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

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

io.on("connection", (socket) => {
  console.log("Frontend connected:", socket.id);

  socket.on("joinMatch", (matchId) => {
    socket.join(matchId);
    console.log("Joined match:", matchId);
  });

  socket.on("disconnect", () => {
    console.log("Frontend disconnected");
  });
});

const startServer = async () => {
  try {
    await connectDB();

    // Pass Socket.IO to the simulator
    startDemoMatchSimulator(io);

    server.listen(PORT, () => {
      console.log(`Krikbuzz Live server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
  }
};

startServer();
