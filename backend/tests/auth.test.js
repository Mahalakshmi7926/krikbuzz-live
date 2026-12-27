
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";

import { app } from "../server.js";
import User from "../models/User.js";

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test_secret_key_for_authentication";

  mongoServer = await MongoMemoryServer.create();

  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe("Authentication API", () => {

  // 1. Signup
  test("Signup should create a normal user", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "testuser",
        email: "test@example.com",
        password: "password123"
      });

    expect(response.status).toBe(201);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.role).toBe("user");
  });

  // 2. Public signup must not create admins
  test("Signup should not allow admin role assignment", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "adminuser",
        email: "admin@example.com",
        password: "password123",
        role: "admin"
      });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("user");
  });

  // 3. Duplicate email
  test("Duplicate email should be rejected", async () => {
    await User.create({
      username: "firstuser",
      email: "test@example.com",
      password: "password123"
    });

    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "seconduser",
        email: "test@example.com",
        password: "password123"
      });

    expect(response.status).toBe(409);
  });

  // 4. Login
  test("Login should return a JWT token", async () => {
    await User.create({
      username: "testuser",
      email: "test@example.com",
      password: "password123"
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "password123"
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });

  // 5. Incorrect password
  test("Incorrect password should be rejected", async () => {
    await User.create({
      username: "testuser",
      email: "test@example.com",
      password: "password123"
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "wrongpassword"
      });

    expect(response.status).toBe(401);
  });

  // 6. Admin dashboard without token
  test("Admin dashboard should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/admin/dashboard");

    expect(response.status).toBe(401);
  });

  // 7. Invalid token
  test("Admin dashboard should reject invalid tokens", async () => {
    const response = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  // 8. Normal user access denied
  test("Normal users should not access admin dashboard", async () => {
    const token = jwt.sign(
      {
        id: new mongoose.Types.ObjectId().toString(),
        username: "normaluser",
        role: "user"
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  // 9. Admin access allowed
  test("Admins should access admin dashboard", async () => {
    const token = jwt.sign(
      {
        id: new mongoose.Types.ObjectId().toString(),
        username: "adminuser",
        role: "admin"
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.role).toBe("admin");
    expect(response.body.admin).toBe("adminuser");
  });

});
