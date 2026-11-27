from fastapi.testclient import TestClient

from backend import main


def test_auth_and_reminder_crud(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "test.db")
    monkeypatch.setattr(main, "DATA_DIR", tmp_path / "data")
    main.DATA_DIR.mkdir()
    monkeypatch.setattr(main, "vector_add_chunks", lambda chunks: len(chunks))
    monkeypatch.setattr(main, "vector_search", lambda query, limit=5: [])
    monkeypatch.setattr(main, "vector_count", lambda: 0)

    with TestClient(main.app) as client:
        response = client.post(
            "/api/auth/register",
            json={"username": "test_student", "full_name": "Test Student", "password": "StrongPass123"},
        )
        assert response.status_code == 201
        token = response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        assert client.get("/api/auth/me", headers=headers).status_code == 200
        assert client.post(
            "/api/reminders",
            json={"text": "Test reminder", "remind_at": "2026-12-01T18:00:00"},
        ).status_code == 401

        created = client.post(
            "/api/reminders",
            json={"text": "Test reminder", "remind_at": "2026-12-01T18:00:00"},
            headers=headers,
        )
        assert created.status_code == 201
        reminder_id = created.json()["id"]

        assert client.get("/api/reminders", headers=headers).status_code == 200
        assert client.patch(
            f"/api/reminders/{reminder_id}", json={"done": True}, headers=headers
        ).status_code == 200
        assert client.delete(f"/api/reminders/{reminder_id}", headers=headers).status_code == 204


def test_dashboard_and_academic_routes(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "test.db")
    monkeypatch.setattr(main, "DATA_DIR", tmp_path / "data")
    main.DATA_DIR.mkdir()
    monkeypatch.setattr(main, "vector_add_chunks", lambda chunks: len(chunks))
    monkeypatch.setattr(main, "vector_search", lambda query, limit=5: [])
    monkeypatch.setattr(main, "vector_count", lambda: 0)

    with TestClient(main.app) as client:
        assert client.get("/api/dashboard").status_code == 200
        assert client.get("/api/timetable/today").status_code == 200
        assert client.get("/api/assignments/upcoming").status_code == 200
        assert client.get("/api/exams/upcoming").status_code == 200
