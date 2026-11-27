# Campus Copilot API smoke test

Start the server from the project root:
```bash
uvicorn backend.main:app --reload
```
Open http://127.0.0.1:8000/docs.

1. `GET /health` — check SQLite and ChromaDB status.
2. `POST /api/auth/register` with a new username, full name, and password (8+ chars).
3. Click **Authorize** in Swagger and enter `Bearer <access_token>`.
4. `GET /api/auth/me` — verify the account.
5. `GET /api/dashboard` — inspect the combined demo dashboard.
6. `GET /api/attendance/summary` and `/api/timetable/today`.
7. `POST /api/reminders` — create a reminder with an ISO timestamp.
8. `GET /api/reminders`, then PATCH and DELETE that reminder.
9. `POST /api/chat` — ask a question covered by a supplied campus PDF.
10. `GET /api/chat/history` — verify the chat is saved to the signed-in account.
11. `GET /api/documents/search?q=attendance policy` — verify document retrieval.

Use only fictional/demo data until official college data is authorized and loaded.
