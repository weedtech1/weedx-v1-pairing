const crypto = require('crypto');
const { cmd, pipe, sleep } = require('./_redis');

const IP_MAX = 20, IP_WINDOW = 600, NUMBER_COOLDOWN = 30, WAIT_SECONDS = 27;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const raw = req.body && typeof req.body === 'object' ? req.body.number : '';
  const number = String(raw || '').replace(/\D/g, '');
  if (number.length < 8 || number.length > 15 || number.startsWith('0'))
    return res.status(400).json({ error: 'Enter your number with country code, digits only (no + and no leading 0).' });

  try {
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const [hits] = await pipe([['INCR', `ip:${ip}`], ['EXPIRE', `ip:${ip}`, IP_WINDOW]]);
    if (hits > IP_MAX) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });

    if (await cmd('GET', `conn:${number}`)) return res.json({ connected: true });

    const fresh = await cmd('SET', `cd:${number}`, '1', 'NX', 'EX', NUMBER_COOLDOWN);
    if (!fresh) return res.status(429).json({ error: 'Wait 30 seconds before asking for a new code.' });

    const id = crypto.randomBytes(8).toString('hex');
    const job = JSON.stringify({ id, number });
    await cmd('RPUSH', 'jobs', job);

    for (let i = 0; i < WAIT_SECONDS; i++) {
      await sleep(1000);
      const out = await cmd('GET', `res:${id}`);
      if (out) {
        await cmd('DEL', `res:${id}`);
        const r = typeof out === 'string' ? JSON.parse(out) : out;
        if (r.error) return res.status(500).json({ error: 'Could not get a code. Check the number and try again.' });
        if (r.connected) return res.json({ connected: true, reconnecting: !!r.reconnecting });
        return res.json({ code: r.code });
      }
    }
    await cmd('LREM', 'jobs', 0, job);
    const botAlive = await cmd('GET', 'stats');
    return res.status(504).json({ error: botAlive === null ? 'The bot is offline right now. Try again later.' : 'The bot is slow to answer. Try again.' });
  } catch (e) {
    console.error('pair error:', e.message);
    return res.status(500).json({ error: 'Server error. Try again.' });
  }
};
