import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../api';
import { Bar, Empty, PageHead, Spinner } from '../ui';

export default function Insights() {
  const { data: d, loading, error } = useFetch('/insights');
  if (loading) return <Spinner />;
  if (error) return <p className="err">{error}</p>;
  if (!d.totals.versions) return <><PageHead title="Insights" /><Empty title="No data yet">Insights appear after your first analysis. <Link to="/upload">Upload a resume</Link></Empty></>;
  const maxIssue = Math.max(1, ...d.topIssues.map((i) => i.count));
  const maxMiss = Math.max(1, ...d.topMissing.map((i) => i.count));

  return (
    <>
      <PageHead title="Insights" sub="Patterns across all of your resumes and versions." />
      <section className="kpis">
        <div className="card kpi"><span className="muted">Average score</span><div className="kpirow"><b>{d.average}</b></div></div>
        <div className="card kpi"><span className="muted">Best score</span><div className="kpirow"><b>{d.best}</b></div></div>
        <div className="card kpi"><span className="muted">Change since first version</span><div className="kpirow"><b className={d.change >= 0 ? 'up' : 'down'}>{d.change >= 0 ? '+' : ''}{d.change}</b></div></div>
        <div className="card kpi"><span className="muted">Versions analyzed</span><div className="kpirow"><b>{d.totals.versions}</b></div></div>
      </section>

      <section className="card">
        <h2>Score trend</h2>
        <div className="chart">
          <ResponsiveContainer>
            <LineChart data={d.trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="n" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }} labelFormatter={(n) => `Analysis ${n}`} />
              <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Issues that keep coming back</h2>
          {d.topIssues.map((i) => <Bar key={i.name} label={i.name} value={i.count} max={maxIssue} />)}
        </div>
        <div className="card">
          <h2>Keywords to add</h2>
          {d.topMissing.map((k) => <Bar key={k.name} label={k.name} value={k.count} max={maxMiss} />)}
          <h3>Keywords you already have</h3>
          <div className="tags">{d.topPresent.map((k) => <span key={k.name} className="tag good">{k.name}</span>)}</div>
        </div>
      </section>

      <section className="card tablewrap">
        <h2>Per-resume performance</h2>
        <table>
          <thead><tr><th>Resume</th><th>Versions</th><th>First</th><th>Latest</th><th>Best</th><th>Change</th></tr></thead>
          <tbody>
            {d.perResume.map((r) => (
              <tr key={r.id}>
                <td><Link to={`/resumes/${r.id}`}>{r.title}</Link></td><td>{r.versions}</td><td>{r.first}</td><td><b>{r.latest}</b></td><td>{r.best}</td>
                <td className={r.latest - r.first >= 0 ? 'up' : 'down'}>{r.latest - r.first >= 0 ? '+' : ''}{r.latest - r.first}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
