# Chess Arena Workspace

## Overview

Full-stack chess platform with AI, multiplayer, and coaching features. pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + chess.js + Tailwind CSS
- **API framework**: Express 5 with WebSocket (ws)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Cookie-based sessions with bcrypt

## Artifacts

- `artifacts/chess-arena` — React+Vite frontend at `/`
- `artifacts/api-server` — Express API + WebSocket at `/api` and `/ws`

## Key Features

- Full chess rules via chess.js (castling, en passant, check/checkmate)
- Stockfish AI via Web Worker (4 difficulty levels)
- Real-time multiplayer via WebSockets (room codes)
- AI post-game analysis (blunders, mistakes, brilliant moves, accuracy %)
- ELO rating system with global + city leaderboards
- 4 free piece skins + Pro Gold skin (monetization)
- Cookie-based auth (register/login/guest)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Database Tables

- `users` — accounts, ELO, skins, stats
- `games` — chess game records with PGN/FEN
- `rooms` — multiplayer room state

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
