import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TemplatePreview from '../components/TemplatePreview';
import { getTemplates, getJDs } from '../services/api';
import { FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [jds, setJds] = useState([]);
  const [selectedJD, setSelectedJD] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function fetch() {
      try {
        const [t, j] = await Promise.all([getTemplates(), getJDs()]);
        setTemplates(t.data);
        setJds(j.data);
      } catch {
        setTemplates([
          { id: 1, name: 'Modern Helvetica', description: 'Clean modern look with grey tones and FontAwesome icons' },
          { id: 2, name: 'Classic Academic', description: 'Traditional academic style with publications support' },
          { id: 3, name: 'Data Science Tech', description: 'Blue accent, objective-driven layout for tech/data roles' },
          { id: 4, name: 'Minimal ATS', description: 'Simple ATS-friendly format, no fancy formatting' },
          { id: 5, name: 'Competitive Tech', description: 'BrickRed accent, awards and competitions focused' },
          { id: 6, name: 'AI Engineer Bold', description: 'Bold centered headers, subtitle, perfect for AI/ML and tech roles' },
        ]);
      }
    }
    fetch();
  }, []);

  function handleGenerate() {
    if (!selectedTemplate) { toast.error('Please select a template'); return; }
    if (!selectedJD) { toast.error('Please select a job description'); return; }
    navigate(`/generate?templateId=${selectedTemplate}&jdId=${selectedJD}`);
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Resume Templates</h1>
        <p>Choose a LaTeX template for your resume</p>
      </div>

      <div className="template-grid">
        {templates.map((t) => (
          <div
            key={t.id}
            className={`template-card ${selectedTemplate === t.id ? 'selected' : ''}`}
            onClick={() => setSelectedTemplate(t.id)}
          >
            <div className="template-preview">
              <TemplatePreview templateId={t.id} />
              {selectedTemplate === t.id && (
                <div className="template-check-overlay">
                  <FiCheck />
                </div>
              )}
            </div>
            <div className="template-info">
              <h3>{t.name}</h3>
              <p>{t.description}</p>
            </div>
          </div>
        ))}
      </div>

      {selectedTemplate && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h2 style={{ marginBottom: '16px' }}>Select Job Description</h2>
          {jds.length > 0 ? (
            <>
              <div className="form-group">
                <select value={selectedJD} onChange={(e) => setSelectedJD(e.target.value)}>
                  <option value="">-- Select a JD --</option>
                  {jds.map((jd) => (
                    <option key={jd.id} value={jd.id}>{jd.job_title || jd.jobTitle || 'Untitled'} - {jd.company || 'Unknown'}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-primary" onClick={handleGenerate}>Generate Resume</button>
            </>
          ) : (
            <p style={{ color: 'var(--text-light)' }}>No job descriptions found. <a href="/job-description">Add one first.</a></p>
          )}
        </div>
      )}
    </Layout>
  );
}
