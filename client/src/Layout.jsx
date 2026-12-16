import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from './auth';

const NAV = [['/', 'Dashboard'], ['/upload', 'Upload'], ['/versions', 'Versions'], ['/history', 'History'], ['/insights', 'Insights']];

export function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

export const ThemeButton = () => {
  const [theme, toggle] = useTheme();
  return <button className="btn ghost sm" onClick={toggle} aria-label="Toggle light and dark mode">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>;
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">Resume<span>Checker</span></div>
        <nav>{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
        <div className="sidefoot">
          <ThemeButton />
          <div className="who"><b>{user.name}</b><span className="muted">{user.email}</span></div>
          <button className="btn ghost sm" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
