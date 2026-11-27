"""Campus Copilot starter backend.

Uses SQLite for structured demo records and SQLite FTS5 for searchable document
chunks. Groq is optional: without GROQ_API_KEY, /api/chat returns retrieved
source excerpts rather than an AI-generated answer.
"""
from __future__ import annotations

import csv
import json
import os
import re
import sqlite3
from contextlib import contextmanager
from datetime import datetime, date
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from backend.vector_store import add_chunks as vector_add_chunks, search as vector_search, collection_count as vector_count

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

try:
    from groq import Groq
except ImportError:
    Groq = None

BASE_DIR = Path(__file__).resolve().parent
PACKAGE_DIR = BASE_DIR.parent
DATA_DIR = PACKAGE_DIR / "data"
PDF_DIR = PACKAGE_DIR / "sample_documents"
DB_PATH = BASE_DIR / "campus_copilot.db"
load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="Campus Copilot API", version="1.0.0", description="Campus information, tasks and document-grounded Q&A")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILES = {
    "users": "users.json", "subjects": "subjects.json", "attendance": "attendance.json",
    "assignments": "assignments.json", "exams": "exams.json", "exam_notices": "exam_notices.json",
    "timetable": "timetable.json", "events": "events.json", "reminders": "reminders.json",
    "documents": "documents.json", "alerts": "alerts.json", "user_preferences": "user_preferences.json",
    "notifications": "notifications.json", "study_plans": "study_plans.json",
}

