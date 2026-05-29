import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (data) => api.post('/auth/register', data);

// Resumes
export const uploadResume = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const getResumes = () => api.get('/resumes');
export const deleteResume = (id) => api.delete(`/resumes/${id}`);
export const fillProfileFromResume = (id) => api.post(`/resumes/${id}/fill-profile`);
export const reparseAllResumes = () => api.post('/resumes/reparse-all');

// Profile
export const getProfile = () => api.get('/profile');
export const updateProfile = (data) => api.put('/profile', data);
export const updatePersonalInfo = (info) => api.put('/profile/personal-info', info);
export const updateSkills = (skills) => api.put('/profile/skills', skills);
export const updateExperience = (experience) => api.put('/profile/experience', experience);
export const updateEducation = (education) => api.put('/profile/education', education);
export const updateProjects = (projects) => api.put('/profile/projects', projects);
export const updateCertifications = (certs) => api.put('/profile/certifications', certs);
export const updatePublications = (pubs) => api.put('/profile/publications', pubs);
export const updateAwards = (awards) => api.put('/profile/awards', awards);
export const updateLanguages = (langs) => api.put('/profile/languages', langs);
export const updateVolunteer = (volunteer) => api.put('/profile/volunteer', volunteer);

// Job Descriptions
export const uploadJD = (data) => api.post('/jd/upload', data);
export const uploadJDFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/jd/upload-file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const getJDs = () => api.get('/jd');

// Templates
export const getTemplates = () => api.get('/templates');

// Generate Resume
export const generateResume = (jdId, templateId) =>
  api.post('/generate', { jobDescriptionId: jdId, templateId });
export const getGeneratedResumes = () => api.get('/generate/history');
export const getResumeContent = (id) => api.get(`/generate/${id}/content`);
export const updateResumeContent = (id, content) => api.put(`/generate/${id}/content`, { content });
export const downloadResume = (id) =>
  api.get(`/generate/${id}/download`, { responseType: 'blob' });

// API Keys
export const getApiKeys = () => api.get('/api-keys');
export const addApiKey = (data) => api.post('/api-keys', data);
export const deleteApiKey = (id) => api.delete(`/api-keys/${id}`);
export const activateApiKey = (id) => api.put(`/api-keys/${id}/activate`);

export default api;
