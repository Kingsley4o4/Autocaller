# 📞 AutoCaller

Automated call scheduler — add contacts, set an interval, set a deadline, and the system calls everyone simultaneously on repeat until the deadline.

---

## 🗂 Project Structure

```
autocaller/
  ├── server/        → Node.js + Express + Twilio backend
  └── client/        → React (Vite) frontend
```

---

## ⚙️ Step 1 — Set Up Twilio

1. Go to **https://www.twilio.com/try-twilio** and create a free account
2. Verify your phone number during signup
3. From the Twilio Console dashboard, copy:
   - **Account SID** (starts with `AC...`)
   - **Auth Token**
4. Get a Twilio phone number:
   - Go to **Phone Numbers → Manage → Buy a Number**
   - Choose a number with **Voice** capability
   - Copy the number (format: `+1xxxxxxxxxx`)

> ⚠️ On a free Twilio trial, you can only call **verified** numbers.
> Go to **Verified Caller IDs** in the console and add any number you want to test with.

---

## 🚀 Step 2 — Set Up the Server

```bash
cd server
cp .env.example .env
```

Edit `.env` and fill in your Twilio credentials:

```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
PORT=4000
```

Install dependencies and start:

```bash
npm install
npm run dev       # development (with nodemon auto-reload)
# or
npm start         # production
```

Server runs at: **http://localhost:4000**

---

## 🎨 Step 3 — Set Up the React Client

```bash
cd client
npm install
npm run dev
```

Client runs at: **http://localhost:3000**

> The Vite dev server proxies `/api` calls to `http://localhost:4000` automatically.

---

## 📖 How to Use

1. Open **http://localhost:3000**
2. Click **New Campaign**
3. Enter:
   - **Campaign name** (e.g. "Client Follow-ups")
   - **Interval** — how often to call (in minutes)
   - **Deadline** — when to stop calling
   - **Contacts** — name + phone number for each person
4. Click **🚀 Launch Campaign**
5. The system immediately calls all contacts, then repeats every X minutes
6. Monitor live from the **Dashboard** tab
7. View every call attempt in **Call Logs**
8. Stop or restart campaigns any time from the Dashboard

---

## 🛠 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/campaigns` | List all campaigns |
| POST | `/api/campaigns` | Create & start a campaign |
| PATCH | `/api/campaigns/:id/stop` | Stop a campaign |
| PATCH | `/api/campaigns/:id/restart` | Restart a stopped campaign |
| DELETE | `/api/campaigns/:id` | Delete a campaign |
| GET | `/api/logs` | Get all call logs |
| GET | `/api/logs?campaignId=xx` | Filter logs by campaign |
| DELETE | `/api/logs` | Clear all logs |
| GET | `/api/health` | Server health check |

---

## 🏗 Production Notes

- The server uses **in-memory storage** — data resets on restart. For production, swap in a database (PostgreSQL, MongoDB, etc.)
- For production deployment, host the server on Railway, Render, or a VPS
- Set `TWILIO_PHONE_NUMBER` to a number with Voice capability

---

## 📦 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express |
| Scheduler | node-cron |
| Calling | Twilio Voice API |
| Styling | CSS-in-JS (no extra deps) |
