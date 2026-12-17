import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

export function Delta({ current, previous, label = 'vs yesterday' }) {
  if (current == null || previous == null || previous === 0) {
    return <p className="delta delta--na">No comparison yet</p>;
  }
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) return <p className="delta"><Minus size={14} aria-hidden />About the same as yesterday</p>;
  const Icon = Math.abs(pct) < 0.5 ? Minus : pct > 0 ? ArrowUp : ArrowDown;
  return (
    <p className="delta">
      <Icon size={14} aria-hidden />
      <strong>{Math.abs(pct).toFixed(0)}%</strong> {pct >= 0 ? 'higher' : 'lower'} {label}
    </p>
  );
}

export default function StatCard({ label, value, loading, error, children }) {
  return (
    <section className="card stat">
      <h2 className="card__label">{label}</h2>
      {loading ? <div className="skeleton skeleton--num" />
        : error ? <p className="err-inline">Couldn't load. {error.message}</p>
        : <p className="stat__value">{value}</p>}
      {!loading && !error && children}
    </section>
  );
}
