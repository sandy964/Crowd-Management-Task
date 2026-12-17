import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useLoad from '../hooks/useLoad';
import { getEntries } from '../api/analytics';
import { formatDateTime, formatDwell } from '../api/normalize';

const PAGE_SIZE = 10;

function todayRange() {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  return [start, now];
}

export default function Entries() {
  const [page, setPage] = useState(1);
  const state = useLoad(() => getEntries(...todayRange(), page, PAGE_SIZE), [page]);
  const { data, loading, error } = state;

  const pages = data?.totalPages ?? (data?.total != null ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : null);
  const hasNext = pages != null ? page < pages : (data?.rows.length ?? 0) === PAGE_SIZE;
  const from = (page - 1) * PAGE_SIZE + 1;

  return (
    <section className="card table-card">
      <div className="toolbar">
        <p className="muted">Everyone who entered today, with how long they stayed.</p>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Visitor</th><th>Gender</th><th>Entry</th><th>Exit</th><th className="num">Dwell time</th></tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 6 }).map((_, i) => (
              <tr key={i}><td colSpan={5}><div className="skeleton skeleton--row" /></td></tr>
            ))}
            {!loading && error && (
              <tr><td colSpan={5} className="err-inline">Couldn't load entries. {error.message}</td></tr>
            )}
            {!loading && !error && data.rows.length === 0 && (
              <tr><td colSpan={5} className="empty">No entries recorded for today yet.</td></tr>
            )}
            {!loading && !error && data.rows.map((r) => (
              <tr key={r.id}>
                <td className="strong">{r.name}</td>
                <td>{r.gender}</td>
                <td>{formatDateTime(r.entry)}</td>
                <td>{r.exit ? formatDateTime(r.exit) : <span className="pill">Still inside</span>}</td>
                <td className="num">{r.exit || r.dwell != null ? formatDwell(r.dwell) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="pager">
        <span className="muted">
          {data?.rows.length
            ? `Showing ${from}–${from + data.rows.length - 1}${data.total != null ? ` of ${data.total}` : ''}`
            : ' '}
        </span>
        <div className="pager__btns">
          <button className="btn btn--ghost" disabled={page === 1 || loading} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft size={16} />Previous
          </button>
          <span className="pager__page" aria-live="polite">Page {page}{pages ? ` of ${pages}` : ''}</span>
          <button className="btn btn--ghost" disabled={!hasNext || loading} onClick={() => setPage((p) => p + 1)}>
            Next<ChevronRight size={16} />
          </button>
        </div>
      </footer>
    </section>
  );
}
