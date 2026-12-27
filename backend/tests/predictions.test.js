import request from "supertest";
import { app } from "../server.js";

describe("Prediction API", () => {
  test("Rejects prediction when required details are missing", async () => {
    const response = await request(app)
      .post("/api/predictions")
      .send({
        matchId: "demo"
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please provide all prediction details"
    );
  });
});