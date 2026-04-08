from app.auth.security import create_access_token, get_password_hash, verify_password


def test_password_hashing_and_verify():
    hashed = get_password_hash("secret123")
    assert hashed != "secret123"
    assert verify_password("secret123", hashed)


def test_create_access_token():
    token = create_access_token(subject="user-1", role="principal")
    assert isinstance(token, str)
    assert token.count(".") == 2
