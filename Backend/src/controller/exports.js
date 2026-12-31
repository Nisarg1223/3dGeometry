const path = require('node:path');
const fs = require('node:fs');
const folder = path.resolve(__dirname, '../../private-exports');
function download(req, res) {
  const { id, format } = req.params;
  if (!['react', 'next', 'html'].includes(format)) return res.sendStatus(404);
  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json')));
  } catch {
    return res.status(503).json({ error: 'Build the site exports before serving downloads.' });
  }
  if (!Object.hasOwn(catalog, id)) return res.sendStatus(404);
  const { view, free } = catalog[id];
  if (!(format === 'html' && free) && req.effectiveTier !== 'pro') {
    return res.status(req.user ? 403 : 401).json({ error: 'Pro access required.' });
  }
  res.set('Cache-Control', 'private, no-store');
  const file = format === 'html' ? id + '.json' : view + '-' + format + '.zip';
  res.sendFile(path.join(folder, file), { acceptRanges: false, lastModified: false });
}
module.exports = download;
