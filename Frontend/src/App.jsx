import { useEffect, useState, useRef } from 'react';
import './bar.css';
import ShareButtons from './components/ShareButtons';
import Editor from './components/Editor';
import AuthModal from './components/AuthModal';
import { fetchMe } from './api/client';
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

  const signOut = () => {
    localStorage.removeItem('geokit_token');
    setUser(null);
  };

  return (
    <>
      <header className="bar">
        <a className="logo" href="#">
          GeoMotion
        </a>
        <a href="#">Explore</a>
        {!template && (
          <input
            type="search"
            placeholder="Search templates"
            aria-label="Search templates"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
        <button type="button" onClick={user ? signOut : () => setAuthOpen(true)}>
          {user ? 'Sign out' : 'Sign in'}
        </button>
        <ShareButtons
          key={(template?.id || 'home') + (user?.id || 'guest')}
          template={template}
          user={user}
          login={() => setAuthOpen(true)}
          studio={studio}
        />
      </header>
      {template ? (
        <Editor studio={studio} key={template.id} template={template} />
      ) : (
        <Gallery query={query} clearSearch={() => setQuery('')} />
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={setUser} />
    </>
  );
}
