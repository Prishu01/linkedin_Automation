from datetime import datetime, timedelta


def get_auth_headers(client, email="john@example.com", name="John Creator"):
    """
    Helper to register, login, and obtain authorization headers.
    """
    client.post(
        "/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "supersecurepassword123"
        }
    )
    login_res = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "supersecurepassword123"
        }
    )
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_schedule_post_success(client):
    """
    Test creating a scheduled post.
    """
    headers = get_auth_headers(client)
    scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat()

    response = client.post(
        "/posts/schedule",
        headers=headers,
        json={
            "title": "FastAPI Testing",
            "content": "This is a post generated for testing APIs.",
            "scheduled_time": scheduled_time
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "FastAPI Testing"
    assert data["status"] == "SCHEDULED"
    assert "id" in data


def test_get_posts_list(client):
    """
    Test fetching a user's scheduled posts.
    """
    headers = get_auth_headers(client)
    scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat()

    # Create post
    client.post(
        "/posts/schedule",
        headers=headers,
        json={
            "title": "Post 1",
            "content": "Content of post 1",
            "scheduled_time": scheduled_time
        }
    )

    # Get posts list
    response = client.get("/posts/", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Post 1"


def test_update_post(client):
    """
    Test editing post content.
    """
    headers = get_auth_headers(client)
    scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat()

    # Create
    post_res = client.post(
        "/posts/schedule",
        headers=headers,
        json={
            "title": "Original Title",
            "content": "Original Content",
            "scheduled_time": scheduled_time
        }
    )
    post_id = post_res.json()["id"]

    # Update
    update_res = client.put(
        f"/posts/{post_id}",
        headers=headers,
        json={
            "title": "Updated Title",
            "content": "Updated Content"
        }
      )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Updated Title"
    assert update_res.json()["content"] == "Updated Content"


def test_delete_post(client):
    """
    Test deleting a post.
    """
    headers = get_auth_headers(client)
    scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat()

    # Create
    post_res = client.post(
        "/posts/schedule",
        headers=headers,
        json={
            "title": "Delete Me",
            "content": "Some content",
            "scheduled_time": scheduled_time
        }
    )
    post_id = post_res.json()["id"]

    # Delete
    del_res = client.delete(f"/posts/{post_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["message"] == "Post deleted successfully"

    # Confirm it's gone
    get_res = client.get("/posts/", headers=headers)
    assert len(get_res.json()) == 0


def test_publish_post_manual(client):
    """
    Test manually triggering immediate publication.
    """
    headers = get_auth_headers(client)
    scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat()

    # Create
    post_res = client.post(
        "/posts/schedule",
        headers=headers,
        json={
            "title": "Manual Publish Post",
            "content": "Testing manual publishing logic.",
            "scheduled_time": scheduled_time
        }
    )
    post_id = post_res.json()["id"]

    # Publish
    pub_res = client.post(f"/posts/publish/{post_id}", headers=headers)
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "POSTED"
    
    # Confirm DB status has updated
    get_res = client.get(f"/posts/{post_id}", headers=headers)
    assert get_res.json()["status"] == "POSTED"
