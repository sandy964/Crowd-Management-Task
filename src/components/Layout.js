import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { LiveProvider, useLive } from '../hooks/LiveProvider';
import AlertsPanel from './AlertsPanel';
import SitePrompt from './SitePrompt';
import { getSiteId } from '../api/client';

function Shell() {
  const { logout } = useAuth();
  const { connected, unread, markRead } = useLive();
  const [open, setOpen] = useState(false);
  const [siteId, setSite] = useState(getSiteId());
  const { pathname } = useLocation();
  const title = pathname.startsWith('/entries') ? 'Crowd entries' : 'Overview';

  const toggle = () => { setOpen((o) => !o); markRead(); };

  return (
    <div className="shell">
      <nav className="side" aria-label="Main">
        <div className="brand"><span className="brand__mark" aria-hidden />Crowd Management</div>
        <NavLink to="/" end className="nav"><LayoutDashboard size={18} />Overview</NavLink>
        <NavLink to="/entries" className="nav"><Users size={18} />Crowd entries</NavLink>
        <button className="nav nav--bottom" onClick={logout}><LogOut size={18} />Sign out</button>
      </nav>

      <div className="main">
        <header className="top">
          <h1>{title}</h1>
          <div className="top__right">
            <span className={`status ${connected ? 'status--on' : ''}`} role="status">
              <span className="status__dot" aria-hidden />{connected ? 'Live' : 'Reconnecting'}
            </span>
            <button className="icon-btn bell" onClick={toggle} aria-label={`Alerts, ${unread} unread`}>
              <Bell size={20} />
              {unread > 0 && <span className="bell__badge">{unread > 9 ? '9+' : unread}</span>}
            </button>
          </div>
        </header>
        <main className="content">{siteId ? <Outlet /> : <SitePrompt onSave={setSite} />}</main>
      </div>
      <AlertsPanel open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

export default function Layout() {
  return <LiveProvider><Shell /></LiveProvider>;
}
