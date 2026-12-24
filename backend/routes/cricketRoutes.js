
import express from "express";

const router = express.Router();

router.get("/current", async (req, res) => {
  try {
    const apiKey = process.env.CRICKET_API_KEY;

    const url = new URL(
      "https://api.cricapi.com/v1/currentMatches"
    );

    url.searchParams.set("apikey", apiKey);
    url.searchParams.set("offset", "0");

    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok || result.status !== "success") {
      return res.status(502).json({
        message: "Cricket API request failed"
      });
    }

    res.json({
      matches: result.data || []
    });

  } catch (error) {
    console.error("Cricket API error:", error.message);

    res.status(500).json({
      message: "Unable to fetch cricket matches"
    });
  }
});

export default router;
