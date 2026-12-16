import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { PageHead, Spinner } from '../ui';

export default function Upload() {
  const nav = useNavigate();
  const input = useRef();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [role, setRole] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  function pick(f) {
    if (!f) return;
    if (f.type !== 'application/pdf') return setErr('Only PDF files are accepted.');
    if (f.size > 5 * 1024 * 1024) return setErr('That file is larger than 5MB.');
    setErr(''); setFile(f);
  }
  async function submit(e) {
    e.preventDefault();
    if (!file) return setErr('Choose a PDF first.');
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('title', title); fd.append('targetRole', role); fd.append('file', file);
      const { resume } = await api.post('/resumes', fd);
      nav(`/resumes/${resume._id}`);
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <>
      <PageHead title="Upload a resume" sub="We extract the text, parse it into sections, and score it for ATS." />
      {busy && <div className="overlay"><Spinner label="Reading and scoring your resume. This takes about 20 seconds." /></div>}
      <form className="card form" onSubmit={submit}>
        <div className={`drop ${drag ? 'over' : ''}`} onClick={() => input.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
          <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => pick(e.target.files[0])} />
          {file ? <><b>{file.name}</b><span className="muted">{(file.size / 1024).toFixed(0)} KB. Click to choose a different file.</span></>
            : <><b>Drop your PDF here or click to browse</b><span className="muted">PDF only, up to 5MB, with selectable text.</span></>}
        </div>
        <label>Resume name <small className="muted">(optional)</small><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Product designer resume" /></label>
        <label>Target role <small className="muted">(optional, improves keyword analysis)</small><input value={role} onChange={(e) => setRole(e.target.value)} maxLength={120} placeholder="e.g. Senior frontend engineer" /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>Analyze resume</button>
      </form>
    </>
  );
}
