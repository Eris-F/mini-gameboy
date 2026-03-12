# SPEC-backend.md — Backend API Specification

## Stack
- FastAPI 0.115+
- SQLAlchemy 2.0 (async) with asyncpg
- PostgreSQL 16
- JWT auth (PyJWT) via invite codes
- Alembic for migrations

## Database Schema

5 tables: `invite_codes`, `players`, `scores`, `completions`, `config`
See prompt-sofia.md Section 9 for exact SQL DDL.

Key points:
- `invite_codes.code` is VARCHAR(16) PK (not auto-incrementing)
- Circular FK between `invite_codes.created_by -> players.id` handled via `use_alter=True`
- `completions` has composite PK `(player_id, game_id)`
- `config.value` is JSON (JSONB on PostgreSQL)
- Indexes: `idx_scores_leaderboard(game_id, score)`, `idx_scores_personal_best(player_id, game_id, score)`

## API Endpoints

### Auth (`/api/auth`)
| Method | Path | Auth | Request | Response |
|--------|------|------|---------|----------|
| POST | `/join` | None | `JoinRequest` | `JoinResponse` |
| GET | `/me` | JWT | — | `MeResponse` |

### Scores (`/api/scores`)
| Method | Path | Auth | Request | Response |
|--------|------|------|---------|----------|
| POST | `/submit` | JWT | `ScoreSubmitRequest` | `ScoreSubmitResponse` |
| GET | `/leaderboard/{game_id}` | JWT | — | `list[LeaderboardEntry]` |
| GET | `/leaderboard/aggregate` | JWT | — | `list[AggregateEntry]` |

### Progress (`/api/progress`)
| Method | Path | Auth | Request | Response |
|--------|------|------|---------|----------|
| POST | `/complete` | JWT | `CompleteRequest` | `CompleteResponse` |
| GET | `/status` | JWT | — | `ProgressStatus` |

### Admin (`/api/admin`)
| Method | Path | Auth | Request | Response |
|--------|------|------|---------|----------|
| GET | `/analytics` | Admin | — | `AnalyticsResponse` |
| GET | `/players` | Admin | — | `list[PlayerWithStats]` |
| POST | `/invite-codes` | Admin | `InviteCodeCreateRequest` | `list[InviteCodeResponse]` |
| GET | `/birthday-message` | Admin | — | `{message: str}` |
| PUT | `/birthday-message` | Admin | `BirthdayMessageRequest` | `BirthdayMessageResponse` |

## Validation Rules

### Score Submission
- `game_id`: 1-7
- `score`: >= 0, <= game's `maxScore` from config
- `level_reached`: >= 1
- `play_duration_s`: > 0, >= game's `minDurationS` from config
- Rate limit: 1 submission per game per 10 seconds per player (in-memory)

### Invite Codes
- 4-16 chars, alphanumeric + hyphens
- Must be active and have remaining uses

### Display Name
- 1-32 chars, stripped

## Error Codes
| Status | When |
|--------|------|
| 400 | Score validation fails, completion without prior score |
| 401 | Invalid/expired JWT |
| 403 | Non-admin accessing admin endpoints |
| 404 | Invalid invite code, player not found |
| 409 | Exhausted or inactive invite code |
| 422 | Request body validation failure |
| 429 | Rate limited |

## Rate Limiting
In-memory dict keyed by `(player_id, game_id)` with 10-second TTL.
Acceptable for <20 users. Lost on restart.

## Config Table Seeds
- `birthday_message`: "Happy Birthday Sofia! 🎂"
- `score_limits`: `{1: 999999, ..., 7: 999999}`
- `min_durations`: `{1: 30, 2: 60, 3: 60, 4: 20, 5: 30, 6: 30, 7: 30}`