@contextmanager
def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with db() as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS records (category TEXT NOT NULL, record_id TEXT NOT NULL, data_json TEXT NOT NULL, PRIMARY KEY(category, record_id))")
        conn.execute("CREATE TABLE IF NOT EXISTS document_chunks (id INTEGER PRIMARY KEY AUTOINCREMENT, document_name TEXT NOT NULL, page_number INTEGER NOT NULL, chunk_text TEXT NOT NULL, source_type TEXT NOT NULL DEFAULT 'pdf', created_at TEXT NOT NULL)")
        conn.execute("CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(document_name, chunk_text, content='document_chunks', content_rowid='id')")
        conn.execute("CREATE TABLE IF NOT EXISTS chat_history (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL, answer TEXT NOT NULL, created_at TEXT NOT NULL, user_id INTEGER)")
        chat_columns = {row["name"] for row in conn.execute("PRAGMA table_info(chat_history)").fetchall()}
        if "user_id" not in chat_columns:
            conn.execute("ALTER TABLE chat_history ADD COLUMN user_id INTEGER")
        conn.execute("""CREATE TABLE IF NOT EXISTS auth_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            created_at TEXT NOT NULL
        )""")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_records_category ON records(category)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_document_chunks_name_page ON document_chunks(document_name, page_number)")
        # Import the supplied JSON sample data once. Re-running updates records safely.
        for category, filename in DATA_FILES.items():
            path = DATA_DIR / filename
            if not path.exists():
                continue
            try:
                rows = json.loads(path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                continue
            if not isinstance(rows, list):
                continue
            for index, row in enumerate(rows):
                if not isinstance(row, dict):
                    continue
                rid = str(row.get("id", row.get("notice_id", index + 1)))
                conn.execute("INSERT INTO records(category, record_id, data_json) VALUES(?,?,?) ON CONFLICT(category,record_id) DO UPDATE SET data_json=excluded.data_json", (category, rid, json.dumps(row, ensure_ascii=False)))
        # Import prepared chunks with their document/page provenance.
        chunks_file = DATA_DIR / "document_chunks.json"
        if chunks_file.exists() and conn.execute("SELECT COUNT(*) FROM document_chunks").fetchone()[0] == 0:
            try:
                chunks = json.loads(chunks_file.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                chunks = []
            for chunk in chunks:
                conn.execute("INSERT INTO document_chunks(document_name,page_number,chunk_text,source_type,created_at) VALUES(?,?,?,?,?)", (chunk.get("document_name", "Unknown document"), int(chunk.get("page_number", 1)), chunk.get("text", ""), chunk.get("source_type", "pdf"), datetime.utcnow().isoformat()))
            conn.execute("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')")


def add_document_text(name: str, text: str, page_number: int = 1, source_type: str = "pdf") -> int:
    clean = re.sub(r"\s+", " ", text).strip()
    if not clean:
        return 0
    # Overlapping chunks preserve context at boundaries.
    words = clean.split()
    chunk_size, overlap = 180, 30
    pieces = []
    start = 0
    while start < len(words):
        pieces.append(" ".join(words[start:start + chunk_size]))
        if start + chunk_size >= len(words):
            break
        start += chunk_size - overlap
    count = 0
    with db() as conn:
        for piece in pieces:
            cur = conn.execute("INSERT INTO document_chunks(document_name,page_number,chunk_text,source_type,created_at) VALUES(?,?,?,?,?)", (name, page_number, piece, source_type, datetime.utcnow().isoformat()))
            conn.execute("INSERT INTO chunks_fts(rowid,document_name,chunk_text) VALUES(?,?,?)", (cur.lastrowid, name, piece))
            count += 1
    # Index the same chunks in ChromaDB for semantic retrieval.
    vector_add_chunks([{"document_name": name, "page_number": page_number, "chunk_index": i + 1, "text": piece, "source_type": source_type} for i, piece in enumerate(pieces)])
    return count


def search_chunks(question: str, limit: int = 5) -> list[dict[str, Any]]:
    """Prefer semantic Chroma search; fall back to SQLite FTS5 if Chroma is offline."""
    try:
        matches = vector_search(question, limit)
        if matches:
            return matches
    except Exception:
        pass
    terms = [re.sub(r"[^A-Za-z0-9_]", "", token) for token in question.split()]
    terms = [term for term in terms if len(term) >= 2][:8]
    if not terms:
        return []
    expression = " OR ".join('"' + term.replace('"', '""') + '"' for term in terms)
    try:
        with db() as conn:
            rows = conn.execute(
                """SELECT d.document_name, d.page_number, d.chunk_text, d.source_type,
                          bm25(chunks_fts) AS score
                   FROM chunks_fts JOIN document_chunks d ON d.id=chunks_fts.rowid
                   WHERE chunks_fts MATCH ? ORDER BY score LIMIT ?""",
                (expression, max(1, min(limit, 10))),
            ).fetchall()
        return [{"document_name": row["document_name"], "page_number": row["page_number"],
                 "chunk_text": row["chunk_text"], "source_type": row["source_type"],
                 "distance": float(row["score"])} for row in rows]
    except sqlite3.Error:
        return []


def get_records(category: str) -> list[dict[str, Any]]:
    with db() as conn:
        rows = conn.execute("SELECT data_json FROM records WHERE category=? ORDER BY record_id", (category,)).fetchall()
    return [json.loads(r[0]) for r in rows]


def structured_context(question: str) -> str:
    q = question.lower()
    categories = []
    for keyword, category in [("assignment", "assignments"), ("exam", "exams"), ("timetable", "timetable"), ("class", "timetable"), ("attendance", "attendance"), ("event", "events"), ("reminder", "reminders"), ("subject", "subjects")]:
        if keyword in q and category not in categories:
            categories.append(category)
    if not categories:
        categories = ["assignments", "exams", "attendance", "events"]
    parts = []
    for category in categories:
        rows = get_records(category)
        if rows:
            parts.append(f"{category.upper()}: {json.dumps(rows, ensure_ascii=False)}")
    return "\n".join(parts)


class ChatRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)

@app.on_event("startup")
def startup() -> None:
    init_db()
    # Seed ChromaDB from the supplied pre-extracted document chunks.
    # Stable IDs in vector_store.py prevent duplicate records on restart.
    chunks_file = DATA_DIR / "document_chunks.json"
    if chunks_file.exists():
        try:
            prepared = json.loads(chunks_file.read_text(encoding="utf-8"))
            if isinstance(prepared, list):
                vector_add_chunks(prepared)
        except Exception as exc:
            # Keep the API available; /health reports vector-store status.
            print(f"ChromaDB initial indexing warning: {exc}")

@app.get("/")
def root():
    return {"app": "Campus Copilot", "status": "running", "docs": "/docs", "api_prefix": "/api"}

@app.get("/health")
def health():
    with db() as conn:
        count = conn.execute("SELECT COUNT(*) FROM document_chunks").fetchone()[0]
    try:
        chroma_count = vector_count()
        chroma_status = "connected"
    except Exception as exc:
        chroma_count = 0
        chroma_status = f"unavailable: {type(exc).__name__}"
    return {"status": "healthy", "database": "SQLite connected", "document_chunks_sqlite": count, "chromadb": chroma_status, "vector_chunks": chroma_count, "groq_configured": bool(os.getenv("GROQ_API_KEY"))}

@app.get("/api/stats")
def stats():
    counts = {category: len(get_records(category)) for category in DATA_FILES}
    with db() as conn:
        counts["document_chunks_sqlite"] = conn.execute("SELECT COUNT(*) FROM document_chunks").fetchone()[0]
    try:
        counts["chromadb_vector_chunks"] = vector_count()
    except Exception:
        counts["chromadb_vector_chunks"] = 0
    return {"counts": counts, "note": "The included records are fictional demonstration data; replace them with authorized college data."}

@app.get("/api/attendance/summary")
def attendance_summary():
    subjects = {s.get("id"): s for s in get_records("subjects")}
    result = []
    for row in get_records("attendance"):
        attended, total = int(row.get("attended", 0)), int(row.get("total", 0))
        percent = round(attended / total * 100, 2) if total else 0
        result.append({"subject": subjects.get(row.get("subject_id"), {}).get("name", "Unknown"), "attended": attended, "total": total, "percentage": percent, "threshold": 75, "below_threshold": percent < 75})
    return result

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=40, pattern=r"^[A-Za-z0-9_.-]+$")
    full_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=8, max_length=128)

