
import "dotenv/config";

async function testCricketAPI() {
  try {
    const apiKey = process.env.CRICKET_API_KEY;

    if (!apiKey) {
      throw new Error("API key not found in backend/.env");
    }

    const url = new URL("https://api.cricapi.com/v1/currentMatches");
    url.searchParams.set("apikey", apiKey);
    url.searchParams.set("offset", "0");

    const response = await fetch(url);
    const result = await response.json();

    console.log("API Status:", result.status);
    console.log("API Usage:", result.info);

    if (result.status !== "success") {
      console.log("API Error:", result);
      return;
    }

    console.log("\nCurrent Matches:");

    for (const match of (result.data || []).slice(0, 5)) {
      console.log({
        name: match.name,
        score: match.score,
        status: match.status
      });
    }

  } catch (error) {
    console.error("API Test Failed:", error.message);
  }
}

testCricketAPI();
