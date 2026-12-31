const Preset = require('../model/SavedPreset');
const Project = require('../model/Project');
const { PLANS } = require('./billingController');

const missing = (res) => res.status(404).json({ error: 'Preset not found' });
exports.listProjects = async (req, res) => res.json({ items: await Project.list(req.user.id) });
exports.createProject = async (req, res) => {
  const { name, description = '' } = req.body;
  if (typeof name !== 'string' || !name.trim())
    return res.status(400).json({ error: 'Project name is required' });
  res.status(201).json(await Project.create(req.user.id, name.trim(), description));
};
exports.listPresets = async (req, res) => {
  res.json({ items: await Preset.list(req.user.id, req.query.slug, req.query.projectId) });
};
async function save(req, res, data) {
  const limit = PLANS[req.effectiveTier].limits.maxPresets;
  const row = await Preset.create(req.user.id, data, limit);
  if (!row) return res.status(403).json({ error: 'Saved version limit reached.', code: 'PRO_REQUIRED' });
  res.status(201).json(row);
}
exports.savePreset = async (req, res) => {
  const { componentSlug, title, config, prompt } = req.body;
  if (!componentSlug || typeof title !== 'string' || !title.trim() || !config || !prompt)
    return res.status(400).json({ error: 'componentSlug, title, config, and prompt are required' });
  return save(req, res, req.body);
};
exports.duplicatePreset = async (req, res) => {
  const src = await Preset.get(req.user.id, req.params.id);
  if (!src) return missing(res);
  return save(req, res, { ...src, title: src.title + ' (Copy)' });
};
exports.updatePreset = async (req, res) => {
  const row = await Preset.update(req.user.id, req.params.id, req.body);
  return row ? res.json(row) : missing(res);
};
exports.deletePreset = async (req, res) => {
  if (!(await Preset.remove(req.user.id, req.params.id))) return missing(res);
  res.json({ deleted: true });
};
