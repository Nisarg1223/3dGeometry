const { randomUUID } = require('node:crypto');
const { query } = require('../bd_config/db');

function decode(row) {
  return row && { ...row, config: JSON.parse(row.config), isFavorite: Boolean(row.isFavorite) };
}
exports.list = async (id, slug, project) =>
  (
    await query(
      "SELECT * FROM tilzo_presets WHERE userId=? AND (?='' OR componentSlug=?) AND (?='all' OR projectId=?) ORDER BY createdAt DESC",
      [id, slug || '', slug || '', project || 'all', project || 'all'],
    )
  ).map(decode);
exports.get = async (owner, id) =>
  decode((await query('SELECT * FROM tilzo_presets WHERE userId=? AND _id=?', [owner, id]))[0]);
exports.create = async (owner, { projectId = 'default', componentSlug, title, config, prompt }, limit) =>
  decode(
    (
      await query(
        `INSERT INTO tilzo_presets (_id,userId,projectId,componentSlug,title,config,prompt,createdAt)
   SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM tilzo_presets WHERE userId=?) < CAST(? AS INTEGER)
   RETURNING *`,
        [
          randomUUID(),
          owner,
          projectId,
          componentSlug,
          title.trim(),
          JSON.stringify(config),
          prompt,
          new Date().toISOString(),
          owner,
          limit,
        ],
      )
    )[0],
  );
exports.update = async (owner, id, changes) => {
  const fields = ['title', 'projectId', 'isFavorite'].filter((k) => changes[k] !== undefined);
  if (!fields.length) return exports.get(owner, id);
  const values = fields.map((k) =>
    k === 'isFavorite' ? Number(Boolean(changes[k])) : String(changes[k]).trim(),
  );
  return decode(
    (
      await query(
        'UPDATE tilzo_presets SET ' +
          fields.map((k) => k + '=?').join(',') +
          ' WHERE userId=? AND _id=? RETURNING *',
        [...values, owner, id],
      )
    )[0],
  );
};
exports.remove = async (owner, id) =>
  (await query('DELETE FROM tilzo_presets WHERE userId=? AND _id=? RETURNING _id', [owner, id])).length;
