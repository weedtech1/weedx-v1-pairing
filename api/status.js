const { cmd } = require('./_redis');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const number = String(req.query.number || '').replace(/\D/g, '');
  if (!number) return res.status(400).json({ error: 'bad_number' });
  try { res.json({ connected: !!(await cmd('GET', `conn:${number}`)) }); }
  catch { res.status(500).json({ error: 'failed' }); }
};
