import React, { useState } from "react";
import "./NewResearch.css";

export default function NewResearch({ onStartResearch }) {
  const [query, setQuery] = useState("");
  const [sourcesLimit, setSourcesLimit] = useState("15");
  const [verificationLevel, setVerificationLevel] = useState("Thorough");

  const suggestions = [
    {
      icon: "♻",
      title: "Battery Recycling",
      description: "Latest advances in battery recycling",
    },
    {
      icon: "⚡",
      title: "EV Policies",
      description: "Compare EV subsidy policies by state",
    },
    {
      icon: "◷",
      title: "Future of Work",
      description: "Effectiveness of 4-day work weeks",
    },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();

    if (query.trim().length < 3) return;

    if (onStartResearch) {
      onStartResearch({
        title: query.trim(),
        meta: `Just now · Up to ${sourcesLimit} sources`,
        status: "Searching",
        statusClass: "status-searching",
        sourcesLimit,
        verificationLevel,
      });
    }

    setQuery("");
  };

  return (
    <div className="new-research-page">
      <div className="new-research-wrapper">

        {/* Heading */}
        <div className="nr-heading">
          <div className="nr-eyebrow">
            <span className="nr-eyebrow-dot"></span>
            AI RESEARCH WORKSPACE
          </div>

          <h1>
            Turn your questions into
            <span> meaningful discoveries.</span>
          </h1>

          <p>
            Explore ideas, investigate topics, and uncover insights.
            <br />
            Let your AI research agents do the hard work.
          </p>
        </div>

        {/* Research Form */}
        <form className="nr-prompt-card" onSubmit={handleSubmit}>

          <div className="nr-card-top">
            <div className="nr-input-heading">
              <div className="nr-input-icon">✦</div>
              <div>
                <h3>Your research question</h3>
                <p>What would you like to discover today?</p>
              </div>
            </div>

            <span className="nr-ai-badge">AI POWERED</span>
          </div>

          <textarea
            className="nr-input"
            placeholder="Example: Is solar power cheaper than coal power in India right now?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={4}
            maxLength={500}
          />

          <div className="nr-input-bottom">
            <span>✧ Be specific to get more relevant results.</span>
            <span>{query.length} characters</span>
          </div>

          <div className="nr-divider"></div>

          {/* Settings */}
          <div className="nr-settings-heading">
            <div>
              <h3>Research configuration</h3>
              <p>Customize how your research is generated.</p>
            </div>
            <span className="nr-settings-icon">⚙</span>
          </div>

          <div className="nr-settings">

            <div className="nr-setting">
              <label htmlFor="sources">Number of sources</label>
              <select
                id="sources"
                value={sourcesLimit}
                onChange={(e) => setSourcesLimit(e.target.value)}
              >
                <option value="10">Up to 10</option>
                <option value="15">Up to 15</option>
                <option value="25">Up to 25</option>
              </select>
            </div>

            <div className="nr-setting">
              <label htmlFor="verification">Verification level</label>
              <select
                id="verification"
                value={verificationLevel}
                onChange={(e) => setVerificationLevel(e.target.value)}
              >
                <option value="Standard">Standard</option>
                <option value="Thorough">Thorough</option>
                <option value="Deep Audit">Deep Audit</option>
              </select>
            </div>

          </div>

          {/* Footer */}
          <div className="nr-card-footer">
            <div className="nr-private-note">
              <span className="nr-lock-icon">♧</span>
              <div>
                <strong>Ready when you are</strong>
                <small>Your research workspace is ready.</small>
              </div>
            </div>

            <button
              type="submit"
              className="btn-start-research"
              disabled={query.trim().length < 3}
            >
              <span>Start Research</span>
              <span className="nr-button-arrow">→</span>
            </button>
          </div>
        </form>

        {/* Suggestions */}
        <section className="nr-suggestions-section">
          <div className="nr-section-heading">
            <div>
              <h3>Explore research ideas</h3>
              <p>Not sure where to start? Try one of these topics.</p>
            </div>
            <span className="nr-section-label">SUGGESTED TOPICS</span>
          </div>

          <div className="nr-suggestions-grid">
            {suggestions.map((item) => (
              <button
                key={item.title}
                type="button"
                className="nr-suggestion-card"
                onClick={() => setQuery(item.description)}
              >
                <div className="nr-suggestion-icon">{item.icon}</div>

                <div className="nr-suggestion-content">
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>

                <span className="nr-suggestion-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="nr-info-section">

          <div className="nr-info-card">
            <div className="nr-info-icon">⌕</div>
            <div>
              <h4>Intelligent Search</h4>
              <p>Discover relevant information from multiple sources.</p>
            </div>
          </div>

          <div className="nr-info-card">
            <div className="nr-info-icon">✓</div>
            <div>
              <h4>Source Verification</h4>
              <p>Verify information and review supporting evidence.</p>
            </div>
          </div>

          <div className="nr-info-card">
            <div className="nr-info-icon">▤</div>
            <div>
              <h4>Structured Reports</h4>
              <p>Get organized findings in a clear research report.</p>
            </div>
          </div>

        </section>

        <div className="nr-bottom-note">
          <span>✦</span> Research Smarter. Discover More.
        </div>

      </div>
    </div>
  );
}