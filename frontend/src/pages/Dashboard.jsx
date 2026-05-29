import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getResumes, getJDs, getGeneratedResumes } from '../services/api';
import Layout from '../components/Layout';
import { FiUpload, FiFileText, FiFile, FiUser } from 'react-icons/fi';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ resumes: 0, jds: 0, generated: 0 });

  useEffect(() => {
    async function fetchStats() {
      try {
        const [r, j, g] = await Promise.all([getResumes(), getJDs(), getGeneratedResumes()]);
        setStats({
          resumes: r.data.length || 0,
          jds: j.data.length || 0,
          generated: g.data.length || 0,
        });
      } catch {
        // API not ready yet, show zeros
      }
    }
    fetchStats();
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <h1>Welcome back, {user?.fullName?.split(' ')[0] || 'User'}!</h1>
        <p>Here's an overview of your resume building progress</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/upload-resume')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#dbeafe', color: '#2563eb' }}>
            <FiUpload />
          </div>
          <div className="stat-value">{stats.resumes}</div>
          <div className="stat-label">Uploaded Resumes</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
            <FiUser />
          </div>
          <div className="stat-value">{stats.resumes > 0 ? 'Ready' : 'Pending'}</div>
          <div className="stat-label">Profile Status</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/job-description')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#fef3c7', color: '#f59e0b' }}>
            <FiFileText />
          </div>
          <div className="stat-value">{stats.jds}</div>
          <div className="stat-label">Job Descriptions</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/generated')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: '#f3e8ff', color: '#9333ea' }}>
            <FiFile />
          </div>
          <div className="stat-value">{stats.generated}</div>
          <div className="stat-label">Generated Resumes</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '16px' }}>Quick Start Guide</h2>
        <ol style={{ paddingLeft: '20px', lineHeight: '2' }}>
          <li><strong>Upload your existing resumes</strong> - We'll extract all your information</li>
          <li><strong>Review your profile</strong> - Edit and verify parsed data</li>
          <li><strong>Add a job description</strong> - Paste or upload the JD</li>
          <li><strong>Choose a template</strong> - Pick from 5 professional LaTeX templates</li>
          <li><strong>Generate!</strong> - AI creates a tailored resume matching the JD</li>
        </ol>
      </div>
    </Layout>
  );
}
