import { Download } from 'lucide-react';
import { useState, useRef } from 'react';
import { promptFor } from '../templates/share';
import { download } from '../templates/download';
import { samples } from '../templates/samples';
import {
  record,
  createCheckoutSession,
  openPortal,
  fetchPresets,
  savePreset,
  deletePreset,
} from '../api/client';

export default function ShareButtons({ template, user, login, studio }) {
  const [pricing, setPricing] = useState(!template);
  const dialog = useRef(null);
  const [message, say] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState([]);
  const pro = user?.subscription.tier === 'pro';
  const lifetime = user?.subscription.provider === 'stripe-lifetime';
  const free = samples.includes(template?.id);
  async function perform(task) {
    setBusy(true);
    say('');
    try {
      await task();
    } catch (e) {
      say(e.message || 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  function signIn() {
    dialog.current.close();
    login();
  }
  async function refresh() {
    if (user && template) setSaved((await fetchPresets({ slug: template.id })).items);
  }
  return (
    <>
      {template && (
        <button
          className="share export-trigger"
          aria-label="Export"
          title="Export"
          onClick={() => {
            setPricing(false);
            dialog.current.showModal();
            perform(refresh);
          }}
        >
          <Download size={17} aria-hidden="true" />
          <span>Export</span>
        </button>
      )}
      {(!template || user) && (
        <button
          className="share pricing-trigger"
          onClick={() => {
            say('');
            setPricing(true);
            dialog.current.showModal();
          }}
        >
          Pricing
        </button>
      )}
      <dialog data-lenis-prevent className="export-panel" ref={dialog} aria-label="Plans and downloads">
        <button className="close" onClick={() => dialog.current.close()} aria-label="Close">
          ×
        </button>
        <small>TILZO LABS / {pro ? 'PRO' : 'FREE'}</small>
        <h2>{pricing ? (pro ? 'Your access' : 'Lifetime access · $5') : 'Take your design with you'}</h2>
        {!pricing && template && (
          <>
            <p>Files include your current edits. Uploaded models and images stay on this device.</p>
            <div className="formats">
              {Object.entries({
                html: 'Single HTML',
                react: 'React + Vite',
                next: 'Next.js',
                json: 'Settings JSON',
                prompt: 'Copy prompt',
              }).map(([format, name]) => {
                const locked = !pro && (format === 'html' ? !free : ['react', 'next'].includes(format));
                return (
                  <button
                    key={format}
                    disabled={busy || locked}
                    onClick={() =>
                      perform(async () => {
                        if (!studio.current) throw Error('Wait for your saved files to load.');
                        if (format === 'prompt') {
                          await navigator.clipboard.writeText(promptFor(template, studio.current.values));
                          say('Prompt copied.');
                          return;
                        }
                        await download(template, studio.current.values, format);
                        record(template.id, format);
                        say('Download ready.');
                      })
                    }
                  >
                    {name} <small>{locked ? 'PRO' : format === 'prompt' ? '↗' : '↓'}</small>
                  </button>
                );
              })}
            </div>
            {user && (
              <details>
                <summary>Saved versions · {saved.length}</summary>
                <p>
                  Save text and settings to your account. Files remain on this device. Restoring keeps your
                  current files.
                </p>
                <button
                  disabled={busy}
                  onClick={() =>
                    perform(async () => {
                      if (!studio.current) throw Error('Wait for your saved files to load.');
                      const config = { ...studio.current.values };
                      for (const k of Object.keys(config))
                        if (/Data$|Name$|^materials$|^surface$/.test(k)) delete config[k];
                      await savePreset({
                        componentSlug: template.id,
                        title: config.brand + ' · ' + new Date().toLocaleString(),
                        config,
                        prompt: promptFor(template, config),
                      });
                      await refresh();
                      say('Version saved.');
                    })
                  }
                >
                  Save settings
                </button>
                {saved.map((s) => (
                  <div key={s._id} className="versions">
                    <button
                      onClick={() => {
                        studio.current.change(s.config);
                        dialog.current.close();
                      }}
                    >
                      Restore {s.title}
                    </button>
                    <button
                      onClick={() =>
                        perform(async () => {
                          await deletePreset(s._id);
                          await refresh();
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </details>
            )}
          </>
        )}
        {!pro && (
          <p>
            Pay once for all current templates and future standard additions while Tilzo Labs operates. Free
            includes previews, prompts, settings and {samples.length} HTML samples. Pro includes every HTML
            download, React and Next.js projects, and up to 200 saved versions.
          </p>
        )}
        <p>
          <a href="/license.html" target="_blank" rel="noreferrer">
            Commercial license
          </a>{' '}
          ·{' '}
          <a href="/terms.html" target="_blank" rel="noreferrer">
            Terms
          </a>{' '}
          ·{' '}
          <a href="/refunds.html" target="_blank" rel="noreferrer">
            Refunds
          </a>
        </p>
        <button
          className="upgrade"
          disabled={busy || lifetime}
          onClick={() =>
            user
              ? perform(async () => {
                  const { url } = await (pro ? openPortal() : createCheckoutSession());
                  sessionStorage.setItem('billing-template', location.hash);
                  window.location.assign(url);
                })
              : signIn()
          }
        >
          {lifetime
            ? 'Lifetime access active'
            : pro
              ? 'Manage subscription'
              : user
                ? 'Unlock for $5 · Pay once'
                : 'Sign in to unlock · $5 once'}
        </button>
        <div role="status">{busy ? 'Working…' : message}</div>
      </dialog>
    </>
  );
}
