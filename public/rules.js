// Rules shared by the server, the shop pages and the demo.
// Usual order of the product groups. The owner can type a new one on any product.
export const CATS = ['ক্রিকেট', 'ফুটবল', 'ব্যাডমিন্টন ও টেনিস', 'ভলিবল ও বাস্কেটবল', 'ইনডোর গেম', 'জার্সি ও জুতা', 'ফিটনেস', 'ব্যাগ ও ট্রফি'];
export const STATUS = { new: 'নতুন', confirmed: 'নিশ্চিত', shipped: 'পাঠানো হয়েছে', delivered: 'পৌঁছেছে', cancelled: 'বাতিল' };
export const PAY = { cod: 'ক্যাশ অন ডেলিভারি', bkash: 'বিকাশ', nagad: 'নগদ' };

export class Bad extends Error { constructor(message, status = 400) { super(message); this.status = status; } }

const text = (v, max) => String(v ?? '').trim().slice(0, max);
const whole = (v, max = 1e7) => { const n = Number(latin(v)); return Number.isInteger(n) && n >= 0 && n <= max ? n : NaN; };
export const latin = v => String(v ?? '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).trim();
export const phoneOf = v => {
  const n = latin(v).replace(/[^\d]/g, '').replace(/^88(?=01)/, '');
  return /^01[3-9]\d{8}$/.test(n) ? n : '';
};
export const optionsOf = p => p.options.split(',').map(s => s.trim()).filter(Boolean);

// Flash prices hold only until the end time the owner set.
export const flashOn = (s, now = Date.now()) => !!s.flashUntil && now < Date.parse(s.flashUntil + ':00+06:00');
export const priceOf = (p, s) => p.flash && flashOn(s) ? p.flash : p.price;
export const vouchersOf = s => (s.vouchers || '').split('\n').map(l => l.split(',').map(x => x.trim())).filter(l => l[0])
  .map(([code, off, min]) => ({ code: code.toUpperCase(), off: Number(latin(off)), min: Number(latin(min || 0)) }));

export function readProduct(b) {
  const p = {
    name: text(b.name, 120), about: text(b.about, 1500), options: text(b.options, 300),
    cat: text(b.cat, 40), image: /^[\w-]{0,40}$/.test(b.image ?? '') ? b.image ?? '' : '',
    price: whole(b.price), old: whole(b.old || 0), flash: whole(b.flash || 0), stock: whole(b.stock), hidden: b.hidden ? 1 : 0,
  };
  if (!p.name) throw new Bad('পণ্যের নাম লিখুন');
  if (!p.cat) throw new Bad('খেলা বা ধরন লিখুন');
  if (!(p.price > 0)) throw new Bad('দাম সংখ্যায় লিখুন');
  if (Number.isNaN(p.old)) throw new Bad('আগের দাম সংখ্যায় লিখুন');
  if (Number.isNaN(p.flash) || p.flash >= p.price) throw new Bad('ফ্ল্যাশ সেলের দাম আসল দামের চেয়ে কম হতে হবে');
  if (Number.isNaN(p.stock)) throw new Bad('স্টক সংখ্যায় লিখুন');
  return p;
}

export function readSettings(b) {
  const s = { name: text(b.name, 60), phone: '', address: text(b.address, 200), notice: text(b.notice, 200), policy: text(b.policy, 1500), feeDhaka: whole(b.feeDhaka), feeOutside: whole(b.feeOutside), flashUntil: text(b.flashUntil, 16), vouchers: text(b.vouchers, 1000), bkash: '', nagad: '' };
  if (!s.name) throw new Bad('দোকানের নাম লিখুন');
  for (const k of ['phone', 'bkash', 'nagad']) {
    if (!text(b[k], 20)) continue;
    s[k] = phoneOf(b[k]);
    if (!s[k]) throw new Bad('মোবাইল নম্বর ১১ সংখ্যার হতে হবে');
  }
  if (s.flashUntil && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s.flashUntil)) throw new Bad('ফ্ল্যাশ সেল শেষের সময় ঠিক নেই');
  if (vouchersOf(s).some(v => !/^[A-Z0-9]{3,15}$/.test(v.code) || !(v.off > 0) || !(v.min >= 0))) throw new Bad('ভাউচার এভাবে লিখুন: EID100, 100, 1000');
  if (Number.isNaN(s.feeDhaka) || Number.isNaN(s.feeOutside)) throw new Bad('ডেলিভারি খরচ সংখ্যায় লিখুন');
  return s;
}

