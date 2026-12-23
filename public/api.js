// Talks to the server in src/worker.js.
async function send(path, body, method = 'POST') {
  let res, out;
  try {
    res = await fetch(path, method === 'GET' ? {} : { method, body: body instanceof Blob ? body : JSON.stringify(body ?? {}) });
    out = await res.json();
  } catch { throw new Error('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন'); }
  if (!res.ok) throw Object.assign(new Error(out.error), { status: res.status });
  return out;
}
export const demo = false;
export const shop = () => send('/api/shop', null, 'GET');
export const order = b => send('/api/orders', b);
export const track = b => send('/api/track', b);
export const admin = (what, b) => send('/api/admin/' + what, b);
export const reviews = id => send('/api/reviews?id=' + id, null, 'GET');
export const review = b => send('/api/review', b);
export const pushKey = async () => (await send('/api/push/key', null, 'GET')).key;
export const push = b => send('/api/push', b);
// 's-' marks a sample photo that ships with the shop; the rest are the owner's uploads.
export const imageUrl = id => id.startsWith('s-') ? `photos/${id.slice(2)}.jpg` : '/img/' + id;
