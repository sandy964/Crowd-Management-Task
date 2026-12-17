import { X } from 'lucide-react';
import { useLive } from '../hooks/LiveProvider';
import { formatTime } from '../api/normalize';

export default function AlertsPanel({ open, onClose }) {
  const { alerts, clear } = useLive();
  if (!open) return null;
  return (
    <aside className="alerts" role="dialog" aria-label="Live alerts">
      <header className="alerts__head">
        <h2>Live alerts</h2>
        <div className="alerts__actions">
          {alerts.length > 0 && <button className="link" onClick={clear}>Clear all</button>}
          <button className="icon-btn" onClick={onClose} aria-label="Close alerts"><X size={18} /></button>
        </div>
      </header>
      {alerts.length === 0 ? (
        <p className="empty">No alerts yet. Entries and exits will appear here as they happen.</p>
      ) : (
        <ul className="alerts__list">
          {alerts.map((a) => (
            <li key={a.id} className={`alert alert--${a.severity}`}>
              <span className="alert__dot" aria-hidden />
              <div>
                <p className="alert__title">
                  {a.action === 'entry' ? 'Entry' : a.action === 'exit' ? 'Exit' : 'Activity'} in {a.zone}
                </p>
                <p className="alert__meta">
                  {[a.site, `${a.severity} severity`, formatTime(a.at, { hour: '2-digit', minute: '2-digit', second: '2-digit' })]
                    .filter(Boolean).join(', ')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
