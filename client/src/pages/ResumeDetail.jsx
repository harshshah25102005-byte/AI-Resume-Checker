import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, useFetch } from '../api';
import { Bar, ScoreRing, Sev, Spinner, fmtDate } from '../ui';

const TABS = ['Issues and strengths', 'Rewrites', 'Keywords', 'Parsed resume'];

export default function ResumeDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const meta = useFetch(`/resumes/${id}`);
  const versions = meta.data?.versions || [];
  const n = Number(sp.get('v')) || versions.at(-1)?.number;
  const ver = useFetch(n ? `/resumes/${id}/versions/${n}` : null);
  const [tab, setTab] = useState(0);
  const [sel, setSel] = useState(new Set());
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef();

  if (meta.loading) return <Spinner />;
  if (meta.error) return <p className="err">{meta.error}</p>;
  const { resume } = meta.data;
  const v = ver.data?.version;
  const a = v?.analysis;

  const goto = (num) => { setSel(new Set()); setSp({ v: num }); };
  const toggle = (i) => setSel((s) => { const c = new Set(s); c.has(i) ? c.delete(i) : c.add(i); return c; });

  async function uploadNew(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf' || f.size > 5 * 1024 * 1024) return setErr('Choose a PDF under 5MB.');
    setErr(''); setBusy('Reading and scoring the new version…');
    try {
      const fd = new FormData(); fd.append('file', f);
      const r = await api.post(`/resumes/${id}/versions`, fd);
      meta.reload(); goto(r.version.number);
    } catch (x) { setErr(x.message); } finally { setBusy(''); }
  }
  async function apply(all) {
    setErr(''); setBusy('Applying rewrites and re-scoring…');
    try {
      const r = await api.post(`/resumes/${id}/versions/${n}/apply`, all ? {} : { indexes: [...sel] });
      meta.reload(); goto(r.version.number); setTab(0);
    } catch (x) { setErr(x.message); } finally { setBusy(''); }
  }
  async function remove() {
    if (!window.confirm(`Delete “${resume.title}” and all ${versions.length} versions? This cannot be undone.`)) return;
    await api.del(`/resumes/${id}`); nav('/');
  }

  return (
    <>
      {busy && <div className="overlay"><Spinner label={busy} /></div>}
      <header className="pagehead">
        <div><h1>{resume.title}</h1><p className="muted">{resume.targetRole ? `Target role: ${resume.targetRole}. ` : ''}{versions.length} versions</p></div>
        <div className="actions">
          <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={uploadNew} />
          <button className="btn" onClick={() => fileRef.current.click()}>Upload new version</button>
          {versions.length > 1 && <Link className="btn" to={`/resumes/${id}/compare?from=${Math.max(1, n - 1)}&to=${n}`}>Compare versions</Link>}
          <button className="btn ghost" onClick={remove}>Delete</button>
        </div>
      </header>

      <div className="chips" role="tablist" aria-label="Versions">
        {versions.map((x) => (
          <button key={x.number} role="tab" aria-selected={x.number === n} className={`chip ${x.number === n ? 'on' : ''}`} onClick={() => goto(x.number)}>
            V{x.number} <b>{x.score}</b>
          </button>
        ))}
      </div>
      {err && <p className="err" role="alert">{err}</p>}

      {ver.loading || !v ? <Spinner /> : (
        <>
          <section className="card hero">
            <ScoreRing score={a.score} />
            <div className="bars">
              <Bar label="Keywords" value={a.breakdown.keywords} />
              <Bar label="Formatting" value={a.breakdown.formatting} />
              <Bar label="Impact" value={a.breakdown.impact} />
              <Bar label="Clarity" value={a.breakdown.clarity} />
            </div>
            <div className="summary">
              <p>{a.summary}</p>
              <small className="muted">V{v.number}, {v.source === 'rewrite' ? `created from V${v.parentNumber} with ${v.appliedRewrites.length} rewrites` : `uploaded${v.fileName ? ` from ${v.fileName}` : ''}`} on {fmtDate(v.createdAt)}</small>
            </div>
          </section>

          <div className="tabs" role="tablist">
            {TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{t}{i === 1 && ` (${a.rewrites.length})`}</button>)}
          </div>

          {tab === 0 && (
            <section className="grid2">
              <div className="card">
                <h2>Top issues to fix</h2>
                <ol className="issues">
                  {a.issues.map((x, i) => (
                    <li key={i}>
                      <div className="issuehead"><b>{x.title}</b><Sev level={x.severity} /></div>
                      <p>{x.description}</p>
                      <p className="fix"><b>Fix:</b> {x.fix}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="card">
                <h2>What is working</h2>
                <ul className="strengths">
                  {a.strengths.map((x, i) => <li key={i}><b>{x.title}</b><p>{x.evidence}</p></li>)}
                </ul>
              </div>
            </section>
          )}

          {tab === 1 && (
            <section className="card">
              <div className="rwbar">
                <div><h2>Suggested bullet rewrites</h2><p className="muted">Bracketed values like [X%] are placeholders. Replace them with your real numbers.</p></div>
                <div className="actions">
                  <button className="btn ghost sm" onClick={() => setSel(sel.size === a.rewrites.length ? new Set() : new Set(a.rewrites.map((_, i) => i)))}>{sel.size === a.rewrites.length ? 'Clear selection' : 'Select all'}</button>
                  <button className="btn sm" disabled={!sel.size} onClick={() => apply(false)}>Apply selected ({sel.size})</button>
                  <button className="btn primary sm" onClick={() => apply(true)}>Apply all as new version</button>
                </div>
              </div>
              <ul className="rewrites">
                {a.rewrites.map((r, i) => (
                  <li key={i}>
                    <label className="check"><input type="checkbox" checked={sel.has(i)} onChange={() => toggle(i)} /><span className="sr">Select rewrite {i + 1}</span></label>
                    <div>
                      <p className="del">{r.original}</p>
                      <p className="ins">{r.improved}</p>
                      <small className="muted">{r.rationale}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === 2 && (
            <section className="grid2">
              <div className="card"><h2>Keywords found</h2><div className="tags">{a.keywords.present.map((k) => <span key={k} className="tag good">{k}</span>)}</div></div>
              <div className="card"><h2>Missing for the target role</h2><div className="tags">{a.keywords.missing.map((k) => <span key={k} className="tag warn">{k}</span>)}</div></div>
            </section>
          )}

          {tab === 3 && <Parsed p={v.parsed} />}
        </>
      )}
    </>
  );
}

function Parsed({ p }) {
  const Sec = ({ title, show = true, children }) => show ? <div className="card"><h2>{title}</h2>{children}</div> : null;
  const range = (x) => [x.startDate, x.endDate].filter(Boolean).join(' to ');
  return (
    <section className="parsed">
      <Sec title="Basics">
        <p><b>{p.basics.name}</b></p>
        <p className="muted">{[p.basics.email, p.basics.phone, p.basics.location, ...p.basics.links].filter(Boolean).join(', ')}</p>
        {p.basics.summary && <p>{p.basics.summary}</p>}
      </Sec>
      <Sec title="Experience" show={p.experience.length > 0}>
        {p.experience.map((x, i) => <div key={i} className="entry"><b>{x.title}, {x.company}</b><small className="muted">{[x.location, range(x)].filter(Boolean).join(', ')}</small><ul>{x.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul></div>)}
      </Sec>
      <Sec title="Education" show={p.education.length > 0}>
        {p.education.map((x, i) => <div key={i} className="entry"><b>{x.institution}</b><small className="muted">{[x.degree, x.field, range(x)].filter(Boolean).join(', ')}</small><ul>{x.details.map((b, j) => <li key={j}>{b}</li>)}</ul></div>)}
      </Sec>
      <Sec title="Skills" show={p.skills.length > 0}><div className="tags">{p.skills.map((s) => <span key={s} className="tag">{s}</span>)}</div></Sec>
      <Sec title="Projects" show={p.projects.length > 0}>
        {p.projects.map((x, i) => <div key={i} className="entry"><b>{x.name}</b><p>{x.description}</p><small className="muted">{x.technologies.join(', ')}</small><ul>{x.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul></div>)}
      </Sec>
      <Sec title="Certifications" show={p.certifications.length > 0}>
        <ul>{p.certifications.map((c, i) => <li key={i}>{c.name}{c.issuer && `, ${c.issuer}`}{c.date && ` (${c.date})`}</li>)}</ul>
      </Sec>
    </section>
  );
}
