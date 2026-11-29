import { Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { apiRequest } from './api';
import './App.css';

function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <nav className="navbar">
        <NavLink className="brand" to="/">
          <span className="brand-mark">S</span>
          SkillBridge
        </NavLink>
        <div className="nav-links">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/skills">Browse skills</NavLink>
          {user ? (
            <>
              {user.role === 'faculty' ? (
                <>
                  <NavLink to="/faculty">Faculty dashboard</NavLink>
                  <NavLink to="/profile">Profile</NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/dashboard">Dashboard</NavLink>
                  <NavLink to="/profile">Profile</NavLink>
                  <NavLink to="/my-skills">My skills</NavLink>
                  <NavLink to="/sessions">Sessions</NavLink>
                </>
              )}
              <button className="nav-button" type="button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink className="nav-primary" to="/register">Create account</NavLink>
            </>
          )}
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}

function Landing() {
  const { user } = useAuth();

  return (
    <section className="landing">
      <div className="hero-copy">
        <span className="eyebrow">Learn together. Grow together.</span>
        <h1>Exchange skills with people on campus.</h1>
        <p>
          Discover verified student teachers, book a skill session and build
          trust through faculty-backed learning.
        </p>
        <div className="hero-actions">
          {user ? (
            <>
              <NavLink className="button primary" to="/skills">Browse skills</NavLink>
              <NavLink className="button secondary" to="/dashboard">Go to dashboard</NavLink>
            </>
          ) : (
            <>
              <NavLink className="button primary" to="/register">Join SkillBridge</NavLink>
              <NavLink className="button secondary" to="/login">Sign in</NavLink>
            </>
          )}
        </div>
      </div>
      <div className="hero-card">
        <span className="hero-card-label">Campus exchange</span>
        <div className="skill-preview">
          <strong>MERN Stack</strong>
          <span>Advanced</span>
        </div>
        <div className="trust-row">
          <span>Faculty verified</span>
          <span>10 credits</span>
        </div>
      </div>
    </section>
  );
}

function AuthForm({ mode }) {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isRegister = mode === 'register';

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(form);
      } else {
        await login(form);
      }
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">{isRegister ? 'Start learning' : 'Welcome back'}</span>
        <h1>{isRegister ? 'Create your account' : 'Sign in'}</h1>
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={updateField} required />
        </label>
        <label>
          Password
          <span className="password-input-wrap">
            <input
              type={passwordVisible ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={updateField}
              required
              minLength={6}
            />
            <button
              className="password-toggle"
              type="button"
              onClick={() => setPasswordVisible((visible) => !visible)}
              aria-label={passwordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={passwordVisible}
              title={passwordVisible ? 'Hide password' : 'Show password'}
            >
              {passwordVisible ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                  <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.5 0 9 7 9 7a15.7 15.7 0 01-3.1 3.8M6.2 6.2C3.9 7.8 3 12 3 12s3.5 7 9 7a10 10 0 004.1-.9" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary full" type="submit" disabled={loading}>
          {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Login'}
        </button>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to SkillBridge?'}{' '}
          <NavLink to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Sign in' : 'Create account'}
          </NavLink>
        </p>
      </form>
    </section>
  );
}

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function FacultyRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'faculty') return <Navigate to="/dashboard" replace />;
  return children;
}

function Dashboard() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    apiRequest('/api/users/me')
      .then((data) => setProfile(data.profile))
      .catch(() => setProfile(null));
  }, []);

  return (
    <section className="dashboard">
      <div>
        <span className="eyebrow">Student dashboard</span>
        <h1>Hello, {user.name}</h1>
        <p>Your campus learning workspace is ready.</p>
      </div>
      <div className="stat-grid">
        <article><span>Virtual credits</span><strong>{profile?.credits ?? user.credits}</strong></article>
        <article><span>Account role</span><strong>{user.role || 'student'}</strong></article>
        <article><span>Trust score</span><strong>{profile?.trustScore ?? 0}</strong></article>
      </div>
      <button className="button secondary" type="button" onClick={logout}>Logout</button>
    </section>
  );
}

