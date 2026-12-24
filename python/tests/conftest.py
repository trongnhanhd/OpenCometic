"""Kiểm thử chạy trên CSDL do scripts/test-db.sh dựng (migration và seed), đặt DATABASE_URL trỏ tới đó.
Không chạy trên dự án thật: có kiểm thử ghi link mua và lượt bấm."""

import os

import pytest

from opencosmetic import CatalogStore, PostgresSource

DSN = os.environ.get("DATABASE_URL")


@pytest.fixture(scope="session")
def dsn() -> str:
    if not DSN:
        pytest.skip("Chưa đặt DATABASE_URL")
    if "localhost" not in DSN and "127.0.0.1" not in DSN:
        pytest.exit("Chỉ chạy kiểm thử trên CSDL ở máy này", returncode=2)
    return DSN


@pytest.fixture(scope="session")
def source(dsn) -> PostgresSource:
    return PostgresSource(dsn)


@pytest.fixture(scope="session")
def tables(source):
    return source.fetch_tables()


@pytest.fixture(scope="session")
def catalog(source):
    return CatalogStore(source).get()
