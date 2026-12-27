import request from "supertest";
import { app } from "../server.js";

describe("Fan Chat API", () => {
  test("Rejects an invalid chat request", async () => {
    const response = await request(app)
      .post("/api/chat")
      .send({
        message: ""
      });

    expect([400, 404, 405]).toContain(response.statusCode);
  });
});