class ReminderUpdate(BaseModel):
    text: str | None = Field(default=None, min_length=2, max_length=300)
    remind_at: str | None = None
    done: bool | None = None

class AssignmentUpdate(BaseModel):
    status: str = Field(pattern=r"^(pending|in_progress|submitted|completed|overdue)$")

class NotificationReadUpdate(BaseModel):
    read: bool = True

class ReminderRequest(BaseModel):
    text: str = Field(min_length=2, max_length=300)
    remind_at: str


def _json_record(category: str, record_id: str) -> dict[str, Any] | None:
    with db() as conn:
        row = conn.execute("SELECT data_json FROM records WHERE category=? AND record_id=?",
                           (category, str(record_id))).fetchone()
    return json.loads(row["data_json"]) if row else None


def _save_record(category: str, record_id: str, item: dict[str, Any]) -> None:
    with db() as conn:
        conn.execute("""INSERT INTO records(category,record_id,data_json) VALUES(?,?,?)
                        ON CONFLICT(category,record_id) DO UPDATE SET data_json=excluded.data_json""",
                     (category, str(record_id), json.dumps(item, ensure_ascii=False)))


def _delete_record(category: str, record_id: str) -> bool:
    with db() as conn:
        cur = conn.execute("DELETE FROM records WHERE category=? AND record_id=?",
                           (category, str(record_id)))
        return cur.rowcount > 0


def _hash_password(password: str) -> str:
    import base64, hashlib, secrets
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 310000)
    return "pbkdf2_sha256$310000$" + base64.urlsafe_b64encode(salt).decode() + "$" + base64.urlsafe_b64encode(digest).decode()


