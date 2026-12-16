import { Link } from 'react-router-dom';
import { useFetch } from '../api';
import { Empty, PageHead, Spinner, describe, fmtDate, fmtTime } from '../ui';

export default function History() {
  const { data, loading, error } = useFetch('/history?limit=100');
  if (loading) return <Spinner />;
  if (error) return <p className="err">{error}</p>;
  const groups = data.events.reduce((m, e) => { const k = fmtDate(e.createdAt); (m[k] ||= []).push(e); return m; }, {});
  return (
    <>
      <PageHead title="History" sub="Everything that happened in your account, newest first." />
      {!data.events.length ? <Empty title="Nothing here yet">Upload a resume and your activity will show up. <Link to="/upload">Upload a resume</Link></Empty> :
        Object.entries(groups).map(([day, events]) => (
          <section key={day} className="card daygroup">
            <h3>{day}</h3>
            <ul className="feed">
              {events.map((e) => (
                <li key={e._id}>
                  <span>{e.resumeExists ? <Link to={`/resumes/${e.resume}${e.number ? `?v=${e.number}` : ''}`}>{describe(e)}</Link> : describe(e)}</span>
                  <small className="muted">{fmtTime(e.createdAt)}</small>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
