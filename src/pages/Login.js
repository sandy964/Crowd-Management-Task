import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { isAuthed, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthed) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      nav(loc.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.status === 401 || err.status === 400
        ? 'Email or password is incorrect. Check them and try again.'
        : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login__brand">
        <div className="brand brand--lg"><span className="brand__mark" aria-hidden />Crowd Management</div>
        <h1>Welcome to the Crowd Management System</h1>
        <p>See who is in your venue right now, how long they stay, and when it gets busy.</p>
      </div>

      <form className="login__card" onSubmit={submit} noValidate>
        <h2>Sign in</h2>

        <label htmlFor="email">Email or login ID</label>
        <input id="email" type="email" autoComplete="username" required value={email}
          onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />

        <label htmlFor="password">Password</label>
        <div className="pw">
          <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
          <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button className="btn btn--primary" type="submit" disabled={busy || !email || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