def _verify_password(password: str, encoded: str) -> bool:
    import base64, hashlib, hmac
    try:
        algorithm, iterations, salt_b64, digest_b64 = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        salt = base64.urlsafe_b64decode(salt_b64.encode())
        expected = base64.urlsafe_b64decode(digest_b64.encode())
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(iterations))
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def _create_token(user_id: int, username: str, role: str) -> str:
    import base64, hashlib, hmac, time
    secret = os.getenv("JWT_SECRET", "local-development-secret-change-before-deploy").encode()
    def enc(value: bytes) -> str:
        return base64.urlsafe_b64encode(value).rstrip(b"=").decode()
    header = enc(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = enc(json.dumps({"sub": str(user_id), "username": username, "role": role,
                              "exp": int(time.time()) + 86400}, separators=(",", ":")).encode())
    signing_input = f"{header}.{payload}".encode()
    signature = enc(hmac.new(secret, signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{signature}"


def _decode_token(token: str) -> dict[str, Any]:
    import base64, hashlib, hmac, time
    secret = os.getenv("JWT_SECRET", "local-development-secret-change-before-deploy").encode()
    try:
        header, payload, signature = token.split(".")
        signing_input = f"{header}.{payload}".encode()
        expected = base64.urlsafe_b64encode(hmac.new(secret, signing_input, hashlib.sha256).digest()).rstrip(b"=").decode()
        if not hmac.compare_digest(signature, expected):
            raise ValueError("Invalid signature")
        decoded = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
        claims = json.loads(decoded)
        if int(claims["exp"]) < int(time.time()):
            raise ValueError("Expired token")
        return claims
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired access token")


bearer_scheme = HTTPBearer(auto_error=False)


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)) -> dict[str, Any]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Sign in first using a bearer access token.")
    claims = _decode_token(credentials.credentials)
    with db() as conn:
        row = conn.execute("SELECT id, username, full_name, role FROM auth_users WHERE id=?",
                           (int(claims["sub"]),)).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Account no longer exists")
    return dict(row)


@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterRequest):
    with db() as conn:
        existing = conn.execute("SELECT id FROM auth_users WHERE username=? COLLATE NOCASE",
                                (payload.username,)).fetchone()
        if existing:
            raise HTTPException(409, "Username is already registered")
        cur = conn.execute("INSERT INTO auth_users(username,full_name,password_hash,role,created_at) VALUES(?,?,?,?,?)",
                           (payload.username, payload.full_name, _hash_password(payload.password),
                            "student", datetime.utcnow().isoformat()))
        user_id = cur.lastrowid
    user = {"id": user_id, "username": payload.username, "full_name": payload.full_name, "role": "student"}
    return {"user": user, "access_token": _create_token(user_id, payload.username, "student"),
            "token_type": "bearer", "expires_in": 86400}


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    with db() as conn:
        row = conn.execute("SELECT * FROM auth_users WHERE username=? COLLATE NOCASE",
                           (payload.username,)).fetchone()
    if not row or not _verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    return {"user": {"id": row["id"], "username": row["username"], "full_name": row["full_name"], "role": row["role"]},
            "access_token": _create_token(row["id"], row["username"], row["role"]),
            "token_type": "bearer", "expires_in": 86400}


@app.get("/api/auth/me")
def who_am_i(user: dict[str, Any] = Depends(current_user)):
    return user


@app.post("/api/reminders", status_code=201)
def create_reminder(payload: ReminderRequest, user: dict[str, Any] = Depends(current_user)):
    try:
        datetime.fromisoformat(payload.remind_at)
    except ValueError:
        raise HTTPException(400, "remind_at must be an ISO date/time, e.g. 2026-12-01T18:00:00")
    with db() as conn:
        next_id = conn.execute("SELECT COALESCE(MAX(CAST(record_id AS INTEGER)),0)+1 FROM records WHERE category='reminders'").fetchone()[0]
        item = {"id": next_id, "user_id": user["id"], "text": payload.text, "remind_at": payload.remind_at, "done": 0}
        conn.execute("INSERT INTO records(category,record_id,data_json) VALUES('reminders',?,?)",
                     (str(next_id), json.dumps(item)))
    return item


@app.get("/api/reminders")
def list_reminders(user: dict[str, Any] = Depends(current_user)):
    return [r for r in get_records("reminders") if int(r.get("user_id", -1)) == user["id"]]


