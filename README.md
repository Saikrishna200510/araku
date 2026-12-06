# ARAKU ADVENTURE 2026

> **ONE GANG. ONE JOURNEY. A MILLION MEMORIES.**

A full-stack, mobile-responsive private travel community, photo/video vault, shared expense splitter, live activity feed, and **10-game real-time multiplayer party hub** built for our friends' trip to **Araku Valley, Andhra Pradesh**.

---

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Lucide React Icons, Socket.IO Client, jsPDF, Canvas Confetti
- **Backend:** Node.js, Express.js, Socket.IO (WebSockets), JWT + JWKS, Multer, Helmet, Express Rate Limit
- **Database:** AWS DynamoDB (18+ tables via `@aws-sdk/lib-dynamodb`) with automatic zero-config local JSON persistence fallback (`USE_DYNAMODB=false`)
- **Cloud & Auth:** AWS S3 (Presigned PUT URLs + local fallback), AWS Cognito (Trip Members Email/Password), AWS Lambda, CloudFront, Route 53, ACM, EC2 + Nginx

---

## Project Structure
```
.
├── package.json                       # Monorepo scripts (install:all, dev, build)
├── backend/
│   ├── server.js                      # Express + Socket.IO server entry point
│   ├── .env.example                   # Environment template
│   └── src/
│       ├── config/                    # env.js, aws.js, db.js (DynamoDB + Local adapter)
│       ├── middleware/                # auth.js (Cognito/JWT RBAC), rateLimiter.js, validate.js
│       ├── models/                    # tables.js (DynamoDB schemas), initDb.js (schema defaults)
│       ├── routes/                    # auth, trip, friends, itinerary, gallery, games, expenses, feed, food, extras, admin
│       ├── socket/                    # Real-time Socket.IO multiplayer & live feed engine
│       └── scripts/createTables.js    # Provision all DynamoDB tables in AWS
├── frontend/
│   ├── public/images/                 # Destination & food photography assets
│   └── src/
│       ├── context/                   # AuthContext, ThemeContext, SocketContext, TripContext
│       ├── components/                # Navbar, Footer, CountdownTimer, MountainBackdrop, WeatherWidget, 10 Games
│       └── pages/                     # Home, Auth, Members, Itinerary, Gallery, GamesHub, Budget, Feed, Food, Extras, Admin
└── infrastructure/
    ├── cloudformation-template.yaml   # S3, CloudFront, Cognito IaC
    ├── lambda/mediaProcessor.js       # S3 PutObject Lambda processor
    ├── nginx/araku-api.conf           # EC2 Nginx + WebSocket reverse proxy
    ├── scripts/                       # deploy-frontend.sh, deploy-backend.sh
    └── aws-architecture.md            # Complete AWS deployment guide
```

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Run Both Backend & Frontend
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API & Socket.IO:** `http://localhost:5001`

### 3. First-Time Organizer Setup
- Open `http://localhost:5173/auth` — when no users exist yet, the first registered account is automatically promoted to **Super Admin**.
- Subsequent trip members can be added by the Super Admin or register with your `PRIVATE_GROUP_INVITE_CODE` (default in `.env`: `ARAKU2026`).

---

## Key Features Implemented
1. **Home Landing Page:** Full-screen Araku sunrise hero, animated mountains & clouds, Days/Hours/Minutes/Seconds countdown (auto-switches to Post-Trip Memories Mode after trip end date), live Araku weather widget, and announcements.
2. **Trip Members:** Profile cards, nicknames, participation status, personality tags, individual friend photo galleries, and Admin CRUD.
3. **Itinerary & Maps:** 4-day schedule + all 7 Araku destinations (Araku Valley, Borra Caves, Padmapuram Gardens, Tribal Museum, Coffee Plantations, Galikonda Viewpoint, Chaparai Waterfalls) with Google Maps embed, timings, distances, budgets, and live visited toggles.
4. **Photo & Video Gallery:** S3 presigned URL upload (with seamless local upload mode), mobile camera capture, album creation, masonry grid + group memories timeline view, full-screen lightbox viewer, likes, comments, friend/date filters, and photo download.
5. **10 Real-Time Multiplayer Games:** Truth or Dare, Never Have I Ever, Who Knows Me Best?, Guess the Friend, Spin the Wheel, Would You Rather?, Araku Quiz, Mafia / Werewolf (secret roles, night/day phases, voting), Memory Challenge, and Dumb Charades — synced across devices via Socket.IO room codes.
6. **Budget Tracker:** 6 expense categories, custom split selection, per-person expenditure table, and minimum-cash-flow Settlement Calculator.
7. **Live Trip Updates & Food Voting:** Real-time activity feed with photo attachments, emoji reactions, comments, notifications, and live Araku food/cafe voting.
8. **Admin Dashboard & Extras:** Role-based Admin panel, random challenge generator, daily challenges, leaderboard, badges, downloadable Trip Certificates & Memories PDF (`jsPDF`), interactive travel map, Spotify/YouTube Music playlists, and emergency contacts.

---

## Backend REST API Endpoints
- `GET /api/health` — API health & storage mode
- `POST /api/auth/login | /register` & `GET /api/auth/me`
- `GET /api/trip`, `GET /api/trip/weather`, `PUT /api/trip` (Admin), `POST /api/trip/announcements` (Admin)
- `GET /api/friends`, `POST /api/friends` (Admin), `PUT /api/friends/:id`, `DELETE /api/friends/:id` (Admin)
- `GET /api/itinerary`, `PATCH /api/itinerary/destinations/:id/visited`, `POST/PUT/DELETE /api/itinerary/destinations` (Admin)
- `GET /api/gallery`, `POST /api/gallery/presign`, `POST /api/gallery/media`, `POST /api/gallery/albums`, `POST /api/gallery/photos/:id/like`, `POST /api/gallery/photos/:id/comments`
- `GET /api/games`, `POST /api/games/questions`, `POST /api/games/score`
- `GET /api/expenses`, `POST /api/expenses`, `DELETE /api/expenses/:id`
- `GET /api/feed`, `POST /api/feed`, `POST /api/feed/:id/comments`, `POST /api/feed/:id/reactions`
- `GET /api/food`, `POST /api/food`, `POST /api/food/:id/vote`
- `GET /api/extras`, `POST /api/extras/challenges/:id/complete`
- `GET /api/admin/overview` (Admin)

See [`infrastructure/aws-architecture.md`](infrastructure/aws-architecture.md) for production AWS EC2, S3, DynamoDB, Cognito, CloudFront, Route 53, ACM, and Lambda setup.
