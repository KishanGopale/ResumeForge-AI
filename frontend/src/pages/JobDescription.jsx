import { useState, useRef, useEffect } from 'react';
import Layout from '../components/Layout';
import { uploadJD, uploadJDFile, getJDs } from '../services/api';
import { FiUploadCloud, FiFileText, FiEdit2, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString();
}

export default function JobDescription() {
  const [tab, setTab] = useState('paste');
  const [jdText, setJdText] = useState('');
  const [jds, setJds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const fileRef = useRef();

  useEffect(() => { fetchJDs(); }, []);

  async function fetchJDs() {
    try {
      const res = await getJDs();
      setJds(res.data);
    } catch { /* API not ready */ }
  }

  async function handlePasteSubmit(e) {
    e.preventDefault();
    if (!jdText.trim()) return;
    setLoading(true);
    try {
      await uploadJD({ rawText: jdText });
      toast.success('Job description submitted');
      setJdText('');
      fetchJDs();
    } catch {
      toast.error('Failed to submit JD');
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File exceeds 2MB limit');
      return;
    }
    setLoading(true);
    try {
      await uploadJDFile(file);
      toast.success('JD file uploaded');
      fetchJDs();
    } catch {
      toast.error('Upload failed');
    } finally {
      setLoading(false);
      fileRef.current.value = '';
    }
  }

  function startEdit(jd) {
    setEditingId(jd.id);
    setEditTitle(jd.job_title || jd.jobTitle || '');
  }

  async function saveTitle(id) {
    try {
      await api.put(`/jd/${id}/title`, { title: editTitle });
      toast.success('Title updated');
      setEditingId(null);
      fetchJDs();
    } catch {
      toast.error('Failed to update title');
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Job Description</h1>
        <p>Add the job description you want to tailor your resume for</p>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <button className={`btn ${tab === 'paste' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('paste')}>Paste Text</button>
          <button className={`btn ${tab === 'upload' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('upload')}>Upload File</button>
        </div>

        {tab === 'paste' ? (
          <form onSubmit={handlePasteSubmit}>
            <div className="form-group">
              <label>Paste Job Description</label>
              <textarea value={jdText} onChange={(e) => setJdText(e.target.value)} rows={10}
                placeholder="Paste the full job description here..."
                style={{ width: '100%', padding: '12px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '14px', resize: 'vertical' }} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Analyzing...' : 'Submit JD'}
            </button>
          </form>
        ) : (
          <div>
            <div className="upload-zone" onClick={() => fileRef.current.click()}>
              <div className="upload-icon"><FiUploadCloud /></div>
              <p><strong>Click to upload</strong> JD file</p>
              <p className="upload-formats">PDF, DOCX, TXT - Max 2MB</p>
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt" onChange={handleFileUpload} style={{ display: 'none' }} />
          </div>
        )}
      </div>

      {jds.length > 0 && (
        <div className="card">
          <h2 style={{ marginBottom: '16px' }}>Submitted Job Descriptions ({jds.length})</h2>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Job Title</th><th>Company</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {jds.map((jd) => (
                  <tr key={jd.id}>
                    <td>
                      <FiFileText style={{ marginRight: 8, verticalAlign: 'middle' }} />
                      {editingId === jd.id ? (
                        <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                          style={{ padding: '4px 8px', border: '1px solid var(--primary)', borderRadius: '4px', fontSize: '14px', width: '200px' }}
                          autoFocus onKeyDown={(e) => e.key === 'Enter' && saveTitle(jd.id)} />
                      ) : (
                        jd.job_title || jd.jobTitle || 'Untitled'
                      )}
                    </td>
                    <td>{jd.company || '-'}</td>
                    <td>{formatDate(jd.uploaded_at || jd.uploadedAt)}</td>
                    <td>
                      {editingId === jd.id ? (
                        <button className="btn btn-primary" onClick={() => saveTitle(jd.id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                          <FiCheck /> Save
                        </button>
                      ) : (
                        <button className="btn btn-secondary" onClick={() => startEdit(jd)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                          <FiEdit2 /> Edit Title
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
