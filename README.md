# 🛡️ PhishGuard AI — Multi-Agent Phishing & Smishing Detection Platform

PhishGuard AI is an enterprise-grade cybersecurity threat detection platform that analyzes submitted URLs, SMS text messages, and Email bodies using a parallel multi-agent AI pipeline powered by the **Groq API (`llama-3.3-70b-versatile`)**.

It provides real-time risk scoring (0-100), threat classification (`safe`, `suspicious`, `phishing`, `smishing`), detailed technical breakdowns, and downloadable SOC PDF security reports.

---

## 🏗️ Architecture & Multi-Agent Pipeline

```
+-----------------------------------------------------------------------------------+
|                                  USER PAYLOAD INPUT                               |
|                         (URL Domain / SMS Text / Email Body)                      |
+------------------------------------------+----------------------------------------+
                                           |
                                           v
                        +-------------------------------------+
                        | KnownThreat Intelligence Cache Check|
                        +------------------+------------------+
                                           |
                   +-----------------------+-----------------------+
                   | Cache Hit                                     | Cache Miss
                   v                                               v
     +---------------------------+               +-----------------------------------+
     | Return Instant Threat Data|               |   PARALLEL MULTI-AGENT EXECUTION  |
     +---------------------------+               |           (Promise.all)           |
                                                 +-----------------+-----------------+
                                                                   |
                                    +------------------------------+------------------------------+
                                    |                              |                              |
                                    v                              v                              v
                      +---------------------------+  +---------------------------+  +---------------------------+
                      |   1. Structure Agent      |  |     2. Content Agent      |  |    3. Reputation Agent    |
                      | Analyzes typosquatting,   |  | Analyzes social eng.,     |  | Cross-references campaign |
                      | TLDs, shorteners, headers |  | panic bait, PII harvesting|  | patterns & KnownThreat DB |
                      +-------------+-------------+  +-------------+-------------+  +-------------+-------------+
                                    |                              |                              |
                                    +------------------------------+------------------------------+
                                                                   |
                                                                   v
                                                     +---------------------------+
                                                     |    4. Verdict Agent       |
                                                     | Synthesizes risk score,   |
                                                     | verdict badge, & summary  |
                                                     +-------------+-------------+
                                                                   |
                                                                   v
                                                     +---------------------------+
                                                     |   Save Scan & Upsert DB   |
                                                     |   Puppeteer PDF Generator |
                                                     +---------------------------+
```

---

## 🤖 AI Agent System Prompts & Behavioral Design

Each Groq API call uses a dedicated system prompt enforcing structured JSON-mode output (`response_format: { type: "json_object" }`).

### 1. Structure Agent (`/backend/services/agents/structureAgent.js`)
- **Elicited Behavior**: Examines raw structural markers: typosquatting, character substitutions (homoglyphs/leetspeak), suspicious Top-Level Domains (`.top`, `.xyz`, `.cfd`), obfuscated URL shorteners (`bit.ly`, `tinyurl`), multi-nested subdomains, and raw IP hosts.
- **Output Schema**: `{ riskIndicators: [...], score: <0-100>, details: "..." }`

### 2. Content Agent (`/backend/services/agents/contentAgent.js`)
- **Elicited Behavior**: Inspects semantic context for psychological manipulation: artificial urgency/panic ("account suspended in 1 hour"), prize/refund bait ("$1,000 tax claim"), credential harvesting (SSN/PIN requests), and brand impersonation (Bank of America, IRS, USPS).
- **Output Schema**: `{ riskIndicators: [...], score: <0-100>, details: "..." }`

### 3. Reputation Agent (`/backend/services/agents/reputationAgent.js`)
- **Elicited Behavior**: Queries the local `KnownThreat` Mongoose collection for historical campaign matches and prompts Groq to check active scam patterns (e.g. USPS package delivery scams, Apple ID harvest campaigns).
- **Output Schema**: `{ riskIndicators: [...], score: <0-100>, details: "..." }`

### 4. Verdict Agent (`/backend/services/agents/verdictAgent.js`)
- **Elicited Behavior**: Evaluates telemetry from all 3 parallel agents to synthesize a unified risk score (0-100), verdict category (`safe`, `suspicious`, `phishing`, `smishing`), and concise 2-3 sentence explanation for non-technical users.

---

## 🚀 Quick Start & Local Setup

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas cluster (optional — includes fallback mock mode if not present)
- Groq API Key (optional — includes intelligent fallback rules if omitted)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm start
```
The backend server runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The Vite React application runs on `http://localhost:5173`.

---

## 🛠️ Tech Stack & Key Architectural Decisions

- **Frontend**: React 19, Vite, TailwindCSS v4, Framer Motion, Recharts, Lucide Icons.
- **Backend**: Node.js, Express, Mongoose (MongoDB Atlas), JWT (Access + Refresh tokens in httpOnly cookies), bcryptjs.
- **Rate Limiting**: Upstash Redis (falling back to in-memory sliding window rate limiting).
- **PDF Generation**: Puppeteer HTML template renderer streaming A4 security reports.
- **Deployability**: Structured for independent deployment on **Vercel** (frontend) and **Render** (backend).

### Architectural Rationale
1. **Why Parallel Multi-Agent Execution (`Promise.all`)?**
   Running Structure, Content, and Reputation agents concurrently reduces total inspection latency from ~6 seconds (sequential) down to ~1.8 seconds.
2. **Why Cache-First Check (`KnownThreat`)?**
   Previously flagged malicious domains return instant verdicts without spending Groq API tokens or invoking model inference.
3. **Why JWT Access + Refresh Cookies?**
   Storing refresh tokens in `httpOnly` sameSite cookies protects against XSS credential theft while preserving seamless session persistence.
