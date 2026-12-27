
import { io as createClient } from "socket.io-client";
import mongoose from "mongoose";
import { server } from "../server.js";
import Ball from "../models/Ball.js";

describe("Socket.IO load and reconnect test", () => {
  let clients = [];
  let serverUrl;

  beforeAll(async () => {
    await mongoose.connect(
      process.env.MONGO_URI ||
      "mongodb://127.0.0.1:27017/krikbuzz_live"
    );

    await new Promise((resolve) => {
      server.listen(0, resolve);
    });

    serverUrl = `http://localhost:${server.address().port}`;
  }, 30000);

  afterAll(async () => {
    clients.forEach((client) => client.disconnect());

    await new Promise((resolve) => {
      if (server.listening) {
        server.close(resolve);
      } else {
        resolve();
      }
    });

    await mongoose.disconnect();
  }, 30000);

  test("50 clients can connect and receive ball history", async () => {
    const connections = Array.from(
      { length: 50 },
      () => createClient(serverUrl, {
        reconnection: false,
        timeout: 10000
      })
    );

    clients.push(...connections);

    await Promise.all(
      connections.map((client) =>
        new Promise((resolve, reject) => {
          client.once("connect", resolve);
          client.once("connect_error", reject);
        })
      )
    );

    expect(
      connections.filter((client) => client.connected)
    ).toHaveLength(50);

    const historyResults = await Promise.all(
      connections.map((client) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error("Ball history timeout")),
            15000
          );

          client.once("ballHistory", (data) => {
            clearTimeout(timer);
            resolve(data);
          });

          client.emit("joinMatch", {
            matchId: "demo",
            since: 0
          });
        })
      )
    );

    historyResults.forEach((history) => {
      expect(history).toHaveProperty("balls");
      expect(Array.isArray(history.balls)).toBe(true);
    });
  }, 60000);

  test("reconnecting client receives missed balls", async () => {
    const latestBall = await Ball.findOne({
      matchId: "demo"
    })
      .sort({ seq: -1 })
      .lean();

    expect(latestBall).toBeTruthy();

    const client = createClient(serverUrl, {
      reconnection: false,
      timeout: 10000
    });

    clients.push(client);

    await new Promise((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });

    const history = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("Replay timeout")),
        15000
      );

      client.once("ballHistory", (data) => {
        clearTimeout(timer);
        resolve(data);
      });

      client.emit("joinMatch", {
        matchId: "demo",
        since: latestBall.seq - 1
      });
    });

    expect(Array.isArray(history.balls)).toBe(true);

    expect(
      history.balls.some(
        (ball) => ball.seq === latestBall.seq
      )
    ).toBe(true);
  }, 30000);
});