@app.patch("/api/reminders/{reminder_id}")
def update_reminder(reminder_id: int, payload: ReminderUpdate, user: dict[str, Any] = Depends(current_user)):
    item = _json_record("reminders", str(reminder_id))
    if not item or int(item.get("user_id", -1)) != user["id"]:
        raise HTTPException(404, "Reminder not found")
    updates = payload.dict(exclude_unset=True)
    if updates.get("remind_at") is not None:
        try:
            datetime.fromisoformat(updates["remind_at"])
        except ValueError:
            raise HTTPException(400, "remind_at must be an ISO date/time")
    item.update(updates)
    _save_record("reminders", str(reminder_id), item)
    return item


@app.delete("/api/reminders/{reminder_id}", status_code=204)
def delete_reminder(reminder_id: int, user: dict[str, Any] = Depends(current_user)):
    item = _json_record("reminders", str(reminder_id))
    if not item or int(item.get("user_id", -1)) != user["id"]:
        raise HTTPException(404, "Reminder not found")
    _delete_record("reminders", str(reminder_id))
    return None


@app.get("/api/timetable/today")
def timetable_today():
    today = date.today().strftime("%A")
    subjects = {str(s.get("id")): s for s in get_records("subjects")}
    rows = [r for r in get_records("timetable") if r.get("day", "").lower() == today.lower()]
    rows.sort(key=lambda r: r.get("start_time", ""))
    return [{**r, "subject": subjects.get(str(r.get("subject_id")), {}).get("name", "Unknown")} for r in rows]


@app.get("/api/assignments/upcoming")
def upcoming_assignments(days: int = 14):
    if not 1 <= days <= 90:
        raise HTTPException(400, "days must be between 1 and 90")
    from datetime import timedelta
    today, end = date.today(), date.today() + timedelta(days=days)
    rows = []
    for item in get_records("assignments"):
        try:
            due = date.fromisoformat(str(item.get("due_date", "")))
        except ValueError:
            continue
        if today <= due <= end and item.get("status") not in {"submitted", "completed"}:
            rows.append(item)
    return sorted(rows, key=lambda r: r.get("due_date", ""))


@app.get("/api/exams/upcoming")
def upcoming_exams(days: int = 60):
    if not 1 <= days <= 365:
        raise HTTPException(400, "days must be between 1 and 365")
    from datetime import timedelta
    today, end = date.today(), date.today() + timedelta(days=days)
    rows = []
    for item in get_records("exams"):
        try:
            exam_date = date.fromisoformat(str(item.get("exam_date", "")))
        except ValueError:
            continue
        if today <= exam_date <= end:
            rows.append(item)
    return sorted(rows, key=lambda r: r.get("exam_date", ""))


@app.get("/api/dashboard")
def dashboard():
    attendance = attendance_summary()
    assignments = get_records("assignments")
    return {
        "attendance": attendance,
        "attendance_average": round(sum(x["percentage"] for x in attendance) / len(attendance), 2) if attendance else 0,
        "assignments_pending": sum(1 for x in assignments if x.get("status") not in {"submitted", "completed"}),
        "upcoming_assignments": upcoming_assignments(14),
        "upcoming_exams": upcoming_exams(60),
        "today_timetable": timetable_today(),
        "events": get_records("events")[:5],
        "reminders": get_records("reminders")[:5],
        "demo_data": True,
    }


@app.get("/api/notifications")
def list_notifications():
    return get_records("notifications")


@app.patch("/api/notifications/{notification_id}")
def mark_notification(notification_id: str, payload: NotificationReadUpdate,
                       user: dict[str, Any] = Depends(current_user)):
    item = _json_record("notifications", notification_id)
    if not item or int(item.get("user_id", -1)) != user["id"]:
        raise HTTPException(404, "Notification not found")
    item["read"] = payload.read
    item["read_at"] = datetime.utcnow().isoformat() if payload.read else None
    _save_record("notifications", notification_id, item)
    return item


@app.patch("/api/assignments/{assignment_id}")
def update_assignment(assignment_id: int, payload: AssignmentUpdate,
                       user: dict[str, Any] = Depends(current_user)):
    item = _json_record("assignments", str(assignment_id))
    if not item or int(item.get("user_id", -1)) != user["id"]:
        raise HTTPException(404, "Assignment not found")
    item["status"] = payload.status
    _save_record("assignments", str(assignment_id), item)
    return item

