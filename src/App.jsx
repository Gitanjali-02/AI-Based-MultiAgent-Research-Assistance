
import React, { useState, useEffect } from "react";

import Login from "./Login";
import ForgotPassword from "./ForgotPassword";
import Dashboard from "./Dashboard";
import AdminDashboard from "./AdminDashboard";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [currentPage, setCurrentPage] = useState(
    sessionStorage.getItem("access_token") ? "checking" : "login"
  );

  const [userEmail, setUserEmail] = useState(
    localStorage.getItem("currentUser") || ""
  );

  const [userRole, setUserRole] = useState(
    localStorage.getItem("userRole") || "user"
  );

  const clearSession = () => {
    sessionStorage.removeItem("access_token");

    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("currentUser");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");

    setUserEmail("");
    setUserRole("user");
  };

  // Verify token when application loads
  useEffect(() => {
    const verifyUser = async () => {
      const token = sessionStorage.getItem("access_token");

      if (!token) {
        setCurrentPage("login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401 || response.status === 403) {
          clearSession();
          setCurrentPage("login");
          return;
        }

        if (!response.ok) {
          throw new Error("Server error");
        }

        const data = await response.json();
        const user = data.user;

        const role = user.role || "user";

        setUserEmail(user.email);
        setUserRole(role);

        localStorage.setItem("currentUser", user.email);
        localStorage.setItem("userName", user.name || "");
        localStorage.setItem("userRole", role);
        localStorage.setItem("isLoggedIn", "true");

        setCurrentPage(role === "admin" ? "admin" : "dashboard");

      } catch {
        setCurrentPage("offline");
      }
    };

    verifyUser();
  }, []);

  // After successful login
  const handleLogin = (email, role = "user") => {
    setUserEmail(email);
    setUserRole(role);

    localStorage.setItem("currentUser", email);
    localStorage.setItem("userRole", role);
    localStorage.setItem("isLoggedIn", "true");

    setCurrentPage(role === "admin" ? "admin" : "dashboard");
  };

  // Logout
  const handleLogout = () => {
    clearSession();
    setCurrentPage("login");
  };

  if (currentPage === "checking") {
    return (
      <div className="app-loading">
        <h3>SmartResearch AI</h3>
        <p>Verifying your account...</p>
      </div>
    );
  }

  if (currentPage === "offline") {
    return (
      <div className="app-loading">
        <h3>SmartResearch AI</h3>
        <p>Cannot reach the server.</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      {currentPage === "login" && (
        <Login
          onLogin={handleLogin}
          onForgotPassword={() => setCurrentPage("forgot")}
        />
      )}

      {currentPage === "forgot" && (
        <ForgotPassword
          onBackToLogin={() => setCurrentPage("login")}
        />
      )}

      {currentPage === "dashboard" && (
        <Dashboard
          userEmail={userEmail}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "admin" && (
        <AdminDashboard
          userEmail={userEmail}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}

export default App;
