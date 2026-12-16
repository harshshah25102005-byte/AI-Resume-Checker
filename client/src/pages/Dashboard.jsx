import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../api';
import { Empty, PageHead, ScoreRing, Sparkline, Spinner, describe, fmtDate, fmtTime } from '../ui';

export default function Dashboard() {
  const { data, loading, error } = useFetch('/dashboard');
  if (loading) return <Spinner />;
  if (error) return <p className="err">{error}</p>;
  const { totals, kpis, evolution, latestResume, versionStack, resumes, activity } = data;

  if (!totals.versions) return (
    <>
      <PageHead title="Dashboard" />
      <Empty title="No resumes yet">Upload a PDF to get your first ATS score, issues, and rewrites. <Link to="/upload">Upload a resume</Link></Empty>
    </>
  );
  return (
    <>
      <PageHead title="Dashboard" sub={`${totals.resumes} resume${totals.resumes === 1 ? '' : 's'}, ${totals.versions} versions, ${totals.rewrites} created from rewrites`}>
        <Link className="btn primary" to="/upload">Upload a resume</Link>
      </PageHead>

      <section className="kpis">
        {kpis.map((k) => (
          <div className="card kpi" key={k.key}>
            <span className="muted">{k.label}</span>
            <div className="kpirow"><b>{k.value}</b><Sparkline data={k.spark} /></div>
            {k.delta != null && <small className={k.delta >= 0 ? 'up' : 'down'}>{k.delta >= 0 ? '+' : ''}{k.delta} since the previous version</small>}
          </div>
        ))}
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Score over time</h2>
          <div className="chart">
            <ResponsiveContainer>
              <AreaChart data={evolution} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity=".25" /><stop offset="100%" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }} />
                <Area type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Latest resume</h2>
          <div className="latest">
            <ScoreRing score={latestResume.latestScore ?? 0} size={96} stroke={9} />
            <div>
              <Link to={`/resumes/${latestResume._id}`}><b>{latestResume.title}</b></Link>
              <p className="muted">{latestResume.versionCount} versions, updated {fmtDate(latestResume.updatedAt)}</p>
            </div>
          </div>
          <h3>Version stack</h3>
          <ul className="stack">
            {versionStack.map((v) => (
              <li key={v.id}>
                <Link to={`/resumes/${v.resume}?v=${v.number}`}><span className="vtag">V{v.number}</span> {v.source === 'rewrite' ? `Rewrites applied (${v.applied})` : 'Uploaded'}</Link>
                <b style={{ color: 'var(--ink)' }}>{v.score}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Your resumes</h2>
          <ul className="stack">
            {resumes.map((r) => <li key={r._id}><Link to={`/resumes/${r._id}`}>{r.title}</Link><span className="muted">{r.versionCount} versions</span></li>)}
          </ul>
        </div>
        <div className="card">
          <h2>Recent activity</h2>
          <ul className="feed">
            {activity.map((e) => <li key={e._id}><span>{describe(e)}</span><small className="muted">{fmtDate(e.createdAt)}, {fmtTime(e.createdAt)}</small></li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
