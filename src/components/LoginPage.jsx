import React, { useState, useRef, useEffect } from 'react';
import { useFleet } from '../context/FleetContext';
import {
  Eye,
  EyeOff,
  Sun,
  Moon,
  Monitor,
  Check,
  ArrowUpRight,
  ShieldCheck,
  Wrench,
  Car
} from 'lucide-react';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor }
];

const QUICK_ROLES = [
  { id: 'DIRECTOR', label: 'Director', Icon: ShieldCheck },
  { id: 'MECHANIC', label: 'Mechanic', Icon: Wrench },
  { id: 'DRIVER', label: 'Driver', Icon: Car }
];

const SHOWCASE_URL = '/landing/index.html';

export const LoginPage = () => {
  const { settings, setThemeMode, login } = useFleet();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [accessHintOpen, setAccessHintOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const themeRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (themeRef.current && !themeRef.current.contains(e.target)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentTheme = settings?.themeMode || 'system';
  const ActiveThemeIcon =
    currentTheme === 'dark' ? Moon : currentTheme === 'light' ? Sun : Monitor;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMsg('Please enter your Employee ID or email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password to continue.');
      return;
    }
    setErrorMsg('');
    login({
      identifier: cleanId,
      role: 'DIRECTOR',
      remember: rememberMe
    });
  };

  const handleQuickPreview = (roleId) => {
    setErrorMsg('');
    login({
      identifier:
        roleId === 'DIRECTOR'
          ? 'director@cotelco.ph'
          : roleId === 'MECHANIC'
          ? 'mechanic@cotelco.ph'
          : 'driver@cotelco.ph',
      role: roleId,
      remember: rememberMe
    });
  };

  return (
    <div className="login-page-shell">
      {/* Top-Right Utility Header Strip */}
      <header className="login-topbar">
        <a
          href={SHOWCASE_URL}
          className="login-overview-pill"
        >
          <span>Platform Overview</span>
          <ArrowUpRight size={14} />
        </a>

        <div className="relative-container" ref={themeRef}>
          <button
            type="button"
            className="topbar-icon-btn login-theme-btn"
            onClick={() => setThemeOpen((o) => !o)}
            aria-expanded={themeOpen}
            aria-haspopup="menu"
            aria-label="Switch color theme"
            title={`Theme: ${currentTheme.charAt(0).toUpperCase() + currentTheme.slice(1)}`}
          >
            <ActiveThemeIcon size={17} />
          </button>

          {themeOpen && (
            <div className="topbar-dropdown-panel theme-dropdown" role="menu" aria-label="Color theme">
              {THEME_OPTIONS.map(({ id, label, Icon }) => {
                const isActive = currentTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    className={`theme-option-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      if (setThemeMode) setThemeMode(id);
                      setThemeOpen(false);
                    }}
                  >
                    <span className="theme-option-left">
                      <Icon size={15} />
                      <span>{label}</span>
                    </span>
                    {isActive && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Centered Floating Bento Card */}
      <main className="login-main-center">
        <section className="login-bento-card" aria-labelledby="login-heading">
          {/* Brand Header */}
          <div className="login-brand-header">
            <div className="login-brand-mark" aria-label="VELO X">
              <span className="login-velo-wordmark">VELO</span>
              <svg width="30" height="27" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                <path
                  d="M10 8L28 28L10 48H21L34 33L47 48H58L39 28L57 8H46L34 22L21 8H10Z"
                  fill="url(#login-velox-grad)"
                />
                <path
                  d="M23 28C23 21.9 27.9 17 34 17C38.4 17 42.2 19.6 44 23.3"
                  stroke="#D4ED31"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path d="M34 28L41 21" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
                <circle cx="34" cy="28" r="2.8" fill="#D4ED31" />
                <path d="M51 22L46 31H52L48 41L58 29H52L56 22H51Z" fill="#FBBF24" />
                <defs>
                  <linearGradient id="login-velox-grad" x1="10" y1="8" x2="58" y2="48" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#38BDF8" />
                    <stop offset="1" stopColor="#0EA5E9" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <h1 id="login-heading" className="login-title">Sign in to VELO X</h1>
            <p className="login-subtitle">COTELCO Fleet &amp; Generator Operations</p>
          </div>

          {/* Sign-In Form */}
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <label htmlFor="login-identifier" className="login-label">
                Employee ID or Email
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                className="login-input"
                placeholder="e.g. EMP-2018-042 or name@cotelco.ph"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password" className="login-label">
                Password
              </label>
              <div className="login-password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="login-input login-password-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="login-meta-row">
              <label className="login-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="login-helper-link"
                onClick={() => setAccessHintOpen((v) => !v)}
              >
                Need access?
              </button>
            </div>

            {accessHintOpen && (
              <div className="login-info-note" role="status">
                Fleet accounts are provisioned by COTELCO Operations IT. For demo testing, use any quick-preview role below.
              </div>
            )}

            {errorMsg && (
              <div className="login-error-note" role="alert">
                {errorMsg}
              </div>
            )}

            <button type="submit" className="login-submit-btn">
              Sign In
            </button>
          </form>

          {/* Role Quick-Preview Divider & Pills */}
          <div className="login-divider" aria-hidden="true">
            <span>Or quick-preview as</span>
          </div>

          <div className="login-quick-roles" role="group" aria-label="Quick preview by role">
            {QUICK_ROLES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className="login-role-pill"
                onClick={() => handleQuickPreview(id)}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Centered Footer */}
      <footer className="login-footer">
        <span>VELO X &bull; Powering Cotabato</span>
        <span className="login-footer-sep" aria-hidden="true">&middot;</span>
        <a
          href={SHOWCASE_URL}
          className="login-footer-link"
        >
          About VELO X
          <ArrowUpRight size={12} />
        </a>
      </footer>
    </div>
  );
};
