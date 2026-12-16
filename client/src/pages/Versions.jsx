import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../api';
import { Empty, PageHead, Spinner, fmtDate } from '../ui';

export default function Versions() {
  const [resumeId, setResume] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState('newest');
  const qs = new URLSearchParams({ sort, ...(resumeId && { resumeId }), ...(source && { source }) }).toString();
  const { data, loading, error } = useFetch(`/versions?${qs}`);

  return (
    <>
      <PageHead title="Versions" sub="Every upload and rewrite, saved as it was. Versions never change." />
      <div className="card toolbar">
        <label>Resume<select value={resumeId} onChange={(e) => setResume(e.target.value)}><option value="">All resumes</option>{data?.resumes.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}</select></label>
        <label>Type<select value={source} onChange={(e) => setSource(e.target.value)}><option value="">Uploads and rewrites</option><option value="upload">Uploads</option><option value="rewrite">Rewrites</option></select></label>
        <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="score">Highest score</option></select></label>
      </div>
      {loading ? <Spinner /> : error ? <p className="err">{error}</p> : !data.versions.length ? <Empty title="No versions match">Change the filters or <Link to="/upload">upload a resume</Link>.</Empty> : (
        <div className="card tablewrap">
          <table>
            <thead><tr><th>Resume</th><th>Version</th><th>Type</th><th>Score</th><th>Date</th></tr></thead>
            <tbody>
              {data.versions.map((v) => (
                <tr key={v.id}>
                  <td><Link to={`/resumes/${v.resume}?v=${v.number}`}>{v.title}</Link></td>
                  <td><span className="vtag">V{v.number}</span></td>
                  <td>{v.source === 'rewrite' ? `Rewrites (${v.applied}) from V${v.parentNumber}` : 'Upload'}</td>
                  <td><b>{v.score}</b></td>
                  <td className="muted">{fmtDate(v.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
