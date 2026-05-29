import '../styles/template-previews.css';

const previews = {
  1: ModernHelvetica,
  2: ClassicAcademic,
  3: DataScienceTech,
  4: MinimalATS,
  5: CompetitiveTech,
  6: AIEngineerBold,
};

export default function TemplatePreview({ templateId }) {
  const Preview = previews[templateId];
  if (!Preview) return <div className="tp-fallback">Preview</div>;
  return <Preview />;
}

function ModernHelvetica() {
  return (
    <div className="tp tp-modern">
      <div className="tp-header-center">
        <div className="tp-name-lg">Harshibar</div>
        <div className="tp-contact-row">
          <span className="tp-dot"></span> 555.555.5555
          <span className="tp-sep">|</span> hello@email.com
          <span className="tp-sep">|</span> youtube
          <span className="tp-sep">|</span> U.S. Citizen
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-grey">EXPERIENCE</div>
        <div className="tp-entry">
          <div className="tp-row"><strong>YouTube</strong><span className="tp-date-grey">Aug. 2019 - Present</span></div>
          <div className="tp-row"><em>Creator @harshibar</em><span className="tp-date-grey">San Francisco, CA</span></div>
          <div className="tp-bullets">
            <div className="tp-bullet"></div>
            <div className="tp-bullet"></div>
            <div className="tp-bullet w70"></div>
          </div>
        </div>
        <div className="tp-entry">
          <div className="tp-row"><strong>Google Verily</strong><span className="tp-date-grey">Aug. 2018 - Sept. 2019</span></div>
          <div className="tp-row"><em>Software Engineer</em><span className="tp-date-grey">San Francisco, CA</span></div>
          <div className="tp-bullets">
            <div className="tp-bullet"></div>
            <div className="tp-bullet w80"></div>
          </div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-grey">PROJECTS</div>
        <div className="tp-bullet"></div>
        <div className="tp-bullet w60"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-grey">EDUCATION</div>
        <div className="tp-row"><strong>Wellesley College</strong><span className="tp-date-grey">2014 - 2018</span></div>
        <div className="tp-bullet w70"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-grey">SKILLS</div>
        <div className="tp-bullet w90"></div>
        <div className="tp-bullet w80"></div>
      </div>
    </div>
  );
}

function ClassicAcademic() {
  return (
    <div className="tp tp-classic">
      <div className="tp-header-center">
        <div className="tp-name-xl">Your Name</div>
        <div className="tp-contact-row tp-small">
          Github | LinkedIn | mysite.com | email@mysite.com | +00.00.000
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc">Summary</div>
        <div className="tp-bullet w90"></div>
        <div className="tp-bullet w70"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc">Work Experience</div>
        <div className="tp-row"><strong>Designation</strong><span>Jan 2021 - present</span></div>
        <div className="tp-bullet"></div>
        <div className="tp-bullet w60"></div>
        <div className="tp-row" style={{ marginTop: 3 }}><strong>Designation</strong><span>Mar 2019 - Jan 2021</span></div>
        <div className="tp-bullet w80"></div>
        <div className="tp-bullet w70"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc">Education</div>
        <div className="tp-row"><span>2030 - present</span><strong> PhD at University</strong></div>
        <div className="tp-row"><span>2023 - 2027</span><strong> Bachelor's at College</strong></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc">Skills</div>
        <div className="tp-bullet w85"></div>
        <div className="tp-bullet w75"></div>
      </div>
    </div>
  );
}

function DataScienceTech() {
  return (
    <div className="tp tp-datasci">
      <div className="tp-header-center">
        <div className="tp-name-lg tp-blue">Your Name</div>
        <div className="tp-subtitle">Data Scientist / Junior Developer</div>
        <div className="tp-contact-row tp-small">
          Phone | Email | LinkedIn | GitHub | Portfolio
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-blue tp-sc">Objective</div>
        <div className="tp-bullet w90"></div>
        <div className="tp-bullet w60"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-blue tp-sc">Skills</div>
        <div className="tp-skill-row"><strong>Languages:</strong> <span className="tp-text-line w70"></span></div>
        <div className="tp-skill-row"><strong>Data Science:</strong> <span className="tp-text-line w60"></span></div>
        <div className="tp-skill-row"><strong>Tools:</strong> <span className="tp-text-line w50"></span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-blue tp-sc">Technical Experience</div>
        <div className="tp-row"><strong>Company Name</strong><span>Jan 2022 - Present</span></div>
        <div className="tp-row"><em>Data Scientist</em><span className="tp-date-grey">City, State</span></div>
        <div className="tp-bullets">
          <div className="tp-bullet"></div>
          <div className="tp-bullet w70"></div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-blue tp-sc">Education</div>
        <div className="tp-row"><strong>University Name</strong><span>2016 - 2020</span></div>
      </div>
    </div>
  );
}

