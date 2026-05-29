import { useState, useRef, useEffect } from 'react';
import Layout from '../components/Layout';
import { uploadResume, getResumes, deleteResume } from '../services/api';
import { FiUploadCloud, FiTrash2, FiFile } from 'react-icons/fi';
import toast from 'react-hot-toast';

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString();
}

function formatSize(bytes) {
  const n = Number(bytes);
  if (!n || isNaN(n)) return '-';
  if (n > 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
  return (n / 1024).toFixed(1) + ' KB';
}

export default function UploadResume() {
  const [resumes, setResumes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  useEffect(() => { fetchResumes(); }, []);

  async function fetchResumes() {
    try {
      const res = await getResumes();
      setResumes(res.data);
    } catch { /* API not ready */ }
  }

  async function handleUpload(e) {
    const files = e.target.files;
    if (!files.length) return;

    setUploading(true);
    try {
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} exceeds 5MB limit`);
          continue;
        }
        await uploadResume(file);
        toast.success(`${file.name} uploaded successfully`);
      }
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
      fileRef.current.value = '';
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this resume?')) return;
    try {
      await deleteResume(id);
      toast.success('Resume deleted');
      fetchResumes();
    } catch {
      toast.error('Delete failed');
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Upload Resumes</h1>
        <p>Upload your existing resumes so we can build your complete profile</p>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="upload-zone" onClick={() => fileRef.current.click()}>
          <div className="upload-icon"><FiUploadCloud /></div>
          <p><strong>Click to upload</strong> or drag and drop</p>
          <p className="upload-formats">PDF, DOCX, TXT - Max 5MB per file</p>
        </div>
        <input ref={fileRef} type="file" accept=".pdf,.docx,.doc,.txt" multiple onChange={handleUpload} style={{ display: 'none' }} />
        {uploading && <p style={{ textAlign: 'center', marginTop: '12px', color: 'var(--primary)' }}>Uploading & parsing with AI...</p>}
      </div>

      {resumes.length > 0 && (
        <div className="card">
          <h2 style={{ marginBottom: '16px' }}>Uploaded Resumes ({resumes.length})</h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>File Name</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {resumes.map((r) => (
                  <tr key={r.id}>
                    <td><FiFile style={{ marginRight: 8, verticalAlign: 'middle' }} />{r.original_filename || r.originalFilename || '-'}</td>
                    <td>{(r.file_type || r.fileType || '-').toUpperCase()}</td>
                    <td>{formatSize(r.file_size_bytes || r.fileSizeBytes)}</td>
                    <td>{formatDate(r.uploaded_at || r.uploadedAt)}</td>
                    <td>
                      <button className="btn btn-danger" onClick={() => handleDelete(r.id)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                        <FiTrash2 /> Delete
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
