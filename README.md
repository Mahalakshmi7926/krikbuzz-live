# 🏏 Krikbuzz Live

### A Live Cricket Match Centre with AI

Krikbuzz Live is a mobile-friendly cricket match centre that provides live match information, real-time score updates, ball-by-ball commentary, predictions, leaderboard rankings and fan chat.

## 🚀 Features

- **Live Scoreboard:** View cricket match scores and match information.
- **Real-Time Updates:** Receive live updates using Socket.IO.
- **Ball-by-Ball Feed:** View recent deliveries and replay missed ball updates.
- **Cricket API Integration:** Fetch real cricket match information.
- **Match Predictions:** Predict match winners and toss winners.
- **Leaderboard:** Track prediction points and rankings.
- **Fan Chat:** Communicate with other cricket fans in real time.
- **Demo Match Simulator:** Generates continuous cricket deliveries for testing.
- **Responsive UI:** Designed for desktop and mobile screens.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Real-Time Communication | Socket.IO |
| Cricket Data | CricketData API |
| Testing | Jest, Supertest, Socket.IO Client |
| Icons | Lucide React |

## 📁 Project Structure

```text
krikbuzz-live/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── services/
│   └── package.json
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Mahalakshmi7926/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/krikbuzz_live
CRICKET_API_KEY=your_api_key
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend status |
| GET | `/api/cricket/current` | Get current cricket matches |
| GET | `/api/matches` | Get available matches |
| GET | `/api/matches/:id/balls?since=0` | Retrieve ball history |
| POST | `/api/predictions` | Submit a prediction |
| GET | `/api/predictions/:matchId` | Get match predictions |
| POST | `/api/predictions/score-completed` | Score completed-match predictions |

## 🔄 Socket.IO Events

| Event | Purpose |
|---|---|
| `joinMatch` | Join a match room and request missed balls |
| `ballUpdate` | Receive new ball updates |
| `ballHistory` | Receive previously saved ball history |
| `joinChat` | Join a fan chat room |
| `sendMessage` | Send a chat message |
| `newMessage` | Receive new chat messages |
| `chatError` | Receive chat validation errors |

## 🧪 Testing

Run backend tests:

```bash
cd backend
npm test
```

The test suite includes:

- Health API validation
- Prediction validation
- Chat validation
- 50 simultaneous Socket.IO client connections
- Ball history replay after reconnecting

## 🏏 Demo Match

Krikbuzz Live includes a continuously running demo match simulator.

The simulator generates deliveries automatically and saves ball information in MongoDB. This allows users to test real-time updates and ball-history replay without depending on a live cricket match.

Demo simulator commentary and deliveries are separate from actual cricket API scores.

## 🔮 Future Improvements

- User registration and authentication
- Admin and user role management
- AI-powered match questions and answers
- AI-generated commentary
- Advanced prediction features
- Real ball-by-ball data integration

## 👩‍💻 Author

**Krikbuzz Live Project**

GitHub: [Mahalakshmi7926](https://github.com/Mahalakshmi7926)

---

*Built to bring cricket scores, predictions and fan interaction together in one place.*