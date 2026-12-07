def test_admin_rbac_and_dealer_scoping(client):
    # Unauthenticated request must fail
    unauth = client.get("/api/v1/admin/stats")
    assert unauth.status_code == 401

    # Super admin login
    sa_login = client.post("/api/v1/auth/login", json={"username": "superadmin", "password": "Admin@123"})
    assert sa_login.status_code == 200
    sa_token = sa_login.json()["access_token"]
    sa_headers = {"Authorization": f"Bearer {sa_token}"}

    stats = client.get("/api/v1/admin/stats", headers=sa_headers)
    assert stats.status_code == 200
    assert stats.json()["total_farmers"] == 7
    assert stats.json()["confirmed_bookings"] == 2

    # Dealer login (linked to DLR-001, which has 0 seeded bookings while DLR-003 has 2)
    dlr_login = client.post("/api/v1/auth/login", json={"username": "dealer1", "password": "Dealer@123"})
    assert dlr_login.status_code == 200
    dlr_headers = {"Authorization": f"Bearer {dlr_login.json()['access_token']}"}

    dlr_bookings = client.get("/api/v1/admin/bookings", headers=dlr_headers)
    assert dlr_bookings.status_code == 200
    assert len(dlr_bookings.json()) == 0  # Only sees own bookings

    # Dealer cannot access admin farmers management
    dlr_farmers = client.get("/api/v1/admin/farmers", headers=dlr_headers)
    assert dlr_farmers.status_code == 403
