import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { getGeneratedResumes } from '../services/api';
import { FiEye, FiEdit2, FiFile, FiClock, FiTrash2 } from 'react-icons/fi';
import api from '../services/api';
import toast from 'react-hot-toast';

function formatDate(d) {
  if (!d) return '-';
  // SQLite returns "2026-05-20 15:57:36", JS needs "2026-05-20T15:57:36"
  const fixed = d.includes('T') ? d : d.replace(' ', 'T');
  const date = new Date(fixed);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function GeneratedResumes() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => { fetchResumes(); }, []);

  async function fetchResumes() {
    try {
      const res = await getGeneratedResumes();
      setResumes(res.data);
    } catch { /* API not ready */ }
    finally { setLoading(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this generated resume?')) return;
    try {
      await api.delete(`/generate/${id}`);
      toast.success('Deleted');
      fetchResumes();
    } catch {
      toast.error('Delete failed');
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Generated Resumes</h1>
        <p>Your AI-generated resume history</p>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : resumes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <FiFile style={{ fontSize: '48px', color: 'var(--text-light)', marginBottom: '16px' }} />
          <h2 style={{ marginBottom: '8px' }}>No resumes generated yet</h2>
          <p style={{ color: 'var(--text-light)' }}>Upload your resume, add a JD, pick a template, and generate!</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Template</th><th>Job Title</th><th>ATS Score</th><th>Generated</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {resumes.map((r) => (
                  <tr key={r.id}>
                    <td>{r.templateName || r.template_name || 'Template'}</td>
                    <td>{r.jobTitle || r.job_title || 'Untitled'}</td>
                    <td>
                      {(r.ats_score || r.atsScore) ? (
                        <span style={{ color: (r.ats_score || r.atsScore) >= 70 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                          {r.ats_score || r.atsScore}%
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      <FiClock style={{ marginRight: 4, verticalAlign: 'middle' }} />
                      {formatDate(r.created_at || r.createdAt)}
                    </td>
                    <td style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-primary" onClick={() => navigate(`/resume/${r.id}`)} style={{ padding: '5px 10px', fontSize: '12px' }}>
                        <FiEye /> View
                      </button>
                      <button className="btn btn-secondary" onClick={() => navigate(`/resume/${r.id}?edit=1`)} style={{ padding: '5px 10px', fontSize: '12px' }}>
                        <FiEdit2 /> Edit
                      </button>
                      <button className="btn btn-danger" onClick={() => handleDelete(r.id)} style={{ padding: '5px 10px', fontSize: '12px' }}>
                        <FiTrash2 />
                      </button>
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
