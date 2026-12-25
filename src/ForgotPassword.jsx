import React, { useState } from 'react';
import './Login.css';

const API_URL = 'http://127.0.0.1:8000';

export default function ForgotPassword({ onBackToLogin }) {
  const [step, setStep] = useState(1); // Step 1: Email, Step 2: OTP + New Password
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  const postJson = async (path, body) => {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof data.detail === 'string' ? data.detail : 'Please check your details.'
      );
    }

    return data;
  };

  // Step 1: Email वर OTP पाठवा
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      setErrors({ email: 'Please enter a valid email address.' });
      return;
    }

    setBusy(true);

    try {
      const data = await postJson('/api/forgot-password', { email: email.trim() });
      setErrors({});
      setStep(2);
      setStatusMessage({ type: 'success', text: data.message });
    } catch (error) {
      setStatusMessage({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  // Step 2: OTP तपासून password बदला
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    const newErrors = {};
    const strongPasswordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=]).{8,}$/;

    if (otp.length !== 6) {
      newErrors.otp = 'Enter the 6 digit OTP.';
    }

    if (!strongPasswordPattern.test(newPassword)) {
      newErrors.newPassword =
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.';
    }

    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setBusy(true);

    try {
      await postJson('/api/reset-password', {
        email: email.trim(),
        otp,
        new_password: newPassword,
      });

      setStatusMessage({
        type: 'success',
        text: 'Password updated successfully! Redirecting to sign in...',
      });

      setTimeout(onBackToLogin, 1500);
    } catch (error) {
      setStatusMessage({ type: 'error', text: error.message });
      setBusy(false);
    }
  };

  return (
    <div className="login-container">
      {/* Left Purple Banner */}
      <div className="left-panel">
        <div className="left-content">
          <div className="logo-circle"></div>

          <h1 className="brand-title">AI Research Assistant</h1>

          <p className="brand-description">
            Ask a question. Let a team of AI agents search, verify and write the report — with every claim traced to its source.
          </p>

          <div className="stats-container">
            <div className="stat-item">
              <span className="stat-number">10</span>
              <span className="stat-label">AI agents</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">4</span>
              <span className="stat-label">Verification steps</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">100%</span>
              <span className="stat-label">Cited sources</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="right-panel">
        <div className="form-wrapper">
          <h2 className="form-title">
            {step === 1 ? 'Reset password' : 'Set new password'}
          </h2>
          <p className="form-subtitle">
            {step === 1
              ? 'Enter your email to verify your account and reset your password.'
              : 'Choose a strong password for your research account.'}
          </p>

          {statusMessage.text && (
            <div className={`status-banner ${statusMessage.type}`}>
              {statusMessage.text}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="auth-form" noValidate>
              <div className="input-group">
                <label htmlFor="reset-email">College email</label>
                <input
                  id="reset-email"
                  type="email"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors({});
                  }}
                  className={errors.email ? 'input-error' : ''}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="auth-form" noValidate>
              <div className="input-group">
                <label htmlFor="otp">OTP</label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6 digit code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={errors.otp ? 'input-error' : ''}
                />
                {errors.otp && <span className="error-text">{errors.otp}</span>}
              </div>

              <div className="input-group">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (errors.newPassword) setErrors({ ...errors, newPassword: '' });
                  }}
                  className={errors.newPassword ? 'input-error' : ''}
                />
                {errors.newPassword && (
                  <span className="error-text">{errors.newPassword}</span>
                )}
              </div>

              <div className="input-group">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input
                  id="confirm-password"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword)
                      setErrors({ ...errors, confirmPassword: '' });
                  }}
                  className={errors.confirmPassword ? 'input-error' : ''}
                />
                {errors.confirmPassword && (
                  <span className="error-text">{errors.confirmPassword}</span>
                )}
              </div>

              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Please wait...' : 'Update password'}
              </button>
            </form>
          )}

          <p className="signup-text" style={{ marginTop: '28px' }}>
            Remembered your password?{' '}
            <a
              href="#login"
              onClick={(e) => {
                e.preventDefault();
                onBackToLogin();
              }}
            >
              Back to sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}