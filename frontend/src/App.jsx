
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Radio,
  Trophy,
  MessageCircle
} from "lucide-react";

import socket from "./services/socket";
import "./App.css";

function App() {
  const [score, setScore] = useState({
    runs: 0,
    wickets: 0,
    overs: "0.0"
  });

  const [commentary, setCommentary] = useState(
    "Waiting for match updates..."
  );

  const [recentBalls, setRecentBalls] = useState([]);
  const [connected, setConnected] = useState(false);
  const [match, setMatch] = useState(null);

  // Remember the last received ball
  const lastSeqRef = useRef(0);

  // Store live balls while history is loading
  const pendingLiveRef = useRef([]);
  const historyReadyRef = useRef(false);
  const requestedSinceRef = useRef(0);

  // Fetch match details from MongoDB
  useEffect(() => {
    fetch("http://localhost:5000/api/matches/demo")
      .then(response => {
        if (!response.ok) {
          throw new Error("Failed to fetch match");
        }
        return response.json();
      })
      .then(data => {
        setMatch(data);
        console.log("Match details:", data);
      })
      .catch(error => {
        console.error("Match fetch error:", error);
      });
  }, []);

  // Socket.IO live updates and ball history
  useEffect(() => {
    let active = true;

    // Calculate score from saved deliveries
    function calculateScore(balls) {
      if (balls.length === 0) return null;

      const latestInnings = Math.max(
        ...balls.map(ball => ball.innings || 1)
      );

      const currentBalls = balls.filter(
        ball => (ball.innings || 1) === latestInnings
      );

      const runs = currentBalls.reduce(
        (sum, ball) => sum + ball.totalRuns,
        0
      );

      const wickets = currentBalls.filter(
        ball => ball.wicket
      ).length;

      const legalBalls = currentBalls.filter(
        ball => !ball.isWide && !ball.isNoBall
      ).length;

      return {
        runs,
        wickets,
        overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`
      };
    }

    // Update recent deliveries
    function updateRecentBalls(balls) {
      setRecentBalls(previous => {
        const combined = [...previous, ...balls];

        const unique = Array.from(
          new Map(
            combined.map(ball => [ball.seq, ball])
          ).values()
        );

        return unique
          .sort((a, b) => b.seq - a.seq)
          .slice(0, 12);
      });
    }

    // Process one new live delivery
    function handleBallUpdate(data) {
      const ball = data.ball;

      if (!ball || ball.seq <= lastSeqRef.current) {
        return;
      }

      lastSeqRef.current = ball.seq;

      setScore(data.score);
      setCommentary(ball.commentary);

      updateRecentBalls([ball]);
    }

    // Start or restart match replay
    function joinMatch() {
      historyReadyRef.current = false;
      pendingLiveRef.current = [];

      requestedSinceRef.current = lastSeqRef.current;

      socket.emit("joinMatch", {
        matchId: "demo",
        since: lastSeqRef.current
      });

      console.log(
        "Requesting deliveries after:",
        lastSeqRef.current
      );
    }

    // Connection status
    function handleConnect() {
      if (!active) return;

      setConnected(true);
      joinMatch();
    }

    function handleDisconnect() {
      setConnected(false);
      historyReadyRef.current = false;
    }

    // Receive saved and missed deliveries
    function handleBallHistory(data) {
      if (!active) return;

      const history = data.balls || [];
      const pending = pendingLiveRef.current;

      // Merge history and live deliveries
      const combined = Array.from(
        new Map(
          [...history, ...pending].map(
            ball => [ball.seq, ball]
          )
        ).values()
      ).sort((a, b) => a.seq - b.seq);

      const highestHistorySeq = history.reduce(
        (max, ball) => Math.max(max, ball.seq),
        requestedSinceRef.current
      );

      if (requestedSinceRef.current === 0) {
        // First page load: restore complete score
        const restoredScore = calculateScore(combined);

        if (restoredScore) {
          setScore(restoredScore);
        }
      }

      // Update latest sequence
      if (combined.length > 0) {
        lastSeqRef.current = Math.max(
          lastSeqRef.current,
          ...combined.map(ball => ball.seq)
        );

        const latestBall = combined[combined.length - 1];

        setCommentary(latestBall.commentary);

        updateRecentBalls(combined);
      }

      // Use score from the latest live event, if available
      const latestPending = pending
        .filter(ball => ball.seq > highestHistorySeq)
        .sort((a, b) => b.seq - a.seq)[0];

      if (latestPending) {
        const liveUpdate = pendingLiveRef.current.find(
          item => item.ball.seq === latestPending.seq
        );

        if (liveUpdate) {
          setScore(liveUpdate.score);
        }
      }

      pendingLiveRef.current = [];
      historyReadyRef.current = true;

      console.log(
        "Ball history loaded. Last sequence:",
        lastSeqRef.current
      );
    }

    // Receive live updates
    function handleLiveUpdate(data) {
      if (!historyReadyRef.current) {
        pendingLiveRef.current.push(data);
        return;
      }

      handleBallUpdate(data);
    }

    function handleReplayError(error) {
      console.error("Replay error:", error.message);
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("ballHistory", handleBallHistory);
    socket.on("ballUpdate", handleLiveUpdate);
    socket.on("replayError", handleReplayError);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      active = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("ballHistory", handleBallHistory);
      socket.off("ballUpdate", handleLiveUpdate);
      socket.off("replayError", handleReplayError);
    };
  }, []);

  return (
    <div className="app">

      <nav className="navbar">
        <div className="logo">
          <span>🏏</span> Krikbuzz
          <span className="logo-live">LIVE</span>
        </div>

        <div className="nav-links">
          <a className="active" href="#home">Home</a>
          <a href="#score">Live Scores</a>
          <a href="#commentary">Commentary</a>
        </div>

        <div className="connection">
          <span className={connected ? "dot online" : "dot offline"}></span>
          {connected ? "Connected" : "Disconnected"}
        </div>
      </nav>

      <main className="container" id="home">

        <section className="welcome">
          <div>
            <p className="eyebrow">YOUR CRICKET CENTRE</p>
            <h1>Cricket, <span>Live.</span></h1>
            <p>Follow every ball. Experience every moment.</p>
          </div>

          <div className="live-tag">
            <Radio size={17} /> LIVE DEMO
          </div>
        </section>

        <section className="score-card" id="score">

          <div className="match-heading">
            <div>
              <span className="live-label">● LIVE MATCH</span>
              <h2>
                {match
                  ? `${match.teamA} vs ${match.teamB}`
                  : "Loading match..."}
              </h2>
              <p>
                {match
                  ? `${match.matchType} · ${match.status}`
                  : "Fetching match details..."}
              </p>
              {match && <p>{match.venue}</p>}
            </div>

            <Trophy size={30} className="trophy-icon" />
          </div>

          <div className="score-content">

            <div className="team">
              <div className="team-icon">🏏</div>
              <h3>{match?.teamA || "TEAM A"}</h3>
              <p>
                {match?.battingTeam === "teamA"
                  ? "Batting"
                  : "Team"}
              </p>
            </div>

            <div className="score-display">
              <h1>{score.runs}/{score.wickets}</h1>
              <p>OVERS {score.overs}</p>
              <span className="live-status">LIVE SCORE</span>
            </div>

            <div className="team">
              <div className="team-icon">🏏</div>
              <h3>{match?.teamB || "TEAM B"}</h3>
              <p>
                {match?.bowlingTeam === "teamB"
                  ? "Bowling"
                  : "Team"}
              </p>
            </div>

          </div>

          <div className="score-footer">
            <div>
              <span>Match ID</span>
              <strong>{match?.matchId || "DEMO"}</strong>
            </div>

            <div>
              <span>Legal balls</span>
              <strong>
                {Math.floor(Number(score.overs.split(".")[0]) * 6) +
                  Number(score.overs.split(".")[1])}
              </strong>
            </div>

            <div>
              <span>Run rate</span>
              <strong>
                {Number(score.overs) > 0
                  ? (score.runs /
                    ((Number(score.overs.split(".")[0]) * 6 +
                    Number(score.overs.split(".")[1])) / 6)).toFixed(2)
                  : "0.00"}
              </strong>
            </div>
          </div>

        </section>

        <section className="dashboard-grid">

          <div className="panel" id="commentary">
            <div className="panel-heading">
              <h2>
                <MessageCircle size={19} /> Live Commentary
              </h2>
              <span className="live-label">LIVE</span>
            </div>

            <div className="commentary-box">
              <div className="commentary-icon">🏏</div>
              <div>
                <span className="commentary-label">LATEST DELIVERY</span>
                <h3>{commentary}</h3>
                <p>Demo match ball update</p>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-heading">
              <h2>
                <Activity size={19} /> Recent Deliveries
              </h2>
              <span className="delivery-count">
                {recentBalls.length} balls
              </span>
            </div>

            {recentBalls.length === 0 ? (
              <p className="empty-message">
                Waiting for deliveries...
              </p>
            ) : (
              <div className="ball-list">
                {recentBalls.map((ball) => (
                  <div className="ball-item" key={ball.seq}>
                    <span className="ball-number">#{ball.seq}</span>
                    <span>{ball.commentary}</span>
                    <strong>
                      {ball.wicket ? "W" : `+${ball.totalRuns}`}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

        </section>

        <footer>
          <p>🏏 Krikbuzz Live</p>
          <span>Live cricket experience · Demo data</span>
        </footer>

      </main>
    </div>
  );
}

export default App;
