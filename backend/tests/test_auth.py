def test_register_user(client):
    """
    Test user registration succeeds with valid data.
    """
    response = client.post(
        "/auth/register",
        json={
            "full_name": "John Creator",
            "email": "john@example.com",
            "password": "supersecurepassword123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["message"] == "User registered successfully"
    assert data["email"] == "john@example.com"
    assert "user_id" in data


def test_register_user_duplicate(client):
    """
    Test registering the same email twice fails with conflict.
    """
    payload = {
        "full_name": "John Creator",
        "email": "john@example.com",
        "password": "supersecurepassword123"
    }
    response1 = client.post("/auth/register", json=payload)
    assert response1.status_code == 200

    response2 = client.post("/auth/register", json=payload)
    assert response2.status_code == 409
    assert "Email already registered" in response2.json()["detail"]


def test_login_user_success(client):
    """
    Test logging in with valid credentials yields access token.
    """
    # Register account first
    client.post(
        "/auth/register",
        json={
            "full_name": "John Creator",
            "email": "john@example.com",
            "password": "supersecurepassword123"
        }
    )

    # Perform login
    response = client.post(
        "/auth/login",
        json={
            "email": "john@example.com",
            "password": "supersecurepassword123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_user_invalid(client):
    """
    Test login fails with invalid credentials.
    """
    response = client.post(
        "/auth/login",
        json={
            "email": "nonexistent@example.com",
            "password": "wrongpassword"
        }
    )
    assert response.status_code == 401
    assert "Invalid email or password" in response.json()["detail"]
