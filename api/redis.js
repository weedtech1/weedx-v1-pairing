// Petit client Upstash Redis (REST). Pa bezwen okenn pake npm.
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

async function call(path, body) {
  if (!URL_ || !TOKEN) throw new Error('Redis env vars missing');
  const r = await fetch(URL_ + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return r.json();
}
async function cmd(...args) {
  const j = await call('', args);
  if (j.error) throw new Error(j.error);
  return j.result;
}
async function pipe(cmds) {
  const j = await call('/pipeline', cmds);
  return j.map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { cmd, pipe, sleep };
