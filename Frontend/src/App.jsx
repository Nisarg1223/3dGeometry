import AccountMenu from './components/AccountMenu';
import ResponsiveNav from './components/ResponsiveNav';
import { useEffect, useState, useRef } from 'react';
import './bar.css';
import ShareButtons from './components/ShareButtons';
import Editor from './components/Editor';
import AuthModal from './components/AuthModal';
import GoogleButton from './components/GoogleButton';
import { fetchMe, loginGoogle } from './api/client';
import Gallery from './components/Gallery';
import { TEMPLATES } from './templates';

if (location.search.includes('billing=')) {
  const target = sessionStorage.getItem('billing-template');
  if (target && TEMPLATES.some((t) => target === '#' + t.id))
    history.replaceState(null, '', location.pathname + location.search + target);
  sessionStorage.removeItem('billing-template');
}
const fromHash = () => TEMPLATES.find((t) => `#${t.id}` === window.location.hash);

export default function App() {
  const studio = useRef(null);
  const [template, setTemplate] = useState(fromHash);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onHash = () => {
      setTemplate(fromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    if (localStorage.getItem('geokit_token')) {
      let canceled = false,
        timer,
        attempts = 0;
      const refresh = () =>
        fetchMe()
          .then(({ user }) => {
            if (canceled || !localStorage.getItem('geokit_token')) return;
            setUser(user);
            if (
              location.search.includes('billing=success') &&
              user.subscription.tier !== 'pro' &&
              ++attempts < 10
            )
              timer = setTimeout(refresh, 1800);
          })
          .catch(() => {});
      refresh();
      return () => {
        canceled = true;
        clearTimeout(timer);
        window.removeEventListener('hashchange', onHash);
      };
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const continueWithGoogle = async () => {
    setAuthError('');
    setGoogleBusy(true);
    try {
      const result = await loginGoogle();
      localStorage.setItem('geokit_token', result.token);
      setUser(result.user);
      setAuthOpen(false);
    } catch (err) {
      setAuthError(err.message || 'Google sign-in failed. Please try again.');
      setAuthOpen(true);
    } finally {
      setGoogleBusy(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem('geokit_token');
    setUser(null);
  };

  return (
    <>
      <header className="bar">
        <a className="logo" href="#">
          Tilzo Labs
        </a>
        {!template && (
          <input
            type="search"
            placeholder="Search templates"
            aria-label="Search templates"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
        <ResponsiveNav site>
          <a href="#">Explore</a>
          {!user && (
            <>
              <GoogleButton loading={googleBusy} onClick={continueWithGoogle} />
              <button type="button" disabled={googleBusy} onClick={() => setAuthOpen(true)}>
                Sign in
              </button>
            </>
          )}
        </ResponsiveNav>
        <div className={user ? 'bar-actions signed-in' : 'bar-actions'}>
          <ShareButtons
            key={(template?.id || 'home') + (user?.id || 'guest')}
            template={template}
            user={user}
            login={() => setAuthOpen(true)}
            studio={studio}
          />
          {user && <AccountMenu email={user.email} onSignOut={signOut} />}
        </div>
      </header>
      {template ? (
        <Editor studio={studio} key={template.id} template={template} />
      ) : (
        <Gallery query={query} clearSearch={() => setQuery('')} />
      )}
      {authOpen && (
        <AuthModal
          onClose={() => {
            setAuthOpen(false);
            setAuthError('');
          }}
          onSuccess={setUser}
          onGoogle={continueWithGoogle}
          googleBusy={googleBusy}
          error={authError}
          setError={setAuthError}
        />
      )}
    </>
  );
}