function MinimalATS() {
  return (
    <div className="tp tp-minimal">
      <div className="tp-header-left">
        <div className="tp-name-xl"><strong>Anubhav Singh</strong></div>
        <div className="tp-contact-row tp-small">
          Portfolio: xprilion.com | Email: xprilion@gmail.com | Mobile: +91-XXX
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black">Education</div>
        <div className="tp-row"><strong>Netaji Subhash Engineering College</strong><span>Kolkata</span></div>
        <div className="tp-row"><em>B.Tech - Information Technology; GPA: 7.27</em><span>2016 - 2020</span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black">Skills Summary</div>
        <div className="tp-skill-row"><strong>Languages:</strong> <span className="tp-text-line w60"></span></div>
        <div className="tp-skill-row"><strong>Frameworks:</strong> <span className="tp-text-line w70"></span></div>
        <div className="tp-skill-row"><strong>Tools:</strong> <span className="tp-text-line w50"></span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black">Experience</div>
        <div className="tp-row"><strong>Google Summer of Code</strong><span>Remote</span></div>
        <div className="tp-bullets">
          <div className="tp-bullet"></div>
          <div className="tp-bullet w80"></div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black">Projects</div>
        <div className="tp-bullet"></div>
        <div className="tp-bullet w70"></div>
        <div className="tp-bullet w60"></div>
      </div>
    </div>
  );
}

function CompetitiveTech() {
  return (
    <div className="tp tp-competitive">
      <div className="tp-header-center">
        <div className="tp-name-xl tp-sc">AlgoUniversity Student</div>
        <div className="tp-contact-row tp-small">
          +91 9876543210 | youremail@gmail.com | LinkedIn | Github
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-red tp-sc">Education</div>
        <div className="tp-row"><strong>NIT Jamshedpur</strong><span className="tp-bold">2021 - 2025</span></div>
        <div className="tp-row"><em>B.Tech in CS&E</em><span>8.3/10 CGPA</span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-red tp-sc">Work Experience</div>
        <div className="tp-row"><strong>AlgoUniversity (YC)</strong><span className="tp-bold">May - July 2024</span></div>
        <div className="tp-bullets">
          <div className="tp-bullet"></div>
          <div className="tp-bullet w70"></div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-red tp-sc">Projects</div>
        <div className="tp-bullet"></div>
        <div className="tp-bullet w80"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-red tp-sc">Technical Skills</div>
        <div className="tp-skill-row"><strong>Languages:</strong> <span className="tp-text-line w50"></span></div>
        <div className="tp-skill-row"><strong>Backend:</strong> <span className="tp-text-line w60"></span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-red tp-sc">Honours and Awards</div>
        <div className="tp-bullet w90"></div>
        <div className="tp-bullet w70"></div>
      </div>
    </div>
  );
}

function AIEngineerBold() {
  return (
    <div className="tp tp-modern" style={{ fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif' }}>
      <div className="tp-header-center">
        <div className="tp-name-xl tp-sc" style={{ fontSize: '14px', letterSpacing: '1.5px' }}>Nikhil Sawant</div>
        <div style={{ fontSize: '5.5px', fontWeight: 700, color: '#333', textAlign: 'center', marginBottom: '3px' }}>AI/ML Engineer | LLM Systems & AI Agents</div>
        <div className="tp-contact-row tp-small">
          +91-9075430878 | niki02182@gmail.com | LinkedIn | GitHub
        </div>
        <div style={{ fontSize: '4px', color: '#666', textAlign: 'center' }}>Pune, Maharashtra</div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc" style={{ fontWeight: 700 }}>Professional Summary</div>
        <div className="tp-bullet w90"></div>
        <div className="tp-bullet w80"></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc" style={{ fontWeight: 700 }}>Technical Skills</div>
        <div className="tp-skill-row"><strong>Programming:</strong> <span className="tp-text-line w60"></span></div>
        <div className="tp-skill-row"><strong>Frameworks:</strong> <span className="tp-text-line w70"></span></div>
        <div className="tp-skill-row"><strong>AI/ML:</strong> <span className="tp-text-line w60"></span></div>
        <div className="tp-skill-row"><strong>Tools:</strong> <span className="tp-text-line w50"></span></div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc" style={{ fontWeight: 700 }}>Work Experience</div>
        <div className="tp-row"><strong>Splashgain Technology</strong><span>Pune</span></div>
        <div className="tp-row"><em>AI/LLM Engineer Intern</em><span className="tp-date-grey">Sep 2025 - Present</span></div>
        <div className="tp-bullets">
          <div className="tp-bullet"></div>
          <div className="tp-bullet w80"></div>
          <div className="tp-bullet w70"></div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc" style={{ fontWeight: 700 }}>Projects</div>
        <div className="tp-row"><strong>AI Agent for Data Analysis</strong><span style={{ fontStyle: 'italic', fontSize: '4px' }}>LangChain, ChromaDB</span></div>
        <div className="tp-bullets">
          <div className="tp-bullet"></div>
          <div className="tp-bullet w70"></div>
        </div>
      </div>
      <div className="tp-section">
        <div className="tp-section-title tp-line-black tp-sc" style={{ fontWeight: 700 }}>Education</div>
        <div className="tp-row"><strong>VIIT Pune</strong><span>2022 - 2025</span></div>
        <div className="tp-row"><em>B.Tech - E&TC</em><span>CGPA: 7.91</span></div>
      </div>
    </div>
  );
}
