const { cmd } = require('./_redis');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const v = await cmd('GET', 'stats');
    res.json({
      connected: Number(v || 0),
      online: v !== null
    });
  } catch (e) {
    res.json({
      connected: 0,
      online: false,
      error: e.message
    });
  }
};
