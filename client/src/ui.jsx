export const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const fmtTime = (d) => new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const tone = (s) => (s >= 75 ? 'var(--good)' : s >= 50 ? 'var(--warn)' : 'var(--bad)');

export function ScoreRing({ score = 0, size = 124, stroke = 11 }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`Score ${score} out of 100`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone(score)} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <b style={{ fontSize: size * 0.32 }}>{score}</b>
    </div>
  );
}

export function Sparkline({ data = [], w = 88, h = 28 }) {
  if (data.length < 2) return <svg width={w} height={h} aria-hidden />;
  const min = Math.min(...data), span = Math.max(...data) - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(' ');
  return <svg width={w} height={h} aria-hidden><polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export const Bar = ({ label, value, max = 100 }) => (
  <div className="barrow">
    <span>{label}</span>
    <div className="track"><i style={{ width: `${(value / max) * 100}%`, background: max === 100 ? tone(value) : 'var(--accent)' }} /></div>
    <b>{value}</b>
  </div>
);

export const Sev = ({ level }) => <span className={`sev ${level}`}>{level}</span>;
export const Spinner = ({ label = 'Loading' }) => <div className="spin" role="status"><i />{label}</div>;
export const Empty = ({ title, children }) => <div className="empty"><h3>{title}</h3><p>{children}</p></div>;
export const PageHead = ({ title, sub, children }) => (
  <header className="pagehead"><div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div><div className="actions">{children}</div></header>
);

export function describe(e) {
  const t = `“${e.title || 'resume'}”`;
  switch (e.type) {
    case 'resume_created': return `Uploaded ${t} and scored it ${e.meta?.score ?? '–'}`;
    case 'version_uploaded': return `Uploaded a new version of ${t}: V${e.number}, score ${e.meta?.score ?? '–'}`;
    case 'rewrite_applied': return `Applied ${e.meta?.count} rewrite${e.meta?.count === 1 ? '' : 's'} to ${t}: V${e.number}, score ${e.meta?.score ?? '–'}`;
    case 'resume_deleted': return `Deleted ${t}`;
    default: return e.type;
  }
}
