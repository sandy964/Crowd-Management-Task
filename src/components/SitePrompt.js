import { useState } from 'react';
import { setSiteId } from '../api/client';
import { useLive } from '../hooks/LiveProvider';

// Shown only when the login didn't give us a site ID.
export default function SitePrompt({ onSave }) {
  const [value, setValue] = useState('');
  const { alerts } = useLive();

  // Live alerts name the site they came from; offer it as a one-click guess.
  const seen = alerts.map((a) => a.siteId ?? a.site).find((v) => v !== undefined && v !== null && v !== '');

  const apply = (id) => {
    const v = String(id).trim();
    if (!v) return;
    setSiteId(v);
    onSave(v);
  };

  return (
    <form className="card site-prompt" onSubmit={(e) => { e.preventDefault(); apply(value); }}>
      <h2>Enter your site ID</h2>
      <p className="muted">
        The login didn't return a site ID, and the dashboard needs one to load data.
        Paste it from the Figma cURL comments, the Swagger docs, or your backend team.
      </p>
      {seen && (
        <div className="site-prompt__seen">
          <p>A live alert mentioned this site: <strong>{String(seen)}</strong></p>
          <button type="button" className="btn" onClick={() => apply(seen)}>Try this one</button>
        </div>
      )}
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Site ID" aria-label="Site ID" />
      <button className="btn btn--primary" type="submit" disabled={!value.trim()}>Load dashboard</button>
    </form>
  );
}
