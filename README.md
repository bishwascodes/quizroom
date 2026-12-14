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
- [Running the automated tests](#running-the-automated-tests)
- [Testing the main features](#testing-the-main-features)
- [Known bugs and incomplete functionality](#known-bugs-and-incomplete-functionality)

## What the app does

1. **Enter a room code.** On the home page, type a 6-character code (letters and numbers), or open a link like `/?code=QZ4K7P` that fills it in for you.
2. **Pick a nickname and color.** The nickname page shows the room's title, category, host and settings. Nicknames must be 2–16 characters (letters, numbers, spaces, `-` and `_`) and unique within the room, ignoring case. The browser checks as you type, and the server checks again when you join.
3. **Wait in the lobby.** You see the other players in the room and new players arriving. The game starts when the host presses **Start quiz**. You can leave the lobby from here.
4. **Play.** Each question starts with a 3-second "get ready" countdown, then shows four answer tiles and a timer. After you answer, you see how many players have answered. The question closes when time runs out or everyone has answered.
5. **See results.** After each question you see whether you were right, the points you earned, your total score, your rank (and whether it went up or down), and the leaderboard. You then wait for the host, who may show the scoreboard on your screen before moving on.
6. **Game over.** When the host finishes the quiz, the final screen announces the winner, shows a top-3 podium and the final standings, and sums up your game: final rank, correct answers and average answer time.

The game runs on the server and reaches every phone at the same time through SignalR. Reloading the page during a game puts you back where the game is.

**Hosts** sign in at `/admin/login` (the **Admin login** button in the header). Players never need an account. After signing in, hosts reach **My quizzes** at `/admin`:

- **Quiz cards:** each of your quizzes with its topic, question count, pacing ("20s each" or "Host advances"), whether questions are shuffled, and when it was last played. A quiz with a game running shows a red **LIVE** badge with its room code.
- **Topic filter and search** to narrow the list.
- **Delete** (after a confirmation) hides a quiz from your list. Its past games and their results are kept. A quiz with a live game can't be deleted.
- **Completed games:** a table of finished games with the room code, date, number of players and winner.
- **New quiz** and **Edit** open the **quiz editor** (`/admin/quizzes/new`, `/admin/quizzes/{id}/edit`):
  - **Quiz details:** a name (unique among your quizzes, ignoring case) and a topic.
  - **Import questions:** paste questions as text or upload a `.txt` file (up to 200 KB). Problems are listed as you type, e.g. "Question 2, line 10: only one answer can be marked with *.", and **Import** stays off until every question is valid. The format is below.
  - **Questions:** click an answer to make it the correct one, **×** removes a question, and **Remove all** clears the list after a confirmation. To change a question's wording, remove it and import it again.
  - **Game settings:** shuffle the question order; **Timed** (each question runs its full time) or **Host advances**; 10, 20, 30 or 60 seconds per question.
  - **Create quiz** / **Save changes** saves everything at once. Leaving with unsaved changes asks first.
  - **Delete quiz**, after a confirmation, does the same as the trash icon on the card.
  - A quiz with a live game opens **read-only**, with a lock banner, until the game ends.

Import format: one block per question, with blank lines between blocks. The first line is the question, then exactly 4 answers, with `*` in front of the correct one:

```text
What is the capital of France?
Berlin
*Paris
Madrid
Rome

Which planet is closest to the sun?
*Mercury
Venus
Earth
Mars
```

Limits: up to 100 questions per quiz, 300 characters per question, 120 per answer and 80 for the quiz name.

**Hosting a session.** **Host** on a quiz card (or **Start live session** in the editor) opens a new lobby with a fresh room code, on the host screen at `/host/{code}`:

- **The code, big enough for a projector:** "Join at *this site* with code", six code tiles, **Copy join link** (copies `/join/{code}`) and **Fullscreen**.
- **The lobby, live:** players appear the moment they join, through SignalR, with no reload. The screen says so if the connection drops and reconnects by itself.
- **Start quiz** (after a confirmation) closes joining and starts question 1. It stays disabled until at least one player has joined. Questions are shuffled if the quiz says so.
- **End session** in the lobby (after a confirmation) deletes the lobby, since no game happened, and players waiting in it see "This room was closed". You return to My quizzes.

Once the quiz starts, the host screen shows the **live question**:

- **Header:** the quiz title, the room code and "Question 4 of 12" with a progress bar.
- **Question card:** a countdown ring, the question, and how many players have answered ("6/8 answered"). Only connected players are counted, so the question doesn't wait for someone who closed their phone.
- **Answer tiles** with a live count of players on each answer. When the question closes, the correct tile is outlined and ticked and the others fade.
- **Leaderboard** (host only), updated after each question. **Show scoreboard to players** puts it on every phone; it unlocks once the question closes.
- **Next question** unlocks when time's up or everyone has answered. The game never moves on by itself. On the last question it becomes **Finish quiz**.
- **End quiz early** (after a confirmation) finishes the game now, with the scores so far.

Finishing shows the host the **final results**: a podium, "X wins!", the final standings and **Back to My quizzes**. The scores are saved, and the game appears in Completed games with its winner. Players see their Game over screen.
- Leaving the host screen doesn't end the session. **Resume session** on the quiz's card brings you back.

Room codes use letters and digits that can't be mixed up (no 0/O or 1/I/L). A quiz can have one live session at a time.

**Scoring:** a correct answer is worth between 50% and 100% of the room's maximum points (1000 in the sample rooms). The faster you answer, the more you get. Wrong or missing answers score 0.

## Technologies

| Part | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8 (with the React Compiler), Tailwind CSS 4, React Router 8, TanStack Query 5 |
| Backend | ASP.NET Core 9 (minimal APIs), Entity Framework Core 9, cookie authentication with ASP.NET Core's `PasswordHasher`, SignalR, OpenAPI with Swagger UI |
| Database | SQLite, through `Microsoft.EntityFrameworkCore.Sqlite`, with EF Core migrations |
| Tooling | ESLint, `dotnet-ef` (installed as a local .NET tool) |

## Project layout

```
quizroom/
├── frontend/                 React app (Vite)
│   ├── src/api/              Calls to the backend (fetch + TanStack Query)
│   ├── src/pages/            Home, pick-nickname, play, admin login and admin pages
│   ├── src/components/       Screens and UI pieces (admin/ = host pages)
│   ├── src/hooks/            useGame (player's SignalR connection → screen state), useSessionUpdates (host screen)
│   ├── src/utils/            Formatting and the question import parser
│   ├── tests/                Unit tests (npm test)
│   └── vite.config.ts        Dev server and the /api proxy to the backend
├── backend.Tests/            Backend tests (xUnit): unit, API and live-game tests
├── QuizRoom.sln              Both .NET projects, so `dotnet test` works from the root
└── backend/                  ASP.NET Core API
    ├── Program.cs            Startup: database, CORS, JSON, endpoints
    ├── Endpoints/            REST endpoints (/api/rooms, /api/auth, /api/host)
    ├── Game/                 The game engine: one LiveGame per running game (timers, answers, scoring)
    ├── Services/             Quiz validation, scoring, player tokens, live updates to host screens
    ├── Hubs/GameHub.cs       SignalR hub at /hubs/game, for players and host screens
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
| `POST` | `/api/rooms/{code}/players` | Join a room. Body: `{ "nickname": "Ada", "colorId": "blue" }`. The answer includes the player's `token` (see below) | `200` player, `400` invalid nickname, `404` not found, `409` nickname taken or game not in the lobby |
| `POST` | `/api/auth/login` | Host sign-in. Body: `{ "email": "...", "password": "...", "rememberMe": true }`. Sets the `quizroom.auth` cookie | `200` host, `400` missing email/password, `401` "Email or password is incorrect." |
| `POST` | `/api/auth/logout` | Signs out (clears the cookie) | `204` |
| `GET` | `/api/auth/me` | The signed-in host | `200` host, `401` not signed in |
| `GET` | `/api/host/quizzes` | Your quizzes (live first, then newest), with question count, pacing, last played date and live session | `200` list, `401` not signed in |
| `GET` | `/api/host/games?status=finished` | Your finished games, newest first, with player count and winner (includes games of deleted quizzes) | `200` list, `400` other status, `401` |
| `GET` | `/api/host/quizzes/{id}` | One of your quizzes with its settings, questions (correct answers included) and live session | `200` quiz, `404` not yours, not found or deleted, `401` |
| `POST` | `/api/host/quizzes` | Creates a quiz. Body: `{ "title", "category", "secondsPerQuestion", "pacing", "isRandomized", "questions": [{ "text", "options": [4 strings], "correctIndex" }] }` | `201` quiz, `400` invalid, `409` name already used, `401` |
| `PUT` | `/api/host/quizzes/{id}` | Replaces a quiz's settings and its whole question list. Same body as `POST` | `200` quiz, `400` invalid, `404`, `409` name already used or a game is live, `401` |
| `DELETE` | `/api/host/quizzes/{id}` | Soft-deletes one of your quizzes | `204`, `404` not yours or not found, `409` has a live game, `401` |
| `POST` | `/api/host/quizzes/{id}/sessions` | Opens a new session (lobby) for one of your quizzes, with a fresh room code | `201` session, `400` quiz has no questions, `404`, `409` already has a live session (the problem's `code` names it), `401` |
| `GET` | `/api/host/sessions/{code}` | One of your sessions: quiz title and settings, status, players, the live `game` (phase, question with its correct answer, answer counts, leaderboard) while one is running, and `finalStandings` once it has finished with scores | `200` session, `404` not yours or not found, `401` |
| `POST` | `/api/host/sessions/{code}/start` | Starts the quiz: joining closes and question 1's countdown begins | `200` session, `404`, `409` no players yet, already started or ended, `401` |
| `POST` | `/api/host/sessions/{code}/next` | Moves to the next question | `200` session, `404`, `409` the question is still open, it was the last question, not started or already ended, `401` |
| `POST` | `/api/host/sessions/{code}/scoreboard` | Shows the leaderboard on the players' screens | `200` session, `404`, `409` the question is still open, not started or already ended, `401` |
| `POST` | `/api/host/sessions/{code}/finish` | Finishes the game: saves the scores and sends players to Game over | `200` session, `404`, `409` not started or already ended, `401` |
| `POST` | `/api/host/sessions/{code}/end` | Ends a session. A lobby that never started is deleted. A running game is finished as with `finish`, with the scores so far | `204` (also if it had already ended), `404`, `401` |

**Live updates (SignalR, `/hubs/game`):**

- **Host screen:** calls `WatchSession(code)`, which needs the sign-in cookie and only works for your own sessions. It returns the session as it is now. After that the server pushes `SessionUpdated` (the whole session again) whenever something changes (a player joins, answers or disconnects, or the game moves on), and `SessionEnded` (the code) when it ends, from any tab.
- **Players:** call `JoinGame(code, token)` with the token from the join request, then `SubmitAnswer(index)` while a question is open (the first answer counts). The server sends `ServerEvent` messages, each with a `type`: `player-joined`, `get-ready`, `question-started`, `answer-accepted`, `answer-count`, `question-result`, `scoreboard`, `game-over` and `room-closed`. A player who reconnects gets the current phase again.

**Player tokens:** joining a room returns a random `token` that the browser keeps for that tab (in `sessionStorage`). `JoinGame` needs it, so nobody can play as someone else by guessing a nickname. The database stores only its SHA-256 hash, and room details never include it. Players never receive the correct answer before a question closes.

The `/api/host/*` endpoints only ever return or change the signed-in host's own data. Another host's quiz is treated as not found.

`pacing` is `"timed"` or `"host-advances"`, and `secondsPerQuestion` is 10, 20, 30 or 60. Errors from `POST` and `PUT` add a `field` to the problem details: `"title"` for the quiz name (e.g. `You already have a quiz called “World Capitals”.`), otherwise `"quiz"`.

**Sign-in cookie:** `HttpOnly` (page scripts can't read it) and `SameSite=Lax`. With `rememberMe` it lasts 14 days and is renewed while in use; without it, it ends when the browser closes. Passwords are stored only as salted hashes (ASP.NET Core's `PasswordHasher`). A wrong password and an unknown email get the same message.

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
| `npm test` | Runs the unit tests in `frontend/tests/` with Node's built-in test runner (Node runs the TypeScript directly) |

## Configuring the database

The backend uses **SQLite** through EF Core. You don't have to set anything up for local development.

- **Connection string:** `ConnectionStrings:QuizRoom` in [backend/appsettings.json](backend/appsettings.json), set by default to `Data Source=quizroom.db`. The file is created in the folder you start the backend from (normally `backend/`). To keep it elsewhere, change the path, e.g. `Data Source=C:/data/quizroom.db`.
- **Schema:** on every start the app runs `Database.MigrateAsync()`, which creates the database if it's missing and applies any new migrations.
- **Data model:** a **host** owns **quizzes**; a quiz holds its **questions** and settings; each time a quiz is played it gets a **room** (one game session, with its own code and players).
- **Sample data:** on an empty database the app adds this (from [backend/Data/SeedData.cs](backend/Data/SeedData.cs)). First, a **demo host** for local development:

  | Email | Password | Display name |
  | --- | --- | --- |
  | `host@example.com` | `quizroom123` | Bishwas |

  This account is for development only; don't use it on a real deployment. It owns six quizzes: World Capitals (12 questions), Intro to Chemistry, 90s Movie Night, US History Basics, Planet Earth (8 questions) and JavaScript Fundamentals (6 questions each). They're played in these rooms:

  | Code | Quiz | Status | Notes |
  | --- | --- | --- | --- |
  | `QZ4K7P` | World Capitals | Lobby (joinable) | 7 players |
  | `STRT42` | Planet Earth | In progress, on question 6 | Can't be joined |
  | `DONE99` | 90s Movie Night | Finished Nov 21, 2026 | Can't be joined; 6 players with final scores |
  | `H4R8WN` | US History Basics | Finished Nov 14, 2026 | 5 players |
  | `E2K6PD` | Planet Earth | Finished Nov 3, 2026 | 4 players |
  | `J5F2Q8` | JavaScript Fundamentals | Finished Oct 29, 2026 | 4 players |

  Intro to Chemistry has never been played.
- **Upgrading an older database:** the `QuizzesAndSessions` migration clears the old sample rooms, players and questions (host accounts are kept), and the app then adds the sample data above.

- **Reset to the sample data:** stop the backend, delete `backend/quizroom.db` (and any `quizroom.db-shm` / `quizroom.db-wal` next to it), then start it again.
- **Changing the model:** after editing the entity classes in `backend/Data/`, add a migration from `backend/`:

  ```bash
  dotnet ef migrations add <MigrationName>
  ```

  The app applies the migration the next time it starts.
- The database file is ignored by git (`backend/.gitignore`); the `Migrations/` folder is committed.

The database enforces unique nicknames per room, ignoring case, with a unique index on `(RoomCode, Nickname)` using `COLLATE NOCASE`. Host emails are unique the same way.

## Running the automated tests

**Backend** (from the repository root):

```bash
dotnet test
```

This runs about 110 tests in `backend.Tests/` and takes around 20 seconds. Each test starts the real backend in memory with its **own temporary SQLite database**, created by the real migrations and seed data, so the tests never touch `backend/quizroom.db` and don't need the backend running.

| Folder | What it checks |
| --- | --- |
| `Unit/` | Scoring (full points for an instant answer down to half at the last moment), nickname rules, quiz validation, sign-up rules |
| `Api/` | Login, logout and sign-up; that an admin can't see or change another admin's quizzes or sessions; creating, editing and deleting quizzes (duplicate names, locked while live, deleted quizzes keep their games); room codes, joining and starting; leaving the lobby; public results for finished rooms |
| `Game/` | Real games with players connected over SignalR: exact points by speed, wrong answers score 0, a question closes when everyone has answered or time runs out, host controls, ending early, and that every answer and final score is saved |

The game tests use a fake clock (`FakeTimeProvider`) that they move by hand, so timers and scores are exact and the tests never wait for real countdowns.

**Frontend** (in `frontend/`):

```bash
npm test
```

This checks the question import parser, the hand-written question form's rules and the sign-up form's rules.

## Testing the main features

Start the backend and the frontend, then open http://localhost:5173. Start the backend and the frontend, then open http://localhost:5173. Before testing joins, reset the database (see above) so earlier test players don't block nicknames.

### In the browser

| # | Steps | Expected result |
| --- | --- | --- |
| 1 | On the home page, enter `ABC` and press **Join game** | Error: room codes are 6 letters or numbers |
| 2 | Enter `ZZZZZZ` | "Room not found" page |
| 3 | Enter `STRT42` | "This game has already started": "Planet Earth" (STRT42) is on question 6 of 8. **Enter a different code** returns to the home page with the code box focused |
| 4 | Enter `DONE99` | "This quiz is over" with "PopcornQueen wins!", a podium and the final standings of "90s Movie Night" (DONE99) |
| 5 | Open http://localhost:5173/?code=qz4k7p | Code box is pre-filled with `QZ4K7P` |
| 6 | Join `QZ4K7P` | Room card shows World Capitals, host, question count and time per question |
| 7 | Type `a`, then `a!`, then `kiwi` | "At least 2 characters", "Use letters, numbers, spaces, _ or -", "Already taken in this room"; **Join lobby** stays disabled |
| 8 | Type a new name, pick a color, press **Join lobby** | You enter the lobby and see yourself and the other players |
| 9 | Wait in the lobby | You stay there until a host starts the game (see 37–46). Reloading the page keeps you in the lobby |
| 10 | Answer a question quickly | "Answer locked in" and the answer count; after the timer (or when everyone has answered) you see whether you were right, points, rank and the leaderboard |
| 11 | Let a question run out without answering | Result shows no answer and 0 points |
| 12 | Play to the end | After the host presses **Finish quiz**, the Game over screen shows the winner, a top-3 podium, your rank / correct answers / average answer time, and the final standings |
| 13 | On the Game over screen, press **Back to home** | You return to the home page |
| 14 | Join with a new name, then press **Leave game** in the lobby and confirm | You return to the home page; the host's lobby list and the other players drop you, and the nickname is free again |
| 15 | Stop the backend and reload a room page | "Couldn't reach the server" with a **Try again** button |
| 16 | Press **Admin login** in the header | The host login page at `/admin/login` |
| 17 | Press **Log in** with empty fields, then with `host@example` | "Enter your email address." then "Enter a valid email address…" |
| 18 | Log in as `host@example.com` with a wrong password | Red banner: "Email or password is incorrect. Try again." It clears when you edit a field |
| 19 | Log in as `HOST@example.com` / `quizroom123` (email case doesn't matter) | You land on **My quizzes**: "6 quizzes · 2 live sessions", with World Capitals (LIVE · QZ4K7P) and Planet Earth (LIVE · STRT42) first |
| 20 | Reload `/admin`, then open `/admin/login` | You stay signed in; `/admin/login` sends you back to `/admin` |
| 21 | Press the **Science** topic, then search for `earth` | Science shows Planet Earth and Intro to Chemistry; the search shows only Planet Earth. Searching `zzz` shows "No quizzes match your filters." |
| 22 | Check the live cards and **Completed games** | Live cards have **Resume session** and no delete button. The table lists 4 games, newest first, e.g. 90s Movie Night · DONE99 · PopcornQueen · 5,820 |
| 23 | Hover the live cards' **Edit**, then press **View results** on DONE99 | **Edit** is dimmed ("Can't edit while a session is live"). **View results** opens the podium and final standings; **Back to My quizzes** returns. From the **Results** tab, the button reads **Back to Results** |
| 24 | Press the trash icon on Intro to Chemistry, then **Delete quiz** | Green banner "“Intro to Chemistry” was deleted…"; the card disappears and the count drops to 5. It stays gone after a reload (reset the database to bring it back) |
| 25 | Press **New quiz**, then **Create quiz** right away | "Give your quiz a name.", "Pick a topic." and "Add at least one question." |
| 26 | Type `world CAPITALS` as the name | "You already have a quiz called “World Capitals”." |
| 27 | Name it `Ocean Facts`, pick **Science**, and paste two questions in the import format, the second with two answers marked `*` | "1 valid · 1 needs fixing", the problem with its line number, and **Import questions** disabled. Remove one `*`: **Import 2 questions** works and the box empties |
| 28 | Click a different answer in question 1, switch on shuffling, choose **Host advances** and **30s**, then **Create quiz** | Back on My quizzes: "“Ocean Facts” was created." The card shows "2 questions · Host advances · Randomized" |
| 29 | Press **Edit** on Ocean Facts, remove question 2 with **×**, then press **← My quizzes** | "Unsaved changes" under the title, then "Leave without saving?". Press **Stay** |
| 30 | Press **Save changes**, then reload | "Changes saved."; after the reload, 1 question and your settings are still there |
| 31 | Open World Capitals at http://localhost:5173/admin/quizzes/1/edit | Lock banner "This quiz is live in room QZ4K7P…"; everything is read-only and there's no Save button |
| 32 | In the Ocean Facts editor, press **Delete quiz** and confirm | Back on My quizzes with "“Ocean Facts” was deleted…" |
| 33 | Press **Resume session** on World Capitals | The host screen for QZ4K7P: the code in six tiles, 7 players in the lobby, **Start quiz** enabled |
| 34 | Keep that tab open, and in a second browser window join `QZ4K7P` as a new player | The new player pops into the host's lobby right away (8 players), without a reload |
| 35 | Press **Copy join link** | "Copied!"; the clipboard holds `http://localhost:5173/join/QZ4K7P` |
| 36 | Back on My quizzes, press **Host** on Intro to Chemistry | A new lobby with a new code, "No one has joined yet." and **Start quiz** disabled ("Start unlocks once at least one player joins.") |
| 37 | Join that code from two other windows (e.g. a private window and a phone on the same network, or two tabs), then press **Start quiz** and confirm | Host and players count down "Get ready", then the question opens: on the host, the timer ring, the question, "0/2 answered" and four tiles; on the players, four answer buttons. Joining the code now gives "This game has already started" |
| 38 | Answer in one player window | The host shows "1/2 answered" and a 1 on that tile, without a reload. **Next question** and **Show scoreboard to players** are still disabled |
| 39 | Answer in the other window | The question closes at once: the correct tile is outlined and ticked, the others fade, the leaderboard updates, and both players see their result |
| 40 | Press **Show scoreboard to players** | Players see "Scoreboard after question 1"; the host button reads "Scoreboard is on players' screens" |
| 41 | Press **Next question**, then reload one player window during the countdown | The reloaded player comes back into the same question and can still answer |
| 42 | On the next question, don't answer | The question closes when the timer reaches 0; players see "Time's up!" |
| 43 | Keep going to the last question | The button reads **Finish quiz**; players see "That was the last question!…" |
| 44 | Press **Finish quiz** | The host sees "X wins!", a podium, the final standings and **Back to My quizzes**; players see Game over. The game is at the top of Completed games, with its winner |
| 45 | Host Intro to Chemistry again with one player, start, then press **End quiz early** and confirm | Final results with the scores so far; the player sees Game over |
| 46 | Press **Host** on Intro to Chemistry with a player waiting in the lobby, then **End session** | "The lobby for “Intro to Chemistry” was closed."; the player sees "This room was closed"; nothing is added to Completed games |
| 47 | Press **Resume session** on Planet Earth (STRT42) | "This game was interrupted" (the sample game has no running engine). **End session** moves it to Completed games without scores |
| 48 | Press **Log out**, then open `/admin` | You're sent to `/admin/login` |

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

- **A running game lives in the server's memory.** If the backend restarts during a game, the game is lost: the host screen says "This game was interrupted" and players see that the game can't continue. **End session** closes it without scores. Lobbies and finished games are in the database and survive a restart.
- **The "Timed" pacing setting isn't used yet.** Every game waits for the host's **Next question** after each question, whichever pacing the quiz has.
- **A reload can close a question early.** A question waits only for connected players. If a player reloads after everyone else has answered, the question closes while they reconnect, and they get "Time's up!".
- **The host's answer count reads "0/0" during the countdown.** The number of expected players is only set when the question opens.
- **Sample players never connect.** The players seeded into QZ4K7P aren't real phones, so they're never waited for and score 0.
- **Players who just close the page stay listed.** **Leave game** removes a player, but closing the tab doesn't, and the host has no way to remove a player.
- **Questions can't be reordered.** They can be edited and added by hand, but new and imported questions go to the end of the list.
- **An open question form isn't saved with the quiz.** Pressing **Save changes** while a question's edit form is still open leaves that edit out, without a warning.
- **Older games have no question breakdown.** Answers are saved per player from now on; the seeded finished games only have final scores.
- **Only the "← My quizzes" link warns about unsaved changes.** Closing or reloading the tab asks the browser to warn, but the header links (**Quizroom**, **My quizzes**, **Log out**) leave without asking.
- **Two tabs can overwrite each other.** Saving a quiz replaces it completely, so if the same quiz is open in two tabs, the last save wins.
- **No password reset or change.** Hosts can create an account at `/admin/register`, but "Forgot?" is marked "coming soon" and there's no way to change a password.
- **Login has no attempt limit.** Repeated wrong passwords aren't slowed down or locked out.
- **Closing the tab loses your place.** Your player token is kept only for that tab, so reopening the room in a new tab can't rejoin the game.
- **There's no production setup.** The built frontend expects the API on the same origin under `/api`, and there's no hosting or reverse-proxy configuration. `npm run preview` can't reach the backend.
- **No tests for the pages.** The backend and the frontend's form and import logic have automated tests; the React screens are tested by hand only.
