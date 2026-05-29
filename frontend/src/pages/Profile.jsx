import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { getProfile, updatePersonalInfo, updateProfile, updateSkills, updateExperience, updateEducation, updateProjects, updateCertifications, updatePublications, updateAwards, updateLanguages, updateVolunteer, getResumes, fillProfileFromResume, reparseAllResumes } from '../services/api';
import { FiPlus, FiTrash2, FiSave, FiUser, FiCode, FiBriefcase, FiBookOpen, FiFolder, FiAward, FiBook, FiGlobe, FiHeart, FiUploadCloud, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resumes, setResumes] = useState([]);
  const [filling, setFilling] = useState(false);

  useEffect(() => { fetchProfile(); fetchUserResumes(); }, []);

  async function fetchUserResumes() {
    try { const res = await getResumes(); setResumes(res.data); } catch {}
  }

  async function handleFillFromResume(resumeId) {
    if (!confirm('This will overwrite your current profile with data from this resume. Continue?')) return;
    setFilling(true);
    try {
      await fillProfileFromResume(resumeId);
      toast.success('Profile filled from resume!');
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to fill profile');
    } finally { setFilling(false); }
  }

  async function handleReparseAll() {
    if (!confirm('This will re-parse ALL your resumes and merge data into your profile. Continue?')) return;
    setFilling(true);
    try {
      const res = await reparseAllResumes();
      const results = res.data.results || [];
      const ok = results.filter(r => r.status === 'ok').length;
      const failed = results.filter(r => r.status === 'failed').length;
      toast.success(`Parsed ${ok} resume(s) successfully${failed > 0 ? `, ${failed} failed` : ''}`);
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to re-parse resumes');
    } finally { setFilling(false); }
  }

  async function fetchProfile() {
    try {
      const res = await getProfile();
      setProfile(res.data);
    } catch {
      setProfile({
        personalInfo: { fullName: '', email: '', phone: '', linkedin: '', github: '', portfolio: '', location: '' },
        summary: '',
        skills: [],
        experience: [],
        education: [],
        projects: [],
        certifications: [],
        publications: [],
        awards: [],
        languages: [],
        volunteerExperience: [],
      });
    } finally { setLoading(false); }
  }

  function updateField(section, index, field, value) {
    const updated = { ...profile };
    updated[section][index][field] = value;
    setProfile(updated);
  }

  function updatePersonalInfo(field, value) {
    setProfile({ ...profile, personalInfo: { ...profile.personalInfo, [field]: value } });
  }

  function addRow(section) {
    const updated = { ...profile };
    const templates = {
      skills: { skillName: '', category: '', proficiency: '' },
      experience: { company: '', role: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '' },
      education: { institution: '', degree: '', fieldOfStudy: '', startYear: '', endYear: '', gpa: '', description: '', coursework: '' },
      projects: { title: '', description: '', techStack: '', projectUrl: '', role: '' },
      certifications: { name: '', issuer: '', issueDate: '', expiryDate: '', credentialUrl: '', credentialId: '' },
      publications: { title: '', publisher: '', date: '', url: '', coAuthors: '', description: '' },
      awards: { title: '', issuer: '', date: '', description: '' },
      languages: { language: '', proficiency: '' },
      volunteerExperience: { organization: '', role: '', location: '', startDate: '', endDate: '', description: '' },
    };
    updated[section] = [...(updated[section] || []), templates[section]];
    setProfile(updated);
  }

  function removeRow(section, index) {
    const updated = { ...profile };
    updated[section] = updated[section].filter((_, i) => i !== index);
    setProfile(updated);
  }

  async function saveSection(section) {
    try {
      const saveFns = {
        personalInfo: () => updatePersonalInfo(profile.personalInfo),
        summary: () => updateProfile({ summary: profile.summary }),
        skills: () => updateSkills(profile.skills),
        experience: () => updateExperience(profile.experience),
        education: () => updateEducation(profile.education),
        projects: () => updateProjects(profile.projects),
        certifications: () => updateCertifications(profile.certifications),
        publications: () => updatePublications(profile.publications),
        awards: () => updateAwards(profile.awards),
        languages: () => updateLanguages(profile.languages),
        volunteerExperience: () => updateVolunteer(profile.volunteerExperience),
      };
      if (saveFns[section]) {
        await saveFns[section]();
      }
      toast.success(`${section} saved successfully`);
    } catch (err) {
      const msg = err.response?.data?.detail || `Failed to save ${section}`;
      toast.error(msg);
    }
  }

  if (loading) return <Layout><p>Loading profile...</p></Layout>;

  const inputStyle = { width: '100%', padding: '10px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '14px' };
  const textareaStyle = { ...inputStyle, resize: 'vertical' };
  const cardEntryStyle = { border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '16px', marginBottom: '12px' };
  const gridTwo = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' };
  const gridThree = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' };
  const removeBtn = { color: 'var(--danger)', background: 'none', border: 'none', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' };

  return (
    <Layout>
      <div className="page-header">
        <h1>My Profile</h1>
        <p>Complete your profile for the best AI-generated resumes</p>
      </div>

      {/* ===== FILL FROM RESUME OPTION ===== */}
      <div className="card" style={{ marginBottom: '20px', background: '#f0f9ff', border: '1px solid #bae6fd' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FiUploadCloud style={{ fontSize: '24px', color: 'var(--primary)' }} />
            <div>
              <strong style={{ fontSize: '15px' }}>Auto-fill from uploaded resume</strong>
              <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
                {resumes.length > 0
                  ? 'Select a resume below to extract and fill all profile sections automatically'
                  : 'Upload a resume first, then come back here to auto-fill your profile'
                }
              </p>
            </div>
          </div>
        </div>
        {resumes.length > 0 && (
          <div style={{ marginTop: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {resumes.map(r => (
              <button
                key={r.id}
                className="btn btn-primary"
                onClick={() => handleFillFromResume(r.id)}
                disabled={filling}
                style={{ fontSize: '13px', padding: '8px 16px' }}
              >
                <FiRefreshCw style={filling ? { animation: 'spin 1s linear infinite' } : {}} />
                {filling ? 'Filling...' : `Fill from: ${r.original_filename || r.originalFilename}`}
              </button>
            ))}
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            {resumes.length > 1 && (
              <button className="btn btn-secondary" onClick={handleReparseAll} disabled={filling} style={{ fontSize: '13px', padding: '8px 16px' }}>
                <FiRefreshCw style={filling ? { animation: 'spin 1s linear infinite' } : {}} />
                {filling ? 'Processing...' : 'Merge All Resumes'}
              </button>
            )}
          </div>
        )}
        {resumes.length === 0 && (
          <a href="/upload-resume" style={{ display: 'inline-block', marginTop: '10px', fontSize: '13px', color: 'var(--primary)', fontWeight: 600 }}>
            Go to Upload Resume →
          </a>
        )}
        <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px', marginBottom: 0 }}>
          Or fill all sections manually below
        </p>
      </div>

      {/* ===== PERSONAL INFORMATION ===== */}
      <div className="card profile-section">
        <h2><FiUser style={{ marginRight: 8 }} /> Personal Information</h2>
        <div style={gridTwo}>
          <div className="form-group"><label>Full Name</label><input value={profile.personalInfo?.fullName || ''} onChange={(e) => updatePersonalInfo('fullName', e.target.value)} placeholder="John Doe" /></div>
          <div className="form-group"><label>Email</label><input type="email" value={profile.personalInfo?.email || ''} onChange={(e) => updatePersonalInfo('email', e.target.value)} placeholder="john@example.com" /></div>
          <div className="form-group"><label>Phone</label><input value={profile.personalInfo?.phone || ''} onChange={(e) => updatePersonalInfo('phone', e.target.value)} placeholder="+91-XXXX-XXXXXX" /></div>
          <div className="form-group"><label>Location</label><input value={profile.personalInfo?.location || ''} onChange={(e) => updatePersonalInfo('location', e.target.value)} placeholder="City, State, Country" /></div>
          <div className="form-group"><label>LinkedIn</label><input value={profile.personalInfo?.linkedin || ''} onChange={(e) => updatePersonalInfo('linkedin', e.target.value)} placeholder="linkedin.com/in/username" /></div>
          <div className="form-group"><label>GitHub</label><input value={profile.personalInfo?.github || ''} onChange={(e) => updatePersonalInfo('github', e.target.value)} placeholder="github.com/username" /></div>
          <div className="form-group"><label>Portfolio Website</label><input value={profile.personalInfo?.portfolio || ''} onChange={(e) => updatePersonalInfo('portfolio', e.target.value)} placeholder="yourportfolio.com" /></div>
        </div>
        <button className="btn btn-primary" onClick={() => saveSection('personalInfo')} style={{ marginTop: '8px' }}><FiSave /> Save Personal Info</button>
      </div>

      {/* ===== SUMMARY ===== */}
      <div className="card profile-section">
        <h2>Professional Summary / Objective</h2>
        <textarea value={profile.summary || ''} onChange={(e) => setProfile({ ...profile, summary: e.target.value })} rows={4} style={textareaStyle} placeholder="A brief 2-3 sentence summary highlighting your experience, key skills, and career goals..." />
        <button className="btn btn-primary" onClick={() => saveSection('summary')} style={{ marginTop: '12px' }}><FiSave /> Save Summary</button>
      </div>

      {/* ===== SKILLS ===== */}
      <div className="card profile-section">
        <h2><FiCode style={{ marginRight: 8 }} /> Skills <button className="btn btn-secondary" onClick={() => addRow('skills')}><FiPlus /> Add</button></h2>
        {profile.skills?.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Skill</th><th>Category</th><th>Proficiency</th><th></th></tr></thead>
              <tbody>
                {profile.skills.map((s, i) => (
                  <tr key={i}>
                    <td><input value={s.skillName || s.skill_name || ''} onChange={(e) => updateField('skills', i, 'skillName', e.target.value)} placeholder="e.g. React.js" style={inputStyle} /></td>
                    <td>
                      <select value={s.category} onChange={(e) => updateField('skills', i, 'category', e.target.value)} style={inputStyle}>
                        <option value="">Select Category</option>
                        <option value="Languages">Programming Languages</option>
                        <option value="Frontend">Frontend</option>
                        <option value="Backend">Backend</option>
                        <option value="Database">Database</option>
                        <option value="DevOps">DevOps & Cloud</option>
                        <option value="Tools">Tools</option>
                        <option value="Frameworks">Frameworks</option>
                        <option value="Data Science">Data Science / ML</option>
                        <option value="Soft Skills">Soft Skills</option>
                        <option value="Other">Other</option>
                      </select>
                    </td>
                    <td>
                      <select value={s.proficiency} onChange={(e) => updateField('skills', i, 'proficiency', e.target.value)} style={inputStyle}>
                        <option value="">Select</option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Expert">Expert</option>
                      </select>
                    </td>
                    <td><button onClick={() => removeRow('skills', i)} style={removeBtn}><FiTrash2 /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button className="btn btn-primary" onClick={() => saveSection('skills')} style={{ marginTop: '12px' }}><FiSave /> Save Skills</button>
      </div>

      {/* ===== EXPERIENCE ===== */}
      <div className="card profile-section">
        <h2><FiBriefcase style={{ marginRight: 8 }} /> Work Experience <button className="btn btn-secondary" onClick={() => addRow('experience')}><FiPlus /> Add</button></h2>
        {profile.experience?.map((exp, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Company <span style={{color:'var(--danger)'}}>*</span></label><input value={exp.company} onChange={(e) => updateField('experience', i, 'company', e.target.value)} placeholder="Google" required /></div>
              <div className="form-group"><label>Job Title / Role <span style={{color:'var(--danger)'}}>*</span></label><input value={exp.role} onChange={(e) => updateField('experience', i, 'role', e.target.value)} placeholder="Software Engineer" required /></div>
              <div className="form-group"><label>Location</label><input value={exp.location || ''} onChange={(e) => updateField('experience', i, 'location', e.target.value)} placeholder="Bangalore, India" /></div>
              <div className="form-group"><label>Start Date</label><input type="month" value={exp.startDate || exp.start_date || ''} onChange={(e) => updateField('experience', i, 'startDate', e.target.value)} /></div>
              <div className="form-group">
                <label>End Date</label>
                <input type="month" value={exp.endDate || exp.end_date || ''} onChange={(e) => updateField('experience', i, 'endDate', e.target.value)} disabled={exp.isCurrent || exp.is_current} />
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'end', gap: '8px', paddingBottom: '10px' }}>
                <input type="checkbox" checked={exp.isCurrent || exp.is_current || false} onChange={(e) => updateField('experience', i, 'isCurrent', e.target.checked)} id={`current-${i}`} />
                <label htmlFor={`current-${i}`} style={{ margin: 0 }}>Currently working here</label>
              </div>
            </div>
            <div className="form-group"><label>Description (bullet points, one per line)</label><textarea value={exp.description} onChange={(e) => updateField('experience', i, 'description', e.target.value)} rows={4} style={textareaStyle} placeholder="- Led development of X feature resulting in Y% improvement&#10;- Built REST APIs serving 10k+ requests/day&#10;- Collaborated with cross-functional team of 8 engineers" /></div>
            <button onClick={() => removeRow('experience', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('experience')} style={{ marginTop: '12px' }}><FiSave /> Save Experience</button>
      </div>

      {/* ===== EDUCATION ===== */}
      <div className="card profile-section">
        <h2><FiBookOpen style={{ marginRight: 8 }} /> Education <button className="btn btn-secondary" onClick={() => addRow('education')}><FiPlus /> Add</button></h2>
        {profile.education?.map((edu, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Institution <span style={{color:'var(--danger)'}}>*</span></label><input value={edu.institution} onChange={(e) => updateField('education', i, 'institution', e.target.value)} placeholder="MIT / IIT Delhi" required /></div>
              <div className="form-group"><label>Degree <span style={{color:'var(--danger)'}}>*</span></label>
                <input list={`degree-list-${i}`} value={edu.degree || ''} onChange={(e) => updateField('education', i, 'degree', e.target.value)} placeholder="Type or select degree" style={inputStyle} required />
                <datalist id={`degree-list-${i}`}>
                  <option value="SSC/10th" />
                  <option value="HSC/12th" />
                  <option value="Diploma" />
                  <option value="B.Tech" />
                  <option value="B.E." />
                  <option value="B.Sc" />
                  <option value="BCA" />
                  <option value="B.A." />
                  <option value="B.Com" />
                  <option value="M.Tech" />
                  <option value="M.Sc" />
                  <option value="MCA" />
                  <option value="MBA" />
                  <option value="M.A." />
                  <option value="Ph.D." />
                </datalist>
              </div>
              <div className="form-group"><label>Field of Study</label><input value={edu.fieldOfStudy || edu.field_of_study || ''} onChange={(e) => updateField('education', i, 'fieldOfStudy', e.target.value)} placeholder="Computer Science & Engineering" /></div>
              <div className="form-group"><label>GPA / Percentage</label><input value={edu.gpa || ''} onChange={(e) => updateField('education', i, 'gpa', e.target.value)} placeholder="8.5/10 or 85%" /></div>
              <div className="form-group"><label>Start Year</label><input type="number" value={edu.startYear || edu.start_year || ''} onChange={(e) => updateField('education', i, 'startYear', e.target.value)} placeholder="2020" /></div>
              <div className="form-group"><label>End Year</label><input type="number" value={edu.endYear || edu.end_year || ''} onChange={(e) => updateField('education', i, 'endYear', e.target.value)} placeholder="2024" /></div>
            </div>
            <div className="form-group"><label>Relevant Coursework</label><input value={edu.coursework || ''} onChange={(e) => updateField('education', i, 'coursework', e.target.value)} placeholder="Data Structures, Algorithms, Machine Learning, Databases (optional)" style={inputStyle} /></div>
            <div className="form-group"><label>Description / Research</label><textarea value={edu.description || ''} onChange={(e) => updateField('education', i, 'description', e.target.value)} rows={2} style={textareaStyle} placeholder="Research work, thesis, notable achievements... (optional)" /></div>
            <button onClick={() => removeRow('education', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('education')} style={{ marginTop: '12px' }}><FiSave /> Save Education</button>
      </div>

      {/* ===== PROJECTS ===== */}
      <div className="card profile-section">
        <h2><FiFolder style={{ marginRight: 8 }} /> Projects <button className="btn btn-secondary" onClick={() => addRow('projects')}><FiPlus /> Add</button></h2>
        {profile.projects?.map((proj, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Project Title <span style={{color:'var(--danger)'}}>*</span></label><input value={proj.title || ''} onChange={(e) => updateField('projects', i, 'title', e.target.value)} placeholder="AI Resume Builder" required /></div>
              <div className="form-group"><label>Your Role</label><input value={proj.role || ''} onChange={(e) => updateField('projects', i, 'role', e.target.value)} placeholder="Lead Developer" /></div>
              <div className="form-group"><label>Tech Stack</label><input value={proj.techStack || proj.tech_stack || ''} onChange={(e) => updateField('projects', i, 'techStack', e.target.value)} placeholder="React, Spring Boot, Python, ChromaDB" /></div>
              <div className="form-group"><label>Project URL / GitHub</label><input value={proj.projectUrl || proj.project_url || ''} onChange={(e) => updateField('projects', i, 'projectUrl', e.target.value)} placeholder="github.com/user/project" /></div>
            </div>
            <div className="form-group"><label>Description (bullet points, one per line)</label><textarea value={proj.description} onChange={(e) => updateField('projects', i, 'description', e.target.value)} rows={3} style={textareaStyle} placeholder="- Built a full-stack app that generates tailored resumes using RAG&#10;- Integrated Ollama for local LLM inference&#10;- 500+ stars on GitHub" /></div>
            <button onClick={() => removeRow('projects', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('projects')} style={{ marginTop: '12px' }}><FiSave /> Save Projects</button>
      </div>

      {/* ===== CERTIFICATIONS ===== */}
      <div className="card profile-section">
        <h2><FiAward style={{ marginRight: 8 }} /> Certifications <button className="btn btn-secondary" onClick={() => addRow('certifications')}><FiPlus /> Add</button></h2>
        {profile.certifications?.map((cert, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Certification Name <span style={{color:'var(--danger)'}}>*</span></label><input value={cert.name || ''} onChange={(e) => updateField('certifications', i, 'name', e.target.value)} placeholder="AWS Solutions Architect" required /></div>
              <div className="form-group"><label>Issuing Organization</label><input value={cert.issuer || ''} onChange={(e) => updateField('certifications', i, 'issuer', e.target.value)} placeholder="Amazon Web Services" /></div>
              <div className="form-group"><label>Issue Date</label><input type="month" value={cert.issueDate || cert.issue_date || ''} onChange={(e) => updateField('certifications', i, 'issueDate', e.target.value)} /></div>
              <div className="form-group"><label>Expiry Date</label><input type="month" value={cert.expiryDate || cert.expiry_date || ''} onChange={(e) => updateField('certifications', i, 'expiryDate', e.target.value)} /></div>
              <div className="form-group"><label>Credential ID</label><input value={cert.credentialId || cert.credential_id || ''} onChange={(e) => updateField('certifications', i, 'credentialId', e.target.value)} placeholder="ABC123XYZ" /></div>
              <div className="form-group"><label>Credential URL</label><input value={cert.credentialUrl || cert.credential_url || ''} onChange={(e) => updateField('certifications', i, 'credentialUrl', e.target.value)} placeholder="https://verify.cert.com/..." /></div>
            </div>
            <button onClick={() => removeRow('certifications', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('certifications')} style={{ marginTop: '12px' }}><FiSave /> Save Certifications</button>
      </div>

      {/* ===== PUBLICATIONS ===== */}
      <div className="card profile-section">
        <h2><FiBook style={{ marginRight: 8 }} /> Publications <button className="btn btn-secondary" onClick={() => addRow('publications')}><FiPlus /> Add</button></h2>
        {profile.publications?.map((pub, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Title</label><input value={pub.title} onChange={(e) => updateField('publications', i, 'title', e.target.value)} placeholder="Deep Learning on Web" /></div>
              <div className="form-group"><label>Publisher / Journal / Conference</label><input value={pub.publisher} onChange={(e) => updateField('publications', i, 'publisher', e.target.value)} placeholder="IEEE / Springer / Packt Publishing" /></div>
              <div className="form-group"><label>Date</label><input type="month" value={pub.date} onChange={(e) => updateField('publications', i, 'date', e.target.value)} /></div>
              <div className="form-group"><label>Co-Authors</label><input value={pub.coAuthors || ''} onChange={(e) => updateField('publications', i, 'coAuthors', e.target.value)} placeholder="Jane Doe, John Smith" /></div>
            </div>
            <div className="form-group"><label>URL / DOI</label><input value={pub.url || ''} onChange={(e) => updateField('publications', i, 'url', e.target.value)} placeholder="https://doi.org/..." style={inputStyle} /></div>
            <div className="form-group"><label>Description</label><textarea value={pub.description || ''} onChange={(e) => updateField('publications', i, 'description', e.target.value)} rows={2} style={textareaStyle} placeholder="Brief description of the publication..." /></div>
            <button onClick={() => removeRow('publications', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('publications')} style={{ marginTop: '12px' }}><FiSave /> Save Publications</button>
      </div>

      {/* ===== AWARDS & HONOURS ===== */}
      <div className="card profile-section">
        <h2><FiAward style={{ marginRight: 8 }} /> Awards & Honours <button className="btn btn-secondary" onClick={() => addRow('awards')}><FiPlus /> Add</button></h2>
        {profile.awards?.map((award, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridThree}>
              <div className="form-group"><label>Title</label><input value={award.title} onChange={(e) => updateField('awards', i, 'title', e.target.value)} placeholder="Intel Software Innovator" /></div>
              <div className="form-group"><label>Issuer / Organization</label><input value={award.issuer} onChange={(e) => updateField('awards', i, 'issuer', e.target.value)} placeholder="Intel Corporation" /></div>
              <div className="form-group"><label>Date</label><input type="month" value={award.date} onChange={(e) => updateField('awards', i, 'date', e.target.value)} /></div>
            </div>
            <div className="form-group"><label>Description</label><input value={award.description || ''} onChange={(e) => updateField('awards', i, 'description', e.target.value)} placeholder="Awarded for outstanding contribution in AI/ML..." style={inputStyle} /></div>
            <button onClick={() => removeRow('awards', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('awards')} style={{ marginTop: '12px' }}><FiSave /> Save Awards</button>
      </div>

      {/* ===== LANGUAGES ===== */}
      <div className="card profile-section">
        <h2><FiGlobe style={{ marginRight: 8 }} /> Languages <button className="btn btn-secondary" onClick={() => addRow('languages')}><FiPlus /> Add</button></h2>
        {profile.languages?.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Language</th><th>Proficiency</th><th></th></tr></thead>
              <tbody>
                {profile.languages.map((lang, i) => (
                  <tr key={i}>
                    <td><input value={lang.language} onChange={(e) => updateField('languages', i, 'language', e.target.value)} placeholder="e.g. English" style={inputStyle} /></td>
                    <td>
                      <select value={lang.proficiency} onChange={(e) => updateField('languages', i, 'proficiency', e.target.value)} style={inputStyle}>
                        <option value="">Select</option>
                        <option value="Native">Native / Mother Tongue</option>
                        <option value="Fluent">Fluent</option>
                        <option value="Professional">Professional Working</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Basic">Basic / Elementary</option>
                      </select>
                    </td>
                    <td><button onClick={() => removeRow('languages', i)} style={removeBtn}><FiTrash2 /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button className="btn btn-primary" onClick={() => saveSection('languages')} style={{ marginTop: '12px' }}><FiSave /> Save Languages</button>
      </div>

      {/* ===== VOLUNTEER EXPERIENCE ===== */}
      <div className="card profile-section">
        <h2><FiHeart style={{ marginRight: 8 }} /> Volunteer Experience / Activities <button className="btn btn-secondary" onClick={() => addRow('volunteerExperience')}><FiPlus /> Add</button></h2>
        {profile.volunteerExperience?.map((vol, i) => (
          <div key={i} style={cardEntryStyle}>
            <div style={gridTwo}>
              <div className="form-group"><label>Organization</label><input value={vol.organization} onChange={(e) => updateField('volunteerExperience', i, 'organization', e.target.value)} placeholder="Google Developer Group" /></div>
              <div className="form-group"><label>Role</label><input value={vol.role} onChange={(e) => updateField('volunteerExperience', i, 'role', e.target.value)} placeholder="Community Lead" /></div>
              <div className="form-group"><label>Location</label><input value={vol.location || ''} onChange={(e) => updateField('volunteerExperience', i, 'location', e.target.value)} placeholder="City, Country" /></div>
              <div className="form-group"><label>Start Date</label><input type="month" value={vol.startDate} onChange={(e) => updateField('volunteerExperience', i, 'startDate', e.target.value)} /></div>
              <div className="form-group"><label>End Date</label><input type="month" value={vol.endDate} onChange={(e) => updateField('volunteerExperience', i, 'endDate', e.target.value)} /></div>
            </div>
            <div className="form-group"><label>Description</label><textarea value={vol.description || ''} onChange={(e) => updateField('volunteerExperience', i, 'description', e.target.value)} rows={2} style={textareaStyle} placeholder="Organized events, conducted workshops..." /></div>
            <button onClick={() => removeRow('volunteerExperience', i)} style={removeBtn}><FiTrash2 /> Remove</button>
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => saveSection('volunteerExperience')} style={{ marginTop: '12px' }}><FiSave /> Save Volunteer Experience</button>
      </div>

    </Layout>
  );
}
