
import React, { useState } from "react";
import "./Login.css";

const API_URL = "http://127.0.0.1:8000";
function Login({
  onLogin,
  onForgotPassword,
  initialMode = "login"
}) {
  const [isRegister, setIsRegister] = useState(
    initialMode === "register"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: localStorage.getItem("rememberedEmail") || "",
    password: "",
    confirmPassword: "",
  });

  const [rememberMe, setRememberMe] = useState(
    Boolean(localStorage.getItem("rememberedEmail"))
  );

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
    setMessage("");
  };

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();

    const { name, email, password, confirmPassword } = formData;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/api/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Registration failed. Please try again."
        );
      }

      setMessage("Registration successful! Please login.");

      setFormData({
        name: "",
        email: email.trim().toLowerCase(),
        password: "",
        confirmPassword: "",
      });

      setIsRegister(false);
    } catch (err) {
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    const { email, password } = formData;

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Invalid email or password."
        );
      }

      if (!data.access_token || !data.user || !data.user.email) {
        throw new Error("Invalid login response from server.");
      }

      const role = data.user.role || "user";

      sessionStorage.setItem("access_token", data.access_token);

      if (rememberMe) {
        localStorage.setItem("rememberedEmail", data.user.email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", data.user.email);
      localStorage.setItem("userName", data.user.name || "");
      localStorage.setItem("userRole", role);

      if (onLogin) {
        onLogin(data.user.email, role);
      }
    } catch (err) {
      sessionStorage.removeItem("access_token");
      setError(err.message || "Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      setMessage(
        "Please contact the administrator to reset your password."
      );
    }
  };

  const switchMode = () => {
    setIsRegister(!isRegister);
    setShowPassword(false);
    setError("");
    setMessage("");

    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    });
  };

  return (
    <div className="login-page">
      <div className="login-background-shape shape-one"></div>
      <div className="login-background-shape shape-two"></div>

      <div className="login-container">
        <section className="login-left">
          <div className="brand">
            <div className="brand-icon">
              <span>SR</span>
            </div>

            <div>
              <h2>SmartResearch</h2>
              <span className="brand-subtitle">
                ARTIFICIAL INTELLIGENCE
              </span>
            </div>
          </div>

          <div className="left-content">
            <span className="welcome-tag">
              <span className="tag-dot"></span>
              AI POWERED RESEARCH PLATFORM
            </span>

            <h1>
              Research Smarter.
              <br />
              <span>Discover Faster.</span>
            </h1>

            <p>
              Transform your questions into meaningful discoveries.
              Explore ideas, analyze information, and generate
              intelligent research insights with AI.
            </p>

            <div className="feature-list">
              <div className="feature-item">
                <span className="feature-check">✓</span>
                <span>Intelligent research assistance</span>
              </div>

              <div className="feature-item">
                <span className="feature-check">✓</span>
                <span>AI-powered analysis and insights</span>
              </div>

              <div className="feature-item">
                <span className="feature-check">✓</span>
                <span>Organized research workspace</span>
              </div>
            </div>

            <div className="research-decoration">
              <div className="decoration-circle circle-one"></div>
              <div className="decoration-circle circle-two"></div>
              <div className="decoration-center">
                <span>AI</span>
              </div>
              <div className="decoration-line line-one"></div>
              <div className="decoration-line line-two"></div>
              <div className="decoration-line line-three"></div>
              <div className="decoration-dot dot-one"></div>
              <div className="decoration-dot dot-two"></div>
              <div className="decoration-dot dot-three"></div>
            </div>
          </div>

          <div className="left-footer">
            <span>© 2026 SmartResearch AI</span>
            <span>Research Smarter. Discover More.</span>
          </div>
        </section>

        <section className="login-right">
          <div className="form-wrapper">
            <div className="form-top-label">
              <span className="form-top-icon">✦</span>
              YOUR RESEARCH JOURNEY STARTS HERE
            </div>

            <div className="form-heading">
              <span className="small-heading">
                {isRegister ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}
              </span>

              <h2>
                {isRegister ? "Get started today." : "Sign in to continue."}
              </h2>

              <p>
                {isRegister
                  ? "Create your account and explore smarter research."
                  : "Enter your details to access your research workspace."}
              </p>
            </div>

            {error && (
              <div className="form-error">
                <span>!</span>
                {error}
              </div>
            )}

            {message && (
              <div className="form-success">
                <span>✓</span>
                {message}
              </div>
            )}

            <form onSubmit={isRegister ? handleRegister : handleLogin}>
              {isRegister && (
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>

                  <div className="input-wrapper">
                    <span className="input-icon">♙</span>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={handleChange}
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email Address</label>

                <div className="input-wrapper">
                  <span className="input-icon">✉</span>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>

                <div className="input-wrapper">
                  <span className="input-icon">♙</span>

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {isRegister && (
                <div className="form-group">
                  <label htmlFor="confirmPassword">
                    Confirm Password
                  </label>

                  <div className="input-wrapper">
                    <span className="input-icon">♙</span>

                    <input
                      id="confirmPassword"
                      type="password"
                      name="confirmPassword"
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                  </div>
                </div>
              )}

              {!isRegister && (
                <div className="form-options">
                  <label className="remember-option">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>

                  <button
                    type="button"
                    className="forgot-button"
                    onClick={handleForgotPassword}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                  ? "Create Account  →"
                  : "Sign In  →"}
              </button>
            </form>

            <div className="switch-account">
              <span>
                {isRegister
                  ? "Already have an account?"
                  : "Don't have an account?"}
              </span>

              <button
                type="button"
                disabled={loading}
                onClick={switchMode}
              >
                {isRegister ? "Sign In" : "Create account"}
              </button>
            </div>

            <div className="form-security">
              <span>🔒</span>
              Your account and research workspace are protected.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Login;
