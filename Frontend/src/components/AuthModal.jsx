import React, { useState } from 'react';
import { X } from 'lucide-react';
import { loginGoogle, loginUser, registerUser } from '../api/client';

export default function AuthModal({ open, onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const authenticate = async (google = false) => {
    setError('');
    setLoading(true);
    try {
      const res = google
        ? await loginGoogle()
        : mode === 'register'
          ? await registerUser({ name, email, password })
          : await loginUser({ email, password });
      localStorage.setItem('geokit_token', res.token);
      setPassword('');
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="GeoMotion Account Authentication"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(9, 10, 12, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '410px',
          maxHeight: '100%',
          overflowY: 'auto',
          background: '#15181D',
          border: '1px solid #292E36',
          borderRadius: '12px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#F4F5F6' }}>
            {mode === 'login' ? 'Sign in to GeoMotion' : 'Create GeoMotion Account'}
          </h2>
          <button
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
            style={{ background: 'transparent', border: 'none', color: '#9299A5', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => authenticate(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            width: '100%',
            height: 42,
            border: 0,
            borderRadius: 8,
            background: '#fff',
            color: '#1f1f1f',
            fontSize: 14,
            fontWeight: 500,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
            />
            <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z" />
            <path
              fill="#EA4335"
              d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
            />
          </svg>
          Continue with Google
        </button>
        <div style={{ textAlign: 'center', color: '#a5acb7', margin: '14px 0', fontSize: 12 }}>
          or use your email
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            authenticate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          {mode === 'register' && (
            <input
              type="text"
              required
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#101216',
                border: '1px solid #292E36',
                color: '#F4F5F6',
                fontSize: '13px',
              }}
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#101216',
              border: '1px solid #292E36',
              color: '#F4F5F6',
              fontSize: '13px',
            }}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#101216',
              border: '1px solid #292E36',
              color: '#F4F5F6',
              fontSize: '13px',
            }}
          />

          {error && (
            <div
              role="alert"
              style={{
                fontSize: '12px',
                color: '#FCA5A5',
                background: 'rgba(239,68,68,0.1)',
                padding: '8px 10px',
                borderRadius: '6px',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-accent"
            style={{ padding: '10px', borderRadius: '8px', fontSize: '13px', marginTop: '4px' }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '14px', textAlign: 'center', fontSize: '12px', color: '#9299A5' }}>
          {mode === 'login' ? (
            <>
              New to GeoMotion?{' '}
              <button
                disabled={loading}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#C5F36A',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                disabled={loading}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#C5F36A',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
