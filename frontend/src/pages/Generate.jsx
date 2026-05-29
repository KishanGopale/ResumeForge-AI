import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { generateResume } from '../services/api';
import { FiDownload, FiRefreshCw, FiEye } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Generate() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('generating');
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const templateId = searchParams.get('templateId');
  const jdId = searchParams.get('jdId');

  const generatingRef = React.useRef(false);

  useEffect(() => {
    if (!templateId || !jdId) { navigate('/templates'); return; }
    if (!generatingRef.current) {
      generatingRef.current = true;
      handleGenerate();
    }
  }, []);

  async function handleGenerate() {
    setStatus('generating');
    setErrorMsg('');
    try {
      const res = await generateResume(jdId, templateId);
      setResult(res.data);
      setStatus('done');
      toast.success('Resume generated successfully!');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Generation failed';
      setStatus('error');
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  function handlePrintPDF() {
    if (!result?.id) return;
    navigate(`/resume/${result.id}`);
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Generate Resume</h1>
        <p>AI is tailoring your resume to match the job description</p>
      </div>

      {status === 'generating' && (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px', animation: 'spin 1s linear infinite' }}>
            <FiRefreshCw />
          </div>
          <h2>Generating your resume...</h2>
          <p style={{ color: 'var(--text-light)', marginTop: '8px' }}>This may take 15-30 seconds. AI is analyzing the JD and matching your profile.</p>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {status === 'done' && result && (
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h2 style={{ color: 'var(--success)' }}>Resume Generated!</h2>
            {result.ats_score && (
              <p style={{ fontSize: '18px', marginTop: '8px' }}>
                ATS Score: <strong style={{ color: result.ats_score >= 70 ? 'var(--success)' : 'var(--warning)' }}>{result.ats_score}%</strong>
              </p>
            )}
          </div>

          {/* Quick preview */}
          {result.content && (
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '24px', marginBottom: '24px', background: 'var(--bg)' }}>
              <h3 style={{ marginBottom: '4px' }}>{result.content.name || 'Your Name'}</h3>
              <p style={{ color: 'var(--text-light)', fontSize: '13px', marginBottom: '12px' }}>
                {[result.content.email, result.content.phone, result.content.linkedin].filter(Boolean).join(' | ')}
              </p>
              {result.content.summary && (
                <p style={{ fontSize: '14px', marginBottom: '12px' }}>{result.content.summary}</p>
              )}
              {result.content.skills?.length > 0 && (
                <div style={{ marginBottom: '8px' }}>
                  <strong style={{ fontSize: '13px' }}>Skills: </strong>
                  <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                    {result.content.skills.map(s => s.items || s.skill_name).join(', ')}
                  </span>
                </div>
              )}
              <p style={{ fontSize: '12px', color: 'var(--text-light)', fontStyle: 'italic' }}>Click "View & Edit" for full resume preview...</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={handlePrintPDF}><FiEye /> View & Download PDF</button>
            <button className="btn btn-secondary" onClick={handleGenerate}><FiRefreshCw /> Regenerate</button>
            <button className="btn btn-secondary" onClick={() => navigate('/generated')}>View History</button>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <h2 style={{ color: 'var(--danger)' }}>Generation Failed</h2>
          <p style={{ color: 'var(--text-light)', margin: '12px 0', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto' }}>
            {errorMsg}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px' }}>
            <button className="btn btn-primary" onClick={handleGenerate}><FiRefreshCw /> Retry</button>
            {(errorMsg.includes('API key') || errorMsg.includes('rate limit') || errorMsg.includes('Rate limit')) && (
              <button className="btn btn-secondary" onClick={() => navigate('/settings')}>Go to Settings</button>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
