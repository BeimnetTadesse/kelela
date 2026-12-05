"""Settings used when the API is hosted."""
from app.core.config import Settings


def test_hosting_database_addresses_use_the_installed_driver():
    s = Settings(database_url="postgresql://u:p@host/db", platform_database_url="postgres://k:p@host/db")
    assert s.database_url == "postgresql+psycopg://u:p@host/db"
    assert s.platform_database_url == "postgresql+psycopg://k:p@host/db"


def test_addresses_that_already_name_a_driver_are_left_alone():
    assert Settings(database_url="postgresql+psycopg://localhost/kelal").database_url == "postgresql+psycopg://localhost/kelal"
