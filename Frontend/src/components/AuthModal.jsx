import { useEffect, useRef, useState } from 'react';
import { MailCheck, X } from 'lucide-react';
import GoogleButton from './GoogleButton';
import {
  loginUser,
  registerUser,
  pendingSignup,
  rememberSignup,
  resendEmail,
  verifyEmail,
} from '../api/client';
import './authModal.css';

export default function AuthModal({
  ticket,
  onVerified,
  onClose,
  onSuccess,
  onGoogle,
  googleBusy,
  error,
  setError,
}) {
  const dialog = useRef(null);
  const [pending, setPending] = useState(pendingSignup);
  const [mode, setMode] = useState(ticket ? 'confirm' : pending && !error ? 'inbox' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(pending?.email || '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil(((pending?.resendAt || 0) - Date.now()) / 1000)),
  );
  const loading = busy || googleBusy;
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  function switchTo(next) {
    setPassword('');
    setError('');
    setMode(next);
    setSent(false);
  }
  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'register' || mode === 'inbox') {
        const result =
          mode === 'register'
            ? await registerUser({ name, email, password })
            : await resendEmail(pending.browser);
        if (!result.browser || !result.email)
          throw new Error('Could not start verification. Please try again.');
        rememberSignup(result);
        setPending(result);
        setEmail(result.email);
        setPassword('');
        setSent(mode === 'inbox');
        setSeconds(60);
        setMode('inbox');
        return;
      }
      if (mode === 'confirm') {
        const user = await verifyEmail(ticket, password);
        onSuccess(user);
        onVerified();
      } else {
        const result = await loginUser({ email, password });
        if (!result.token) throw new Error('Sign-in failed.');
        localStorage.setItem('geokit_token', result.token);
        onSuccess(result.user);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Please try again.');
      if (mode === 'inbox' && [410, 503].includes(err.status)) setMode('register');
    } finally {
      setBusy(false);
    }
  }
  const signup = mode === 'register',
    inbox = mode === 'inbox',
    confirm = mode === 'confirm';
  return (
    <dialog
      ref={dialog}
      data-lenis-prevent
      className="account-dialog"
      aria-labelledby="account-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onClose();
      }}
    >
      <button aria-label="Close modal" className="account-close" onClick={onClose} disabled={loading}>
        <X size={20} />
      </button>
      {inbox && <MailCheck color="#a9f6cf" size={38} />}
      <h2 id="account-title">
        {inbox
          ? 'Check your email'
          : confirm
            ? 'Finish signing in'
            : signup
              ? 'Create your account'
              : 'Sign in to Tilzo Labs'}
      </h2>
      {inbox ? (
        <div aria-live="polite">
          <p>
            {sent ? 'We sent a new link to' : 'We sent a verification link to'} <strong>{email}</strong>.
          </p>
          <p>
            Click <strong>Verify email and sign in</strong> within 30 minutes. Open it in this browser to sign
            in automatically.
          </p>
          <p>Can’t find it? Check your spam folder.</p>
        </div>
      ) : confirm ? (
        <p>
          You opened the link in a different browser. Enter the password you chose when creating your account.
        </p>
      ) : (
        <>
          <GoogleButton loading={loading} onClick={onGoogle} />
          <div className="account-divider">or use your email</div>
        </>
      )}
      <form onSubmit={submit}>
        {signup && (
          <label>
            Full name
            <input
              required
              autoComplete="name"
              maxLength={100}
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        {!inbox && !confirm && (
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              maxLength={254}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        {!inbox && (
          <label>
            Password
            <input
              type="password"
              required
              autoComplete={signup ? 'new-password' : 'current-password'}
              minLength={signup ? 8 : 6}
              maxLength={256}
              placeholder={signup ? 'At least 8 characters' : 'Password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        {error && <div role="alert">{error}</div>}
        <button type="submit" disabled={loading || (inbox && seconds > 0)} className="account-submit">
          {loading
            ? 'Please wait…'
            : inbox
              ? seconds
                ? 'Resend email in ' + seconds + 's'
                : 'Resend email'
              : signup
                ? 'Create account'
                : confirm
                  ? 'Verify email and sign in'
                  : 'Sign in'}
        </button>
      </form>
      <div className="account-links">
        {inbox && (
          <button disabled={loading} onClick={() => switchTo('register')}>
            Change email
          </button>
        )}
        {mode === 'login' ? (
          <>
            New to Tilzo Labs?{' '}
            <button disabled={loading} onClick={() => switchTo('register')}>
              Create account
            </button>
          </>
        ) : (
          <>
            {signup && 'Already have an account? '}
            <button disabled={loading} onClick={() => switchTo('login')}>
              Sign in
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
