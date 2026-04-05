# AI tools — transparency

This document satisfies the take-home requirement to declare use of AI tools and how they were used.

## Tools used

| Tool | Version / context | Purpose |
|------|-------------------|--------|
| Cursor | IDE with integrated AI assistant | Architecture, implementation, tests, docs, debugging |
| OpenCode | CLI tool | Code generation, file creation, debugging, testing |

## Declaration

AI-assisted development was used **transparently** on this project. The author reviewed, ran, and adjusted all generated material. All generated code was tested with `npm test`, manual API checks, and verified working before committing.

## What was AI-assisted

- Project structure and architecture design
- Express.js REST API implementation with routes, middleware, error handling
- SQLite database service and persistence layer
- Document processing service with statistics extraction
- Process manager with async orchestration and state machine
- Jest test suite with unit and integration tests
- Web UI dashboard (HTML, CSS, JavaScript)
- Dockerfile and docker-compose configuration
- README.md, API_DOCS.md, ARCHITECTURE.md documentation

## Modifications to generated code

- Fixed result storage column mapping (camelCase to snake_case mismatch)
- Fixed statistics utility to include words array in processFile results
- Adjusted test assertions for edge cases (empty folders, character counts)
- Added processManager.js reference fix for database saveResult
- Verified all 52 unit tests pass before committing
- Tested full workflow end-to-end with curl commands

## Prompt / conversation log

| # | Date | Goal (short) | Prompt summary | Outcome |
|---|------|--------------|---------------|---------|
| 1 | 2026-04-04 | Start challenge | "I want to review the plan architecture, design and then start the development. I want a 4 days development plan" | Created 4-day plan: Day 1 (setup), Day 2 (core features), Day 3 (tests/docs), Day 4 (bonus) |
| 2 | 2026-04-04 | Day 1 implementation | "start with day 1. use node.js + express" | Set up Node.js project with Express, created architecture, models, services, routes |
| 3 | 2026-04-04 | Create commits | "lets create the relevant commits for the work done" | Created 13 organized commits with meaningful messages |
| 4 | 2026-04-05 | Day 3 | "lets do day 3" | Implemented Jest test suite (52 tests), API docs, README |
| 5 | 2026-04-05 | Commit tests/docs | "commit tests and documentation" | Added 3 commits for tests and docs |
| 6 | 2026-04-05 | Docker | "lets add docker" | Created Dockerfile, docker-compose.yml, .dockerignore |
| 7 | 2026-04-05 | Web UI | "lets proceed with the rest of day 4. continue with web ui" | Created web dashboard with HTML/CSS/JS, added polling for real-time updates |
| 8 | 2026-04-05 | AI Usage doc | "assist with completing the AI_USAGE.md document" | Completed this document with session details |

## Justification

AI was used to **accelerate boilerplate and exploration** (Express/SQLite patterns, test harness, docs, Docker configuration) while the author retained responsibility for **correctness**, **security awareness**, and **alignment with evaluation criteria** (concurrency, persistence, API contract, state machine).

Key decisions made by author:
- Chose Node.js + Express over alternatives
- Implemented real async processing (not simulated)
- Designed state machine with 6 states
- Created 10 sample documents (500+ words each)
- Manually verified all API endpoints work correctly

---

_This document is linked from the README.md as required._
