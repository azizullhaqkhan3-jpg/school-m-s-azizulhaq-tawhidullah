import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function Login() {
  const { login, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  useEffect(() => {
    if (lockoutSeconds === 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setLockoutSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!formData.email || !formData.password) {
      setError(t("loginError"));
      return;
    }

    if (formData.password.length < 8) {
      setError(t("passwordTooShort"));
      return;
    }

    try {
      setLoading(true);

      const response = await login(
        formData.email,
        formData.password
      );

      if (response.user.role === "ADMIN") {
        navigate("/dashboard");
      } else if (response.user.role === "TEACHER") {
        navigate("/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      if (error.response?.status === 429) {
        setLockoutSeconds(error.response.data.retryAfterSeconds || 30);
        setError(t("loginLocked"));
      } else {
        setError(
          error.response?.data?.message || t("loginFailed")
        );
      }
    } finally {
      setFormData({ email: "", password: "" });
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="brand-icon">🎓</div>

          <h1>{t("appName")}</h1>

          <p>
            Manage your school smarter, faster and better.
          </p>

          <div className="login-features">
            <div>✓ {t("featuresStudent")}</div>
            <div>✓ {t("featuresTeacher")}</div>
            <div>✓ {t("featuresAttendance")}</div>
            <div>✓ {t("featuresSecure")}</div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-header">
            <span className="welcome-label">{t("welcomeLabel").toUpperCase()}</span>

            <h2>{t("signIn")}</h2>

            <p>
              {t("signInSubtitle")}
            </p>
          </div>

          {error && (lockoutSeconds > 0 || !error.includes("{seconds}")) && (
            <div className="error-message">
              {error.includes("{seconds}")
                ? error.replace("{seconds}", lockoutSeconds)
                : error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">{t("emailAddress")}</label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your Email"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">{t("password")}</label>

              <div className="password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? t("hide") : t("show")}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember-me">
                <input type="checkbox" />
                <span>{t("rememberMe")}</span>
              </label>

              <button
                type="button"
                className="forgot-password"
                onClick={() =>
                  alert(t("passwordRecovery"))
                }
              >
                {t("forgotPassword")}
              </button>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading || lockoutSeconds > 0}
            >
              {loading
                ? t("signingIn")
                : lockoutSeconds > 0
                  ? t("loginLocked").replace("{seconds}", lockoutSeconds)
                  : t("signInButton")}
            </button>
          </form>

          <div className="login-footer">
            <span>School Management System</span>
            <span>•</span>
            <span>Secure Access</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;