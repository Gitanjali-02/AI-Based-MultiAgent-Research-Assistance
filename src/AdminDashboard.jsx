
import React, { useEffect, useState } from "react";
import "./AdminDashboard.css";

const API_URL = "http://127.0.0.1:8000";

export default function AdminDashboard({ userEmail = "", onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [researches, setResearches] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedResearch, setSelectedResearch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const token = sessionStorage.getItem("access_token");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  async function apiRequest(url, options = {}) {
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      throw new Error(data.detail || "Access denied. Please login again.");
    }

    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong.");
    }

    return data;
  }

  async function loadStats() {
    const data = await apiRequest("/api/admin/stats");
    setStats(data);
  }

  async function loadUsers() {
    const data = await apiRequest(
      `/api/admin/users?search=${encodeURIComponent(search)}`
    );
    setUsers(data.users || []);
  }

  async function loadResearches() {
    let url = `/api/admin/research?search=${encodeURIComponent(search)}`;

    if (statusFilter) {
      url += `&status=${encodeURIComponent(statusFilter)}`;
    }

    const data = await apiRequest(url);
    setResearches(data.researches || []);
  }

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      await loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (activeTab === "users") {
      loadUsers().catch((err) => setError(err.message));
    }

    if (activeTab === "research") {
      loadResearches().catch((err) => setError(err.message));
    }
  }, [activeTab, search, statusFilter]);

  async function toggleUser(user) {
    const action = user.is_active ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}?`
    );

    if (!confirmed) return;

    setActionLoading(user.id);
    setError("");

    try {
      await apiRequest(`/api/admin/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          is_active: !user.is_active,
        }),
      });

      await loadUsers();
      await loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading("");
    }
  }

  async function viewResearch(id) {
    setSelectedResearch(null);
    setError("");

    try {
      const data = await apiRequest(`/api/admin/research/${id}`);
      setSelectedResearch(data);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    if (onLogout) {
      onLogout();
    }
  }

  function formatDate(value) {
    if (!value) return "N/A";

    return new Date(value).toLocaleString();
  }

  function StatCard({ title, value, icon, color }) {
    return (
      <div className="admin-stat-card">
        <div className={`admin-stat-icon ${color}`}>{icon}</div>
        <div>
          <p>{title}</p>
          <h2>{value ?? 0}</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-logo">SR</div>
          <div>
            <h2>SmartResearch</h2>
            <span>Admin Panel</span>
          </div>
        </div>

        <div className="admin-menu">
          <p className="admin-menu-label">MAIN MENU</p>

          <button
            className={activeTab === "dashboard" ? "active" : ""}
            onClick={() => {
              setActiveTab("dashboard");
              setSelectedResearch(null);
              loadDashboard();
            }}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={activeTab === "users" ? "active" : ""}
            onClick={() => {
              setActiveTab("users");
              setSelectedResearch(null);
              setSearch("");
            }}
          >
            <span>♙</span> Users
          </button>

          <button
            className={activeTab === "research" ? "active" : ""}
            onClick={() => {
              setActiveTab("research");
              setSelectedResearch(null);
              setSearch("");
              setStatusFilter("");
            }}
          >
            <span>▤</span> Research Reports
          </button>
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>{userEmail}</small>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>
              {activeTab === "dashboard" && "Dashboard Overview"}
              {activeTab === "users" && "User Management"}
              {activeTab === "research" && "Research Management"}
            </h1>
            <p>Welcome to SmartResearch AI Administration</p>
          </div>

          <button
            className="admin-refresh"
            onClick={() => {
              if (activeTab === "dashboard") loadDashboard();
              if (activeTab === "users") loadUsers();
              if (activeTab === "research") loadResearches();
            }}
          >
            ↻ Refresh
          </button>
        </header>

        {error && (
          <div className="admin-error">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {loading && activeTab === "dashboard" ? (
          <div className="admin-loading">Loading dashboard...</div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <section className="admin-content">
                <div className="admin-welcome">
                  <div>
                    <span>ADMIN CONTROL CENTER</span>
                    <h2>Manage your research platform</h2>
                    <p>
                      Monitor users, research activities and platform
                      performance from one place.
                    </p>
                  </div>
                  <div className="admin-welcome-icon">📊</div>
                </div>

                <h3 className="admin-section-title">User Statistics</h3>

                <div className="admin-stats-grid">
                  <StatCard
                    title="Total Users"
                    value={stats.total_users}
                    icon="♙"
                    color="purple"
                  />
                  <StatCard
                    title="Active Users"
                    value={stats.active_users}
                    icon="✓"
                    color="green"
                  />
                  <StatCard
                    title="Inactive Users"
                    value={stats.inactive_users}
                    icon="⊘"
                    color="orange"
                  />
                </div>

                <h3 className="admin-section-title">Research Statistics</h3>

                <div className="admin-stats-grid">
                  <StatCard
                    title="Total Research"
                    value={stats.total_research}
                    icon="▤"
                    color="blue"
                  />
                  <StatCard
                    title="Completed"
                    value={stats.completed_research}
                    icon="✓"
                    color="green"
                  />
                  <StatCard
                    title="Pending"
                    value={stats.pending_research}
                    icon="◷"
                    color="orange"
                  />
                  <StatCard
                    title="Failed"
                    value={stats.failed_research}
                    icon="!"
                    color="red"
                  />
                </div>

                <div className="admin-summary">
                  <h3>Platform Summary</h3>
                  <p>
                    Total registered users: <strong>{stats.total_users || 0}</strong>
                  </p>
                  <p>
                    Total research reports:{" "}
                    <strong>{stats.total_research || 0}</strong>
                  </p>
                  <p>
                    Successfully completed research:{" "}
                    <strong>{stats.completed_research || 0}</strong>
                  </p>
                </div>
              </section>
            )}

            {activeTab === "users" && (
              <section className="admin-content">
                <div className="admin-table-heading">
                  <div>
                    <h2>All Users</h2>
                    <p>View and manage registered platform users.</p>
                  </div>
                  <span className="admin-count">{users.length} Users</span>
                </div>

                <input
                  className="admin-search"
                  type="text"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Research</th>
                        <th>Status</th>
                        <th>Joined</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td>{user.name}</td>
                          <td>{user.email}</td>
                          <td>{user.role}</td>
                          <td>{user.total_research}</td>
                          <td>
                            <span
                              className={
                                user.is_active
                                  ? "admin-status active"
                                  : "admin-status inactive"
                              }
                            >
                              {user.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>{formatDate(user.created_at)}</td>
                          <td>
                            {user.role === "admin" ? (
                              <span className="admin-protected">Protected</span>
                            ) : (
                              <button
                                className={
                                  user.is_active
                                    ? "admin-action deactivate"
                                    : "admin-action activate"
                                }
                                disabled={actionLoading === user.id}
                                onClick={() => toggleUser(user)}
                              >
                                {actionLoading === user.id
                                  ? "Please wait..."
                                  : user.is_active
                                  ? "Deactivate"
                                  : "Activate"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}

                      {users.length === 0 && (
                        <tr>
                          <td colSpan="7" className="admin-empty">
                            No users found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === "research" && (
              <section className="admin-content">
                <div className="admin-table-heading">
                  <div>
                    <h2>All Research Reports</h2>
                    <p>Monitor research generated by all users.</p>
                  </div>
                  <span className="admin-count">
                    {researches.length} Reports
                  </span>
                </div>

                <div className="admin-filters">
                  <input
                    className="admin-search"
                    type="text"
                    placeholder="Search research topic..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Status</option>
                    <option value="queued">Queued</option>
                    <option value="running">Running</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Research Title</th>
                        <th>User</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Progress</th>
                        <th>Date</th>
                        <th>Details</th>
                      </tr>
                    </thead>

                    <tbody>
                      {researches.map((item) => (
                        <tr key={item.id}>
                          <td>{item.title || item.topic}</td>
                          <td>{item.user?.name || "N/A"}</td>
                          <td>{item.user?.email || "N/A"}</td>
                          <td>
                            <span className={`admin-status ${item.status}`}>
                              {item.status}
                            </span>
                          </td>
                          <td>{item.progress || 0}%</td>
                          <td>{formatDate(item.createdAt)}</td>
                          <td>
                            <button
                              className="admin-view-btn"
                              onClick={() => viewResearch(item.id)}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}

                      {researches.length === 0 && (
                        <tr>
                          <td colSpan="7" className="admin-empty">
                            No research reports found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {selectedResearch && (
                  <div className="admin-detail-panel">
                    <div className="admin-detail-heading">
                      <h2>Research Details</h2>
                      <button
                        onClick={() => setSelectedResearch(null)}
                      >
                        ×
                      </button>
                    </div>

                    <h3>{selectedResearch.title}</h3>

                    <p>
                      <strong>Topic:</strong> {selectedResearch.topic}
                    </p>
                    <p>
                      <strong>User:</strong>{" "}
                      {selectedResearch.user?.name}
                    </p>
                    <p>
                      <strong>Email:</strong>{" "}
                      {selectedResearch.user?.email}
                    </p>
                    <p>
                      <strong>Status:</strong>{" "}
                      {selectedResearch.research_status}
                    </p>
                    <p>
                      <strong>Progress:</strong>{" "}
                      {selectedResearch.progress}%
                    </p>
                    <p>
                      <strong>Stage:</strong> {selectedResearch.stage}
                    </p>
                    <p>
                      <strong>Created:</strong>{" "}
                      {formatDate(selectedResearch.createdAt)}
                    </p>

                    {selectedResearch.error && (
                      <p className="admin-error-text">
                        {selectedResearch.error}
                      </p>
                    )}

                    {selectedResearch.report && (
                      <div className="admin-report-preview">
                        <h3>Report Preview</h3>
                        <pre>
                          {JSON.stringify(
                            selectedResearch.report,
                            null,
                            2
                          )}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