// Checks an order against the shop's own prices and stock. The browser's prices are never trusted.
export function readOrder(b, products, settings) {
  const o = { name: text(b.name, 80), phone: phoneOf(b.phone), address: text(b.address, 400), note: text(b.note, 400), area: b.area, pay: b.pay, trx: '' };
  if (!o.name) throw new Bad('আপনার নাম লিখুন');
  if (!o.phone) throw new Bad('সঠিক মোবাইল নম্বর লিখুন, যেমন 01XXXXXXXXX');
  if (o.address.length < 8) throw new Bad('পুরো ঠিকানা লিখুন');
  if (o.area !== 'dhaka' && o.area !== 'outside') throw new Bad('ডেলিভারি এলাকা বেছে নিন');
  if (o.pay !== 'cod') {
    if (!['bkash', 'nagad'].includes(o.pay) || !settings[o.pay]) throw new Bad('পেমেন্টের উপায় বেছে নিন');
    o.trx = latin(b.trx).toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(o.trx)) throw new Bad('সঠিক ট্রানজেকশন আইডি লিখুন');
  }
  if (!Array.isArray(b.items) || !b.items.length) throw new Bad('কার্ট খালি');
  if (b.items.length > 20) throw new Bad('এক অর্ডারে ২০ ধরনের বেশি পণ্য দেওয়া যাবে না');
  const used = {};
  o.items = b.items.map(i => {
    const p = products.find(x => x.id === i?.id && !x.hidden);
    if (!p) throw new Bad('একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট দেখে নিন।', 409);
    const qty = whole(i.qty, 99), opts = optionsOf(p), opt = opts.length ? i.opt : '';
    if (!(qty > 0)) throw new Bad('পরিমাণ ঠিক নেই');
    if (opts.length && !opts.includes(opt)) throw new Bad(`${p.name}: সাইজ বা ধরন আবার বেছে নিন`, 409);
    used[p.id] = (used[p.id] || 0) + qty;
    if (used[p.id] > p.stock) throw new Bad(`${p.name}: স্টকে আছে ${p.stock}টি`, 409);
    return { id: p.id, name: p.name, opt, qty, price: priceOf(p, settings) };
  });
  o.used = used;
  o.fee = o.area === 'dhaka' ? settings.feeDhaka : settings.feeOutside;
  const goods = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  o.voucher = latin(b.voucher).toUpperCase().slice(0, 15); o.off = 0;
  if (o.voucher) {
    const v = vouchersOf(settings).find(v => v.code === o.voucher);
    if (!v) throw new Bad('ভাউচারটি আর চালু নেই', 409);
    if (goods < v.min) throw new Bad(`এই ভাউচারে কমপক্ষে ${v.min} টাকার পণ্য নিতে হবে`, 409);
    o.off = Math.min(v.off, goods);
  }
  o.total = goods - o.off + o.fee;
  if (b.total !== o.total) throw new Bad('দাম বদলেছে। নতুন দাম দেখে আবার অর্ডার দিন।', 409);
  return o;
}

export function readReview(b, order) {
  const stars = Number(b.stars), id = Number(b.id);
  if (order.status !== 'delivered') throw new Bad('পণ্য হাতে পাওয়ার পর রিভিউ দেওয়া যাবে');
  if (!order.items.some(i => i.id === id)) throw new Bad('এই পণ্য অর্ডারে নেই');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Bad('কয়টি তারা দেবেন বেছে নিন');
  return { product: id, stars, text: text(b.text, 600), name: order.name.split(/\s+/)[0] };
}
