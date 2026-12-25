import React, { useMemo, useState } from 'react';
import './History.css';

export default function History({
  sessions = [],
  loading = false,
  error = '',
  onOpenSession,
  onRetry,
  onNewResearch,
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const completedCount = sessions.filter(
    (item) => item.status === 'Done'
  ).length;

  const activeCount = sessions.filter(
    (item) =>
      ['Searching', 'Verifying', 'Writing', 'Queued'].includes(item.status)
  ).length;

  const failedCount = sessions.filter(
    (item) => item.status === 'Failed'
  ).length;

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        (session.title || '').toLowerCase().includes(searchText) ||
        (session.topic || '').toLowerCase().includes(searchText);

      const matchesFilter =
        filter === 'All' ||
        (filter === 'Completed' && session.status === 'Done') ||
        (filter === 'In Progress' &&
          ['Searching', 'Verifying', 'Writing', 'Queued'].includes(session.status)) ||
        (filter === 'Failed' && session.status === 'Failed');

      return matchesSearch && matchesFilter;
    });
  }, [sessions, search, filter]);

  return (
    <main className="history-page">
      <header className="history-page-header">
        <div>
          <span className="history-eyebrow">YOUR RESEARCH LIBRARY</span>
          <h1>Research History</h1>
          <p>Explore, track and revisit all your research activities.</p>
        </div>

        <button
          type="button"
          className="history-new-button"
          onClick={onNewResearch}
        >
          <span>＋</span> New Research
        </button>
      </header>

      <section className="history-stats">
        <div className="history-stat-card">
          <div className="history-stat-icon purple-icon">▤</div>
          <div>
            <span>Total Research</span>
            <strong>{sessions.length}</strong>
          </div>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon green-icon">✓</div>
          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon orange-icon">◷</div>
          <div>
            <span>In Progress</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="history-stat-card">
          <div className="history-stat-icon orange-icon">!</div>
          <div>
            <span>Failed</span>
            <strong>{failedCount}</strong>
          </div>
        </div>
      </section>

      <section className="history-content">
        <div className="history-content-heading">
          <div>
            <h2>All Research Sessions</h2>
            <p>Your previous research topics and their current status.</p>
          </div>

          <span className="history-total">
            {filteredSessions.length}{' '}
            {filteredSessions.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>

        <div className="history-search-box">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search research topics..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="history-filters">
          {['All', 'Completed', 'In Progress', 'Failed'].map((item) => (
            <button
              type="button"
              key={item}
              className={`history-filter ${
                filter === item ? 'active' : ''
              }`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="history-list">
          {loading && sessions.length === 0 ? (
            <div className="history-empty">
              <div className="history-empty-icon">◷</div>
              <h3>Loading your research</h3>
              <p>Please wait while your sessions load.</p>
            </div>
          ) : error && sessions.length === 0 ? (
            <div className="history-empty">
              <div className="history-empty-icon">!</div>
              <h3>Unable to load history</h3>
              <p>{error}</p>
              <button
                type="button"
                className="history-new-button"
                onClick={onRetry}
              >
                Try Again
              </button>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="history-empty">
              <div className="history-empty-icon">✦</div>
              <h3>No research found</h3>
              <p>
                {search || filter !== 'All'
                  ? 'Try changing your search or filter.'
                  : 'Start your first research to see it here.'}
              </p>
              <button
                type="button"
                className="history-new-button"
                onClick={onNewResearch}
              >
                + Start New Research
              </button>
            </div>
          ) : (
            filteredSessions.map((session) => (
              <div className="history-item" key={session.id}>
                <div className="history-item-icon">✦</div>

                <div className="history-item-details">
                  <h3>{session.title}</h3>
                  <p>◷ {session.meta}</p>
                </div>

                <span className={`history-status ${session.statusClass || ''}`}>
                  {session.status}
                </span>

                <button
                  type="button"
                  className="history-open-button"
                  onClick={() => onOpenSession?.(session)}
                >
                  {session.status === 'Done'
                    ? 'View Report'
                    : 'View Progress'}
                  <span>→</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}