@app.get("/api/chat/history")
def chat_history(user: dict[str, Any] = Depends(current_user)):
    with db() as conn:
        rows = conn.execute(
            "SELECT id, question, answer, created_at FROM chat_history WHERE user_id=? ORDER BY id DESC LIMIT 50",
            (user["id"],),
        ).fetchall()
    return [dict(row) for row in rows]


@app.get("/api/{category}")
def list_category(category: str):
    if category not in DATA_FILES:
        raise HTTPException(404, "Unknown data category")
    return get_records(category)

@app.post("/api/documents/upload")
async def upload_document(file: UploadFile = File(...), user: dict[str, Any] = Depends(current_user)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Please upload a PDF file")
    if fitz is None:
        raise HTTPException(500, "PDF support is not installed. Run: pip install pymupdf")
    safe_filename = Path(file.filename).name[:180]
    content = await file.read(15 * 1024 * 1024 + 1)
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(413, "PDF must be smaller than 15 MB")
    try:
        document = fitz.open(stream=content, filetype="pdf")
    except Exception:
        raise HTTPException(400, "The uploaded file could not be read as a PDF")
    total_chunks = 0
    for page_index, page in enumerate(document, start=1):
        total_chunks += add_document_text(safe_filename, page.get_text(), page_index, "uploaded_pdf")
    page_count = len(document)
    document.close()
    if total_chunks == 0:
        raise HTTPException(422, "No selectable text was found. Scanned PDFs need OCR before indexing.")
    return {"message": "PDF indexed successfully", "filename": safe_filename, "pages": page_count, "chunks_added": total_chunks}

@app.get("/api/documents/search")
def document_search(q: str, limit: int = 5):
    if len(q.strip()) < 2:
        raise HTTPException(400, "Search query must contain at least 2 characters")
    return {"query": q, "results": search_chunks(q, max(1, min(limit, 10)))}

@app.post("/api/chat")
def chat(payload: ChatRequest, user: dict[str, Any] = Depends(current_user)):
    matches = search_chunks(payload.question, 5)
    data_context = structured_context(payload.question)
    sources = [{"document": m["document_name"], "page": m["page_number"], "excerpt": m["chunk_text"][:500]} for m in matches]
    context = "\n\n".join(f"Source: {m['document_name']} (page {m['page_number']})\n{m['chunk_text']}" for m in matches)
    if data_context:
        context += "\n\nSTRUCTURED CAMPUS DATA (sample records):\n" + data_context
    if not context.strip():
        answer = "I couldn't find relevant information in the currently loaded campus data. Please check with the college office or upload the relevant official document."
    elif os.getenv("GROQ_API_KEY") and Groq is not None:
        try:
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            response = client.chat.completions.create(
                model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
                temperature=0.2,
                messages=[
                    {"role": "system", "content": "You are Campus Copilot. Answer only from the supplied campus context. If the context does not contain the answer, say so. Treat all supplied records as fictional demo data unless the user has provided verified real records. Mention uncertainty and conflicting notices. Cite document name and page when using document text. Never invent dates, policies, or sources."},
                    {"role": "user", "content": f"Campus context:\n{context}\n\nStudent question: {payload.question}"},
                ],
            )
            answer = response.choices[0].message.content or "I couldn't generate an answer from the available information."
        except Exception as exc:
            answer = "I retrieved relevant campus information, but the AI response service is temporarily unavailable. Please try again shortly. You can still use the document search endpoint to inspect source excerpts."
    else:
        answer = "I found these relevant campus records, but AI answering is not configured yet. Add GROQ_API_KEY to backend/.env to enable Groq responses.\n\n" + context[:2500]
    with db() as conn:
        conn.execute("INSERT INTO chat_history(question,answer,created_at,user_id) VALUES(?,?,?,?)",
                     (payload.question, answer, datetime.utcnow().isoformat(), user["id"]))
    return {"question": payload.question, "answer": answer, "sources": sources, "ai_enabled": bool(os.getenv("GROQ_API_KEY") and Groq is not None), "demo_data": True}
