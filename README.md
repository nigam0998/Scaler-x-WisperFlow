# 🗣️ HisabBol – Voice-First Business Accounting Assistant

> **Your Business. Your Voice. Your Hisab.**

HisabBol is a voice-first digital accounting assistant designed for small shopkeepers, kirana stores, street vendors, and local retailers in India. It enables business owners to manage customer credit (udhaar), record payments, and track balances through natural voice commands in **Hindi**, **Punjabi**, and **English**.

Built for the **Scaler Hackathon Round 2** under the theme: *Livelihoods and Small Business*.

---

## 🎯 Problem Statement

Millions of small shopkeepers in India still maintain customer credit records in handwritten notebooks or rely on memory. Traditional digital accounting apps require complex navigation and manual typing — creating barriers for adoption.

**HisabBol** removes these barriers by making everyday bookkeeping as simple as **speaking**.

---

## ✨ Features

### 🎙️ Voice-to-Ledger (Core Feature)
- **Speak** to record credit, payments, check balances, and get daily summaries
- Supports **Hindi**, **Hinglish**, **Punjabi**, and **English** commands
- Deterministic NLP parser — **no AI API keys required**
- Confirmation flow before saving any transaction
- Text fallback for browsers without speech support

### 📊 Dashboard
- Total outstanding credit
- Today's credit and payments
- Recent transactions
- Top debtor customers
- Quick action buttons

### 👥 Customer Management
- Add, search, edit customers
- View individual customer transaction history
- Duplicate name detection
- Phone number storage

### 💰 Transaction Management
- Full credit/payment ledger
- Filter by type and date
- Accurate balance calculations

### 📈 Reports
- All-time and daily financial summaries
- 7-day visual breakdown
- Customer-wise outstanding balances

### 🌐 Multilingual
- Hindi (hi-IN), Punjabi (pa-IN), English (en-IN)
- Language selection in Voice Assistant and Settings
- Clear fallback messaging for unsupported languages

---

## 🏗️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14, React 18, TypeScript, Tailwind CSS |
| **Icons** | Lucide React |
| **Backend** | Next.js API Routes, Node.js |
| **Database** | SQLite (via better-sqlite3) |
| **Voice** | Web Speech API (SpeechRecognition + SpeechSynthesis) |
| **Infrastructure** | Docker, Docker Compose |
| **Deployment** | Vercel-compatible (standalone output) |

**No external API keys, no paid services, no cloud dependencies for core functionality.**

---

## 🏛️ Architecture

```
┌─────────────────────────────────────────────┐
│                  Browser                     │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐ │
│  │  Web      │  │ React     │  │ Speech   │ │
│  │  Speech   │→ │ Voice     │→ │ Synthesis│ │
│  │  API      │  │ Assistant │  │ API      │ │
│  └──────────┘  └─────┬─────┘  └──────────┘ │
└───────────────────────┼─────────────────────┘
                        │ HTTP
┌───────────────────────┼─────────────────────┐
│              Next.js Server                  │
│  ┌────────────────────┼────────────────┐    │
│  │            API Routes               │    │
│  │  /api/dashboard  /api/customers     │    │
│  │  /api/transactions  /api/reports    │    │
│  └────────────────────┼────────────────┘    │
│  ┌────────────────────┼────────────────┐    │
│  │  Voice Parser    │  Database (db.ts)│    │
│  │  (voice-parser)  │  SQLite + WAL    │    │
│  └──────────────────┴──────────────────┘    │
└──────────────────────┼──────────────────────┘
                       │
              ┌────────┴────────┐
              │  SQLite DB File  │
              │  (Docker Volume) │
              └─────────────────┘
```

---

## 📸 Screenshots

> *Screenshots can be added after running the application.*

| Dashboard | Voice Assistant | Customers |
|-----------|----------------|-----------|
| ![Dashboard](screenshots/dashboard.png) | ![Voice](screenshots/voice.png) | ![Customers](screenshots/customers.png) |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ (recommended: 20)
- **npm** 9+
- **Docker** and **Docker Compose** (for containerized deployment)

### Local Development

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/HisabBol.git
cd HisabBol

# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### 🐳 Docker (Recommended)

```bash
# Build and start with Docker Compose
docker compose up --build

# Access at http://localhost:3000
```

The SQLite database persists across restarts via Docker volume.

To stop:
```bash
docker compose down
```

---

## 🎙️ Example Voice Commands

| Command | Action |
|---------|--------|
| "Ramesh ko 500 rupaye ka udhaar diya" | Add ₹500 credit to Ramesh |
| "Ramesh ne 300 rupaye wapas diye" | Record ₹300 payment from Ramesh |
| "Ramesh ka balance batao" | Check Ramesh's outstanding balance |
| "Naya customer Amit add karo" | Create a new customer named Amit |
| "Aaj ka hisaab batao" | Get today's daily summary |
| "Add 500 rupees credit to Ramesh" | English credit entry |

---

## 🔒 Security

- Server-side input validation on all API routes
- Parameterized SQLite queries (no SQL injection)
- No secrets or API keys in frontend code
- No `.env` files committed
- Transaction confirmation required before saving

---

## ⚠️ Known Limitations

1. **Speech Recognition** depends on browser support (best on Chrome/Edge).
2. **Punjabi** speech recognition may not be available in all browsers.
3. **No authentication** — this is a single-user local application.
4. **No cloud sync** — data lives in the local SQLite database.
5. **Number parsing** covers common Hindi/English patterns but not every regional dialect.
6. **No offline mode** — requires the Next.js server to be running.

---

## 🔮 Future Improvements

- 📱 Progressive Web App (PWA) for offline use
- 🔐 Multi-user authentication
- ☁️ Cloud sync with encrypted backup
- 📊 Advanced analytics and profit/loss tracking
- 🧾 Invoice and receipt generation
- 📲 WhatsApp/SMS payment reminders
- 🤖 AI-powered smart suggestions
- 📸 OCR-based bill scanning

---

## 📄 License

Built for the Scaler Hackathon. Open-source for educational purposes.

---

<p align="center">
  <strong>HisabBol</strong> — Making everyday bookkeeping as simple as speaking. 🇮🇳
</p>
