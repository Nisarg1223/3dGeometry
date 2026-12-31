import useSiteScroll from './useSiteScroll';
import { samples } from '../templates/samples';
import { useState } from 'react';
import Collection from './Collection';
import Edition from './Edition';
import { defaultsFor, TEMPLATES } from '../templates';
import { categoryOf, promptFor } from '../templates/share';

const CATEGORIES = [
  'All',
  ...new Set([
    'Product launch',
    '3D showcase',
    'Travel',
    'Studio',
    'Wellness',
    'Fintech',
    'Teams',
    'SaaS & AI',
    'Portfolio',
    ...TEMPLATES.map(categoryOf),
  ]),
];
const highlights = [
  'can',
  'edition-camera',
  'smartwatch',
  'edition-bottle',
  'edition-keys',
  'smartspeaker',
  'edition-can',
];
const SORTS = {
  Featured: (list) => [
    ...highlights.map((id) => list.find((t) => t.id === id)).filter(Boolean),
    ...list.filter((t) => t.experience),
    ...list.filter((t) => t.layout === 'iris'),
    ...list.filter((t) => t.layout === 'collection'),
    ...list.filter((t) => t.layout === 'edition' && !t.experience),
    ...list.filter(
      (t) => !highlights.includes(t.id) && !['iris', 'edition', 'collection'].includes(t.layout),
    ),
  ],
  Newest: (list) => [...list].reverse(),
  'A to Z': (list) => [...list].sort((a, b) => a.name.localeCompare(b.name)),
};

function Card({ template: t }) {
  const Preview = t.layout === 'collection' ? Collection : Edition;
  const [status, setStatus] = useState('Copy prompt');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promptFor(t));
      setStatus('Copied');
    } catch {
      setStatus('Copy failed');
    }
    setTimeout(() => setStatus('Copy prompt'), 1800);
  };
  return (
    <li className="card">
      <a aria-label={`Edit ${t.name}`} className="shot" href={`#${t.id}`}>
        {['edition', 'collection'].includes(t.layout) ? (
          <div inert aria-hidden="true">
            <Preview mini template={t} values={defaultsFor(t)} />
          </div>
        ) : (
          <img draggable="false" src={`/previews/${t.id}.jpg`} alt="" loading="lazy" />
        )}
        <span>Open and edit</span>
      </a>
      <div>
        <a href={`#${t.id}`}>
          <strong>{t.name}</strong>
          <small>
            {categoryOf(t)}
            {samples.includes(t.id) ? ' · Free HTML' : ''}
          </small>
        </a>
        <button type="button" onClick={copy} aria-live="polite">
          {status}
        </button>
      </div>
    </li>
  );
}

export default function Gallery({ query, clearSearch }) {
  const scroll = useSiteScroll();
  const [sort, setSort] = useState('Featured');
  const [category, setCategory] = useState('All');
  const q = query.trim().toLowerCase();
  const list = SORTS[sort](
    TEMPLATES.filter(
      (t) =>
        (category === 'All' || categoryOf(t) === category) &&
        `${t.name} ${categoryOf(t)} ${t.text.brand} ${t.text.badge ?? ''} ${t.text.headline} ${t.text.body}`
          .toLowerCase()
          .includes(q),
    ),
  );

  return (
    <main className="gallery">
      <section className="hero">
        <h1>Turn your product into a 3D launch page</h1>
        <p>
          Upload a 3D model, add your label and choose how the product moves as visitors scroll. Export HTML,
          React or Next.js.
        </p>
        <div className="start-actions">
          <a href="#can">Try the can studio ↗</a>
          <button
            onClick={() => {
              clearSearch();
              setCategory('Product launch');
              const chips = document.querySelector('.chips');
              if (scroll.current) scroll.current.scrollTo(chips, { offset: -document.querySelector('.bar').offsetHeight - 12 });
              else chips.scrollIntoView({ block: 'start' });
            }}
          >
            Browse 3D launches
          </button>
        </div>
        <div className="sorts">
          {Object.keys(SORTS).map((s) => (
            <button type="button" key={s} aria-pressed={sort === s} onClick={() => setSort(s)}>
              {s}
            </button>
          ))}
        </div>
      </section>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      {list.length ? (
        <ul>
          {list.map((t) => (
            <Card key={t.id} template={t} />
          ))}
        </ul>
      ) : (
        <p className="empty">No templates match. Try another word or choose All.</p>
      )}
      <footer>Tilzo Labs · {TEMPLATES.length} editable templates</footer>
    </main>
  );
}
