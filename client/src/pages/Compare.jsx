import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useFetch } from '../api';
import { PageHead, Spinner } from '../ui';

function Pane({ parts, side }) {
  return (
    <pre className="diffpane">
      {parts.filter((p) => (side === 'left' ? !p.added : !p.removed)).map((p, i) => (
        <span key={i} className={p.removed ? 'del' : p.added ? 'ins' : ''}>{p.value}</span>
      ))}
    </pre>
  );
}

export default function Compare() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const [mode, setMode] = useState('words');
  const meta = useFetch(`/resumes/${id}`);
  const versions = meta.data?.versions || [];
  const last = versions.at(-1)?.number;
  const from = Number(sp.get('from')) || (last > 1 ? last - 1 : 1);
  const to = Number(sp.get('to')) || last;
  const diff = useFetch(meta.data && from && to ? `/resumes/${id}/diff?from=${from}&to=${to}` : null);

  if (meta.loading) return <Spinner />;
  if (meta.error) return <p className="err">{meta.error}</p>;
  const set = (k) => (e) => { const n = new URLSearchParams(sp); n.set('from', from); n.set('to', to); n.set(k, e.target.value); setSp(n); };
  const opts = versions.map((v) => <option key={v.number} value={v.number}>V{v.number} (score {v.score})</option>);
  const d = diff.data;

  return (
    <>
      <PageHead title="Compare versions" sub={meta.data.resume.title}><Link className="btn ghost" to={`/resumes/${id}?v=${to}`}>Back to resume</Link></PageHead>
      <div className="card toolbar">
        <label>From<select value={from} onChange={set('from')}>{opts}</select></label>
        <label>To<select value={to} onChange={set('to')}>{opts}</select></label>
        <div className="seg" role="group" aria-label="Diff mode">
          <button className={mode === 'words' ? 'on' : ''} onClick={() => setMode('words')}>Word diff</button>
          <button className={mode === 'lines' ? 'on' : ''} onClick={() => setMode('lines')}>Line diff</button>
        </div>
      </div>
      {from === to && <p className="muted">Pick two different versions to see what changed.</p>}
      {diff.loading ? <Spinner /> : diff.error ? <p className="err">{diff.error}</p> : d && (
        <>
          <p className="muted">
            {d.stats.wordsAdded} words added, {d.stats.wordsRemoved} removed. Score {d.from.score} to {d.to.score}{' '}
            <b className={d.stats.scoreDelta >= 0 ? 'up' : 'down'}>({d.stats.scoreDelta >= 0 ? '+' : ''}{d.stats.scoreDelta})</b>
          </p>
          <div className="diffgrid">
            <div className="card"><h3>V{d.from.number}</h3><Pane parts={d[mode]} side="left" /></div>
            <div className="card"><h3>V{d.to.number}</h3><Pane parts={d[mode]} side="right" /></div>
          </div>
        </>
      )}
    </>
  );
}
