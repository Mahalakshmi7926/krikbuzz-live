
import express from "express";
import {
  authenticate,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin-only dashboard
router.get(
  "/dashboard",
  authenticate,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to the admin dashboard",
      admin: req.user.username,
      role: req.user.role
    });
  }
);

export default router;
