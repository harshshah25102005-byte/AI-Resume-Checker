import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { ThemeButton } from '../Layout';

export default function Auth({ mode }) {
  const { login, register } = useAuth();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const reg = mode === 'register';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await (reg ? register(f) : login({ email: f.email, password: f.password })); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <div className="authwrap">
      <div className="auththeme"><ThemeButton /></div>
      <form className="authcard" onSubmit={submit}>
        <div className="brand">Resume<span>Checker</span></div>
        <h1>{reg ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{reg ? 'Upload a resume and see how an ATS reads it.' : 'Sign in to see your resume versions and scores.'}</p>
        {reg && <label>Name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>}
        <label>Email<input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input required type="password" minLength={reg ? 8 : 1} value={f.password} onChange={set('password')} autoComplete={reg ? 'new-password' : 'current-password'} /></label>
        {reg && <small className="muted">At least 8 characters.</small>}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'One moment…' : reg ? 'Create account' : 'Sign in'}</button>
        <p className="muted center">{reg ? 'Already have an account?' : 'New here?'} <Link to={reg ? '/login' : '/register'}>{reg ? 'Sign in' : 'Create an account'}</Link></p>
      </form>
    </div>
  );
}
