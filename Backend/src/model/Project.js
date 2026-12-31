const { randomUUID } = require('node:crypto');
const { query } = require('../bd_config/db');
exports.list = (id) => query('SELECT * FROM tilzo_projects WHERE userId=? ORDER BY createdAt DESC', [id]);
exports.create = async (id, name, description) =>
  (
    await query(
      'INSERT INTO tilzo_projects (_id,userId,name,description,createdAt) VALUES (?,?,?,?,?) RETURNING *',
      [randomUUID(), id, name, description, new Date().toISOString()],
    )
  )[0];
