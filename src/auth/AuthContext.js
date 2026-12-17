import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getToken, setToken, setSiteId, setUnauthorizedHandler } from '../api/client';
import { login as apiLogin } from '../api/analytics';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(getToken());

  const logout = useCallback(() => { setToken(null); setSiteId(null); setTokenState(null); }, []);

  const login = useCallback(async (email, password) => {
    const { token: t, siteId } = await apiLogin(email, password);
    setToken(t);
    setSiteId(siteId);
    setTokenState(t);
  }, []);

  // Any 401 from the API sends the person back to the login screen.
  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);

  const value = useMemo(() => ({ token, isAuthed: !!token, login, logout }), [token, login, logout]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function RequireAuth({ children }) {
  const { isAuthed } = useAuth();
  const loc = useLocation();
  if (!isAuthed) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}
