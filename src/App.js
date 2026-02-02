import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import './styles.css';

function App() {
  const [authMode, setAuthMode] = useState('login');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Job Seeker'
  });
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [unverifiedJobs, setUnverifiedJobs] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [view, setView] = useState('dashboard');
  const [newJobForm, setNewJobForm] = useState({
    title: '',
    company: '',
    description: '',
    salary: '',
    location: ''
  });

  useEffect(() => {
    const loadData = async () => {
      if (user) {
        await fetchJobs();
        if (userRole === 'Job Seeker') {
          await fetchApplications();
        }
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, userRole]);

  const fetchJobs = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/jobs/all');
      setJobs(response.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    }
  };

  const fetchApplications = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/applications/user/${user.id}`);
      setApplications(response.data);
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleNewJobChange = (e) => {
    setNewJobForm({
      ...newJobForm,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const response = await axios.post(`http://localhost:5000${endpoint}`, formData);

      if (authMode === 'login') {
        setUser({ email: formData.email, id: response.data.user.id, token: response.data.token });
        setUserRole(response.data.user.role);
        localStorage.setItem('token', response.data.token);
        alert('Login successful!');
      } else {
        alert('Registration successful! Please login.');
        setAuthMode('login');
        setFormData({ name: '', email: '', password: '', role: 'Job Seeker' });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error occurred');
    }
  };

  const handleApplyJob = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      alert('Please select a resume file');
      return;
    }

    const formDataUpload = new FormData();
    formDataUpload.append('jobId', selectedJob._id);
    formDataUpload.append('userId', user.id);
    formDataUpload.append('resume', resumeFile);

    try {
      await axios.post('http://localhost:5000/api/applications/apply', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Application submitted successfully!');
      setShowApplicationForm(false);
      setResumeFile(null);
      fetchApplications();
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting application');
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      if (!newJobForm.title || !newJobForm.company || !newJobForm.description || !newJobForm.salary || !newJobForm.location) {
        alert('Please fill in all fields');
        return;
      }
      const response = await axios.post('http://localhost:5000/api/jobs/post', {
        ...newJobForm,
        postedBy: user.id
      });
      alert('Job posted successfully! Waiting for admin verification.');
      setNewJobForm({ title: '', company: '', description: '', salary: '', location: '' });
      fetchJobs();
    } catch (error) {
      console.error('Error posting job:', error);
      alert(error.response?.data?.message || 'Error posting job: ' + error.message);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setUserRole(null);
  };

  const fetchAdminData = async () => {
    try {
      const [usersRes, jobsRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/users'),
        axios.get('http://localhost:5000/api/admin/jobs/unverified'),
        axios.get('http://localhost:5000/api/admin/statistics')
      ]);
      setAllUsers(usersRes.data);
      setUnverifiedJobs(jobsRes.data);
      setStatistics(statsRes.data);
      setView('admin');
    } catch (error) {
      alert('Error loading admin data: ' + error.message);
    }
  };

  const handleVerifyJob = async (jobId) => {
    try {
      await axios.put(`http://localhost:5000/api/admin/jobs/${jobId}/verify`);
      alert('Job verified successfully!');
      fetchAdminData();
    } catch (error) {
      alert('Error verifying job: ' + error.message);
    }
  };

  const handleRemoveJob = async (jobId) => {
    if (window.confirm('Are you sure you want to remove this job?')) {
      try {
        await axios.delete(`http://localhost:5000/api/admin/jobs/${jobId}/remove`);
        alert('Job removed successfully!');
        fetchAdminData();
      } catch (error) {
        alert('Error removing job: ' + error.message);
      }
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await axios.delete(`http://localhost:5000/api/admin/users/${userId}`);
        alert('User deleted successfully!');
        fetchAdminData();
      } catch (error) {
        alert('Error deleting user: ' + error.message);
      }
    }
  };

  if (!user) {
    return (
      <div className="App">
        <header className="header">
          <h1>💼 Job Portal</h1>
        </header>
        <div className="auth-container">
          <div className="auth-form">
            <h2>{authMode === 'login' ? 'Login' : 'Register'}</h2>

            {authMode === 'register' && (
              <input type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleInputChange} />
            )}

            <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleInputChange} />
            <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleInputChange} />

            {authMode === 'register' && (
              <select name="role" value={formData.role} onChange={handleInputChange}>
                <option value="Job Seeker">Job Seeker</option>
                <option value="Employer">Employer</option>
                <option value="Admin">Admin</option>
              </select>
            )}

            <button onClick={handleSubmit}>{authMode === 'login' ? 'Login' : 'Register'}</button>

            <p>
              {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <button type="button" onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setFormData({ name: '', email: '', password: '', role: 'Job Seeker' });
              }} style={{ background: 'none', border: 'none', color: 'blue', cursor: 'pointer' }}>
                {authMode === 'login' ? 'Register' : 'Login'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="header">
        <h1>💼 Job Portal</h1>
        <div>
          <span>{user.email} ({userRole})</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <nav className="navigation">
        <button onClick={() => setView('dashboard')} className={view === 'dashboard' ? 'active' : ''}>Dashboard</button>
        {userRole === 'Job Seeker' && <button onClick={() => setView('apply')} className={view === 'apply' ? 'active' : ''}>Apply for Jobs</button>}
        {userRole === 'Employer' && <button onClick={() => setView('employer')} className={view === 'employer' ? 'active' : ''}>Post Job</button>}
        {userRole === 'Admin' && <button onClick={fetchAdminData} className={view === 'admin' ? 'active' : ''}>Admin Panel</button>}
      </nav>

      {view === 'dashboard' && (
        <div className="dashboard">
          <h2>Available Jobs 📋</h2>
          <div className="jobs-container">
            {jobs.length > 0 ? jobs.map(job => (
              <div key={job._id} className="job-card">
                <h4>{job.title}</h4>
                <p><strong>Company:</strong> {job.company}</p>
                <p><strong>Salary:</strong> {job.salary}</p>
                <p><strong>Location:</strong> {job.location}</p>
                <p className="description">{job.description}</p>
                {userRole === 'Job Seeker' && <button onClick={() => { setSelectedJob(job); setShowApplicationForm(true); }}>Apply Now</button>}
              </div>
            )) : <p>No jobs available</p>}
          </div>

          {userRole === 'Job Seeker' && applications.length > 0 && (
            <>
              <h3>Your Applications 📝</h3>
              <div className="applications-container">
                {applications.map(app => (
                  <div key={app._id} className="application-card">
                    <h5>{app.jobId.title}</h5>
                    <p><strong>Status:</strong> <span className={`status ${app.status}`}>{app.status.toUpperCase()}</span></p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {view === 'apply' && userRole === 'Job Seeker' && (
        <div className="dashboard">
          <h2>Apply for Jobs 🎯</h2>
          {showApplicationForm && selectedJob && (
            <div className="application-form-modal">
              <div className="application-form">
                <h3>Apply for {selectedJob.title}</h3>
                <form onSubmit={handleApplyJob}>
                  <label>Upload Resume (PDF/DOC/DOCX):</label>
                  <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResumeFile(e.target.files[0])} required />
                  <button type="submit">Submit Application</button>
                  <button type="button" onClick={() => setShowApplicationForm(false)}>Cancel</button>
                </form>
              </div>
            </div>
          )}

          <div className="jobs-container">
            {jobs.map(job => (
              <div key={job._id} className="job-card">
                <h4>{job.title}</h4>
                <p><strong>Company:</strong> {job.company}</p>
                <p><strong>Salary:</strong> {job.salary}</p>
                <button onClick={() => { setSelectedJob(job); setShowApplicationForm(true); }}>Apply Now</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'employer' && userRole === 'Employer' && (
        <div className="dashboard">
          <h2>Post a New Job 💼</h2>
          <form className="job-form" onSubmit={handlePostJob}>
            <div>
              <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', fontWeight: 'bold', color: '#333'}}>Job Title *</label>
              <input type="text" name="title" placeholder="e.g., Senior Developer" value={newJobForm.title} onChange={handleNewJobChange} required />
            </div>
            <div>
              <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', fontWeight: 'bold', color: '#333'}}>Company Name *</label>
              <input type="text" name="company" placeholder="e.g., Tech Corp" value={newJobForm.company} onChange={handleNewJobChange} required />
            </div>
            <div>
              <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', fontWeight: 'bold', color: '#333'}}>Job Description *</label>
              <textarea name="description" placeholder="Describe the job role, responsibilities, and requirements..." value={newJobForm.description} onChange={handleNewJobChange} rows="5" required></textarea>
            </div>
            <div>
              <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', fontWeight: 'bold', color: '#333'}}>Salary Range *</label>
              <input type="text" name="salary" placeholder="e.g., $50,000 - $70,000" value={newJobForm.salary} onChange={handleNewJobChange} required />
            </div>
            <div>
              <label style={{display: 'block', textAlign: 'left', marginBottom: '5px', fontWeight: 'bold', color: '#333'}}>Location *</label>
              <input type="text" name="location" placeholder="e.g., San Francisco, CA" value={newJobForm.location} onChange={handleNewJobChange} required />
            </div>
            <button type="submit">Post Job</button>
          </form>
        </div>
      )}

      {view === 'admin' && userRole === 'Admin' && (
        <div className="dashboard">
          <h2>Admin Panel 🛡️</h2>

          {statistics && (
            <div className="statistics">
              <div className="stat-card"><h4>Total Users</h4><p className="stat-number">{statistics.totalUsers}</p></div>
              <div className="stat-card"><h4>Job Seekers</h4><p className="stat-number">{statistics.jobSeekers}</p></div>
              <div className="stat-card"><h4>Employers</h4><p className="stat-number">{statistics.employers}</p></div>
              <div className="stat-card"><h4>Total Jobs</h4><p className="stat-number">{statistics.totalJobs}</p></div>
            </div>
          )}

          <h3>Manage Users 👥</h3>
          <div className="users-container">
            {allUsers.map(u => (
              <div key={u._id} className="user-card">
                <p><strong>Name:</strong> {u.name}</p>
                <p><strong>Email:</strong> {u.email}</p>
                <p><strong>Role:</strong> {u.role}</p>
                <button onClick={() => handleDeleteUser(u._id)} className="remove-btn">Delete User</button>
              </div>
            ))}
          </div>

          <h3>Verify Jobs ✓</h3>
          <div className="jobs-container">
            {unverifiedJobs.map(job => (
              <div key={job._id} className="job-card">
                <h4>{job.title}</h4>
                <p><strong>Company:</strong> {job.company}</p>
                <p><strong>Posted by:</strong> {job.postedBy.name}</p>
                <button onClick={() => handleVerifyJob(job._id)}>Verify Job ✓</button>
                <button onClick={() => handleRemoveJob(job._id)} className="remove-btn">Remove (Fake) ✗</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;