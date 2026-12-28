
import React from "react";
import "./Home.css";

function Home({ onLogin, onRegister }) {
  const agents = [
    {
      icon: "🧭",
      name: "Planner Agent",
      description: "Organizes the research workflow and plans the tasks."
    },
    {
      icon: "🔎",
      name: "Research Agent",
      description: "Collects information relevant to the research topic."
    },
    {
      icon: "✍️",
      name: "Writer Agent",
      description: "Transforms research information into structured content."
    },
    {
      icon: "🧐",
      name: "Critic Agent",
      description: "Reviews the generated content and identifies improvements."
    },
    {
      icon: "✨",
      name: "Improver Agent",
      description: "Refines the content based on review feedback."
    },
    {
      icon: "📄",
      name: "Summarizer & Verifier",
      description: "Helps summarize and verify the research output."
    }
  ];

  const technologies = [
    ["⚛️", "React", "Frontend"],
    ["🐍", "Python", "Core Language"],
    ["⚡", "FastAPI", "Backend API"],
    ["🍃", "MongoDB", "Database"],
    ["🧠", "Sentence Transformers", "Embeddings"],
    ["🔍", "FAISS", "Vector Search"],
    ["🤖", "OpenRouter", "LLM Integration"]
  ];

  const faqs = [
    {
      question: "What is SmartResearch AI?",
      answer:
        "SmartResearch AI is an AI-powered research assistance platform designed to help users explore topics, process information, and prepare structured research outputs."
    },
    {
      question: "How does the multi-agent system work?",
      answer:
        "Different AI agents handle tasks such as planning, researching, writing, reviewing, improving, summarizing, and verification as part of the research workflow."
    },
    {
      question: "Can I access my previous research?",
      answer:
        "The application provides a research workspace with history and report sections for accessing saved research sessions."
    },
    {
      question: "Can I generate research reports?",
      answer:
        "Yes. The research workflow supports generating structured research output and PDF reports."
    },
    {
      question: "Do I need an account?",
      answer:
        "Create an account or sign in to access your personal research workspace."
    }
  ];

  return (
    <div className="home-page">

      {/* NAVBAR */}
      <header className="home-navbar">
        <a href="#home" className="home-brand">
          <span className="home-logo">SR</span>
          <span>
            <strong>SmartResearch</strong>
            <small>ARTIFICIAL INTELLIGENCE</small>
          </span>
        </a>

        <nav className="home-nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#architecture">Architecture</a>
          <a href="#technology">Technology</a>
          <a href="#faq">FAQ</a>
        </nav>

        <div className="home-nav-actions">
          <button className="home-login-btn" onClick={onLogin}>
            Sign In
          </button>
          <button className="home-primary-btn nav-cta" onClick={onRegister}>
            Get Started <span>↗</span>
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="home-hero" id="home">
        <div className="hero-glow hero-glow-one"></div>
        <div className="hero-glow hero-glow-two"></div>

        <div className="hero-content">
          <div className="hero-tag">
            <span className="live-dot"></span>
            AI-POWERED RESEARCH ASSISTANCE
          </div>

          <h1>
            Research Smarter.
            <br />
            <span>Discover More.</span>
          </h1>

          <p>
            Turn your research questions into meaningful insights.
            Explore topics, analyze information, and create structured
            research outputs with your intelligent AI research assistant.
          </p>

          <div className="hero-buttons">
            <button className="home-primary-btn hero-cta" onClick={onRegister}>
              Start Researching <span>→</span>
            </button>

            <button className="home-secondary-btn" onClick={onLogin}>
              Sign In to Workspace
            </button>
          </div>

          <div className="hero-trust">
            <span>✦ Multi-Agent Workflow</span>
            <span>✦ AI-Powered Analysis</span>
            <span>✦ Research Workspace</span>
          </div>
        </div>

        {/* AI VISUAL */}
        <div className="hero-visual">
          <div className="visual-orbit orbit-one"></div>
          <div className="visual-orbit orbit-two"></div>

          <div className="visual-core">
            <span>✦</span>
            <strong>AI</strong>
            <small>RESEARCH ENGINE</small>
          </div>

          <div className="floating-node node-one">
            <span>🧭</span>
            <small>Planning</small>
          </div>

          <div className="floating-node node-two">
            <span>🔎</span>
            <small>Research</small>
          </div>

          <div className="floating-node node-three">
            <span>✍️</span>
            <small>Writing</small>
          </div>

          <div className="floating-node node-four">
            <span>📊</span>
            <small>Insights</small>
          </div>

          <div className="visual-caption">
            <span className="live-dot"></span>
            Intelligent research workflow
          </div>
        </div>
      </section>

      {/* INTRO STRIP */}
      <section className="home-intro-strip">
        <div>
          <strong>One workspace.</strong>
          <span> Multiple intelligent research tasks.</span>
        </div>
        <span className="intro-decoration">✦ ✦ ✦</span>
      </section>

      {/* ABOUT */}
      <section className="home-section about-section" id="about">
        <div className="section-heading">
          <span className="section-kicker">ABOUT THE PLATFORM</span>
          <h2>
            Your research journey,
            <br />
            <span>made more intelligent.</span>
          </h2>
          <p>
            SmartResearch AI brings research assistance, AI-powered
            processing, summaries, and report generation together
            in one organized workspace.
          </p>
        </div>

        <div className="about-grid">
          <div className="about-card about-card-large">
            <div className="about-icon">✦</div>
            <h3>From questions to insights</h3>
            <p>
              Start with a research topic and use the AI research
              workflow to organize information and create structured output.
            </p>
            <div className="about-decoration">AI</div>
          </div>

          <div className="about-card">
            <div className="about-icon">🧠</div>
            <h3>Intelligent processing</h3>
            <p>
              Combine AI language models and retrieval-based
              context to support research tasks.
            </p>
          </div>

          <div className="about-card">
            <div className="about-icon">📚</div>
            <h3>Organized workspace</h3>
            <p>
              Keep research sessions and reports organized
              in your workspace.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="home-section features-section" id="features">
        <div className="section-heading">
          <span className="section-kicker">WHAT YOU CAN DO</span>
          <h2>
            Everything you need
            <br />
            <span>to research efficiently.</span>
          </h2>
          <p>
            Explore the core capabilities of the SmartResearch AI platform.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-icon">🔎</div>
            <h3>Smart Research</h3>
            <p>
              Explore a topic and gather relevant research information
              through the research workflow.
            </p>
            <span className="feature-number">01</span>
          </article>

          <article className="feature-card">
            <div className="feature-icon">🧠</div>
            <h3>AI Analysis</h3>
            <p>
              Process information and develop useful insights
              with AI-assisted analysis.
            </p>
            <span className="feature-number">02</span>
          </article>

          <article className="feature-card">
            <div className="feature-icon">📝</div>
            <h3>Content Generation</h3>
            <p>
              Convert research information into organized
              and readable content.
            </p>
            <span className="feature-number">03</span>
          </article>

          <article className="feature-card">
            <div className="feature-icon">📄</div>
            <h3>Report Generation</h3>
            <p>
              Generate structured research reports and
              access report output.
            </p>
            <span className="feature-number">04</span>
          </article>

          <article className="feature-card">
            <div className="feature-icon">💬</div>
            <h3>Research Assistant</h3>
            <p>
              Work with the research assistant to explore
              follow-up questions and ideas.
            </p>
            <span className="feature-number">05</span>
          </article>

          <article className="feature-card">
            <div className="feature-icon">🗂️</div>
            <h3>Research History</h3>
            <p>
              Keep track of previous research sessions
              in your personal workspace.
            </p>
            <span className="feature-number">06</span>
          </article>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-section workflow-section" id="workflow">
        <div className="section-heading">
          <span className="section-kicker">SIMPLE WORKFLOW</span>
          <h2>
            From topic to
            <br />
            <span>research report.</span>
          </h2>
        </div>

        <div className="workflow-grid">
          <div className="workflow-step">
            <span className="step-number">01</span>
            <div className="step-icon">💡</div>
            <h3>Enter a Topic</h3>
            <p>Choose the subject you want to explore.</p>
          </div>

          <div className="workflow-connector">→</div>

          <div className="workflow-step">
            <span className="step-number">02</span>
            <div className="step-icon">🤖</div>
            <h3>AI Processing</h3>
            <p>AI agents work through the research tasks.</p>
          </div>

          <div className="workflow-connector">→</div>

          <div className="workflow-step">
            <span className="step-number">03</span>
            <div className="step-icon">✨</div>
            <h3>Review Insights</h3>
            <p>Explore summaries and generated content.</p>
          </div>

          <div className="workflow-connector">→</div>

          <div className="workflow-step">
            <span className="step-number">04</span>
            <div className="step-icon">📄</div>
            <h3>Get Your Report</h3>
            <p>Access your structured research output.</p>
          </div>
        </div>
      </section>

      {/* ARCHITECTURE */}
      <section className="home-section architecture-section" id="architecture">
        <div className="section-heading">
          <span className="section-kicker">BEHIND THE INTELLIGENCE</span>
          <h2>
            A collaborative
            <br />
            <span>multi-agent architecture.</span>
          </h2>
          <p>
            Specialized agents contribute different tasks
            throughout the research workflow.
          </p>
        </div>

        <div className="architecture-flow">
          <div className="architecture-input">
            <span>💡</span>
            <strong>Research Topic</strong>
            <small>User Input</small>
          </div>

          <div className="architecture-line">↓</div>

          <div className="agent-grid">
            {agents.map((agent, index) => (
              <article className="agent-card" key={agent.name}>
                <span className="agent-index">
                  AGENT 0{index + 1}
                </span>
                <div className="agent-icon">{agent.icon}</div>
                <h3>{agent.name}</h3>
                <p>{agent.description}</p>
              </article>
            ))}
          </div>

          <div className="architecture-line">↓</div>

          <div className="architecture-output">
            <span>📄</span>
            <div>
              <strong>Research Output</strong>
              <small>Summary · Insights · Report</small>
            </div>
          </div>
        </div>
      </section>

      {/* DASHBOARD PREVIEW */}
      <section className="home-section dashboard-section" id="dashboard">
        <div className="section-heading">
          <span className="section-kicker">YOUR RESEARCH WORKSPACE</span>
          <h2>
            All your research,
            <br />
            <span>in one place.</span>
          </h2>
          <p>
            A preview of the organized workspace available after signing in.
          </p>
        </div>

        <div className="dashboard-preview">
          <div className="preview-sidebar">
            <div className="preview-brand">
              <span>SR</span> SmartResearch
            </div>
            <div className="preview-nav active">▦ Dashboard</div>
            <div className="preview-nav">＋ New Research</div>
            <div className="preview-nav">◷ History</div>
            <div className="preview-nav">▤ Reports</div>
            <div className="preview-nav">⚙ Settings</div>
            <div className="preview-profile">
              <span>GU</span>
              <div>
                <strong>Research User</strong>
                <small>Workspace</small>
              </div>
            </div>
          </div>

          <div className="preview-main">
            <div className="preview-topbar">
              <span>Overview / Dashboard</span>
              <span className="preview-status">● Workspace Preview</span>
            </div>

            <div className="preview-welcome">
              <div>
                <h3>Welcome to your workspace</h3>
                <p>Manage your research activities in one place.</p>
              </div>
              <span className="preview-new-btn">＋ New Research</span>
            </div>

            <div className="preview-stats">
              <div>
                <small>Research Sessions</small>
                <strong>05</strong>
                <span>Sample preview</span>
              </div>
              <div>
                <small>Completed Reports</small>
                <strong>03</strong>
                <span>Sample preview</span>
              </div>
              <div>
                <small>Active Tasks</small>
                <strong>02</strong>
                <span>Sample preview</span>
              </div>
            </div>

            <div className="preview-table">
              <div className="preview-table-heading">
                <strong>Recent Research</strong>
                <span>View all →</span>
              </div>

              <div className="preview-row">
                <span>Solar Energy Research</span>
                <span className="preview-done">Completed</span>
              </div>
              <div className="preview-row">
                <span>AI in Healthcare</span>
                <span className="preview-working">Processing</span>
              </div>
              <div className="preview-row">
                <span>Battery Recycling</span>
                <span className="preview-done">Completed</span>
              </div>
            </div>
          </div>
        </div>

        <p className="preview-note">
          *Illustrative dashboard preview. Displayed values and topics are examples.
        </p>
      </section>

      {/* SAMPLE REPORT */}
      <section className="home-section sample-section" id="sample">
        <div className="sample-copy">
          <span className="section-kicker">SAMPLE OUTPUT</span>
          <h2>
            Structured research.
            <br />
            <span>Clear presentation.</span>
          </h2>
          <p>
            Research output can be organized into readable sections
            to help users review the topic, findings, and summary.
          </p>

          <ul className="sample-checklist">
            <li>✓ Research topic and introduction</li>
            <li>✓ Organized research content</li>
            <li>✓ Key insights and summary</li>
            <li>✓ Structured report output</li>
          </ul>

          <button className="home-primary-btn" onClick={onRegister}>
            Create Your Account <span>→</span>
          </button>
        </div>

        <div className="sample-report">
          <div className="report-top">
            <span className="report-logo">SR</span>
            <span>SMARTRESEARCH AI</span>
            <span className="report-type">SAMPLE REPORT</span>
          </div>

          <div className="report-content">
            <span className="report-label">RESEARCH OVERVIEW</span>
            <h3>Artificial Intelligence in Modern Education</h3>
            <p className="report-muted">
              Illustrative sample research report
            </p>

            <div className="report-divider"></div>

            <h4>1. Introduction</h4>
            <p>
              Artificial Intelligence is creating new possibilities
              for learning, teaching, and educational support.
              This sample demonstrates how a research topic can
              be presented in a structured format.
            </p>

            <h4>2. Key Areas</h4>
            <div className="report-tags">
              <span>Personalized Learning</span>
              <span>Learning Analytics</span>
              <span>AI Assistance</span>
            </div>

            <h4>3. Summary</h4>
            <p>
              AI can support educational workflows when applied
              thoughtfully, with attention to quality, privacy,
              and human review.
            </p>
          </div>

          <div className="report-footer">
            <span>SmartResearch AI</span>
            <span>Sample preview · Not a generated report</span>
          </div>
        </div>
      </section>

      {/* TECHNOLOGY */}
      <section className="home-section technology-section" id="technology">
        <div className="section-heading">
          <span className="section-kicker">TECHNOLOGY STACK</span>
          <h2>
            Built with modern
            <br />
            <span>AI technologies.</span>
          </h2>
          <p>
            The platform combines frontend, backend, database,
            and AI technologies.
          </p>
        </div>

        <div className="technology-grid">
          {technologies.map(([icon, name, type]) => (
            <div className="technology-card" key={name}>
              <span className="technology-icon">{icon}</span>
              <div>
                <strong>{name}</strong>
                <small>{type}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="home-section faq-section" id="faq">
        <div className="section-heading">
          <span className="section-kicker">HAVE QUESTIONS?</span>
          <h2>
            Frequently asked
            <br />
            <span>questions.</span>
          </h2>
          <p>Quick answers about SmartResearch AI.</p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => (
            <details className="faq-item" key={faq.question}>
              <summary>
                <span>{faq.question}</span>
                <span className="faq-plus">+</span>
              </summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="home-final-cta">
        <div className="cta-glow"></div>
        <span className="section-kicker">START YOUR RESEARCH JOURNEY</span>
        <h2>
          Ready to research
          <br />
          <span>smarter?</span>
        </h2>
        <p>
          Create your account and explore your AI-powered
          research workspace.
        </p>
        <button className="home-primary-btn hero-cta" onClick={onRegister}>
          Get Started for Free <span>→</span>
        </button>
        <small>Sign in if you already have an account.</small>
      </section>

      {/* FOOTER */}
      <footer className="home-footer">
        <a href="#home" className="home-brand">
          <span className="home-logo">SR</span>
          <span>
            <strong>SmartResearch</strong>
            <small>ARTIFICIAL INTELLIGENCE</small>
          </span>
        </a>

        <p>
          AI-powered research assistance for a more organized
          research workflow.
        </p>

        <div className="footer-links">
          <a href="#features">Features</a>
          <a href="#architecture">Architecture</a>
          <a href="#technology">Technology</a>
          <button onClick={onLogin}>Sign In</button>
        </div>

        <div className="footer-bottom">
          © 2026 SmartResearch AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default Home;
