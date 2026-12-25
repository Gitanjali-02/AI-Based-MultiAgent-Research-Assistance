import React, { useState } from 'react';
import './Settings.css';

const API_URL = 'http://127.0.0.1:8000';

export default function Settings({ userEmail = '', onLogout }) {
  const [name, setName] = useState(
    localStorage.getItem('userName') || ''
  );
  const [notifications, setNotifications] = useState(
    localStorage.getItem('notifications') !== 'off'
  );
  const [theme, setTheme] = useState('Lavender');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const email =
    userEmail || localStorage.getItem('currentUser') || '';

  const saveProfile = async () => {
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    const token = sessionStorage.getItem('access_token');

    if (!token) {
      setError('Session expired. Please login again.');
      return;
    }

    setLoading(true);
    setSaved(false);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim()
        })
      });

      // Token संपला असेल तर परत login page
      if (response.status === 401) {
        onLogout();
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Failed to update profile.'
        );
      }

      localStorage.setItem('userName', name.trim());

      setSaved(true);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your profile and personalize your experience.</p>
        </div>
        <div className="settings-header-icon">⚙</div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <h3>GENERAL</h3>

          <a href="#profile" className="settings-nav active">
            <span>👤</span> My Profile
          </a>

          <a href="#appearance" className="settings-nav">
            <span>🎨</span> Appearance
          </a>

          <a href="#notifications" className="settings-nav">
            <span>🔔</span> Notifications
          </a>

          <div className="settings-sidebar-bottom">
            <div className="settings-help-icon">✦</div>
            <h4>Need help?</h4>
            <p>Manage your research experience with ease.</p>
            <span>SmartResearch AI</span>
          </div>
        </aside>

        <div className="settings-content">
          <section className="settings-section" id="profile">
            <div className="settings-section-heading">
              <div>
                <h2>My Profile</h2>
                <p>Update your personal account information.</p>
              </div>
              <span className="settings-section-icon">👤</span>
            </div>

            <div className="settings-profile">
              <div className="settings-avatar">
                {name.trim()
                  ? name.trim().charAt(0).toUpperCase()
                  : 'U'}
              </div>

              <div>
                <h3>{name || 'Your Name'}</h3>
                <p>{email}</p>
              </div>
            </div>

            <div className="settings-field">
              <label>Full Name</label>
              <input
                type="text"
                maxLength={100}
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaved(false);
                  setError('');
                }}
              />
            </div>

            <div className="settings-field">
              <label>Email Address</label>
              <input type="email" value={email} disabled />
              <small>
                Your registered email address cannot be changed here.
              </small>
            </div>

            <div className="settings-actions">
              <button
                className="settings-save"
                onClick={saveProfile}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>

              {saved && (
                <span className="settings-success">
                  ✓ Changes saved
                </span>
              )}
            </div>

            {error && (
              <p style={{ color: 'red', marginTop: '10px' }}>
                {error}
              </p>
            )}
          </section>

          <section className="settings-section" id="appearance">
            <div className="settings-section-heading">
              <div>
                <h2>Appearance</h2>
                <p>Choose the look you prefer for your workspace.</p>
              </div>
              <span className="settings-section-icon">🎨</span>
            </div>

            <div className="settings-theme-options">
              <button
                className={`settings-theme-card ${
                  theme === 'Lavender' ? 'selected' : ''
                }`}
                onClick={() => setTheme('Lavender')}
              >
                <div className="theme-preview lavender-preview">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="theme-label">
                  <strong>Lavender</strong>
                  <span>
                    {theme === 'Lavender'
                      ? '✓ Selected'
                      : 'Select theme'}
                  </span>
                </div>
              </button>

              <button
                className={`settings-theme-card ${
                  theme === 'Light' ? 'selected' : ''
                }`}
                onClick={() => setTheme('Light')}
              >
                <div className="theme-preview light-preview">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="theme-label">
                  <strong>Light</strong>
                  <span>
                    {theme === 'Light'
                      ? '✓ Selected'
                      : 'Select theme'}
                  </span>
                </div>
              </button>
            </div>

            <p className="settings-note">
              Theme selection is a preview preference and does not
              currently change the entire dashboard.
            </p>
          </section>

          <section className="settings-section" id="notifications">
            <div className="settings-section-heading">
              <div>
                <h2>Notifications</h2>
                <p>Control how you receive updates.</p>
              </div>
              <span className="settings-section-icon">🔔</span>
            </div>

            <div className="settings-notification-row">
              <div>
                <h3>Research Updates</h3>
                <p>Receive updates about your research progress.</p>
              </div>

              <button
                className={`settings-toggle ${
                  notifications ? 'on' : ''
                }`}
                onClick={() => {
                  localStorage.setItem(
                    'notifications',
                    notifications ? 'off' : 'on'
                  );
                  setNotifications(!notifications);
                }}
                aria-label="Toggle notifications"
                aria-pressed={notifications}
              >
                <span></span>
              </button>
            </div>

            <p className="settings-note">
              Your choice is saved in this browser. Notifications are not
              sent yet.
            </p>
          </section>

          <section className="settings-logout-section">
            <div>
              <h2>Sign Out</h2>
              <p>Sign out of your SmartResearch AI account.</p>
            </div>

            <button
              className="settings-logout"
              onClick={onLogout}
            >
              ↗ Sign Out
            </button>
          </section>

          <div className="settings-footer">
            SmartResearch AI · Your research, your workspace.
          </div>
        </div>
      </div>
    </div>
  );
}