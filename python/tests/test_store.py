"""Cache: không hỏi lại CSDL khi còn hạn, dùng Redis chung, và chịu được lúc Supabase hoặc Redis lỗi."""

from concurrent.futures import ThreadPoolExecutor

import pytest

from opencosmetic import catalog as mod
from opencosmetic.catalog import CatalogStore
from opencosmetic.source import PostgresSource


class FakeSource:
    def __init__(self, tables):
        self.tables, self.reads, self.down = tables, 0, False

    def fetch_tables(self):
        self.reads += 1
        if self.down:
            raise ConnectionError("mất mạng")
        return self.tables


class FakeRedis:
    def __init__(self):
        self.data, self.down = {}, False

    def _check(self):
        if self.down:
            raise ConnectionError("redis lỗi")

    def get(self, key):
        self._check()
        return self.data.get(key)

    def set(self, key, value, ex):
        self._check()
        assert ex == 600
        self.data[key] = value

    def delete(self, key):
        self.data.pop(key, None)


@pytest.fixture
def clock(monkeypatch):
    now = [6000.0]
    monkeypatch.setattr(mod.time, "monotonic", lambda: now[0])
    return now


def test_con_han_thi_khong_doc_lai(tables, clock):
    src = FakeSource(tables)
    store = CatalogStore(src)
    with ThreadPoolExecutor(8) as pool:
        got = list(pool.map(lambda _: store.get(), range(40)))
    assert src.reads == 1 and all(c is got[0] for c in got)
    clock[0] += 601
    assert store.get() is not got[0] and src.reads == 2
    store.clear()
    store.get()
    assert src.reads == 3


def test_csdl_loi_thi_dung_ban_cu(tables, clock):
    src = FakeSource(tables)
    store = CatalogStore(src)
    old = store.get()
    src.down = True
    clock[0] += 601
    assert store.get() is old and store.get() is old
    assert src.reads == 2  # chưa tới 30 giây thì chưa thử lại
    src.down = False
    clock[0] += 31
    assert store.get() is not old


def test_lan_dau_loi_thi_bao_loi(clock):
    src = FakeSource({})
    src.down = True
    with pytest.raises(ConnectionError):
        CatalogStore(src).get()


def test_redis_dung_chung(tables, clock):
    redis, a, b = FakeRedis(), FakeSource(tables), FakeSource(tables)
    one, two = CatalogStore(a, redis=redis).get(), CatalogStore(b, redis=redis).get()
    assert (a.reads, b.reads) == (1, 0) and one == two
    redis.down = True
    c = FakeSource(tables)
    assert CatalogStore(c, redis=redis).get() == one and c.reads == 1


def test_shared_connection(dsn):
    """Trong session() chỉ mở một kết nối, đọc xen ghi vẫn được, và bị cắt giữa chừng thì tự nối lại."""

    def pid(cur):
        cur.execute("select pg_backend_pid()")
        return cur.fetchone()[0]

    def write(cur):
        cur.execute("create temp table _t (n int); drop table _t")
        return pid(cur)

    source = PostgresSource(dsn)
    with source.session():
        first = source._run(pid)
        assert source._run(write, readonly=False) == first
        assert source._run(pid) == first
        source._shared.close()
        assert source._run(pid) != first
    assert source._shared is None
