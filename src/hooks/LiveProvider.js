import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { getToken } from '../api/client';
import { pickNumber, first, toDate } from '../api/normalize';

const Ctx = createContext(null);
export const useLive = () => useContext(Ctx);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined; // undefined = same origin (dev proxy)
const MAX_ALERTS = 50;

/**
 * One Socket.IO connection for the whole signed-in app.
 *   'alert'          -> entry/exit alerts (action, zone, site, severity)
 *   'live_occupancy' -> live occupancy for a zone/floor
 * If the backend names the occupancy event differently, add it to OCCUPANCY_EVENTS.
 */
const OCCUPANCY_EVENTS = ['live_occupancy', 'liveOccupancy', 'live-occupancy'];

export function LiveProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [unread, setUnread] = useState(0);
  const [live, setLive] = useState(null); // { value, at, zone }
  const idRef = useRef(0);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      auth: { token: getToken() },
      extraHeaders: { Authorization: `Bearer ${getToken()}` },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('alert', (p) => {
      if (import.meta.env.DEV) console.info('Alert payload:', p);
      const item = {
        siteId: first(p, ['siteId', 'site_id']),
        id: ++idRef.current,
        action: String(first(p, ['action', 'type', 'event']) ?? 'activity').toLowerCase(),
        zone: first(p, ['zone', 'zoneName', 'zoneId']) ?? 'Unknown zone',
        site: first(p, ['site', 'siteName', 'siteId']) ?? '',
        severity: String(first(p, ['severity', 'level']) ?? 'info').toLowerCase(),
        at: toDate(first(p, ['time', 'timestamp', 'ts'])) || new Date(),
      };
      setAlerts((a) => [item, ...a].slice(0, MAX_ALERTS));
      setUnread((n) => n + 1);
    });

    OCCUPANCY_EVENTS.forEach((evt) =>
      socket.on(evt, (p) => {
        const value = pickNumber(p, ['occupancy', 'count', 'currentOccupancy', 'value', 'total']);
        if (value == null) return;
        setLive({ value, at: Date.now(), zone: first(p, ['zone', 'zoneName', 'floor']) });
      })
    );

    return () => socket.disconnect();
  }, []);

  const markRead = useCallback(() => setUnread(0), []);
  const clear = useCallback(() => { setAlerts([]); setUnread(0); }, []);

  const value = useMemo(
    () => ({ connected, alerts, unread, live, markRead, clear }),
    [connected, alerts, unread, live, markRead, clear]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
