
import express from "express";

const router = express.Router();

let cachedMatches = null;
let lastFetchedAt = 0;

const CACHE_DURATION = 20 * 60 * 1000;

router.get("/current", async (req, res) => {
  try {
    // Return cached matches if still fresh
    if (
      cachedMatches &&
      Date.now() - lastFetchedAt < CACHE_DURATION
    ) {
      return res.json({
        matches: cachedMatches,
        cached: true
      });
    }

    const apiKey = process.env.CRICKET_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        message: "Cricket API key is missing"
      });
    }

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

    cachedMatches = result.data || [];
    lastFetchedAt = Date.now();

    res.json({
      matches: cachedMatches,
      cached: false
    });

  } catch (error) {
    console.error("Cricket API error:", error.message);

    res.status(500).json({
      message: "Unable to fetch cricket matches"
    });
  }
});

export default router;
