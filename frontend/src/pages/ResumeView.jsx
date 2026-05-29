import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { getResumeContent, updateResumeContent } from '../services/api';
import { FiDownload, FiEdit2, FiSave, FiX, FiGrid } from 'react-icons/fi';
import toast from 'react-hot-toast';
import '../styles/resume-templates.css';

const TEMPLATE_STYLES = [
  { id: 'tpl-modern', name: 'Modern Helvetica' },
  { id: 'tpl-classic', name: 'Classic Academic' },
  { id: 'tpl-datasci', name: 'Data Science' },
  { id: 'tpl-minimal', name: 'Minimal ATS' },
  { id: 'tpl-competitive', name: 'Competitive Tech' },
  { id: 'tpl-aibold', name: 'AI Engineer Bold' },
];

// Map backend template_id to CSS class
const TEMPLATE_ID_MAP = { 1: 'tpl-modern', 2: 'tpl-classic', 3: 'tpl-datasci', 4: 'tpl-minimal', 5: 'tpl-competitive', 6: 'tpl-aibold' };

export default function ResumeView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [content, setContent] = useState(null);
  const [atsScore, setAtsScore] = useState(null);
  const [templateClass, setTemplateClass] = useState('tpl-modern');
  const [editing, setEditing] = useState(searchParams.get('edit') === '1');
  const [loading, setLoading] = useState(true);
  const [showStyles, setShowStyles] = useState(false);
  const previewRef = useRef();

  useEffect(() => { fetchContent(); }, [id]);

  async function fetchContent() {
    try {
      const res = await getResumeContent(id);
      setContent(res.data.content);
      setAtsScore(res.data.ats_score);
      if (res.data.template_id && TEMPLATE_ID_MAP[res.data.template_id]) {
        setTemplateClass(TEMPLATE_ID_MAP[res.data.template_id]);
      }
    } catch {
      toast.error('Failed to load resume');
    } finally { setLoading(false); }
  }

  async function handleSave() {
    try {
      await updateResumeContent(id, content);
      toast.success('Resume saved');
      setEditing(false);
    } catch { toast.error('Failed to save'); }
  }

  function handleDownloadPDF() {
    const styleEl = document.querySelector('style[data-resume-tpl]') || document.createElement('style');
    const allStyles = Array.from(document.styleSheets)
      .flatMap(s => { try { return Array.from(s.cssRules).map(r => r.cssText); } catch { return []; } })
      .filter(r => r.includes('.resume-paper') || r.includes('.r-') || r.includes('.tpl-'))
      .join('\n');

    const printContent = previewRef.current.outerHTML;
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>Resume - ${content?.name || 'Download'}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { display: flex; justify-content: center; }
        ${allStyles}
        .resume-paper { box-shadow: none; border: none; max-width: 100%; margin: 0; }
        @media print { .resume-paper { box-shadow: none; border: none; } }
      </style></head><body>${printContent}</body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 500);
  }

  function EI(value, onChange) {
    return editing ? <input className="r-edit-input" value={value || ''} onChange={(e) => onChange(e.target.value)} /> : (value || '');
  }
  function ET(value, onChange, rows = 2) {
    return editing ? <textarea className="r-edit-textarea" value={value || ''} onChange={(e) => onChange(e.target.value)} rows={rows} /> : (value || '');
  }
  function EB(section, ei, bi, value) {
    return editing ? (
      <input className="r-edit-input" value={value} onChange={(e) => {
        const u = [...content[section]]; const b = [...(u[ei].bullets||[])]; b[bi] = e.target.value;
        u[ei] = { ...u[ei], bullets: b }; setContent({ ...content, [section]: u });
      }} />
    ) : value;
  }
  function UA(section, index, field, value) {
    const u = [...content[section]]; u[index] = { ...u[index], [field]: value }; setContent({ ...content, [section]: u });
  }

  if (loading) return <Layout><p>Loading...</p></Layout>;
  if (!content) return <Layout><p>Resume not found</p></Layout>;

  return (
    <Layout>
      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h1 style={{ fontSize: '20px', marginBottom: '2px' }}>Resume Preview</h1>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {atsScore && (
              <span style={{ color: atsScore >= 70 ? '#16a34a' : '#f59e0b', fontWeight: 600, fontSize: '14px' }}>
                ATS Score: {atsScore}%
              </span>
            )}
            <span style={{ color: '#94a3b8', fontSize: '12px' }}>
              Template: {TEMPLATE_STYLES.find(t => t.id === templateClass)?.name}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={() => setShowStyles(!showStyles)} style={{ fontSize: '13px' }}>
            <FiGrid /> Change Style
          </button>
          {editing ? (
            <>
              <button className="btn btn-primary" onClick={handleSave}><FiSave /> Save</button>
              <button className="btn btn-secondary" onClick={() => { setEditing(false); fetchContent(); }}><FiX /> Cancel</button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}><FiEdit2 /> Edit</button>
              <button className="btn btn-primary" onClick={handleDownloadPDF}><FiDownload /> Download PDF</button>
            </>
          )}
        </div>
      </div>

      {/* Template Style Picker */}
      {showStyles && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {TEMPLATE_STYLES.map(t => (
            <button key={t.id} onClick={() => { setTemplateClass(t.id); setShowStyles(false); }}
              style={{
                padding: '8px 16px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer',
                border: templateClass === t.id ? '2px solid #2563eb' : '1px solid #e2e8f0',
                background: templateClass === t.id ? '#dbeafe' : '#fff',
                color: templateClass === t.id ? '#1d4ed8' : '#333', fontWeight: templateClass === t.id ? 600 : 400,
              }}>{t.name}</button>
          ))}
        </div>
      )}

      {/* Resume Document */}
      <div className={`resume-paper ${templateClass}`} ref={previewRef}>

        {/* Name */}
        <div className="r-name">{EI(content.name, v => setContent({ ...content, name: v }))}</div>

        {/* Contact */}
        <div className="r-contact">
          {editing ? (
            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <input className="r-edit-input" value={content.email || ''} onChange={e => setContent({ ...content, email: e.target.value })} placeholder="email" style={{ width: '160px', textAlign: 'center' }} />
              <input className="r-edit-input" value={content.phone || ''} onChange={e => setContent({ ...content, phone: e.target.value })} placeholder="phone" style={{ width: '120px', textAlign: 'center' }} />
              <input className="r-edit-input" value={content.linkedin || ''} onChange={e => setContent({ ...content, linkedin: e.target.value })} placeholder="linkedin" style={{ width: '160px', textAlign: 'center' }} />
              <input className="r-edit-input" value={content.github || ''} onChange={e => setContent({ ...content, github: e.target.value })} placeholder="github" style={{ width: '140px', textAlign: 'center' }} />
            </div>
          ) : (
            [content.email, content.phone, content.linkedin, content.github].filter(Boolean).map((item, i, arr) => (
              <span key={i}>{item}{i < arr.length - 1 && <span> | </span>}</span>
            ))
          )}
        </div>

        {/* Summary */}
        {(content.summary || editing) && (
          <div className="r-section">
            <div className="r-section-title">Professional Summary</div>
            <div className="r-summary">{ET(content.summary, v => setContent({ ...content, summary: v }), 3)}</div>
          </div>
        )}

        {/* Skills */}
        {content.skills?.length > 0 && (
          <div className="r-section">
            <div className="r-section-title">Technical Skills</div>
            {content.skills.map((s, i) => (
              <div key={i} className="r-skills-row">
                {editing ? (
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '3px' }}>
                    <input className="r-edit-input" value={s.category || ''} onChange={e => UA('skills', i, 'category', e.target.value)} style={{ width: '140px', fontWeight: 700 }} />
                    <input className="r-edit-input" value={s.items || ''} onChange={e => UA('skills', i, 'items', e.target.value)} style={{ flex: 1 }} />
                  </div>
                ) : (
                  <><strong>{s.category}: </strong>{s.items}</>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Experience */}
        {content.experience?.length > 0 && (
          <div className="r-section">
            <div className="r-section-title">Professional Experience</div>
            {content.experience.map((exp, i) => (
              <div key={i} className="r-entry">
                <div className="r-entry-row">
                  <strong>{EI(exp.company, v => UA('experience', i, 'company', v))}</strong>
                  <span>{EI(exp.dates, v => UA('experience', i, 'dates', v))}</span>
                </div>
                <div className="r-entry-sub">
                  <span>{EI(exp.role, v => UA('experience', i, 'role', v))}</span>
                  <span>{!editing && exp.location}</span>
                </div>
                {(exp.bullets?.length > 0 || editing) && (
                  <ul className="r-bullets">
                    {(exp.bullets || []).map((b, j) => <li key={j}>{EB('experience', i, j, b)}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Projects */}
        {content.projects?.length > 0 && (
          <div className="r-section">
            <div className="r-section-title">Projects</div>
            {content.projects.map((proj, i) => (
              <div key={i} className="r-entry">
                <div className="r-entry-row">
                  <strong>{EI(proj.title, v => UA('projects', i, 'title', v))}</strong>
                  <span style={{ fontStyle: 'italic', fontSize: '9pt' }}>{EI(proj.tech, v => UA('projects', i, 'tech', v))}</span>
                </div>
                {(proj.bullets?.length > 0 || editing) && (
                  <ul className="r-bullets">
                    {(proj.bullets || []).map((b, j) => <li key={j}>{EB('projects', i, j, b)}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Education */}
        {content.education?.length > 0 && (
          <div className="r-section">
            <div className="r-section-title">Education</div>
            {content.education.map((edu, i) => (
              <div key={i} className="r-entry">
                <div className="r-entry-row">
                  <strong>{EI(edu.institution, v => UA('education', i, 'institution', v))}</strong>
                  <span>{EI(edu.dates, v => UA('education', i, 'dates', v))}</span>
                </div>
                <div className="r-entry-sub">
                  <span>{EI(edu.degree, v => UA('education', i, 'degree', v))}</span>
                  <span>{EI(edu.details, v => UA('education', i, 'details', v))}</span>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </Layout>
  );
}
