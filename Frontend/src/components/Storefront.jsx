import { useState } from 'react';
import { sendReview } from '../api/client';
import { TEMPLATES } from '../templates';
import './storefront.css';

export function Spotlight() {
  const [after, change] = useState(false);
  const [play, toggle] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [how, guide] = useState(false);
  return (
    <section className="spotlight">
      <div>
        <small>INDEPENDENT WEB DESIGN / {TEMPLATES.length} TEMPLATES</small>
        <h1>
          Give your site
          <br />
          <em>some motion.</em>
        </h1>
        <p>Customize interactive 3D scenes and animated pages in your browser. Take the code with you.</p>
        <div className="spot-actions">
          <a href="#can">Edit a free template ↗</a>
          <button onClick={() => guide(!how)} aria-expanded={how}>
            How it works {how ? '−' : '+'}
          </button>
        </div>
        {how ? (
          <ol>
            <li>Open a template and change its text and colors.</li>
            <li>Preview on desktop or phone in the editor.</li>
            <li>Choose Export to get your files. Try a free HTML sample first.</li>
          </ol>
        ) : (
          <p className="offer">
            $5 once · Lifetime access · <a href="/license.html">Client work included</a>
          </p>
        )}
      </div>
      <div className="reel-shell">
        <div className="reel-window">
          {play ? (
            <video
              muted
              autoPlay
              loop
              playsInline
              poster="/previews/phono.jpg"
              src="/reels/phono.webm"
              className={after ? 'remix' : ''}
            />
          ) : (
            <img className={after ? 'remix' : ''} src="/previews/phono.jpg" alt="Phono vinyl template" />
          )}
          <button className="reel-pause" onClick={() => toggle(!play)}>
            {play ? 'Pause' : 'Play'}
          </button>
        </div>
        <div className="reel-controls">
          <a href="#phono">Phono / Edit ↗</a>
          <button aria-pressed={!after} onClick={() => change(false)}>
            Original
          </button>
          <button aria-pressed={after} onClick={() => change(true)}>
            Remix
          </button>
        </div>
      </div>
    </section>
  );
}

export function Reviews({ user, reviews, reload }) {
  const [status, say] = useState('');
  const canReview = user?.subscription?.provider === 'stripe-lifetime';
  async function save(data) {
    try {
      await sendReview(data);
      say(data ? 'Review published.' : 'Review removed.');
      reload();
    } catch (err) {
      say(err.message);
    }
  }
  if (!reviews.length && !canReview) return null;
  return (
    <section className="reviews">
      <h2>From verified buyers</h2>
      {reviews.map((r, i) => (
        <blockquote key={i}>
          <p>{r.body}</p>
          <strong>
            {r.alias} · {r.stars}/5
          </strong>
        </blockquote>
      ))}
      {canReview && (
        <details>
          <summary>Write or update your public review</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              save({ ...data, stars: Number(data.stars) });
            }}
          >
            <input
              required
              name="alias"
              maxLength={30}
              placeholder="Public display name"
              aria-label="Public display name"
            />
            <select name="stars" aria-label="Rating" required defaultValue="">
              <option value="" disabled>
                Rate your purchase
              </option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n}/5
                </option>
              ))}
            </select>
            <textarea
              required
              name="body"
              minLength={10}
              maxLength={350}
              aria-label="Review"
              placeholder="What did you build?"
            />
            <button>Publish review</button>
            <button type="button" onClick={() => save(null)}>
              Remove my review
            </button>
            <p role="status">{status}</p>
          </form>
        </details>
      )}
    </section>
  );
}
