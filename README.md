# HisabBol -- Voice-First Business Accounting Assistant

**Your Business. Your Voice. Your Hisab.**

HisabBol is a voice-first digital accounting assistant designed for small shopkeepers, kirana stores, street vendors, and local retailers in India. It enables business owners to manage customer credit (udhaar), record payments, and track balances through natural voice commands in **Hindi**, **Punjabi**, and **English**.

Built for the **Scaler Hackathon Round 2** under the theme: *Livelihoods and Small Business*.

---

## Authors

| Name | Role |
|------|------|
| **Devyansh Nigam** | Full-Stack Engineer, Voice Parser & System Architecture |
| **Anandi Sah** | Product Design, Frontend Engineering & QA |

---

## Problem Statement

Millions of small shopkeepers in India still maintain customer credit records in handwritten notebooks or rely on memory. Traditional digital accounting applications require complex navigation and manual typing, creating significant barriers to adoption.

HisabBol removes these barriers by making everyday bookkeeping as simple as speaking.

---

## Features

### Voice-to-Ledger (Core Feature)
- Speak to record credit, payments, check balances, and retrieve daily summaries
- Supports Hindi, Hinglish, Punjabi, and English commands
- Deterministic command parser with no external AI or speech API keys required
- Explicit confirmation flow before saving any transaction to the database
- Manual text-entry fallback for browsers without speech recognition support

### Dashboard
- Total outstanding credit across all customers
- Today's credit and payments received
- Recent transaction activity
- Top debtor balances
- Quick action navigation

### Customer Management
- Add, search, and edit customer profiles
- View individual customer transaction history and current balance
- Duplicate customer name detection
- Optional phone number storage

### Transaction Management
- Complete credit and payment ledger
- Filter transactions by type (`CREDIT` / `PAYMENT`) and date
- Consistent, server-validated balance calculations with overpayment protection

### Reports
- All-time and daily financial summaries
- 7-day credit vs. payment visual breakdown
- Customer-wise outstanding balances calculated from live database records

### Multilingual Support
- Hindi (`hi-IN`), Punjabi (`pa-IN`), and English (`en-IN`) language selection
- Spoken confirmation responses via the browser SpeechSynthesis API
- Clear fallback messaging when a browser lacks recognition support for a selected language

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| Icons | Lucide React |
| Backend | Next.js API Routes, Node.js |
| Database | SQLite (via `better-sqlite3`, WAL mode) |
| Voice | Browser Web Speech API (`SpeechRecognition` and `SpeechSynthesis`) |
| Infrastructure | Docker, Docker Compose |
| Deployment | Vercel-compatible architecture (`standalone` output) |

No external API keys, paid services, or cloud dependencies are required for core functionality.

---

## Application Architecture

```text
+-------------------------------------------------------+
|                        Browser                        |
|  +---------------+  +---------------+  +-----------+  |
|  | Web Speech    |->| Voice         |->| Speech    |  |
|  | Recognition   |  | Assistant UI  |  | Synthesis |  |
|  +---------------+  +-------+-------+  +-----------+  |
+-----------------------------|-------------------------+
                              | HTTP (JSON)
+-----------------------------v-------------------------+
|                    Next.js Server                     |
|  +-------------------------------------------------+  |
|  | API Routes                                      |  |
|  | /api/dashboard  /api/customers                  |  |
|  | /api/transactions  /api/reports                 |  |
|  +------------------------+------------------------+  |
|  +------------------------v--------+---------------+  |
|  | Deterministic Voice Parser      | SQLite (WAL)  |  |
|  | (src/lib/voice-parser.ts)       | (src/lib/db)  |  |
|  +---------------------------------+-------+-------+  |
+--------------------------------------------|----------+
                                             |
                                    +--------v--------+
                                    | SQLite DB File  |
                                    | (Docker Volume) |
                                    +-----------------+
```

---

## Screenshots

Screenshots can be added to a `screenshots/` directory after running the application locally.

- `screenshots/dashboard.png` -- Financial overview and recent activity
- `screenshots/voice.png` -- Voice-to-ledger assistant with confirmation flow
- `screenshots/customers.png` -- Customer directory and individual ledger

---

## Getting Started

### Prerequisites
- Node.js 18+ (recommended: 20)
- npm 9+
- Docker and Docker Compose (for containerized deployment)

### Local Installation

```bash
# Clone the repository
git clone https://github.com/nigam0998/Scaler-x-WisperFlow.git
cd Scaler-x-WisperFlow

# Install dependencies
npm install --legacy-peer-deps

# Run development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
node .next/standalone/server.js
```

### Docker Deployment

```bash
# Build and start with Docker Compose
docker compose up --build
```

The application will be available at `http://localhost:3000`. The SQLite database persists across container restarts using the `hisabbol-data` Docker volume mounted at `/data`.

To stop the containers:

```bash
docker compose down
```

---

## Example Voice Commands

| Command | Action |
|---------|--------|
| `"Ramesh ko 500 rupaye ka udhaar diya"` | Add Rs. 500 credit to Ramesh |
| `"Ramesh ne 300 rupaye wapas diye"` | Record Rs. 300 payment from Ramesh |
| `"Ramesh ka balance batao"` | Check Ramesh's outstanding balance |
| `"Ramesh par kitna udhaar hai?"` | Check Ramesh's outstanding balance |
| `"Naya customer Amit add karo"` | Create a new customer named Amit |
| `"Aaj ka hisaab batao"` | Retrieve today's daily summary |
| `"Add 500 rupees credit to Ramesh"` | English credit entry |

---

## Security

- Server-side input validation on all API routes
- Parameterized SQLite queries to prevent SQL injection
- No secrets or API keys stored in frontend or backend code
- No `.env` files committed to version control
- Mandatory user confirmation before persisting any ledger transaction

---

## Known Limitations

1. Speech recognition relies on browser support (best supported in Chromium-based browsers such as Chrome and Edge).
2. Punjabi (`pa-IN`) speech recognition availability varies by browser and operating system; manual text input is provided as a fallback.
3. Single-tenant local design with no multi-user authentication.
4. Data is stored locally in SQLite with no automated cloud synchronization.
5. Number-word parsing covers common Hindi, Punjabi, and English expressions rather than every regional dialect.

---

## Future Improvements

- Progressive Web App (PWA) support for offline-first mobile usage
- Multi-user authentication and role-based access
- Encrypted cloud backup and synchronization
- WhatsApp and SMS payment reminder integration
- Printable PDF/thermal receipt and invoice generation
- OCR-based bill and receipt scanning

---

## License

Built for the Scaler Hackathon. Open-source for educational and evaluation purposes.
