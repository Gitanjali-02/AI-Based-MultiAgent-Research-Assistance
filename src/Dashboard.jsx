
import React, { useState, useEffect, useCallback } from 'react';
import './Dashboard.css';

import NewResearch from './NewResearch';
import ResearchProgress from './ResearchProgress';
import ReportView from './ReportView';
import History from './History';
import Settings from './Settings';
import FollowUpPanel from './FollowUpPanel';

const API_URL = 'http://127.0.0.1:8000';

const navItems = [
  { name: 'Dashboard', icon: '⌂' },
  { name: 'New Research', icon: '✦' },
  { name: 'History', icon: '◷' },
  { name: 'Reports', icon: '▤' },
  { name: 'Settings', icon: '⚙' },
];

function BrandLogo() {
  return (
    <div className="brand-container">
      <div className="brand-logo">
        <svg viewBox="0 0 48 48" fill="none">
          <path
            d="M24 5L39 13.5V30.5L24 39L9 30.5V13.5L24 5Z"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M16 25L22 31L33 17"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="11" r="2" fill="currentColor" />
        </svg>
      </div>

      <div className="brand-text">
        <strong>SmartResearch</strong>
        <span>AI RESEARCH WORKSPACE</span>
      </div>
    </div>
  );
}

export default function Dashboard({ userEmail, onLogout }) {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [activeResearch, setActiveResearch] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [researchError, setResearchError] = useState('');
  const [startingResearch, setStartingResearch] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  // Follow-up panel state
  const [showFollowUp, setShowFollowUp] = useState(false);

  const token = sessionStorage.getItem('access_token');

  // Status details
  const getStatusDetails = (status) => {
    switch (status) {
      case 'completed':
        return {
          status: 'Done',
          statusClass: 'status-done',
        };

      case 'running':
        return {
          status: 'Searching',
          statusClass: 'status-searching',
        };

      case 'failed':
        return {
          status: 'Failed',
          statusClass: 'status-queued',
        };

      default:
        return {
          status: 'Queued',
          statusClass: 'status-queued',
        };
    }
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return 'Recently';

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? 'Recently'
      : parsedDate.toLocaleString();
  };

  // Map backend research data
  const mapResearch = (item) => {
    const details = getStatusDetails(item.status);

    return {
      id: item.id,
      title: item.title || item.topic || 'Untitled research',
      topic: item.topic || item.title,
      meta: formatDate(item.createdAt),
      status: details.status,
      statusClass: details.statusClass,
      research_status: item.status,
      progress: item.progress || 0,
      stage: item.stage || 'Queued',
      message: item.message || '',
      createdAt: item.createdAt,
    };
  };

  // Load research history
  const loadResearchHistory = useCallback(async () => {
    if (!token) {
      setResearchError('Please login again to continue.');
      setLoadingHistory(false);
      return;
    }

    setLoadingHistory(true);

    try {
      const response = await fetch(`${API_URL}/api/research`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to load research history.'
        );
      }

      setRecentSessions(
        Array.isArray(data.researches)
          ? data.researches.map(mapResearch)
          : []
      );

      setResearchError('');
    } catch (error) {
      console.error('History loading error:', error);
      setResearchError(
        error.message || 'Unable to connect to backend.'
      );
    } finally {
      setLoadingHistory(false);
    }
  }, [token]);

  useEffect(() => {
    loadResearchHistory();
  }, [loadResearchHistory]);

  // User details
  const getUserDetails = (email) => {
    const savedName = localStorage.getItem('userName');

    if (savedName) {
      const parts = savedName.trim().split(/\s+/);
      const firstName = parts[0] || 'User';

      return {
        firstName,
        fullName: savedName,
        initials: parts.length > 1
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : firstName.slice(0, 2).toUpperCase(),
      };
    }

    if (!email) {
      return {
        firstName: 'User',
        fullName: 'Research User',
        initials: 'RU',
      };
    }

    const parts = email
      .split('@')[0]
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) =>
        part.charAt(0).toUpperCase() +
        part.slice(1).toLowerCase()
      );

    const firstName = parts[0] || 'User';
    const fullName = parts.slice(0, 2).join(' ') || 'Research User';

    const initials = parts.length > 1
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : firstName.slice(0, 2).toUpperCase();

    return { firstName, fullName, initials };
  };

  const { firstName, fullName, initials } = getUserDetails(userEmail);

  // Dashboard statistics
  const activeCount = recentSessions.filter(
    (session) =>
      ['Searching', 'Verifying', 'Writing', 'Queued'].includes(
        session.status
      )
  ).length;

  const completedCount = recentSessions.filter(
    (session) => session.status === 'Done'
  ).length;

  const completedReports = recentSessions.filter(
    (session) => session.status === 'Done'
  );

  // Start new research
  const handleStartResearch = async (newSession) => {
    if (!newSession?.title?.trim()) return;

    if (!token) {
      setResearchError(
        'Your login session has expired. Please login again.'
      );
      return;
    }

    setStartingResearch(true);
    setResearchError('');

    try {
      const response = await fetch(`${API_URL}/api/research`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        body: JSON.stringify({
          topic: newSession.title.trim(),
          title: newSession.title.trim(),
          settings: {
            sourcesLimit: Number(newSession.sourcesLimit || 15),
            verificationLevel: newSession.verificationLevel || 'Thorough',
            outputFormat:
              newSession.outputFormat || 'Full report + summary',
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Could not start research.');
      }

      if (!data.research_id) {
        throw new Error('Backend did not return a research ID.');
      }

      const session = {
        id: data.research_id,
        title: newSession.title.trim(),
        topic: newSession.title.trim(),
        meta: 'Just started',
        status: 'Queued',
        statusClass: 'status-queued',
        research_status: data.research_status || 'queued',
        progress: 0,
        stage: 'Queued',
        message: data.message || 'Research started',
        settings: {
          sourcesLimit: newSession.sourcesLimit,
          verificationLevel: newSession.verificationLevel,
          outputFormat: newSession.outputFormat,
        },
        createdAt: new Date().toISOString(),
      };

      setRecentSessions((previous) => [session, ...previous]);
      setActiveResearch(session);
      setActiveNav('Research Progress');
    } catch (error) {
      console.error('Research start error:', error);
      setResearchError(
        error.message || 'Unable to start research.'
      );
    } finally {
      setStartingResearch(false);
    }
  };

  // Cancel research
  const handleCancelResearch = () => {
    setActiveResearch(null);
    setActiveNav('New Research');
    loadResearchHistory();
  };

  // Research completed
  const handleCompleteResearch = useCallback(() => {
    if (!activeResearch) return;

    openCompletedReport(activeResearch);
  }, [activeResearch]);

  // Open completed report using backend detail API
  const openCompletedReport = async (session) => {
    if (!session?.id) {
      setResearchError('Research ID is missing.');
      return;
    }

    if (!token) {
      setResearchError('Please login again to continue.');
      return;
    }

    setLoadingReport(true);
    setResearchError('');
    setActiveNav('Reports');
    setShowFollowUp(false);

    try {
      const response = await fetch(
        `${API_URL}/api/research/${session.id}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      const detail = await response.json();

      if (!response.ok) {
        throw new Error(
          detail.detail || 'Unable to open research report.'
        );
      }

      if (!detail.report) {
        throw new Error(
          'The completed research report is not available.'
        );
      }

      const reportSession = {
        ...session,
        ...detail.report,
        id: detail.id || session.id,
        title: detail.report.title || detail.title || session.title,
        topic: detail.topic || session.topic,
        status: 'Done',
        statusClass: 'status-done',
        research_status: 'completed',
        progress: 100,
        stage: 'Completed',
      };

      setActiveResearch(reportSession);

      setRecentSessions((previous) =>
        previous.map((item) =>
          item.id === reportSession.id ? reportSession : item
        )
      );

      setResearchError('');
    } catch (error) {
      console.error('Open report error:', error);
      setResearchError(
        error.message || 'Unable to open research report.'
      );
      setActiveResearch(null);
    } finally {
      setLoadingReport(false);
    }
  };

  // Open history session
  const handleOpenSession = (session) => {
    setResearchError('');

    if (session.status === 'Done') {
      openCompletedReport(session);
      return;
    }

    setActiveResearch(session);
    setActiveNav('Research Progress');
  };

  // Open report
  const handleOpenReport = (session) => {
    openCompletedReport(session);
  };

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening';

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div>
          <BrandLogo />

          <div className="sidebar-section-label">
            WORKSPACE
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const isActive =
                activeNav === item.name ||
                (
                  item.name === 'New Research' &&
                  activeNav === 'Research Progress'
                );

              return (
                <button
                  key={item.name}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (item.name === 'Reports') {
                      setActiveResearch(null);
                      setShowFollowUp(false);
                    }

                    setActiveNav(item.name);
                    setResearchError('');

                    if (['Dashboard', 'History', 'Reports'].includes(item.name)) {
                      loadResearchHistory();
                    }
                  }}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.name}</span>

                  {isActive && (
                    <span className="nav-active-indicator" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-tip">
            <div className="tip-icon">✦</div>
            <strong>Research smarter</strong>
            <p>
              Let AI agents discover, analyze and verify
              information for you.
            </p>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">{initials}</div>

            <div className="user-info">
              <div className="user-name">{fullName}</div>
              <div className="user-role">Research User</div>
            </div>
          </div>

          <button
            type="button"
            className="logout-btn"
            onClick={onLogout}
          >
            <span>↪</span> Sign out
          </button>
        </div>
      </aside>

      {/* NEW RESEARCH */}
      {activeNav === 'New Research' ? (
        <main className="main-content main-content-centered">
          {researchError && (
            <p className="dashboard-error" role="alert">
              {researchError}
            </p>
          )}

          <NewResearch onStartResearch={handleStartResearch} />

          {startingResearch && (
            <p className="loading-message">
              Starting your research. Please wait...
            </p>
          )}
        </main>

      ) : activeNav === 'Research Progress' ? (

        /* RESEARCH PROGRESS */
        <main className="main-content">
          <ResearchProgress
            key={activeResearch?.id}
            researchData={activeResearch}
            onCancel={handleCancelResearch}
            onComplete={handleCompleteResearch}
          />
        </main>

      ) : activeNav === 'History' ? (

        /* HISTORY PAGE */
        <main className="main-content">
          <History
            sessions={recentSessions}
            loading={loadingHistory}
            error={researchError}
            onOpenSession={handleOpenSession}
            onRetry={loadResearchHistory}
            onNewResearch={() => {
              setResearchError('');
              setActiveNav('New Research');
            }}
          />
        </main>

      ) : activeNav === 'Reports' ? (

        /* REPORTS PAGE */
        <main className="main-content">
          {loadingReport ? (
            <section className="sessions-card">
              <p className="loading-message">
                Loading research report...
              </p>
            </section>
          ) : activeResearch?.status === 'Done' ? (
            <ReportView
              reportData={activeResearch}
              onBack={() => {
                setShowFollowUp(false);
                setActiveResearch(null);
                setActiveNav('Reports');
              }}
              onAskFollowUp={() => setShowFollowUp(true)}
            />
          ) : (
            <section className="sessions-card">
              <div className="page-heading">
                <span className="eyebrow">YOUR LIBRARY</span>

                <h1>Research Reports</h1>

                <p>
                  All your completed research,
                  organized in one place.
                </p>
              </div>

              {researchError && (
                <p className="dashboard-error" role="alert">
                  {researchError}
                </p>
              )}

              <div className="sessions-list">
                {completedReports.length === 0 ? (
                  <p className="empty-message">
                    No completed reports available yet.
                  </p>
                ) : (
                  completedReports.map((session) => (
                    <div
                      key={session.id}
                      className="session-row"
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOpenReport(session)}
                      onKeyDown={(event) =>
                        event.key === 'Enter' &&
                        handleOpenReport(session)
                      }
                    >
                      <div className="session-details">
                        <div className="session-title">
                          {session.title}
                        </div>

                        <div className="session-meta">
                          {session.meta}
                        </div>
                      </div>

                      <span className="status-pill status-done">
                        View Report →
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </main>

      ) : activeNav === 'Settings' ? (

        /* SETTINGS PAGE */
        <main className="main-content">
          <Settings
            userEmail={userEmail}
            onLogout={onLogout}
          />
        </main>

      ) : (

        /* DASHBOARD HOME */
        <main className="main-content">
          <header className="dashboard-header">
            <div>
              <span className="eyebrow">YOUR AI WORKSPACE</span>

              <h1 className="greeting-title">
                {greeting}, {firstName}{' '}
                <span className="greeting-wave">✦</span>
              </h1>

              <p className="greeting-subtitle">
                Your research workspace is ready.
                What would you like to discover today?
              </p>
            </div>

            <button
              className="btn-new-research"
              onClick={() => setActiveNav('New Research')}
            >
              <span>＋</span> New research
            </button>
          </header>

          <section className="hero-banner">
            <div className="hero-content">
              <span className="hero-tag">
                ✦ AI-POWERED RESEARCH
              </span>

              <h2>
                Turn questions into
                <br /> meaningful discoveries.
              </h2>

              <p>
                Research, analyze and verify information
                with your intelligent AI research team.
              </p>

              <button
                className="hero-button"
                onClick={() => setActiveNav('New Research')}
              >
                Start researching <span>→</span>
              </button>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="orbit-core">✦</div>
              <span className="orbit-node node-one">AI</span>
              <span className="orbit-node node-two">R</span>
              <span className="orbit-node node-three">✓</span>
            </div>
          </section>

          {/* STATISTICS */}
          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-icon purple">✦</span>
                <span className="stat-trend">YOUR WORKSPACE</span>
              </div>

              <span className="stat-card-label">Active sessions</span>
              <span className="stat-card-value">{activeCount}</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-icon green">✓</span>
                <span className="stat-trend">COMPLETED</span>
              </div>

              <span className="stat-card-label">Completed sessions</span>
              <span className="stat-card-value">{completedCount}</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-icon orange">◷</span>
                <span className="stat-trend">COMING SOON</span>
              </div>

              <span className="stat-card-label">Avg. time to report</span>
              <span className="stat-card-value">—</span>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <span className="stat-icon blue">◎</span>
                <span className="stat-trend">COMING SOON</span>
              </div>

              <span className="stat-card-label">Sources verified</span>
              <span className="stat-card-value">—</span>
            </div>
          </section>

          {/* RECENT RESEARCH */}
          <section className="sessions-card">
            <div className="sessions-header">
              <div>
                <span className="eyebrow">YOUR ACTIVITY</span>

                <h2 className="sessions-title">
                  Recent research sessions
                </h2>
              </div>

              <button
                type="button"
                className="view-all-link"
                onClick={() => setActiveNav('History')}
              >
                View all sessions →
              </button>
            </div>

            <div className="sessions-list">
              {loadingHistory ? (
                <p className="empty-message">
                  Loading research sessions...
                </p>
              ) : recentSessions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">✦</div>

                  <h3>
                    Your research journey starts here
                  </h3>

                  <p>
                    Start your first research and your
                    sessions will appear here.
                  </p>

                  <button
                    className="btn-new-research"
                    onClick={() => setActiveNav('New Research')}
                  >
                    Start your first research →
                  </button>
                </div>
              ) : (
                recentSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="session-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenSession(session)}
                    onKeyDown={(event) =>
                      event.key === 'Enter' &&
                      handleOpenSession(session)
                    }
                  >
                    <div className="session-details">
                      <div className="session-title">
                        {session.title}
                      </div>

                      <div className="session-meta">
                        {session.meta}
                      </div>
                    </div>

                    <span
                      className={`status-pill ${session.statusClass}`}
                    >
                      {session.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <footer className="dashboard-bottom">
            <BrandLogo />
            <span>Research Smarter. Discover More.</span>
          </footer>
        </main>
      )}

      {/* FOLLOW-UP PANEL */}
      {showFollowUp && activeResearch && (
        <FollowUpPanel
          apiUrl={API_URL}
          title={activeResearch.title}
          report={activeResearch}
          sources={
            activeResearch.sources ||
            activeResearch.sourceDetails ||
            []
          }
          onClose={() => setShowFollowUp(false)}
        />
      )}

    </div>
  );
}
