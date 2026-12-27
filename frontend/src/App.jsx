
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

  const [currentMatches, setCurrentMatches] = useState([]);
  const [matchFilter, setMatchFilter] = useState("All");
  const [selectedRealMatch, setSelectedRealMatch] = useState(null);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState("");

  const [predictedWinner, setPredictedWinner] = useState("");
  const [predictedTossWinner, setPredictedTossWinner] = useState("");
  const [predictionMessage, setPredictionMessage] = useState("");
  const [predictionCount, setPredictionCount] = useState(0);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState([]);

  // Fan chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatUsername, setChatUsername] = useState("Guest");
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");

  const chatMatchId = selectedRealMatch?.id || "demo";

  const lastSeqRef = useRef(0);
  const pendingLiveRef = useRef([]);
  const historyReadyRef = useRef(false);
  const requestedSinceRef = useRef(0);

  // Fetch and refresh real cricket matches
  useEffect(() => {
    let active = true;

    const fetchMatches = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/cricket/current"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch cricket matches");
        }

        const data = await response.json();
        const matches = data.matches || [];

        // Score predictions for completed matches
        const completedMatches = matches.filter(
          item => item.matchEnded === true
        );

        for (const item of completedMatches) {
          try {
            const scoringResponse = await fetch(
              "http://localhost:5000/api/predictions/score-completed",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  matchId: item.id,
                  teams: item.teams,
                  status: item.status,
                  matchEnded: item.matchEnded
                })
              }
            );

            if (!scoringResponse.ok) {
              console.error(
                "Unable to score predictions for:",
                item.name
              );
            }
          } catch (scoringError) {
            console.error("Prediction scoring error:", scoringError);
          }
        }

        // Refresh leaderboard after completed-match scoring
        if (completedMatches.length > 0) {
          try {
            const leaderboardResponse = await fetch(
              "http://localhost:5000/api/leaderboard"
            );

            if (leaderboardResponse.ok) {
              const leaderboardData = await leaderboardResponse.json();
              if (active) {
                setLeaderboard(leaderboardData.leaderboard || []);
              }
            }
          } catch (leaderboardError) {
            console.error("Leaderboard refresh error:", leaderboardError);
          }
        }

        if (active) {
          setCurrentMatches(matches);

          setSelectedRealMatch(previous => {
            if (previous) {
              const updatedMatch = matches.find(
                item => item.id === previous.id
              );

              if (updatedMatch) return updatedMatch;
            }

            return (
              matches.find(
                item => item.matchStarted && !item.matchEnded
              ) || matches[0] || null
            );
          });

          setMatchesError("");
          setMatchesLoading(false);

          console.log("Real matches refreshed:", matches);
        }
      } catch (error) {
        console.error("Cricket API error:", error);

        if (active) {
          setMatchesError("Unable to refresh cricket matches");
          setMatchesLoading(false);
        }
      }
    };

    fetchMatches();

    const interval = setInterval(
      fetchMatches,
      20 * 60 * 1000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch leaderboard from backend
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/leaderboard"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch leaderboard");
        }

        const data = await response.json();

        setLeaderboard(data.leaderboard || []);
      } catch (error) {
        console.error("Leaderboard error:", error);
      }
    };

    fetchLeaderboard();
  }, []);

  // Fan chat connection and message history
  useEffect(() => {
    let active = true;

    setChatMessages([]);
    setChatError("");

    const joinChatRoom = () => {
      socket.emit("joinChat", chatMatchId);
    };

    const fetchChatMessages = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/chat/${encodeURIComponent(chatMatchId)}`
        );

        if (!response.ok) {
          throw new Error("Failed to load chat");
        }

        const data = await response.json();

        if (active) {
          setChatMessages(previous => {
            const combined = [
              ...(data.messages || []),
              ...previous
            ];

            return Array.from(
              new Map(
                combined.map(message => [
                  message._id,
                  message
                ])
              ).values()
            ).sort(
              (a, b) =>
                new Date(a.createdAt) - new Date(b.createdAt)
            );
          });
        }
      } catch (error) {
        console.error("Chat loading error:", error);

        if (active) {
          setChatError("Unable to load chat messages.");
        }
      }
    };

    const handleNewMessage = message => {
      if (active && message.matchId === chatMatchId) {
        setChatMessages(previous => {
          if (previous.some(item => item._id === message._id)) {
            return previous;
          }

          return [...previous, message];
        });
      }
    };

    const handleChatError = error => {
      if (active) {
        setChatError(error.message);
      }
    };

    socket.on("connect", joinChatRoom);
    socket.on("newMessage", handleNewMessage);
    socket.on("chatError", handleChatError);

    if (socket.connected) {
      joinChatRoom();
    }

    fetchChatMessages();

    return () => {
      active = false;

      socket.off("connect", joinChatRoom);
      socket.off("newMessage", handleNewMessage);
      socket.off("chatError", handleChatError);
    };
  }, [chatMatchId]);

  // Send fan chat message
  const handleSendChatMessage = () => {
    const message = chatInput.trim();

    if (!message) return;

    if (!socket.connected) {
      setChatError("Please wait for the server connection.");
      return;
    }

    socket.emit("sendMessage", {
      matchId: chatMatchId,
      username: chatUsername.trim() || "Guest",
      message
    });

    setChatInput("");
    setChatError("");
  };

  // Fetch demo match details from MongoDB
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

    function handleConnect() {
      if (!active) return;

      setConnected(true);
      joinMatch();
    }

    function handleDisconnect() {
      setConnected(false);
      historyReadyRef.current = false;
    }

    function handleBallHistory(data) {
      if (!active) return;

      const history = data.balls || [];
      const pending = pendingLiveRef.current;

      const pendingBalls = pending.map(item => item.ball);

      const combined = Array.from(
        new Map(
          [...history, ...pendingBalls].map(
            ball => [ball.seq, ball]
          )
        ).values()
      ).sort((a, b) => a.seq - b.seq);

      const highestHistorySeq = history.reduce(
        (max, ball) => Math.max(max, ball.seq),
        requestedSinceRef.current
      );

      if (requestedSinceRef.current === 0) {
        const restoredScore = calculateScore(combined);

        if (restoredScore) {
          setScore(restoredScore);
        }
      }

      if (combined.length > 0) {
        lastSeqRef.current = Math.max(
          lastSeqRef.current,
          ...combined.map(ball => ball.seq)
        );

        const latestBall = combined[combined.length - 1];

        setCommentary(latestBall.commentary);
        updateRecentBalls(combined);
      }

      const latestPending = pending
        .filter(item => item.ball.seq > highestHistorySeq)
        .sort((a, b) => b.ball.seq - a.ball.seq)[0];

      if (latestPending) {
        setScore(latestPending.score);
      }

      pendingLiveRef.current = [];
      historyReadyRef.current = true;

      console.log(
        "Ball history loaded. Last sequence:",
        lastSeqRef.current
      );
    }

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

  // Filter real cricket matches
  const filteredMatches = currentMatches.filter((item) => {
    if (matchFilter === "All") return true;

    if (matchFilter === "Live") {
      return item.matchStarted && !item.matchEnded;
    }

    if (matchFilter === "Completed") {
      return item.matchEnded;
    }

    if (matchFilter === "Upcoming") {
      return !item.matchStarted && !item.matchEnded;
    }

    return true;
  });

  // Selected real match information
  const selectedScore =
    selectedRealMatch?.score?.length
      ? selectedRealMatch.score[
          selectedRealMatch.score.length - 1
        ]
      : null;

  const selectedTeams = selectedRealMatch?.teams || [];

  const fallbackTeams =
    selectedRealMatch?.name
      ?.split(",")[0]
      ?.split(" vs ") || [];

  const teamA =
    selectedTeams[0] || fallbackTeams[0] || "TEAM A";

  const teamB =
    selectedTeams[1] || fallbackTeams[1] || "TEAM B";

  // Use real score when a real match is selected
  const displayScore = selectedRealMatch
    ? {
        runs: selectedScore?.r ?? 0,
        wickets: selectedScore?.w ?? 0,
        overs: selectedScore?.o ?? "0.0"
      }
    : score;

  const oversText = String(displayScore.overs);
  const [overPart, ballPart = "0"] = oversText.split(".");
  const legalBalls =
    Number(overPart) * 6 + Number(ballPart);

  const runRate =
    legalBalls > 0
      ? (
          displayScore.runs / (legalBalls / 6)
        ).toFixed(2)
      : "0.00";

  // Submit prediction
  const handleSubmitPrediction = async () => {
    if (!predictedWinner || !predictedTossWinner) {
      setPredictionMessage("Please select both predictions.");
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/predictions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            matchId: selectedRealMatch?.id || "demo",
            predictedWinner,
            predictedTossWinner
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Prediction failed");
      }

      // Score immediately if this match has already been completed
      if (selectedRealMatch?.matchEnded === true) {
        try {
          const scoringResponse = await fetch(
            "http://localhost:5000/api/predictions/score-completed",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                matchId: selectedRealMatch.id,
                teams: selectedRealMatch.teams,
                status: selectedRealMatch.status,
                matchEnded: selectedRealMatch.matchEnded
              })
            }
          );

          if (!scoringResponse.ok) {
            console.error("Unable to score this prediction.");
          }
        } catch (scoringError) {
          console.error("Prediction scoring error:", scoringError);
        }
      }

      setPredictionMessage("Prediction submitted successfully!");

      setPredictionCount(previous => previous + 1);

      // Refresh leaderboard after prediction
      const leaderboardResponse = await fetch(
        "http://localhost:5000/api/leaderboard"
      );

      if (leaderboardResponse.ok) {
        const leaderboardData = await leaderboardResponse.json();
        setLeaderboard(leaderboardData.leaderboard || []);
      }

      setPredictedWinner("");
      setPredictedTossWinner("");

    } catch (error) {
      setPredictionMessage(error.message);
    }
  };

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
          <a href="#fan-chat">Fan Chat</a>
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
            <Radio size={17} />
            {selectedRealMatch ? "REAL MATCH" : "LIVE DEMO"}
          </div>
        </section>

        {/* REAL CRICKET MATCHES */}
        <section className="panel real-matches">
          <div className="panel-heading">
            <h2>
              <Activity size={19} /> Real Cricket Matches
            </h2>

            <span className="live-label">CRICKETDATA</span>
          </div>

          {/* MATCH FILTER BUTTONS */}
          <div className="match-filters">
            {["All", "Live", "Completed", "Upcoming"].map(filter => (
              <button
                key={filter}
                className={`filter-btn ${
                  matchFilter === filter ? "active-filter" : ""
                }`}
                onClick={() => setMatchFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {matchesLoading ? (
            <p className="empty-message">
              Loading real matches...
            </p>
          ) : matchesError ? (
            <p className="empty-message">
              {matchesError}
            </p>
          ) : currentMatches.length === 0 ? (
            <p className="empty-message">
              No matches available.
            </p>
          ) : filteredMatches.length === 0 ? (
            <p className="empty-message">
              No {matchFilter.toLowerCase()} matches available.
            </p>
          ) : (
            <div className="real-match-list">
              {filteredMatches.map((item, index) => {
                const isLive =
                  item.matchStarted && !item.matchEnded;

                const isSelected =
                  selectedRealMatch?.id === item.id;

                return (
                  <div
                    className={`real-match-item ${
                      isSelected ? "selected-match" : ""
                    }`}
                    key={item.id || index}
                    onClick={() => setSelectedRealMatch(item)}
                  >
                    <div className="real-match-heading">
                      <strong>{item.name}</strong>

                      <span className={
                        isLive ? "live-label" : "delivery-count"
                      }>
                        {isLive
                          ? "● LIVE"
                          : item.matchEnded
                            ? "COMPLETED"
                            : "UPCOMING"}
                      </span>
                    </div>

                    {item.score?.length > 0 ? (
                      item.score.map((inning, i) => (
                        <div className="real-score-row" key={i}>
                          <span>{inning.inning}</span>

                          <strong>
                            {inning.r}/{inning.w} ({inning.o} overs)
                          </strong>
                        </div>
                      ))
                    ) : (
                      <p className="empty-message">
                        Score not available yet.
                      </p>
                    )}

                    <p className="real-match-status">
                      {item.status}
                    </p>

                    {isSelected && (
                      <span className="selected-label">
                        Selected for scoreboard
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* MAIN SCOREBOARD */}
        <section className="score-card" id="score">

          <div className="match-heading">
            <div>
              <span className="live-label">
                ● {selectedRealMatch
                  ? selectedRealMatch.matchEnded
                    ? "COMPLETED MATCH"
                    : selectedRealMatch.matchStarted
                      ? "LIVE MATCH"
                      : "UPCOMING MATCH"
                  : "LIVE DEMO"}
              </span>

              <h2>
                {selectedRealMatch
                  ? selectedRealMatch.name
                  : match
                    ? `${match.teamA} vs ${match.teamB}`
                    : "Loading match..."}
              </h2>

              <p>
                {selectedRealMatch
                  ? `${selectedRealMatch.matchType || "Cricket"} · ${selectedRealMatch.status}`
                  : match
                    ? `${match.matchType} · ${match.status}`
                    : "Fetching match details..."}
              </p>

              {selectedRealMatch?.venue && (
                <p>{selectedRealMatch.venue}</p>
              )}

              {!selectedRealMatch && match && (
                <p>{match.venue}</p>
              )}
            </div>

            <Trophy size={30} className="trophy-icon" />
          </div>

          <div className="score-content">

            <div className="team">
              <div className="team-icon">🏏</div>

              <h3>
                {selectedRealMatch ? teamA : match?.teamA || "TEAM A"}
              </h3>

              <p>
                {selectedRealMatch
                  ? "Team"
                  : match?.battingTeam === "teamA"
                    ? "Batting"
                    : "Team"}
              </p>
            </div>

            <div className="score-display">
              <h1>
                {displayScore.runs}/{displayScore.wickets}
              </h1>

              <p>OVERS {displayScore.overs}</p>

              <span className="live-status">
                {selectedRealMatch ? "REAL SCORE" : "DEMO SCORE"}
              </span>
            </div>

            <div className="team">
              <div className="team-icon">🏏</div>

              <h3>
                {selectedRealMatch ? teamB : match?.teamB || "TEAM B"}
              </h3>

              <p>
                {selectedRealMatch
                  ? "Team"
                  : match?.bowlingTeam === "teamB"
                    ? "Bowling"
                    : "Team"}
              </p>
            </div>

          </div>

          <div className="score-footer">

            <div>
              <span>Match ID</span>

              <strong>
                {selectedRealMatch?.id || match?.matchId || "DEMO"}
              </strong>
            </div>

            <div>
              <span>Legal balls</span>
              <strong>{legalBalls}</strong>
            </div>

            <div>
              <span>Run rate</span>
              <strong>{runRate}</strong>
            </div>

          </div>

        </section>

        {/* MATCH PREDICTIONS */}
        <section className="panel predictions-panel">
          <div className="panel-heading">
            <h2>
              <Trophy size={19} /> Match Predictions
            </h2>

            <span className="live-label">PREDICT & WIN</span>
          </div>

          <p className="prediction-description">
            Predict the winner and toss winner of this match!
          </p>

          <div className="prediction-form">
            <label>Who will win the match?</label>

            <select
              value={predictedWinner}
              onChange={(e) => setPredictedWinner(e.target.value)}
            >
              <option value="">Select match winner</option>
              <option value={teamA}>{teamA}</option>
              <option value={teamB}>{teamB}</option>
            </select>

            <label>Who will win the toss?</label>

            <select
              value={predictedTossWinner}
              onChange={(e) => setPredictedTossWinner(e.target.value)}
            >
              <option value="">Select toss winner</option>
              <option value={teamA}>{teamA}</option>
              <option value={teamB}>{teamB}</option>
            </select>

            <button
              className="prediction-submit"
              onClick={handleSubmitPrediction}
            >
              Submit Prediction
            </button>

            {predictionMessage && (
              <p className="prediction-message">
                {predictionMessage}
              </p>
            )}

            <p className="prediction-count">
              Predictions submitted this session: {predictionCount}
            </p>
          </div>
        </section>

        {/* LEADERBOARD */}
        <section className="panel leaderboard-panel">
          <div className="panel-heading">
            <h2>
              <Trophy size={19} /> Leaderboard
            </h2>

            <span className="live-label">TOP PLAYERS</span>
          </div>

          {leaderboard.length === 0 ? (
            <p className="empty-message">
              No leaderboard entries yet. Start predicting!
            </p>
          ) : (
            <div className="leaderboard-list">
              {leaderboard.map((player, index) => (
                <div
                  className="leaderboard-item"
                  key={player._id}
                >
                  <span className="leaderboard-rank">
                    #{index + 1}
                  </span>

                  <div className="leaderboard-player">
                    <strong>{player.username}</strong>

                    <span>
                      {player.correctPredictions} correct predictions
                    </span>
                  </div>

                  <strong className="leaderboard-points">
                    {player.points} pts
                  </strong>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* FAN CHAT */}
        <section className="panel chat-panel" id="fan-chat">
          <div className="panel-heading">
            <h2>
              <MessageCircle size={19} /> Fan Chat
            </h2>

            <span className="live-label">LIVE CHAT</span>
          </div>

          <input
            type="text"
            placeholder="Enter your username"
            value={chatUsername}
            onChange={(e) => setChatUsername(e.target.value)}
            maxLength={30}
          />

          <div className="chat-messages">
            {chatMessages.length === 0 ? (
              <p className="empty-message">
                No messages yet. Start the conversation!
              </p>
            ) : (
              chatMessages.map(message => (
                <div className="chat-message" key={message._id}>
                  <strong>{message.username}</strong>

                  <p>{message.message}</p>

                  <small>
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </small>
                </div>
              ))
            )}
          </div>

          {chatError && (
            <p className="prediction-message">
              {chatError}
            </p>
          )}

          <div className="chat-input-row">
            <input
              type="text"
              placeholder="Type your message..."
              value={chatInput}
              maxLength={500}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSendChatMessage();
                }
              }}
            />

            <button onClick={handleSendChatMessage}>
              Send
            </button>
          </div>
        </section>

        {/* DEMO COMMENTARY AND BALL HISTORY */}
        <section className="dashboard-grid">

          <div className="panel" id="commentary">
            <div className="panel-heading">
              <h2>
                <MessageCircle size={19} /> Live Commentary
              </h2>

              <span className="live-label">DEMO</span>
            </div>

            <div className="commentary-box">
              <div className="commentary-icon">🏏</div>

              <div>
                <span className="commentary-label">
                  LATEST DELIVERY
                </span>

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
                {recentBalls.map(ball => (
                  <div className="ball-item" key={ball.seq}>
                    <span className="ball-number">
                      #{ball.seq}
                    </span>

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
          <span>Real cricket scores · Demo ball simulator</span>
        </footer>

      </main>
    </div>
  );
}

export default App;
