
import { useEffect, useState } from "react";
import { Activity, Radio, Trophy, MessageCircle } from "lucide-react";
import socket from "./services/socket";
import "./App.css";

function App() {
  const [score, setScore] = useState({
    runs: 0,
    wickets: 0,
    overs: "0.0"
  });

  const [commentary, setCommentary] = useState("Waiting for match updates...");
  const [recentBalls, setRecentBalls] = useState([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.emit("joinMatch", "demo");

    socket.on("ballUpdate", (data) => {
      setScore(data.score);
      setCommentary(data.ball.commentary);

      setRecentBalls((previous) => [
        data.ball,
        ...previous
      ].slice(0, 12));
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("ballUpdate");
    };
  }, []);

  return (
    <div className="app">

      {/* Navigation */}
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

        {/* Page heading */}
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

        {/* Main score card */}
        <section className="score-card" id="score">

          <div className="match-heading">
            <div>
              <span className="live-label">● LIVE MATCH</span>
              <h2>Demo Match</h2>
              <p>Practice match · First innings</p>
            </div>

            <Trophy size={30} className="trophy-icon" />
          </div>

          <div className="score-content">

            <div className="team">
              <div className="team-icon">🏏</div>
              <h3>TEAM A</h3>
              <p>Batting</p>
            </div>

            <div className="score-display">
              <h1>{score.runs}/{score.wickets}</h1>
              <p>OVERS {score.overs}</p>
              <span className="live-status">LIVE SCORE</span>
            </div>

            <div className="team">
              <div className="team-icon">🏏</div>
              <h3>TEAM B</h3>
              <p>Bowling</p>
            </div>

          </div>

          <div className="score-footer">
            <div>
              <span>Match ID</span>
              <strong>DEMO</strong>
            </div>

            <div>
              <span>Legal balls</span>
              <strong>{Math.floor(Number(score.overs.split(".")[0]) * 6) +
                Number(score.overs.split(".")[1])}</strong>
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

        {/* Bottom dashboard */}
        <section className="dashboard-grid">

          {/* Commentary */}
          <div className="panel" id="commentary">
            <div className="panel-heading">
              <h2><MessageCircle size={19} /> Live Commentary</h2>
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

          {/* Recent balls */}
          <div className="panel">
            <div className="panel-heading">
              <h2><Activity size={19} /> Recent Deliveries</h2>
              <span className="delivery-count">{recentBalls.length} balls</span>
            </div>

            {recentBalls.length === 0 ? (
              <p className="empty-message">Waiting for deliveries...</p>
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
