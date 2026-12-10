const { cmd } = require('./_redis');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const v = await cmd('GET', 'stats');
    const t = await cmd('GET', 'sessions');
    res.json({ connected: Number(v || 0), sessions: Number(t ?? v ?? 0), online: v !== null });
  } catch { res.json({ connected: 0, sessions: 0, online: false }); }
};
