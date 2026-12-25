import React, { useState, useEffect, useRef } from "react";
import "./ResearchProgress.css";

const API_URL = "http://127.0.0.1:8000";

export default function ResearchProgress({
  researchData,
  onCancel,
  onComplete,
}) {
  const [research, setResearch] = useState({
    progress: 0,
    stage: "Queued",
    message: "Waiting for research to start",
    research_status: "queued",
    report: null,
    error: null,
  });

  const [error, setError] = useState("");
  const completedRef = useRef(false);

  const researchId = researchData?.id;
  const question = researchData?.title || "Research in progress";

  useEffect(() => {
    completedRef.current = false;
    setError("");

    if (!researchId) {
      setError("Research ID is missing. Please start research again.");
      return;
    }

    const token = sessionStorage.getItem("access_token");

    if (!token) {
      setError("Login session expired. Please login again.");
      return;
    }

    let isActive = true;
    let timer;
    let failures = 0;

    const checkProgress = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/research/${researchId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Could not fetch research progress"
          );
        }

        if (!isActive) return;

        failures = 0;
        setError("");
        setResearch(data);

        if (data.research_status === "completed") {
          if (!completedRef.current) {
            completedRef.current = true;

            onComplete?.({
              ...(data.report || {}),
              id: data.id,
              title: data.title,
              status: "Done",
              research_status: "completed",
            });
          }
          return;
        }

        if (data.research_status === "failed") {
          setError(data.error || data.message || "Research failed");
          return;
        }

        timer = setTimeout(checkProgress, 2500);
      } catch (err) {
        if (!isActive) return;

        // एक-दोन request fail झाल्या तर पुन्हा प्रयत्न करा
        failures += 1;

        if (failures < 5) {
          timer = setTimeout(checkProgress, 3000);
          return;
        }

        setError(err.message || "Something went wrong");
      }
    };

    checkProgress();

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [researchId, onComplete]);

  const progressPercent = Math.min(
    100,
    Math.max(0, Number(research.progress) || 0)
  );

  const status = research.research_status;
  const isAllDone = status === "completed";
  const isFailed = status === "failed";
  const stage = (research.stage || "").toLowerCase();

  // Backend च्या progress % वरून सध्याचा टप्पा ठरतो
  // 0 = Planning, 1 = Searching, 2 = Writing, 3 = Verifying, 4 = Done
  let currentIndex = -1;

  if (isAllDone) currentIndex = 4;
  else if (progressPercent >= 82) currentIndex = 3;
  else if (progressPercent >= 60) currentIndex = 2;
  else if (progressPercent >= 20) currentIndex = 1;
  else if (progressPercent > 0 || stage === "starting") currentIndex = 0;

  const agents = [
    {
      name: "Planner Agent",
      desc: "Breaking your research question into smaller tasks.",
    },
    {
      name: "Search Agents",
      desc: "Finding relevant information and research sources.",
    },
    {
      name: "Writer Agent",
      desc: "Preparing your research report.",
    },
    {
      name: "Verification Agent",
      desc: "Checking research claims against available sources.",
    },
  ].map((agent, index) => ({
    ...agent,
    done: currentIndex > index,
    active: currentIndex === index && !isFailed,
  }));

  const getAgentStatus = (agent) => {
    if (agent.done || isAllDone) {
      return { status: "Completed", className: "status-done" };
    }

    if (agent.active) {
      return { status: "Working", className: "status-active" };
    }

    return { status: "Waiting", className: "status-queued" };
  };

  const report = research.report || {};

  // हे आकडे report पूर्ण झाल्यावरच मिळतात
  const sourcesCount = Array.isArray(report.sources)
    ? report.sources.length
    : "—";

  const verifiedCount = Array.isArray(report.verifiedClaims?.verified)
    ? report.verifiedClaims.verified.length
    : "—";

  const workflowSteps = ["Planning", "Searching", "Writing", "Verifying"];

  return (
    <div className="rp-wrapper">
      {/* HEADER */}
      <section className="rp-card rp-header-card">
        <div className="rp-header-top">
          <div className="rp-header-info">
            <div className="rp-status-label">
              <span className={`rp-status-dot ${isAllDone ? "done" : isFailed ? "failed" : ""}`} />
              {isAllDone
                ? "RESEARCH COMPLETED"
                : isFailed
                ? "RESEARCH FAILED"
                : "RESEARCH IN PROGRESS"}
            </div>

            <h1 className="rp-question-title">{question}</h1>

            <p className="rp-meta">
              {research.message || "Your research is being processed."}
            </p>

            <p className="rp-meta rp-current-stage">
              <span>Current stage:</span> {research.stage || "Queued"}
            </p>
          </div>

          {isAllDone ? (
            <button
              className="rp-complete-btn"
              onClick={() =>
                onComplete?.({
                  ...report,
                  id: research.id,
                  title: research.title,
                  status: "Done",
                  research_status: "completed",
                })
              }
            >
              View Research Report <span>→</span>
            </button>
          ) : (
            <button className="rp-cancel-btn" onClick={onCancel}>
              ← Back
            </button>
          )}
        </div>

        <div
          className="rp-progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className="rp-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="rp-progress-footer">
          <span>{progressPercent}% completed</span>
          <span>{isAllDone ? "All tasks completed" : isFailed ? "Research stopped" : "Processing..."}</span>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="rp-card rp-stepper-card">
        <div className="rp-section-heading">
          <div>
            <h2 className="rp-section-title">Research workflow</h2>
            <p className="rp-section-subtitle">
              Follow each stage of your AI research process.
            </p>
          </div>
          <span className="rp-workflow-tag">AI WORKFLOW</span>
        </div>

        <div className="rp-stepper">
          {workflowSteps.map((item, index) => {
            const done = currentIndex > index;
            const active = currentIndex === index && !isFailed;

            return (
              <React.Fragment key={item}>
                <div className="rp-step">
                  <div
                    className={`rp-step-circle ${
                      done ? "completed" : active ? "active" : "pending"
                    }`}
                  >
                    {done ? "✓" : active ? <span className="rp-step-spinner" /> : index + 1}
                  </div>

                  <div className="rp-step-label">{item}</div>

                  <div className="rp-step-sub">
                    {done ? "Completed" : active ? "In progress" : "Waiting"}
                  </div>
                </div>

                {index !== 3 && (
                  <div className={`rp-step-line ${done ? "completed" : ""}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* BOTTOM SECTION */}
      <div className="rp-bottom-grid">
        {/* AGENT ACTIVITY */}
        <section className="rp-card rp-activity-card">
          <div className="rp-card-heading">
            <div>
              <h2 className="rp-section-title">Agent activity</h2>
              <p className="rp-section-subtitle">
                Monitor the progress of your AI agents.
              </p>
            </div>
            <span className="rp-agent-count">04 AGENTS</span>
          </div>

          <div className="rp-agent-list">
            {agents.map((agent, index) => {
              const agentStatus = getAgentStatus(agent);

              return (
                <div className="rp-agent-row" key={agent.name}>
                  <div className="rp-agent-left">
                    <div className={`rp-agent-icon ${agentStatus.className}`}>
                      {agentStatus.status === "Completed"
                        ? "✓"
                        : agentStatus.status === "Working"
                        ? <span className="rp-agent-spinner" />
                        : index + 1}
                    </div>

                    <div className="rp-agent-details">
                      <div className="rp-agent-name">{agent.name}</div>
                      <div className="rp-agent-desc">{agent.desc}</div>
                    </div>
                  </div>

                  <span className={`status-pill ${agentStatus.className}`}>
                    {agentStatus.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="rp-right-column">
          <div className="rp-mini-stats">
            <div className="rp-card rp-mini-card">
              <div className="rp-mini-top">
                <div className="rp-mini-icon">⌕</div>
                <span className="rp-mini-trend">SOURCES</span>
              </div>
              <span className="rp-mini-label">Sources found</span>
              <span className="rp-mini-value">{sourcesCount}</span>
              <span className="rp-mini-note">Research references</span>
            </div>

            <div className="rp-card rp-mini-card">
              <div className="rp-mini-top">
                <div className="rp-mini-icon">✓</div>
                <span className="rp-mini-trend">VERIFIED</span>
              </div>
              <span className="rp-mini-label">Verified claims</span>
              <span className="rp-mini-value">{verifiedCount}</span>
              <span className="rp-mini-note">Checked research claims</span>
            </div>
          </div>

          {/* ACTIVITY FEED */}
          <section className="rp-card rp-feed-card">
            <div className="rp-card-heading">
              <div>
                <h2 className="rp-section-title">Activity feed</h2>
                <p className="rp-section-subtitle">
                  Latest backend updates.
                </p>
              </div>

              <span className="rp-live-indicator">
                <span className="rp-live-dot" />
                LIVE
              </span>
            </div>

            <div className="rp-feed-list">
              <div className="rp-feed-item">
                <span className="rp-feed-icon">●</span>
                <div>
                  <div className="rp-feed-heading">Current status</div>
                  <div className="rp-feed-text">
                    {research.message || "Waiting for updates"}
                  </div>
                </div>
              </div>

              <div className="rp-feed-item">
                <span className="rp-feed-icon">◈</span>
                <div>
                  <div className="rp-feed-heading">Research stage</div>
                  <div className="rp-feed-text">
                    {research.stage || "Queued"}
                  </div>
                </div>
              </div>

              <div className="rp-feed-item">
                <span className="rp-feed-icon">↗</span>
                <div>
                  <div className="rp-feed-heading">Overall progress</div>
                  <div className="rp-feed-text">
                    {progressPercent}% completed
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <section className="rp-card rp-error-card">
          <div className="rp-error-icon">!</div>
          <div className="rp-error-content">
            <h2 className="rp-section-title">Something went wrong</h2>
            <p>{error}</p>
            <button className="rp-cancel-btn" onClick={onCancel}>
              Back to Dashboard
            </button>
          </div>
        </section>
      )}
    </div>
  );
}