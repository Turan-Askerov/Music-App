import io
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database_connected"] is True
    assert data["active_database"] in ["sqlite", "postgres"]

def test_upload_and_list_track():
    # Sahte bir MP3 ses dosyası byte dizisi
    fake_audio_content = b"ID3\x03\x00\x00\x00\x00\x00#TIT2\x00\x00\x00\x0c\x00\x00\x00Test Sarkisi" + b"\x00" * 1024
    audio_file = io.BytesIO(fake_audio_content)

    response = client.post(
        "/api/v1/tracks/upload",
        files={"file": ("test_song.mp3", audio_file, "audio/mpeg")},
        data={
            "title": "Kişisel Test Şarkısı",
            "artist": "Test Sanatçı",
            "album": "Test Albümü",
            "year": 2026,
            "mood": "Relax"
        }
    )
    assert response.status_code == 201
    track = response.json()
    assert track["title"] == "Kişisel Test Şarkısı"
    assert track["artist"] == "Test Sanatçı"
    assert track["mood"] == "Relax"
    track_id = track["id"]

    # Listede görünüyor mu kontrol et
    list_res = client.get("/api/v1/tracks")
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["total"] >= 1
    found = any(item["id"] == track_id for item in list_data["items"])
    assert found is True

    # Mood filtresini test et
    mood_res = client.get("/api/v1/tracks?mood=Relax")
    assert mood_res.status_code == 200
    assert any(item["id"] == track_id for item in mood_res.json()["items"])

    # Beğenme (Like) toggle test et
    like_res = client.post(f"/api/v1/tracks/{track_id}/like")
    assert like_res.status_code == 200
    assert like_res.json()["is_liked"] is True

    # Varsayılan kapak görseli kontrolü (kapak yüklenmemiş olsa bile PNG döner)
    cover_res = client.get(f"/api/v1/media/{track_id}/cover")
    assert cover_res.status_code == 200
    assert cover_res.headers["content-type"].startswith("image/")

    # Medya stream test et (HTTP 200 veya 206)
    stream_res = client.get(f"/api/v1/media/{track_id}/stream")
    assert stream_res.status_code in [200, 206]

    # Parçayı sil
    del_res = client.delete(f"/api/v1/tracks/{track_id}")
    assert del_res.status_code == 204

def test_playlist_workflow():
    # Çalma listesi oluştur
    create_res = client.post("/api/v1/playlists", json={"name": "Gece Müzikleri", "description": "Sakin parçalar"})
    assert create_res.status_code == 201
    playlist_id = create_res.json()["id"]

    # Çalma listesini getir
    get_res = client.get(f"/api/v1/playlists/{playlist_id}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Gece Müzikleri"

    # Sil
    del_res = client.delete(f"/api/v1/playlists/{playlist_id}")
    assert del_res.status_code == 204


def test_home_endpoint():
    fake_audio_content = b"ID3\x03\x00\x00\x00\x00\x00#TIT2\x00\x00\x00\x0c\x00\x00\x00Home Test" + b"\x00" * 512
    upload_res = client.post(
        "/api/v1/tracks/upload",
        files={"file": ("home_test.mp3", io.BytesIO(fake_audio_content), "audio/mpeg")},
        data={"title": "Home Feed Şarkısı", "artist": "Home Sanatçı", "mood": "Energise"},
    )
    assert upload_res.status_code == 201
    track_id = upload_res.json()["id"]

    try:
        home_res = client.get("/api/v1/home")
        assert home_res.status_code == 200
        payload = home_res.json()
        assert payload["total_tracks"] >= 1
        assert isinstance(payload["speed_dial"], list)
        assert isinstance(payload["forgotten_favourites"], list)
        assert isinstance(payload["quick_picks"], list)
        assert isinstance(payload["playlists"], list)
        assert any(t["id"] == track_id for t in payload["quick_picks"])

        mood_res = client.get("/api/v1/home?mood=Energise")
        assert mood_res.status_code == 200
        mood_payload = mood_res.json()
        assert mood_payload["mood"] == "Energise"
        assert any(t["id"] == track_id for t in mood_payload["quick_picks"])
    finally:
        client.delete(f"/api/v1/tracks/{track_id}")
