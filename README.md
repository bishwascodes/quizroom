# QuizRoom

QuizRoom is a live multiplayer quiz game for the browser. Players get a room code from a host, join with a nickname, wait together in a lobby, then race through timed multiple-choice questions. Faster correct answers earn more points, and a leaderboard after every question shows who is winning.

## Contents

- [What the app does](#what-the-app-does)
- [Technologies](#technologies)
- [Project layout](#project-layout)
- [Prerequisites](#prerequisites)
- [Installing dependencies](#installing-dependencies)
- [Starting the backend](#starting-the-backend)
- [Starting the frontend](#starting-the-frontend)
- [Configuring the database](#configuring-the-database)
- [Testing the main features](#testing-the-main-features)
- [Known bugs and incomplete functionality](#known-bugs-and-incomplete-functionality)

## What the app does

1. **Enter a room code.** On the home page, type a 6-character code (letters and numbers), or open a link like `/?code=QZ4K7P` that fills it in for you.
2. **Pick a nickname and color.** The nickname page shows the room's title, category, host and settings. Nicknames must be 2–16 characters (letters, numbers, spaces, `-` and `_`) and unique within the room, ignoring case. The browser checks as you type, and the server checks again when you join.
3. **Wait in the lobby.** You see the other players in the room and new players arriving. You can leave the lobby from here.
4. **Play.** Each question starts with a 3-second "get ready" countdown, then shows four answer tiles and a timer. After you answer, you see how many players have answered.
5. **See results.** After each question you see whether you were right, the points you earned, your total score, your rank (and whether it went up or down), and the leaderboard.

**Scoring:** a correct answer is worth between 50% and 100% of the room's maximum points (1000 in the sample rooms). The faster you answer, the more you get. Wrong or missing answers score 0.

## Technologies

| Part | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8 (with the React Compiler), Tailwind CSS 4, React Router 8, TanStack Query 5 |
| Backend | ASP.NET Core 9 (minimal APIs), Entity Framework Core 9, SignalR, OpenAPI with Swagger UI |
| Database | SQLite, through `Microsoft.EntityFrameworkCore.Sqlite`, with EF Core migrations |
| Tooling | ESLint, `dotnet-ef` (installed as a local .NET tool) |

## Project layout

```
quizroom/
├── frontend/                 React app (Vite)
│   ├── src/api/              Calls to the backend (fetch + TanStack Query)
│   ├── src/pages/            Home, pick-nickname and play pages
│   ├── src/components/       Screens and UI pieces
│   ├── src/hooks/useGame.ts  Turns game events into screen state
│   ├── src/mock/             Simulated game server (see Known bugs)
│   └── vite.config.ts        Dev server and the /api proxy to the backend
└── backend/                  ASP.NET Core API
    ├── Program.cs            Startup: database, CORS, JSON, endpoints
    ├── Endpoints/            REST endpoints (/api/rooms/...)
    ├── Hubs/GameHub.cs       SignalR hub at /hubs/game (not used by the frontend yet)
    ├── Data/                 DbContext, entities, seed data, RoomStore
    ├── Migrations/           EF Core migrations
    └── appsettings.json      Connection string and allowed CORS origins
```

## Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite 8), with npm
- **.NET 9 SDK**: check with `dotnet --version`

You don't need to install SQLite separately: it is included in the NuGet package.

## Installing dependencies

From the repository root:

```bash
# Frontend
cd frontend
npm install

# Backend (in a second terminal, from the repository root)
cd backend
dotnet restore
dotnet tool restore   # installs dotnet-ef, used for database migrations
```

## Starting the backend

Start the backend first, because the frontend loads room data from it.

```bash
cd backend
dotnet run --launch-profile http
```

- The API runs at **http://localhost:5188**. **Use this port:** the frontend's dev server forwards requests to it.
- In development, Swagger UI is at **http://localhost:5188/swagger**, where you can try every endpoint.
- On first start the app creates the SQLite database and fills it with sample rooms. See [Configuring the database](#configuring-the-database).
- `dotnet watch --launch-profile http` also works and restarts the server when you change code.

### How the frontend connects to the backend

The frontend calls relative URLs such as `/api/rooms/QZ4K7P`. During `npm run dev`, Vite forwards these to the backend (see `server.proxy` in [frontend/vite.config.ts](frontend/vite.config.ts)):

| Path | Forwarded to |
| --- | --- |
| `/api/*` | `http://localhost:5188` |
| `/hubs/*` (WebSocket) | `http://localhost:5188` |

If you run the backend on a different port, change both targets in `vite.config.ts`. The backend also allows CORS from `http://localhost:5173` (`Cors:AllowedOrigins` in [backend/appsettings.json](backend/appsettings.json)), for calls that don't go through the proxy.

### API endpoints

| Method | Path | Purpose | Responses |
| --- | --- | --- | --- |
| `GET` | `/api/rooms/{code}` | Room details and its player list (code is case-insensitive) | `200` room, `404` not found |
| `POST` | `/api/rooms/{code}/players` | Join a room. Body: `{ "nickname": "Ada", "colorId": "blue" }` | `200` player, `400` invalid nickname, `404` not found, `409` nickname taken or game not in the lobby |

Color ids are `purple`, `red`, `blue`, `amber`, `green` and `dark`.

## Starting the frontend

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173**.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks and builds a production bundle into `frontend/dist` |
| `npm run preview` | Serves the built bundle locally (the `/api` proxy is not configured for preview, so it can't reach the backend) |
| `npm run lint` | Runs ESLint |

## Configuring the database

The backend uses **SQLite** through EF Core. You don't have to set anything up for local development.

- **Connection string:** `ConnectionStrings:QuizRoom` in [backend/appsettings.json](backend/appsettings.json), set by default to `Data Source=quizroom.db`. The file is created in the folder you start the backend from (normally `backend/`). To keep it elsewhere, change the path, e.g. `Data Source=C:/data/quizroom.db`.
- **Schema:** on every start the app runs `Database.MigrateAsync()`, which creates the database if it's missing and applies any new migrations.
- **Sample data:** if the database has no rooms, the app adds these (from [backend/Data/SeedData.cs](backend/Data/SeedData.cs)):

  | Code | Title | Status | Notes |
  | --- | --- | --- | --- |
  | `QZ4K7P` | World Capitals | Lobby (joinable) | 7 players, 12 questions |
  | `STRT42` | Space Science | In progress | Can't be joined |
  | `DONE99` | 90s Movies | Finished | Can't be joined |

- **Reset to the sample data:** stop the backend, delete `backend/quizroom.db` (and any `quizroom.db-shm` / `quizroom.db-wal` next to it), then start it again.
- **Changing the model:** after editing the entity classes in `backend/Data/`, add a migration from `backend/`:

  ```bash
  dotnet ef migrations add <MigrationName>
  ```

  The app applies the migration the next time it starts.
- The database file is ignored by git (`backend/.gitignore`); the `Migrations/` folder is committed.

The database enforces unique nicknames per room, ignoring case, with a unique index on `(RoomCode, Nickname)` using `COLLATE NOCASE`.

## Testing the main features

There are no automated tests yet; test these by hand. Start the backend and the frontend, then open http://localhost:5173. Before testing joins, reset the database (see above) so earlier test players don't block nicknames.

### In the browser

| # | Steps | Expected result |
| --- | --- | --- |
| 1 | On the home page, enter `ABC` and press **Join game** | Error: room codes are 6 letters or numbers |
| 2 | Enter `ZZZZZZ` | "Room not found" page |
| 3 | Enter `STRT42` | "This game has already started" |
| 4 | Enter `DONE99` | "This quiz is over" |
| 5 | Open http://localhost:5173/?code=qz4k7p | Code box is pre-filled with `QZ4K7P` |
| 6 | Join `QZ4K7P` | Room card shows World Capitals, host, question count and time per question |
| 7 | Type `a`, then `a!`, then `kiwi` | "At least 2 characters", "Use letters, numbers, spaces, _ or -", "Already taken in this room"; **Join lobby** stays disabled |
| 8 | Type a new name, pick a color, press **Join lobby** | You enter the lobby and see yourself and the other players |
| 9 | Wait in the lobby | Extra players appear every 2 seconds; after about 10 seconds the game starts |
| 10 | Answer a question quickly | "Answer locked in" and the answer count; after the timer (or when everyone has answered) you see whether you were right, points, rank and the leaderboard |
| 11 | Let a question run out without answering | Result shows no answer and 0 points |
| 12 | Play to the end | After question 12: "That was the last question! Final results are coming soon." |
| 13 | Join with a new name, then press **Leave game** in the lobby and confirm | You return to the home page |
| 14 | Stop the backend and reload a room page | "Couldn't reach the server" with a **Try again** button |

### Against the API

Use Swagger UI at http://localhost:5188/swagger, or `curl` (on Windows, use `curl.exe` in PowerShell):

```bash
# Room details: expect 200 and the player list
curl http://localhost:5188/api/rooms/qz4k7p

# Unknown room: expect 404
curl -i http://localhost:5188/api/rooms/NOPE00

# Join: expect 200 and the new player
curl -X POST http://localhost:5188/api/rooms/QZ4K7P/players \
  -H "Content-Type: application/json" -d '{"nickname":"Tester","colorId":"blue"}'

# Same name in different case: expect 409 "That nickname is already taken in this room."
curl -X POST http://localhost:5188/api/rooms/QZ4K7P/players \
  -H "Content-Type: application/json" -d '{"nickname":"TESTER","colorId":"red"}'

# Room not in the lobby: expect 409 "This game has already started."
curl -X POST http://localhost:5188/api/rooms/STRT42/players \
  -H "Content-Type: application/json" -d '{"nickname":"Tester","colorId":"blue"}'
```

Then restart the backend and run the first command again: `Tester` should still be in the list, which shows the data is saved in SQLite.

## Known bugs and incomplete functionality

- **The game is simulated in the browser.** Everything after you join the lobby (players arriving, the host starting the game, the questions, the other players' answers, scoring and the leaderboard) comes from `MockGameServer` in [frontend/src/mock/](frontend/src/mock/). The backend only handles rooms and joining so far.
  - The questions come from `frontend/src/mock/questions.ts`, not from the database.
  - The four players who "join" while you wait (TriviaTiger, PixelPuffin, NeonNarwhal, CosmoCat) are fake.
  - The other players' answers are random, and every browser tab plays its own separate game.
- **The SignalR hub isn't used yet.** `GameHub` at `/hubs/game` exists, but the frontend doesn't connect to it, and its `SubmitAnswer` method always returns "No question is open."
- **There's no host side.** Rooms can't be created, edited or started from the app. Only the three sample rooms exist.
- **Leaving doesn't tell the server.** After **Leave game**, your nickname stays taken in that room until the database is reset.
- **Refreshing during a game restarts it.** The game state lives only in the browser tab, so a reload sends you back to the lobby, and the simulated game starts again from question 1.
- **There's no final results screen.** After the last question the app shows "Final results are coming soon" and stops there.
- **`STRT42` and `DONE99` have no questions.** They only exist to show the "already started" and "finished" messages.
- **There's no production setup.** The built frontend expects the API on the same origin under `/api`, and there's no hosting or reverse-proxy configuration. `npm run preview` can't reach the backend.
- **There are no automated tests** for the frontend or the backend.
