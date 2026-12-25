
import React, { useState } from "react";
import "./ReportView.css";

const API_URL = "http://127.0.0.1:8000";

export default function ReportView({ reportData, onBack, onAskFollowUp }) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const title = reportData?.title || "Research Report";
  const summary = reportData?.summary || "No summary available.";

  const keyFindings = Array.isArray(reportData?.keyFindings)
    ? reportData.keyFindings
    : [];

  const detailedAnalysis = Array.isArray(reportData?.detailedAnalysis)
    ? reportData.detailedAnalysis
    : typeof reportData?.detailedAnalysis === "string"
    ? reportData.detailedAnalysis.split(/\n\n+/).filter(Boolean)
    : [];

  // SOURCE DATA
  const rawSources = Array.isArray(reportData?.sources)
    ? reportData.sources
    : Array.isArray(reportData?.sourceDetails)
    ? reportData.sourceDetails
    : [];

  const sources = rawSources.map((source, index) => {
    if (typeof source === "string") {
      return {
        id: index,
        title: "Research Source",
        link: "",
        snippet: source,
        domain: "",
      };
    }

    const link = source?.link || source?.url || "";

    let domain = source?.domain || "";

    if (!domain && link) {
      try {
        domain = new URL(link).hostname.replace(/^www\./, "");
      } catch {
        domain = "";
      }
    }

    return {
      id: source?.id ?? index,
      title: source?.title || source?.name || "Research Source",
      link,
      snippet: source?.snippet || source?.description || "",
      domain,
    };
  });

  // CLAIM VERIFICATION
  const verification =
    reportData?.verifiedClaims ||
    reportData?.claimVerification ||
    reportData?.verification ||
    {};

  const verifiedItems = Array.isArray(verification)
    ? verification
    : Array.isArray(verification?.verified)
    ? verification.verified
    : Array.isArray(verification?.verified_claims)
    ? verification.verified_claims
    : Array.isArray(verification?.verifiedClaims)
    ? verification.verifiedClaims
    : [];

  const unverifiedItems = Array.isArray(verification?.unverified)
    ? verification.unverified
    : Array.isArray(verification?.unverified_claims)
    ? verification.unverified_claims
    : [];

  const contradictions = Array.isArray(verification?.contradictions)
    ? verification.contradictions
    : [];

  const explicitVerifiedCount =
    typeof verification?.verified_count === "number"
      ? verification.verified_count
      : typeof verification?.verifiedCount === "number"
      ? verification.verifiedCount
      : typeof reportData?.verifiedClaimsCount === "number"
      ? reportData.verifiedClaimsCount
      : null;

  const verifiedCount =
    verifiedItems.length > 0
      ? verifiedItems.length
      : explicitVerifiedCount ?? 0;

  const hasVerification =
    verifiedItems.length > 0 ||
    unverifiedItems.length > 0 ||
    contradictions.length > 0;

  // CONFIDENCE
  const confidenceData = reportData?.confidence;

  const rawConfidence =
    typeof confidenceData === "number" ||
    typeof confidenceData === "string"
      ? confidenceData
      : confidenceData?.score ??
        reportData?.confidenceScore ??
        reportData?.confidence_score ??
        null;

  const confidenceString = String(rawConfidence ?? "")
    .replace(/\*\*/g, "")
    .trim();

  const scoreMatch =
    confidenceString.match(
      /score\s*[:\-]?\s*(\d+(?:\.\d+)?)(?:\s*\/\s*100)?\s*%?/i
    ) ||
    confidenceString.match(
      /^(\d+(?:\.\d+)?)(?:\s*\/\s*100)?\s*%?/
    );

  const confidence = scoreMatch ? scoreMatch[1] : null;

  const textFromScore = (
    scoreMatch
      ? confidenceString.replace(scoreMatch[0], "")
      : confidenceString
  )
    .replace(/^[\s.,;:\-]*(confidence\s+assessment\s*:)?\s*/i, "")
    .trim();

  const confidenceAssessment =
    reportData?.confidenceAssessment ||
    reportData?.confidence_assessment ||
    confidenceData?.assessment ||
    confidenceData?.explanation ||
    textFromScore;

  const completedDate = reportData?.completedAt
    ? new Date(reportData.completedAt).toLocaleString()
    : "Date unavailable";

  // TEXT FORMAT
  const formatText = (value) => {
    return String(value || "")
      .split(/(\*\*.*?\*\*)/g)
      .map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }

        return part;
      });
  };

  const getItemText = (item) => {
    if (typeof item === "string") return item;

    return (
      item?.text ||
      item?.claim ||
      item?.description ||
      "Details unavailable."
    );
  };

  // DOWNLOAD PDF
  const handleExport = async () => {
    const researchId = reportData?.id;
    const token = sessionStorage.getItem("access_token");

    if (!researchId || !token) {
      setDownloadError(
        "Please login again or reopen this research report."
      );
      return;
    }

    try {
      setDownloading(true);
      setDownloadError("");

      const response = await fetch(
        `${API_URL}/api/research/${researchId}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("PDF download failed. Please try again.");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `${title.replace(/[^a-z0-9]/gi, "_")}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      setDownloadError(error.message || "Unable to download PDF.");
    } finally {
      setDownloading(false);
    }
  };

  // SHARE
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch {
      setDownloadError("Unable to copy the link. Please try again.");
    }
  };

  return (
    <div className="report-wrapper">
      <button className="btn-back-reports" onClick={onBack}>
        <span>←</span> Back to reports
      </button>

      {/* HEADER */}
      <header className="report-header">
        <div className="report-heading-content">
          <div className="report-label">
            <span className="report-label-icon">✦</span>
            SMARTRESEARCH AI / REPORT
          </div>

          <h1 className="report-main-title">{title}</h1>

          <div className="report-meta">
            <span className="report-completed">
              <span className="completed-dot" />
              Completed
            </span>

            <span className="report-meta-divider">·</span>
            <span>{completedDate}</span>

            <span className="report-meta-divider">·</span>
            <span>{sources.length} Sources</span>
          </div>
        </div>

        <div className="report-actions">
          <button
            className="btn-report-secondary"
            onClick={handleExport}
            disabled={downloading}
          >
            <span>↓</span>
            {downloading ? "Downloading..." : "Download PDF"}
          </button>

          <button
            className="btn-report-secondary"
            onClick={handleShare}
          >
            <span>↗</span>
            {copied ? "Copied!" : "Share"}
          </button>

          <button
            className="btn-report-primary"
            onClick={onAskFollowUp}
          >
            Ask follow-up <span>→</span>
          </button>
        </div>
      </header>

      {downloadError && (
        <div className="report-error">
          <span>!</span>
          {downloadError}
        </div>
      )}

      {/* STAT CARDS */}
      <section className="report-stats">
        <div className="report-stat-card">
          <div className="stat-icon stat-purple">⌕</div>
          <div className="stat-info">
            <strong>{sources.length}</strong>
            <span>Research Sources</span>
          </div>
        </div>

        <div className="report-stat-card">
          <div className="stat-icon stat-green">✓</div>
          <div className="stat-info">
            <strong>{verifiedCount}</strong>
            <span>Verified Claims</span>
          </div>
        </div>

        <div className="report-stat-card">
          <div className="stat-icon stat-orange">✦</div>
          <div className="stat-info">
            <strong>
              {confidence !== null ? `${confidence}%` : "—"}
            </strong>
            <span>Confidence Score</span>
          </div>
        </div>
      </section>

      {/* CONFIDENCE ASSESSMENT */}
      {confidenceAssessment && (
        <section className="confidence-assessment-card">
          <div className="confidence-assessment-icon">✦</div>

          <div className="confidence-assessment-content">
            <h3>Confidence Assessment</h3>
            <p>{formatText(confidenceAssessment)}</p>
          </div>
        </section>
      )}

      {/* MAIN REPORT */}
      <div className="report-grid">
        <main className="report-main-content">
          {/* SUMMARY */}
          <section className="report-card summary-card">
            <div className="section-label">
              <span>01</span> OVERVIEW
            </div>

            <h2 className="report-section-heading">
              Executive Summary
            </h2>

            <p className="report-lead-text">
              {formatText(summary)}
            </p>
          </section>

          {/* KEY FINDINGS */}
          <section className="report-card">
            <div className="section-label">
              <span>02</span> DISCOVERIES
            </div>

            <h2 className="report-section-heading">
              Key Findings
            </h2>

            {keyFindings.length > 0 ? (
              <div className="report-findings-list">
                {keyFindings.map((item, index) => (
                  <div className="report-finding-item" key={index}>
                    <span className="finding-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="finding-content">
                      <p className="finding-text">
                        {formatText(getItemText(item))}
                      </p>

                      {item?.citations && (
                        <span className="citation-refs">
                          References:{" "}
                          {Array.isArray(item.citations)
                            ? item.citations.join(", ")
                            : item.citations}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="report-body-text">
                No key findings available.
              </p>
            )}
          </section>

          {/* CLAIM VERIFICATION */}
          {hasVerification && (
            <section className="report-card">
              <div className="section-label">
                <span>03</span> FACT CHECK
              </div>

              <h2 className="report-section-heading">
                Claim Verification
              </h2>

              {verifiedItems.length > 0 && (
                <div className="claim-group">
                  <h3 className="claim-heading verified-heading">
                    <span>✓</span> Verified Claims
                  </h3>

                  {verifiedItems.map((item, index) => (
                    <div className="claim-item" key={index}>
                      <span className="claim-bullet verified-bullet" />
                      <p>{formatText(getItemText(item))}</p>
                    </div>
                  ))}
                </div>
              )}

              {unverifiedItems.length > 0 && (
                <div className="claim-group">
                  <h3 className="claim-heading unverified-heading">
                    <span>!</span> Unverified / Questionable Claims
                  </h3>

                  {unverifiedItems.map((item, index) => (
                    <div className="claim-item" key={index}>
                      <span className="claim-bullet warning-bullet" />
                      <p>{formatText(getItemText(item))}</p>
                    </div>
                  ))}
                </div>
              )}

              {contradictions.length > 0 && (
                <div className="claim-group">
                  <h3 className="claim-heading unverified-heading">
                    <span>↔</span> Contradictions
                  </h3>

                  {contradictions.map((item, index) => (
                    <div className="claim-item" key={index}>
                      <span className="claim-bullet warning-bullet" />
                      <p>{formatText(getItemText(item))}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* DETAILED ANALYSIS */}
          <section className="report-card">
            <div className="section-label">
              <span>{hasVerification ? "04" : "03"}</span>
              IN-DEPTH RESEARCH
            </div>

            <h2 className="report-section-heading">
              Detailed Analysis
            </h2>

            {detailedAnalysis.length > 0 ? (
              detailedAnalysis.map((paragraph, index) => (
                <p
                  className="report-body-text analysis-paragraph"
                  key={index}
                >
                  {formatText(paragraph)}
                </p>
              ))
            ) : (
              <p className="report-body-text">
                No detailed analysis available.
              </p>
            )}
          </section>
        </main>

        {/* SOURCES SIDEBAR */}
        <aside className="report-sidebar">
          <section className="report-card report-sources-card">
            <div className="section-label">REFERENCES</div>

            <h2 className="report-section-heading">
              Research Sources
            </h2>

            <p className="sources-count">
              {sources.length} sources used in this report
            </p>

            <div className="sources-list">
              {sources.length > 0 ? (
                sources.map((source, index) => (
                  <div
                    className="source-row"
                    key={`${source.id}-${index}`}
                  >
                    <span className="source-badge">
                      {index + 1}
                    </span>

                    <div className="source-info">
                      <div className="source-name">
                        {source.title}
                      </div>

                      {source.domain && (
                        <div className="source-domain">
                          {source.domain}
                        </div>
                      )}

                      {source.snippet && (
                        <p className="source-snippet">
                          {source.snippet}
                        </p>
                      )}

                      {source.link &&
                      /^https?:\/\//i.test(source.link) ? (
                        <a
                          className="source-link"
                          href={source.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Visit original source ↗
                        </a>
                      ) : (
                        <div className="source-domain">
                          Original link unavailable
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="report-body-text">
                  No sources available.
                </p>
              )}
            </div>
          </section>

          {/* INFO CARD */}
          <section className="report-card report-info-card">
            <div className="report-info-icon">✦</div>

            <h3>Research complete</h3>

            <p>
              Your AI-generated research report is ready.
              You can download, share, or explore further
              with a follow-up question.
            </p>
          </section>
        </aside>
      </div>

      {/* FOOTER */}
      <footer className="report-footer">
        <span className="footer-brand">
          ✦ SmartResearch AI
        </span>

        <span>Research Smarter. Discover More.</span>
      </footer>
    </div>
  );
}