function DashboardRoute() {
  const { user } = useAuth();
  return user?.role === 'faculty'
    ? <Navigate to="/faculty" replace />
    : <Dashboard />;
}

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [wantedIds, setWantedIds] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/users/me');
      setProfile(data.profile);
      setName(data.profile.name);
      setWantedIds(data.profile.skillsWanted.map((skill) => skill._id).join(','));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const skillsWanted = wantedIds
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      const data = await apiRequest('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, skillsWanted }),
      });
      setProfile(data.profile);
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <section className="skills-page"><p className="page-status">Loading profile...</p></section>;
  }

  if (error && !profile) {
    return <section className="skills-page"><p className="form-error" role="alert">{error}</p></section>;
  }

  return (
    <section className="profile-page">
      <header className="profile-heading">
        <span className="eyebrow">My account</span>
        <h1>{profile.name}</h1>
        <p>{profile.email}</p>
      </header>

      <div className="profile-grid">
        <aside className="profile-summary">
          <div className="profile-avatar">{profile.name.charAt(0).toUpperCase()}</div>
          <strong>{profile.role}</strong>
          <div className="profile-stat">
            <span>Virtual credits</span>
            <strong>{profile.credits}</strong>
          </div>
          <div className="profile-stat">
            <span>Trust score</span>
            <strong>{profile.trustScore}</strong>
          </div>
          <div className="profile-stat">
            <span>Completed sessions</span>
            <strong>{profile.completedSessions}</strong>
          </div>
          <div className="profile-stat">
            <span>Average rating</span>
            <strong>{profile.averageRating}/5</strong>
          </div>
        </aside>

        <div className="profile-details">
          <form className="skill-form" onSubmit={saveProfile}>
            <h2>Edit profile</h2>
            <label>
              Name
              <input value={name} onChange={(event) => setName(event.target.value)} required />
            </label>
            <label>
              Wanted skill IDs
              <input
                value={wantedIds}
                onChange={(event) => setWantedIds(event.target.value)}
                placeholder="Comma-separated MongoDB skill IDs"
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {message && <p className="form-success" role="status">{message}</p>}
            <button className="button primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          <div className="profile-section">
            <h2>Skills offered</h2>
            {profile.skillsOffered.length === 0 ? (
              <p className="empty-state">No skills offered yet.</p>
            ) : (
              <div className="profile-skills">
                {profile.skillsOffered.map((skill) => (
                  <article className="profile-skill" key={skill._id}>
                    <strong>{skill.title}</strong>
                    <span>{skill.level}</span>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="profile-section">
            <h2>Skills wanted</h2>
            {profile.skillsWanted.length === 0 ? (
              <p className="empty-state">No wanted skills set.</p>
            ) : (
              <div className="profile-skills">
                {profile.skillsWanted.map((skill) => (
                  <article className="profile-skill" key={skill._id}>
                    <strong>{skill.title}</strong>
                    <span>{skill.level}</span>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function SkillsPage() {
  const [skills, setSkills] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSkills = async (searchTitle = '') => {
    setLoading(true);
    setError('');

    try {
      const path = searchTitle
        ? `/api/skills/search?title=${encodeURIComponent(searchTitle)}`
        : '/api/skills/verified';
      const data = await apiRequest(path);
      setSkills(data.skills);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    loadSkills(query.trim());
  };

  return (
    <section className="skills-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Discover</span>
          <h1>Verified campus skills</h1>
        </div>
        <form className="search-form" onSubmit={submitSearch}>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by skill title"
          />
          <button className="button primary" type="submit">Search</button>
        </form>
      </header>

      {loading && <p className="page-status">Loading verified skills...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && (
        <p className="result-count">{skills.length} verified skill{skills.length === 1 ? '' : 's'} found</p>
      )}

      <div className="skill-grid">
        {skills.map((skill) => (
          <article className="skill-card" key={skill._id}>
            <div className="skill-card-top">
              <span className="verified-badge">Faculty verified</span>
              <span className="level-badge">{skill.level}</span>
            </div>
            <h2>{skill.title}</h2>
            <p>{skill.description}</p>
            <div className="skill-provider">
              <span className="avatar">{skill.owner?.name?.charAt(0) || '?'}</span>
              <div>
                <strong>{skill.owner?.name || 'Unknown provider'}</strong>
                <span>Skill provider</span>
              </div>
            </div>
            <NavLink className="button secondary full" to={`/skills/${skill._id}`}>
              View skill
            </NavLink>
          </article>
        ))}
      </div>
    </section>
  );
}

function MySkillsPage() {
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    level: 'Beginner',
  });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadSkills = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/skills/my');
      setSkills(data.skills);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const resetForm = () => {
    setForm({ title: '', description: '', level: 'Beginner' });
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      if (editingId) {
        await apiRequest(`/api/skills/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        setMessage('Skill updated and submitted for faculty verification.');
      } else {
        await apiRequest('/api/skills', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setMessage('Skill created and submitted for faculty verification.');
      }
      resetForm();
      await loadSkills();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const editSkill = (skill) => {
    setEditingId(skill._id);
    setForm({
      title: skill.title,
      description: skill.description,
      level: skill.level,
    });
    setMessage('');
    setError('');
  };

  const deleteSkill = async (skillId) => {
    if (!window.confirm('Delete this skill?')) return;

    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/skills/${skillId}`, { method: 'DELETE' });
      setMessage('Skill deleted successfully.');
      if (editingId === skillId) resetForm();
      await loadSkills();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="skills-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Your offerings</span>
          <h1>My Skills</h1>
        </div>
      </header>

      <div className="manage-grid">
        <form className="skill-form" onSubmit={submit}>
          <h2>{editingId ? 'Update skill' : 'Offer a new skill'}</h2>
          <label>
            Skill title
            <input name="title" value={form.title} onChange={updateField} required />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={updateField} required />
          </label>
          <label>
            Level
            <select name="level" value={form.level} onChange={updateField}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="button primary full" type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update skill' : 'Submit for verification'}
          </button>
          {editingId && (
            <button className="button secondary full" type="button" onClick={resetForm}>
              Cancel editing
            </button>
          )}
        </form>

        <div className="my-skills-list">
          {loading && <p className="page-status">Loading your skills...</p>}
          {!loading && skills.length === 0 && (
            <p className="empty-state">You have not offered any skills yet.</p>
          )}
          {skills.map((skill) => (
            <article className="my-skill-card" key={skill._id}>
              <div>
                <div className="skill-card-top">
                  <span className={
                    skill.verificationStatus === 'verified' || skill.isVerified
                      ? 'verified-badge'
                      : skill.verificationStatus === 'rejected'
                        ? 'rejected-badge'
                        : 'pending-badge'
                  }>
                    {skill.verificationStatus === 'verified' || skill.isVerified
                      ? 'Verified'
                      : skill.verificationStatus === 'rejected'
                        ? 'Rejected'
                        : 'Pending faculty review'}
                  </span>
                  <span className="level-badge">{skill.level}</span>
                </div>
                <h2>{skill.title}</h2>
                <p>{skill.description}</p>
              </div>
              <div className="skill-actions">
                <button className="button secondary" type="button" onClick={() => editSkill(skill)}>
                  Edit
                </button>
                <button className="button danger" type="button" onClick={() => deleteSkill(skill._id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SkillDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [skill, setSkill] = useState(null);
  const [providerTrust, setProviderTrust] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    apiRequest(`/api/skills/${id}`)
      .then(async (data) => {
        setSkill(data.skill);
        if (data.skill.owner?._id) {
          const reviewData = await apiRequest(`/api/reviews/user/${data.skill.owner._id}`);
          setProviderTrust(reviewData.trust);
        }
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <section className="skills-page"><p className="page-status">Loading skill...</p></section>;
  if (error) return <section className="skills-page"><p className="form-error" role="alert">{error}</p></section>;

  const submitBooking = async (event) => {
    event.preventDefault();
    setBooking(true);
    setBookingError('');
    setBookingMessage('');

    try {
      await apiRequest('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({
          skillId: skill._id,
          scheduledTime,
        }),
      });
      setBookingMessage('Session request sent to the skill provider.');
      setScheduledTime('');
    } catch (requestError) {
      setBookingError(requestError.message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <section className="skill-detail">
      <NavLink className="back-link" to="/skills">← All verified skills</NavLink>
      <div className="detail-card">
        <div>
          <div className="skill-card-top">
            <span className="verified-badge">{skill.isVerified ? 'Faculty verified' : 'Pending verification'}</span>
            <span className="level-badge">{skill.level}</span>
          </div>
          <h1>{skill.title}</h1>
          <p className="detail-description">{skill.description}</p>
        </div>
        <aside>
          <span>Skill provider</span>
          <strong>{skill.owner?.name}</strong>
          <span>
            Trust score: {providerTrust?.trustScore ?? skill.owner?.trustScore ?? 0}
            {providerTrust?.completedSessions
              ? ` · ${providerTrust.averageRating}/5 average`
              : ''}
          </span>
          {user ? (
            skill.owner?._id?.toString() === user._id?.toString() ? (
              <small>You are the provider of this skill.</small>
            ) : (
              <form className="booking-form" onSubmit={submitBooking}>
                <label>
                  Session date and time
                  <input
                    type="datetime-local"
                    value={scheduledTime}
                    onChange={(event) => setScheduledTime(event.target.value)}
                    required
                  />
                </label>
                {bookingError && <p className="form-error" role="alert">{bookingError}</p>}
                {bookingMessage && <p className="form-success" role="status">{bookingMessage}</p>}
                <button className="button primary full" type="submit" disabled={booking}>
                  {booking ? 'Requesting...' : 'Book session · 10 credits'}
                </button>
              </form>
            )
          ) : (
            <>
              <NavLink className="button primary full" to="/login">Login to book</NavLink>
              <small>One session costs 10 virtual credits.</small>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function FacultyPage() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadPendingSkills = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/skills/pending');
      setSkills(data.skills);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingSkills();
  }, []);

  const reviewSkill = async (skillId, action) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/skills/${skillId}/${action}`, { method: 'PATCH' });
      setMessage(action === 'verify'
        ? 'Skill approved and published.'
        : 'Skill rejected.');
      await loadPendingSkills();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="skills-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Faculty workspace</span>
          <h1>Pending skill applications</h1>
        </div>
        <span className="result-count">{skills.length} awaiting review</span>
      </header>

      {loading && <p className="page-status">Loading pending applications...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}

      {!loading && skills.length === 0 && (
        <p className="empty-state">No pending skill applications.</p>
      )}

      <div className="faculty-list">
        {skills.map((skill) => (
          <article className="faculty-card" key={skill._id}>
            <div className="faculty-card-main">
              <div className="skill-card-top">
                <span className="pending-badge">Awaiting faculty review</span>
                <span className="level-badge">{skill.level}</span>
              </div>
              <h2>{skill.title}</h2>
              <p>{skill.description}</p>
              <span className="faculty-owner">
                Submitted by {skill.owner?.name || 'Unknown student'}
              </span>
            </div>
            <div className="faculty-actions">
              <button
                className="button primary"
                type="button"
                onClick={() => reviewSkill(skill._id, 'verify')}
              >
                Approve
              </button>
              <button
                className="button danger"
                type="button"
                onClick={() => reviewSkill(skill._id, 'reject')}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function SessionsPage() {
  const [tab, setTab] = useState('incoming');
  const [sessions, setSessions] = useState([]);
  const [reviewForms, setReviewForms] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadSessions = async (selectedTab = tab) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/sessions/${selectedTab}`);
      setSessions(data.sessions);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions(tab);
  }, [tab]);

  const changeTab = (nextTab) => {
    setTab(nextTab);
    setMessage('');
  };

  const actOnSession = async (sessionId, action) => {
    setError('');
    setMessage('');

    try {
      await apiRequest(`/api/sessions/${sessionId}/${action}`, { method: 'PATCH' });
      const labels = {
        accept: 'Session accepted.',
        reject: 'Session rejected.',
        cancel: 'Session cancelled.',
        'confirm/learner': 'Learner confirmation recorded.',
        'confirm/teacher': 'Teacher confirmation recorded.',
      };
      setMessage(labels[action]);
      await loadSessions(tab);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateReview = (sessionId, field, value) => {
    setReviewForms((current) => ({
      ...current,
      [sessionId]: {
        rating: 5,
        comment: '',
        ...current[sessionId],
        [field]: value,
      },
    }));
  };

  const submitReview = async (sessionId) => {
    setError('');
    setMessage('');
    const review = reviewForms[sessionId] || { rating: 5, comment: '' };

    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          rating: Number(review.rating),
          comment: review.comment,
        }),
      });
      setMessage('Review submitted and teacher trust score updated.');
      await loadSessions(tab);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="skills-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Session workspace</span>
          <h1>My Sessions</h1>
        </div>
        <div className="tab-buttons" role="tablist">
          <button
            className={tab === 'incoming' ? 'tab-button active' : 'tab-button'}
            type="button"
            onClick={() => changeTab('incoming')}
          >
            Incoming
          </button>
          <button
            className={tab === 'outgoing' ? 'tab-button active' : 'tab-button'}
            type="button"
            onClick={() => changeTab('outgoing')}
          >
            Outgoing
          </button>
        </div>
      </header>

      {loading && <p className="page-status">Loading sessions...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}

      {!loading && sessions.length === 0 && (
        <p className="empty-state">
          No {tab} session requests yet.
        </p>
      )}

      <div className="session-list">
        {sessions.map((session) => (
          <article className="session-card" key={session._id}>
            <div>
              <div className="session-card-top">
                <span className={`status-badge status-${session.status}`}>
                  {session.status}
                </span>
                <span>10 credits</span>
              </div>
              <h2>{session.skill?.title || 'Skill session'}</h2>
              <p>
                With {tab === 'incoming' ? session.learner?.name : session.teacher?.name}
              </p>
              <p className="session-time">
                {new Date(session.scheduledTime).toLocaleString()}
              </p>
            </div>
            <div className="session-actions">
              {tab === 'incoming' && session.status === 'pending' && (
                <>
                  <button className="button primary" type="button" onClick={() => actOnSession(session._id, 'accept')}>
                    Accept
                  </button>
                  <button className="button danger" type="button" onClick={() => actOnSession(session._id, 'reject')}>
                    Reject
                  </button>
                </>
              )}
              {['pending', 'accepted'].includes(session.status) && (
                <button className="button secondary" type="button" onClick={() => actOnSession(session._id, 'cancel')}>
                  Cancel
                </button>
              )}
              {tab === 'incoming' && session.status === 'accepted' && !session.teacherConfirmed && (
                <button className="button primary" type="button" onClick={() => actOnSession(session._id, 'confirm/teacher')}>
                  Confirm completion
                </button>
              )}
              {tab === 'outgoing' && session.status === 'accepted' && !session.learnerConfirmed && (
                <button className="button primary" type="button" onClick={() => actOnSession(session._id, 'confirm/learner')}>
                  Confirm completion
                </button>
              )}
              {tab === 'outgoing' && session.status === 'completed' && (
                <div className="review-controls">
                  <label>
                    Rating
                    <select
                      value={reviewForms[session._id]?.rating || 5}
                      onChange={(event) => updateReview(session._id, 'rating', event.target.value)}
                    >
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Good</option>
                      <option value="3">3 - Average</option>
                      <option value="2">2 - Poor</option>
                      <option value="1">1 - Very poor</option>
                    </select>
                  </label>
                  <label>
                    Comment
                    <input
                      type="text"
                      value={reviewForms[session._id]?.comment || ''}
                      onChange={(event) => updateReview(session._id, 'comment', event.target.value)}
                      placeholder="Optional feedback"
                      maxLength={1000}
                    />
                  </label>
                  <button className="button primary" type="button" onClick={() => submitReview(session._id)}>
                    Submit review
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Landing /></Layout>} />
      <Route path="/login" element={<Layout><AuthForm mode="login" /></Layout>} />
      <Route path="/register" element={<Layout><AuthForm mode="register" /></Layout>} />
      <Route path="/skills" element={<Layout><SkillsPage /></Layout>} />
      <Route path="/skills/:id" element={<Layout><SkillDetailPage /></Layout>} />
      <Route
        path="/my-skills"
        element={
          <Layout>
            <ProtectedRoute><MySkillsPage /></ProtectedRoute>
          </Layout>
        }
      />
      <Route
        path="/sessions"
        element={
          <Layout>
            <ProtectedRoute><SessionsPage /></ProtectedRoute>
          </Layout>
        }
      />
      <Route
        path="/faculty"
        element={
          <Layout>
            <FacultyRoute><FacultyPage /></FacultyRoute>
          </Layout>
        }
      />
      <Route
        path="/dashboard"
        element={
          <Layout>
            <ProtectedRoute><DashboardRoute /></ProtectedRoute>
          </Layout>
        }
      />
      <Route
        path="/profile"
        element={
          <Layout>
            <ProtectedRoute><ProfilePage /></ProtectedRoute>
          </Layout>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
