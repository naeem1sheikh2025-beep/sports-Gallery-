import { CATS, PAY, STATUS, flashOn, latin, optionsOf, priceOf, vouchersOf } from './rules.js';
import * as api from './api.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => Number(n).toLocaleString('bn-BD');
const tk = n => '৳' + num(n);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('sg-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sg-' + k, JSON.stringify(v)); } catch { } },
};
let shop = { settings: { name: 'Sports Gallery' }, products: [] };
let cart = store.get('cart', []), wish = store.get('wish', []), mine = store.get('mine', api.demo ? [{ code: 'DEMO1', phone: '01555000001' }] : []), voucher = store.get('voucher', ''), find = '', sort = 'new', done = null, owner = null, orderFind = '', orderShow = '';

const ICON = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', box: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', cart: 'M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01', chat: 'M4 5h16v11H9l-5 4z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19h.01M17 19h.01', cash: 'M3 7h18v10H3zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', star: 'M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z', shop: 'M4 9l1.5-5h13L20 9M5 9v11h14V9M4 9h16M10 20v-6h4v6', swap: 'M4 8h13l-3-3M20 16H7l3 3', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
// Two apps share this file: the customer's (index.html) and the owner's (malik.html). The demo switches between them by address.
const malik = document.documentElement.dataset.app === 'malik';
const page = () => location.hash.slice(1) || (malik ? 'admin' : 'home');
const owns = () => malik || (api.demo && page().startsWith('admin'));
const appName = () => shop.settings.name + (owns() ? ' Malik' : '');
const go = h => { if (page() === h) draw(); else location.hash = h; };
const groups = list => [...new Set([...CATS.filter(c => list.some(p => p.cat === c)), ...list.map(p => p.cat)])];
const pic = (p, more = '') => `<div class="pic">${p.image ? `<img src="${esc(api.imageUrl(p.image))}" alt="${esc(p.name)}" loading="lazy" width="400" height="400">` : '<span class="small">ছবি নেই</span>'}${more}</div>`;
const cost = p => priceOf(p, shop.settings);
const before = p => cost(p) < p.price ? Math.max(p.old, p.price) : p.old;
const price = p => `<p class="price ${before(p) > cost(p) ? 'sale' : ''}">${tk(cost(p))}${before(p) > cost(p) ? `<s>${tk(before(p))}</s>` : ''}</p>`;
const cutTag = p => p.stock < 1 ? '<span class="tag out">স্টক শেষ</span>' : before(p) > cost(p) ? `<span class="tag">-${num(Math.round((1 - cost(p) / before(p)) * 100))}%</span>` : '';
const stars = (n, votes) => `<span class="stars" role="img" aria-label="৫ এর মধ্যে ${num(Math.round(n * 10) / 10)}" style="--n:${n * 20}%">★★★★★</span>${votes === undefined ? '' : ` <span class="small">(${num(votes)})</span>`}`;
const when = s => new Date(s * 1000).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const dayOf = s => new Date(s * 1000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
let timer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 2600); }

/* cart */
const lines = () => cart.map(i => ({ ...i, p: shop.products.find(p => p.id === i.id) })).filter(i => i.p);
const goodsTotal = () => lines().reduce((s, i) => s + cost(i.p) * i.qty, 0);
const inCart = id => cart.reduce((s, i) => s + (i.id === id ? i.qty : 0), 0);
const saveCart = () => { cart = cart.filter(i => i.qty > 0); store.set('cart', cart); top(); };
function add(p, opt, qty) {
  if (inCart(p.id) + qty > p.stock) return toast(`স্টকে আছে ${num(p.stock)}টি`), false;
  const same = cart.find(i => i.id === p.id && i.opt === opt);
  if (same) same.qty += qty; else cart.push({ id: p.id, opt, qty });
  saveCart(); toast('কার্টে রাখা হয়েছে');
  return true;
}

/* frame */
const count = () => lines().reduce((s, i) => s + i.qty, 0);
let shown;
function top() {
  const own = owns(), at = page();
  if (shown !== own) {
    shown = own; document.body.classList.toggle('own', own);
    const links = own ? [['admin-orders', 'box', 'অর্ডার'], ['admin-goods', 'tag', 'পণ্য'], ['admin-reviews', 'star', 'রিভিউ'], ['admin-setup', 'shop', 'দোকান']] : [['home', 'home', 'হোম'], ['wish', 'heart', 'পছন্দ'], ['orders', 'box', 'আমার অর্ডার'], ['cart', 'cart', 'কার্ট']];
    $('#top').innerHTML = `${api.demo ? `<div class="demo">ডেমো: পণ্য ও দাম নমুনা, আসল অর্ডার হয় না। <a href="#${own ? 'home' : 'admin'}">${own ? 'ক্রেতার অ্যাপ দেখুন' : 'মালিকের অ্যাপ দেখুন'}</a></div>` : ''}<div class="notice" id="note"></div><div class="bar"><a class="logo" href="#${own ? 'admin' : 'home'}"><img src="${own ? 'icon-malik.svg' : 'icon.svg'}" alt="" width="36" height="36"><span></span></a>${own ? '' : '<form role="search"><input id="find" type="search" placeholder="পণ্য খুঁজুন" aria-label="পণ্য খুঁজুন"></form>'}<nav aria-label="প্রধান">${links.map(([h, i, t]) => `<a class="${h === 'home' ? 'only' : ''}" href="#${h}">${icon(i)}<span>${t}</span>${h === 'cart' || h === 'admin-orders' ? '<b class="count"></b>' : ''}</a>`).join('')}</nav></div>`;
    if (!own) {
      $('#find').value = find;
      $('#find').oninput = e => { find = e.target.value; if (page() !== 'home') location.hash = 'home'; else home(); };
      $('#top form').onsubmit = e => { e.preventDefault(); $('#find').blur(); };
    }
    foot();
  }
  const n = own ? owner?.orders.filter(o => o.status === 'new').length || 0 : count();
  $('.logo span').textContent = appName();
  $('.count').textContent = num(n); $('.count').hidden = !n;
  $('#note').textContent = shop.settings.notice || ''; $('#note').hidden = own || !shop.settings.notice;
  document.querySelectorAll('#top nav a').forEach(a => a.classList.toggle('on', a.hash.slice(1) === (at === 'admin' ? 'admin-orders' : at)));
}
const chat = t => shop.settings.phone ? `<a class="btn line" data-chat href="https://wa.me/88${esc(shop.settings.phone)}?text=${encodeURIComponent(t)}">${icon('chat')}দোকানে মেসেজ দিন</a>` : '';
function foot() {
  const s = shop.settings;
  $('#foot').hidden = owns();
  $('#foot').innerHTML = `<div class="band"><div class="in"><div><h2>${esc(s.name)}</h2><p>খেলার সব জিনিস এক দোকানে।</p></div><div><h3>যোগাযোগ</h3>${s.phone ? `<p>ফোন: <a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></p>` : ''}${s.address ? `<p>${esc(s.address)}</p>` : ''}${!s.phone && !s.address ? '<p>শিগগিরই জানানো হবে</p>' : ''}</div><div><h3>দরকারি</h3><a href="#orders">আমার অর্ডার</a><a href="#track">অর্ডার খোঁজ</a>${s.policy ? '<a href="#policy">ফেরত ও বদলের নিয়ম</a>' : ''}</div>${shop.products.some(p => p.image.startsWith('s-')) ? '<div><h3>নমুনা ছবি</h3><p class="fine">Images: Amazon.com, <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html">Amazon Berkeley Objects</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. বুট: Kieran Clarke, শাটল: Kārlis Dambrāns, দাবা: Emma Jane Hogbin Westby, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>. ছবি কাটা ও ছোট করা হয়েছে।</p></div>' : ''}</div></div>`;
}

/* install and notifications */
let ask = null; // the browser's own install prompt, kept until the visitor taps our button
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iphone = /iPhone|iPad/.test(navigator.userAgent);
function installCard() {
  const el = $('#install');
  if (installed || !['home', 'admin', 'admin-orders'].includes(page()) || (owns() && !owner) || Date.now() < store.get(owns() ? 'later-malik' : 'later', 0) || !(ask || iphone || api.demo)) return void (el.hidden = true);
  el.hidden = false;
  el.innerHTML = `<img src="${owns() ? 'icon-malik.svg' : 'icon.svg'}" alt="" width="48" height="48"><div><b>${esc(appName())} অ্যাপ ফোনে বসান</b><p class="small">${iphone && !api.demo ? 'Safari-তে Share চেপে “Add to Home Screen” বাছুন।' : owns() ? 'নতুন অর্ডার এলেই খবর পান, দোকান চালান ফোন থেকে।' : 'এক চাপে দোকান খুলুন, অর্ডারের খবর পান।'}</p></div><div class="acts">${iphone && !api.demo ? '' : '<button class="btn" data-yes>ইনস্টল</button>'}<button class="btn line" data-no>পরে</button></div>`;
  el.onclick = async e => {
    if ('yes' in e.target.dataset) {
      if (api.demo) toast('ডেমোতে ইনস্টল হয় না। সাইট চালু হলে এই বোতামে অ্যাপ বসবে।');
      else { ask.prompt(); await ask.userChoice; ask = null; }
    } else if (!('no' in e.target.dataset)) return;
    store.set(owns() ? 'later-malik' : 'later', Date.now() + 7 * 864e5); el.hidden = true;
  };
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; installCard(); });
addEventListener('appinstalled', () => { ask = null; $('#install').hidden = true; });
if (!api.demo && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });

// In the demo a card on the page stands in for the phone's notification.
let noteTimer;
function demoNote(title, body) {
  if (!api.demo) return;
  const el = $('#push'); el.innerHTML = '<img src="icon.svg" alt="" width="40" height="40"><div><b></b><p></p><p class="small">ডেমো নোটিফিকেশন, ফোনে এভাবে আসবে</p></div>';
  $('b', el).textContent = title; $('p', el).textContent = body; el.classList.add('on');
  clearTimeout(noteTimer); noteTimer = setTimeout(() => el.classList.remove('on'), 5000);
}
async function turnOn(save, title, body) {
  if (api.demo) return demoNote(title, body);
  try {
    if (!('PushManager' in window)) throw new Error(iphone ? 'আগে অ্যাপটি হোম স্ক্রিনে বসান, তারপর সেখান থেকে চালু করুন' : 'এই ব্রাউজারে নোটিফিকেশন চলে না');
    if (await Notification.requestPermission() !== 'granted') throw new Error('ব্রাউজারের সেটিংস থেকে নোটিফিকেশনের অনুমতি দিন');
    const reg = await navigator.serviceWorker.ready;
    const key = Uint8Array.from(atob((await api.pushKey()).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await save(sub.endpoint); toast('নোটিফিকেশন চালু হয়েছে');
  } catch (x) { toast(x.message); }
}
const bellButton = o => ['delivered', 'cancelled'].includes(o.status) ? '' : `<button class="btn line" data-bell="${esc(o.code)}">${icon('bell')}অর্ডারের খবর নোটিফিকেশনে পান</button>`;

/* shop */
const SLIDES = [
  ['blue', 'মাঠে নামার সব জিনিস এখানে', 'পছন্দ করুন, অর্ডার দিন, ঘরে বসে হাতে পান।', 'সব পণ্য দেখুন', 'list', [['basketball', 50, 0, 50], ['footballblue', 4, 20, 60], ['cricketred', 56, 62, 40]]],
  ['red', 'বল কিনুন কম দামে', 'ফুটবল, ভলিবল ও বাস্কেটবলে ছাড় চলছে।', 'অফার দেখুন', 'sale', [['volleyball', 48, 2, 52], ['footballcolor', 2, 28, 62]]],
  ['sun', 'ঘরেই হোক জিম', 'ডাম্বেল, ম্যাট, রোপ, কেটলবেল।', 'ফিটনেসের জিনিস', 'fit', [['basketblue', 58, 46, 40], ['dumbbells', 6, 2, 72]]],
];
const card = p => `<article class="good"><a href="#product-${p.id}">${pic(p, cutTag(p))}<h3>${esc(p.name)}</h3></a><button class="heart ${wish.includes(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-pressed="${wish.includes(p.id)}" aria-label="পছন্দে রাখুন">${icon('heart')}</button>${price(p)}<p class="rate">${p.votes ? stars(p.stars, p.votes) : '<span class="small">এখনো রিভিউ নেই</span>'}</p>${p.stock < 1 ? '' : optionsOf(p).length ? `<a class="btn line" href="#product-${p.id}">সাইজ বাছুন</a>` : `<button class="btn" data-add="${p.id}">কার্টে রাখুন</button>`}</article>`;
const empty = (t, go = '<a class="btn" href="#home">পণ্য দেখুন</a>') => `<div class="empty"><img src="photos/cut-footballblue.webp" alt="" width="120" height="120"><p>${t}</p>${go}</div>`;
function toggleWish(id) { wish = wish.includes(id) ? wish.filter(x => x !== id) : [...wish, id]; store.set('wish', wish); toast(wish.includes(id) ? 'পছন্দের তালিকায় রাখা হয়েছে' : 'পছন্দ থেকে সরানো হয়েছে'); }
let ticking;
function home(cat) {
  if (find) cat = undefined;
  const s = shop.settings, cats = groups(shop.products), plain = !cat && !find, sale = shop.products.filter(p => p.flash && p.stock > 0), flash = plain && flashOn(s) && sale.length, vs = vouchersOf(s);
  $('#main').innerHTML = `${plain ? `<section class="slides" aria-label="অফার"><div class="track">${SLIDES.map(([c, h, t, b, to, pics], i) => `<div class="slide ${c}"><div class="in"><div>${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${t}</p><button class="btn ${c === 'blue' ? 'sun' : c === 'red' ? 'white' : ''}" data-to="${to}">${b}</button></div><div class="gear" aria-hidden="true">${pics.map(([k, x, y, w]) => `<img src="photos/cut-${k}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}%">`).join('')}</div></div></div>`).join('')}</div><button class="arrow l" data-move="-1" aria-label="আগের ছবি">${icon('left')}</button><button class="arrow r" data-move="1" aria-label="পরের ছবি">${icon('right')}</button></section>
  <section class="serve band"><p>${icon('cash')}<span><b>ক্যাশ অন ডেলিভারি</b>হাতে পেয়ে টাকা দিন</span></p><p>${icon('truck')}<span><b>ঢাকায় ${tk(s.feeDhaka)}, বাইরে ${tk(s.feeOutside)}</b>ডেলিভারি খরচ</span></p><p>${icon('swap')}<span><b>ফেরত ও বদল</b>${s.policy ? '<a href="#policy">নিয়ম দেখুন</a>' : 'নিয়ম শিগগিরই'}</span></p></section>` : ''}
  <section class="band"><h2 ${plain ? '' : 'hidden'}>খেলা বেছে নিন</h2><nav class="cats" aria-label="খেলার ধরন">${cats.map((c, i) => `<a class="${c === cat ? 'on' : ''}" href="#${c === cat ? 'home' : 'cat-' + i}">${pic(shop.products.findLast(p => p.cat === c))}${esc(c)}</a>`).join('')}</nav></section>
  ${flash ? `<section class="flash" id="sale"><div class="band"><div class="head"><h2>ফ্ল্যাশ সেল</h2><p>শেষ হতে বাকি <b id="clock"></b></p></div><div class="goods row1">${sale.map(card).join('')}</div></div></section>` : ''}
  ${plain && vs.length ? `<section class="band"><h2>ভাউচার</h2><div class="vouchers">${vs.map(v => `<div class="voucher"><b>${tk(v.off)} ছাড়</b><p>কমপক্ষে ${tk(v.min)} কেনাকাটায়<br>কোড: ${esc(v.code)}</p><button class="btn line" data-code="${esc(v.code)}">${voucher === v.code ? 'নেওয়া হয়েছে' : 'নিন'}</button></div>`).join('')}</div></section>` : ''}
  <section class="band" id="goods"><div class="head"><h2 id="count"></h2><select id="sort" aria-label="সাজান"><option value="new">নতুন আগে</option><option value="low">কম দাম আগে</option><option value="high">বেশি দাম আগে</option><option value="best">ভালো রেটিং আগে</option></select></div><div id="list"></div></section>`;
  $('#sort').value = sort;
  $('#sort').onchange = e => { sort = e.target.value; goods(cat); };
  clearInterval(ticking);
  if (flash) {
    const tick = () => {
      const el = $('#clock'); if (!el) return clearInterval(ticking);
      if (!flashOn(shop.settings)) { clearInterval(ticking); return draw(true); }
      const t = Math.floor((Date.parse(s.flashUntil + ':00+06:00') - Date.now()) / 1000), two = n => num(n).padStart(2, '০');
      el.textContent = `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`;
    };
    tick(); ticking = setInterval(tick, 1000);
  }
  goods(cat); installCard();
}
function goods(cat) {
  const q = find.trim().toLowerCase();
  const list = shop.products.filter(p => (!cat || p.cat === cat) && (!q || q.split(/\s+/).every(w => `${p.name} ${p.cat} ${p.about}`.toLowerCase().includes(w))));
  if (sort !== 'new') list.sort((a, b) => sort === 'best' ? b.stars * !!b.votes - a.stars * !!a.votes : sort === 'low' ? cost(a) - cost(b) : cost(b) - cost(a));
  $('#count').textContent = `${q ? `“${find.trim()}”` : cat || 'সব পণ্য'} (${num(list.length)})`;
  $('#list').className = list.length ? 'goods' : '';
  $('#list').innerHTML = list.map(card).join('') || empty('এখানে কোনো পণ্য পাওয়া যায়নি।', '<button class="btn" data-clear>সব পণ্য দেখুন</button>');
}
function wishPage() {
  const list = shop.products.filter(p => wish.includes(p.id));
  $('#main').innerHTML = `<section class="band"><h1>পছন্দের তালিকা</h1><div class="${list.length ? 'goods' : ''}" style="margin-top:18px">${list.map(card).join('') || empty('এখনো কিছু রাখেননি। পণ্যের হার্ট চিহ্নে চাপ দিন।')}</div></section>`;
}
function product(id) {
  const p = shop.products.find(p => p.id === id);
  if (!p) return missing('পণ্যটি আর নেই।');
  const opts = optionsOf(p); let qty = 1;
  $('#main').innerHTML = `<section class="band"><p class="small"><a href="#home">হোম</a> / <a href="#cat-${groups(shop.products).indexOf(p.cat)}">${esc(p.cat)}</a></p><div class="two" style="margin-top:12px">${pic(p, cutTag(p))}<form class="stackd"><h1>${esc(p.name)}</h1><p>${p.votes ? stars(p.stars, p.votes) : '<span class="small">এখনো রিভিউ নেই</span>'}</p>${price(p)}${p.flash && flashOn(shop.settings) ? '<p class="low">ফ্ল্যাশ সেলের দাম</p>' : ''}<p style="white-space:pre-line">${esc(p.about)}</p>${opts.length ? `<fieldset class="chips"><legend>সাইজ বা ধরন</legend>${opts.map(o => `<label><input type="radio" name="opt" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')}</fieldset>` : ''}<div class="qty"><button type="button" data-q="-1" aria-label="কমান">−</button><b>${num(1)}</b><button type="button" data-q="1" aria-label="বাড়ান">+</button></div><p class="small ${p.stock < 6 ? 'low' : ''}">${p.stock < 1 ? 'স্টক শেষ' : `স্টকে আছে ${num(p.stock)}টি`}</p><p class="err" role="alert"></p><div class="acts"><button class="btn" ${p.stock < 1 ? 'disabled' : ''}>কার্টে রাখুন</button><button class="btn" value="buy" ${p.stock < 1 ? 'disabled' : ''}>এখনই কিনুন</button></div><div class="acts"><button type="button" class="btn line" data-wish="${p.id}">${icon('heart')}<span>${wish.includes(p.id) ? 'পছন্দে আছে' : 'পছন্দে রাখুন'}</span></button>${chat(`${p.name} সম্পর্কে জানতে চাই`)}</div><p class="small">ঢাকায় ডেলিভারি ${tk(shop.settings.feeDhaka)}, ঢাকার বাইরে ${tk(shop.settings.feeOutside)}। ক্যাশ অন ডেলিভারি আছে।</p></form></div></section><section class="band soft"><h2>রিভিউ</h2><div id="said"><p class="small">রিভিউ আসছে…</p></div></section><section class="band"><h2 style="margin-bottom:18px">একই ধরনের পণ্য</h2><div class="goods">${shop.products.filter(x => x.cat === p.cat && x.id !== id).slice(0, 5).map(card).join('')}</div></section>`;
  api.reviews(id).then(l => {
    if (page() !== 'product-' + id) return;
    $('#said').innerHTML = l.length ? l.map(r => `<div class="said"><b>${esc(r.name)}</b> ${stars(r.stars)}<p>${esc(r.text)}</p><p class="small">${when(r.at)}</p></div>`).join('') : '<p>এখনো কেউ রিভিউ দেননি। পণ্য হাতে পেয়ে “আমার অর্ডার” থেকে রিভিউ দিতে পারবেন।</p>';
  }).catch(() => { });
  const f = $('#main form');
  f.onclick = e => { const d = e.target.dataset.q; if (d) { qty = Math.max(1, Math.min(p.stock, qty + +d)); $('.qty b').textContent = num(qty); } };
  f.onchange = () => { $('.err').textContent = ''; };
  f.onsubmit = e => {
    e.preventDefault();
    const opt = f.opt ? new FormData(f).get('opt') : '';
    if (opt === null) return void ($('.err').textContent = 'আগে সাইজ বা ধরন বেছে নিন');
    $('.err').textContent = '';
    if (add(p, opt, qty) && e.submitter?.value === 'buy') go('checkout');
  };
}
function missing(t) { $('#main').innerHTML = `<section class="band">${empty(t)}</section>`; }
function cartPage() {
  const l = lines();
  if (!l.length) return missing('কার্ট এখনো খালি।');
  $('#main').innerHTML = `<section class="band"><h1>কার্ট</h1><div class="two" style="margin-top:16px"><div>${l.map((i, n) => `<div class="item">${pic(i.p)}<div><h3>${esc(i.p.name)}</h3><p class="small">${esc(i.opt)}</p><b>${tk(cost(i.p) * i.qty)}</b></div><div><div class="qty"><button data-n="${n}" data-d="-1" aria-label="কমান">−</button><b>${num(i.qty)}</b><button data-n="${n}" data-d="1" aria-label="বাড়ান">+</button></div> <button class="x" data-n="${n}" data-d="0">সরান</button></div></div>`).join('')}</div><div class="box"><div class="row"><span>পণ্যের দাম</span><b>${tk(goodsTotal())}</b></div><p class="small">ডেলিভারি খরচ পরের ধাপে যোগ হবে।</p><a class="btn" href="#checkout">অর্ডার করতে এগিয়ে যান</a><a class="btn line" href="#home">আরও পণ্য দেখুন</a></div></div></section>`;
  $('#main .item').parentNode.onclick = e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    const { p } = l[b.dataset.n], it = cart.find(c => c.id === p.id && c.opt === l[b.dataset.n].opt), d = +b.dataset.d;
    if (d > 0 && inCart(p.id) >= p.stock) return toast(`স্টকে আছে ${num(p.stock)}টি`);
    it.qty = d ? it.qty + d : 0; saveCart(); cartPage();
  };
}
const FIELDS = ['name', 'phone', 'address', 'note', 'area', 'pay', 'trx'];
function checkout() {
  const l = lines(), s = shop.settings;
  if (!l.length) return missing('কার্ট এখনো খালি।');
  const was = store.get('draft', {}), pays = ['cod', 'bkash', 'nagad'].filter(k => k === 'cod' || s[k]);
  const radio = (name, items, v) => items.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}" ${k === v ? 'checked' : ''}><span>${t}</span></label>`).join('');
  $('#main').innerHTML = `<section class="band"><h1>অর্ডার দিন</h1><form class="two" style="margin-top:18px" novalidate><div class="stackd"><label class="field"><span>আপনার নাম</span><input id="o-name" name="name" autocomplete="name" value="${esc(was.name)}"></label><label class="field"><span>মোবাইল নম্বর</span><input id="o-phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(was.phone)}"></label><fieldset class="chips"><legend>ডেলিভারি এলাকা</legend>${radio('area', [['dhaka', `ঢাকার ভেতরে ${tk(s.feeDhaka)}`], ['outside', `ঢাকার বাইরে ${tk(s.feeOutside)}`]], was.area)}</fieldset><label class="field"><span>পুরো ঠিকানা</span><textarea id="o-address" name="address" autocomplete="street-address" placeholder="বাসা, রাস্তা, থানা, জেলা">${esc(was.address)}</textarea></label><label class="field"><span>বাড়তি কথা (না লিখলেও চলবে)</span><textarea id="o-note" name="note" placeholder="যেমন জার্সিতে কোন নাম ও নম্বর লাগবে">${esc(was.note)}</textarea></label><fieldset class="chips"><legend>টাকা দেওয়ার উপায়</legend>${radio('pay', pays.map(k => [k, PAY[k]]), pays.includes(was.pay) ? was.pay : 'cod')}</fieldset><div id="send" class="box"></div></div><div class="box"><h2>আপনার অর্ডার</h2>${l.map(i => `<div class="row"><span>${esc(i.p.name)}${i.opt ? `, ${esc(i.opt)}` : ''} × ${num(i.qty)}</span><b>${tk(cost(i.p) * i.qty)}</b></div>`).join('')}<div class="code-row"><input id="o-voucher" name="voucher" placeholder="ভাউচার কোড" aria-label="ভাউচার কোড" autocomplete="off" value="${esc(voucher)}"><p class="small" id="v-say"></p></div><div class="row"><span>ছাড়</span><b id="off"></b></div><div class="row"><span>ডেলিভারি</span><b id="fee"></b></div><div class="row sum"><span>মোট</span><span id="total"></span></div><p class="err" role="alert"></p><button class="btn wide">অর্ডার নিশ্চিত করুন</button></div></form></section>`;
  const f = $('#main form'), val = k => new FormData(f).get(k) ?? '';
  $('#send').innerHTML = `<p id="how"></p><label class="field"><span>ট্রানজেকশন আইডি</span><input id="o-trx" name="trx" autocomplete="off" value="${esc(was.trx)}"></label>`;
  const cut = () => { const v = vouchersOf(s).find(v => v.code === latin(val('voucher')).toUpperCase()); return v ? { ...v, ok: goodsTotal() >= v.min } : null; };
  const off = () => { const v = cut(); return v?.ok ? Math.min(v.off, goodsTotal()) : 0; };
  const total = () => goodsTotal() - off() + (val('area') ? (val('area') === 'dhaka' ? s.feeDhaka : s.feeOutside) : 0);
  const show = () => {
    const v = cut(), typed = val('voucher').trim();
    $('#off').textContent = tk(off());
    $('#v-say').textContent = !typed ? '' : !v ? 'এই কোড চালু নেই' : v.ok ? 'ভাউচার লেগেছে' : `কমপক্ষে ${tk(v.min)} টাকার পণ্য লাগবে`;
    $('#fee').textContent = val('area') ? tk(total() - goodsTotal() + off()) : 'এলাকা বাছুন';
    $('#total').textContent = tk(total());
    const pay = val('pay'); $('#send').hidden = pay === 'cod'; $('#send').style.display = pay === 'cod' ? 'none' : '';
    if (pay !== 'cod') $('#how').textContent = `${PAY[pay]} নম্বর ${s[pay]}-এ ${tk(total())} পাঠিয়ে ট্রানজেকশন আইডি লিখুন। দোকান মিলিয়ে দেখে অর্ডার নিশ্চিত করবে।`;
  };
  f.oninput = () => { show(); voucher = val('voucher').trim(); store.set('voucher', voucher); store.set('draft', Object.fromEntries(FIELDS.map(k => [k, val(k)]))); };
  show();
  let key = store.get('key', '') || crypto.randomUUID(); store.set('key', key);
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('button.wide', f); b.disabled = true; $('.err', f).textContent = '';
    try {
      done = await api.order({ ...Object.fromEntries(FIELDS.map(k => [k, val(k)])), key, voucher: off() ? val('voucher') : '', total: total(), items: l.map(({ id, opt, qty }) => ({ id, opt, qty })) });
      cart = []; store.set('key', ''); mine = [{ code: done.code, phone: done.phone }, ...mine.filter(m => m.code !== done.code)].slice(0, 10); store.set('mine', mine);
      voucher = ''; store.set('voucher', ''); store.set('draft', { ...store.get('draft', {}), note: '', trx: '' });
      load().catch(() => { }).finally(saveCart); go('done'); demoNote('অর্ডার পেয়েছি', `অর্ডার ${done.code}, মোট ${tk(done.total)}`);
    } catch (x) {
      if (x.status === 409) { await load().catch(() => { }); if (page() === 'checkout') { top(); checkout(); } }
      const el = $('#main .err'); if (el) el.textContent = x.message;
      b.disabled = false;
    }
  };
}
const offRow = o => o.off ? `<div class="row"><span>ভাউচার ${esc(o.voucher)}</span><b>-${tk(o.off)}</b></div>` : '';
const orderView = o => {
  const at = ['new', 'confirmed', 'shipped', 'delivered'].indexOf(o.status);
  return `<div class="box"><p class="small">অর্ডার নম্বর</p><p class="code">${esc(o.code)}</p>${at < 0 ? '<p class="err">অর্ডারটি বাতিল হয়েছে</p>' : `<ol class="steps">${['new', 'confirmed', 'shipped', 'delivered'].map((k, i) => `<li class="${i <= at ? 'on' : ''}">${k === 'new' ? 'অর্ডার পেয়েছি' : STATUS[k]}</li>`).join('')}</ol>`}${o.items.map(i => `<div class="row"><span>${esc(i.name)}${i.opt ? `, ${esc(i.opt)}` : ''} × ${num(i.qty)}</span><b>${tk(i.price * i.qty)}</b></div>`).join('')}${offRow(o)}<div class="row"><span>ডেলিভারি</span><b>${tk(o.fee)}</b></div><div class="row sum"><span>মোট</span><span>${tk(o.total)}</span></div><p>${esc(PAY[o.pay])}${o.trx ? `, ${esc(o.trx)}` : ''}</p><div class="acts">${bellButton(o)}</div>${o.status === 'delivered' ? `<form class="stackd review" data-code="${esc(o.code)}"><h3>রিভিউ দিন</h3><label class="field"><span>পণ্য</span><select id="r-id-${esc(o.code)}" name="id">${[...new Map(o.items.map(i => [i.id, i])).values()].map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></label><fieldset class="chips"><legend>কয়টি তারা</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="stars" value="${n}"><span>${num(n)} ★</span></label>`).join('')}</fieldset><label class="field"><span>কেমন লাগল</span><textarea id="r-text-${esc(o.code)}" name="text"></textarea></label><p class="small">রিভিউয়ের সঙ্গে আপনার নামের প্রথম অংশ দেখা যাবে।</p><button class="btn">রিভিউ পাঠান</button></form>` : ''}</div>`;
};
function donePage() {
  if (!done) return go('track');
  $('#main').innerHTML = `<section class="band two"><div class="stackd"><h1>ধন্যবাদ, আপনার অর্ডার পেয়েছি</h1><p>${api.demo ? 'এটি ডেমো অর্ডার, কোনো পণ্য পাঠানো হবে না।' : `দোকান থেকে ${esc(done.phone)} নম্বরে যোগাযোগ করা হবে।`} অর্ডার নম্বরটি লিখে রাখুন, এটি দিয়ে পরে খোঁজ নিতে পারবেন।</p><div class="acts"><a class="btn" href="#home">আরও পণ্য দেখুন</a></div></div>${orderView(done)}</section>`;
}
async function ordersPage() {
  $('#main').innerHTML = `<section class="band"><div class="head"><h1>আমার অর্ডার</h1><a href="#track">অন্য অর্ডার খুঁজুন</a></div><p class="small">এই ফোনে দেওয়া শেষ ১০টি অর্ডার। আলাদা অ্যাকাউন্ট বা পাসওয়ার্ড লাগে না।</p><div id="mine" class="two" style="margin-top:18px"></div></section>`;
  const got = (await Promise.all(mine.map(m => api.track(m).catch(() => null)))).filter(Boolean);
  if (!$('#mine')) return;
  if (!got.length) { $('#mine').className = ''; $('#mine').innerHTML = empty('এই ফোন থেকে এখনো কোনো অর্ডার দেওয়া হয়নি।'); } else $('#mine').innerHTML = got.map(orderView).join('');
}
function trackPage() {
  $('#main').innerHTML = `<section class="band two"><form class="stackd"><h1>অর্ডার খোঁজ</h1><label class="field"><span>অর্ডার নম্বর</span><input id="t-code" name="code" autocomplete="off" autocapitalize="characters" value="${esc(done?.code)}"></label><label class="field"><span>মোবাইল নম্বর</span><input id="t-phone" name="phone" inputmode="tel" autocomplete="tel" value="${esc(done?.phone)}"></label><p class="err" role="alert"></p><button class="btn">দেখুন</button></form><div id="found"><div class="empty"><p>অর্ডার কোথায় আছে তা এখানে দেখা যাবে।</p></div></div></section>`;
  $('#main form').onsubmit = async e => {
    e.preventDefault(); $('.err').textContent = '';
    try { const o = await api.track(Object.fromEntries(new FormData(e.target))); if ($('#found')) $('#found').innerHTML = orderView(o); } catch (x) { if ($('.err')) $('.err').textContent = x.message; }
  };
}

/* owner */
const act = async (what, body) => {
  try { return await api.admin(what, body); } catch (x) { if (x.status === 401) { owner = null; loginPage(); } toast(x.message); }
};
async function adminPage(tab, id) {
  if (!owner) {
    try { owner = await api.admin('data', {}); } catch (x) { if (x.status !== 401) toast(x.message); return loginPage(); }
    if (!page().startsWith('admin')) return;
  }
  if (tab === 'invoice') return invoice(id);
  if (tab === 'edit') return edit(id);
    $('#main').innerHTML = `<section class="band"><div class="head"><h1>${{ orders: 'অর্ডার', goods: 'পণ্য ও স্টক', reviews: 'রিভিউ', setup: 'দোকান ও অফার' }[tab]}</h1>${api.demo ? '' : '<button class="btn line" id="out">লগ আউট</button>'}</div><div id="tab"></div></section>`;
  if ($('#out')) $('#out').onclick = async () => { await act('logout', {}); owner = null; go('admin'); };
  top(); installCard();
  ({ orders: ordersTab, goods: goodsTab, reviews: reviewsTab, setup: setupTab })[tab]();
}
function loginPage() {
  $('#main').innerHTML = `<section class="band"><form class="stackd" style="max-width:400px;margin:auto"><h1>মালিকের লগইন</h1><label class="field"><span>পাসওয়ার্ড</span><input id="pw" type="password" name="password" autocomplete="current-password"></label><p class="err" role="alert"></p><button class="btn">ঢুকুন</button></form></section>`;
  $('#main form').onsubmit = async e => {
    e.preventDefault();
    try { await api.admin('login', { password: $('#pw').value }); draw(); } catch (x) { $('.err').textContent = x.message; }
  };
}
function ordersTab() {
  const today = dayOf(Date.now() / 1000), good = owner.orders.filter(o => o.status !== 'cancelled');
  const day = good.filter(o => dayOf(o.at) === today), month = good.filter(o => dayOf(o.at).slice(0, 7) === today.slice(0, 7)), sum = l => l.reduce((s, o) => s + o.total - o.fee, 0);
  $('#tab').innerHTML = `<div class="nums"><div>আজকের অর্ডার<b>${num(day.length)}</b></div><div>আজকের বিক্রি<b>${tk(sum(day))}</b></div><div>এই মাসের অর্ডার<b>${num(month.length)}</b></div><div>এই মাসের বিক্রি<b>${tk(sum(month))}</b></div></div><div class="head"><label class="field" style="flex:1 1 240px;max-width:380px"><input id="of" type="search" placeholder="নাম, ফোন বা অর্ডার নম্বর" aria-label="অর্ডার খুঁজুন" value="${esc(orderFind)}"></label><select id="os" aria-label="অবস্থা"><option value="">সব অর্ডার</option>${Object.entries(STATUS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><button class="btn line" id="again">নতুন অর্ডার দেখুন</button><button class="btn line" id="bell">${icon('bell')}নোটিফিকেশন চালু করুন</button></div><div id="orders"></div>`;
  $('#os').value = orderShow;
  $('#of').oninput = e => { orderFind = e.target.value; orderList(); };
  $('#os').onchange = e => { orderShow = e.target.value; orderList(); };
  $('#again').onclick = refresh;
  $('#bell').onclick = () => turnOn(endpoint => api.admin('push', { endpoint }), 'নতুন অর্ডার এসেছে', 'নমুনা ক্রেতা, মোট ২৩৬০ টাকা');
  orderList();
}
async function refresh() { const d = await act('data', {}); if (d) { owner = d; if (page() === 'admin' || page() === 'admin-orders') draw(); } }
function orderList() {
  const q = orderFind.trim().toLowerCase();
  const list = owner.orders.filter(o => (!orderShow || o.status === orderShow) && (!q || `${o.name} ${o.phone} ${o.code}`.toLowerCase().includes(q)));
  $('#orders').innerHTML = list.map(o => `<article class="order ${o.status === 'new' ? 'new' : ''}"><div><h3>${esc(o.name)}</h3><p>${esc(o.phone)}</p><p>${esc(o.address)}</p>${o.note ? `<p><b>বাড়তি কথা:</b> ${esc(o.note)}</p>` : ''}</div><div><p class="small">${esc(o.code)}, ${when(o.at)}</p><ul>${o.items.map(i => `<li>${esc(i.name)}${i.opt ? `, ${esc(i.opt)}` : ''} × ${num(i.qty)}</li>`).join('')}</ul></div><div class="stackd" style="gap:8px"><div><b class="price">${tk(o.total)}</b><p class="small">${esc(PAY[o.pay])}${o.trx ? `, TrxID ${esc(o.trx)}` : ''}</p></div>${o.status === 'cancelled' ? '<p class="err">বাতিল</p>' : `<select data-id="${o.id}" aria-label="অর্ডারের অবস্থা">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${t}</option>`).join('')}</select>`}<a href="#admin-invoice-${o.id}">মেমো দেখুন</a></div></article>`).join('') || `<div class="empty"><p>${owner.orders.length ? 'এমন কোনো অর্ডার নেই।' : 'এখনো কোনো অর্ডার আসেনি।'}</p></div>`;
  $('#orders').onchange = async e => {
    const id = +e.target.dataset.id, o = await act('order', { id, status: e.target.value });
    if (o) { owner.orders = owner.orders.map(x => x.id === id ? o : x); toast(o.status === 'cancelled' ? 'বাতিল হয়েছে, পণ্য স্টকে ফিরেছে' : 'অবস্থা বদলানো হয়েছে'); demoNote(`অর্ডার ${o.code}`, `আপনার অর্ডার: ${STATUS[o.status]}`); if (o.status === 'cancelled') await reload(); }
    if (owner && page().startsWith('admin')) draw(true);
  };
}
async function reload() { const d = await act('data', {}); if (d) owner = d; await load().catch(() => { }); }
function reviewsTab() {
  const name = id => owner.products.find(p => p.id === id)?.name || 'মুছে ফেলা পণ্য';
  $('#tab').innerHTML = owner.reviews.map((r, i) => `<div class="said head"><div><b>${esc(name(r.product))}</b> ${stars(r.stars)}<p>${esc(r.name)}: ${esc(r.text)}</p></div><button class="btn bad" data-i="${i}">মুছুন</button></div>`).join('') || '<div class="empty"><p>এখনো কোনো রিভিউ আসেনি।</p></div>';
  document.querySelectorAll('#tab [data-i]').forEach(b => sure(b, async () => { const { order_id, product } = owner.reviews[b.dataset.i]; if (await act('review-delete', { order_id, product })) { await reload(); draw(); } }));
}
function goodsTab() {
  const samples = owner.products.filter(p => p.sample).length, low = owner.products.filter(p => p.stock < 6).length;
  $('#tab').innerHTML = `<div class="acts" style="margin-bottom:16px"><a class="btn" href="#admin-edit-0">নতুন পণ্য যোগ করুন</a>${samples ? `<button class="btn bad" id="clean">নমুনা পণ্য মুছুন (${num(samples)})</button>` : ''}</div>${low ? `<p class="low">${num(low)}টি পণ্যের স্টক কম বা শেষ।</p>` : ''}${[...owner.products].sort((a, b) => a.stock - b.stock).map(p => `<div class="stock">${pic(p)}<div><h3>${esc(p.name)}</h3><p class="small">${esc(p.cat)}${p.sample ? ', নমুনা' : ''}${p.hidden ? ', লুকানো' : ''}</p></div><div class="n"><b>${tk(p.price)}</b> <span class="${p.stock < 6 ? 'low' : 'small'}">স্টক ${num(p.stock)}</span></div><a class="btn line" href="#admin-edit-${p.id}">বদলান</a></div>`).join('')}`;
  if (samples) sure($('#clean'), async () => { if (await act('samples-delete', {})) { await reload(); draw(); toast('নমুনা পণ্য মুছে গেছে'); } });
}
// A delete button asks for a second tap.
function sure(b, run) { const t = b.textContent; b.onclick = () => { if (b.dataset.sure) return run(); b.dataset.sure = 1; b.textContent = 'নিশ্চিত? আবার চাপুন'; setTimeout(() => { delete b.dataset.sure; b.textContent = t; }, 4000); }; }
function edit(id) {
  const p = owner.products.find(p => p.id === id) || { name: '', cat: '', about: '', options: '', image: '', price: '', old: 0, flash: 0, stock: '', hidden: 0 };
  let image = p.image;
  const inp = (k, t, more = '') => `<label class="field"><span>${t}</span><input id="p-${k}" name="${k}" value="${esc(p[k] || (k === 'stock' ? p[k] : ''))}" ${more}></label>`;
  $('#main').innerHTML = `<section class="band"><p><a href="#admin-goods">পণ্যের তালিকায় ফিরুন</a></p><h1>${p.id ? 'পণ্য বদলান' : 'নতুন পণ্য'}</h1><form class="two" style="margin-top:16px" novalidate><div class="stackd"><div id="shot">${pic(p)}</div><label class="field"><span>আসল ছবি দিন</span><input id="p-file" type="file" accept="image/*" style="padding:9px"></label></div><div class="stackd">${inp('name', 'পণ্যের নাম')}${inp('cat', 'খেলা বা ধরন (নতুন নামও লেখা যায়)', 'list="cats" autocomplete="off"')}<datalist id="cats">${[...new Set([...CATS, ...owner.products.map(p => p.cat)])].map(c => `<option value="${esc(c)}">`).join('')}</datalist><div class="pair">${inp('price', 'দাম (টাকা)', 'inputmode="numeric"')}${inp('old', 'আগের দাম (ছাড় থাকলে)', 'inputmode="numeric"')}${inp('flash', 'ফ্ল্যাশ সেলের দাম', 'inputmode="numeric"')}${inp('stock', 'স্টকে কয়টি', 'inputmode="numeric"')}</div>${inp('options', 'সাইজ বা ধরন, কমা দিয়ে', 'placeholder="M, L, XL"')}<label class="field"><span>বিবরণ</span><textarea id="p-about" name="about">${esc(p.about)}</textarea></label><label><input id="p-hidden" type="checkbox" name="hidden" ${p.hidden ? 'checked' : ''}> দোকানে এখন দেখাবেন না</label><p class="err" role="alert"></p><div class="acts"><button class="btn">সেভ করুন</button>${p.id ? '<button type="button" class="btn bad" id="del">পণ্য মুছুন</button>' : ''}</div></div></form></section>`;
  const f = $('#main form'), save = $('button:not([type])', f);
  $('#p-file').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    save.disabled = true;
    try {
      const img = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const r = await api.admin('image', await new Promise(r => c.toBlob(r, 'image/jpeg', .82)));
      image = r.id; if ($('#shot')) $('#shot').innerHTML = pic({ ...p, image });
    } catch (x) { toast(x.status ? x.message : 'ছবিটি খোলা যায়নি। JPG বা PNG ছবি দিন।'); }
    save.disabled = false;
  };
  f.onsubmit = async e => {
    e.preventDefault(); save.disabled = true;
    const v = Object.fromEntries(new FormData(f));
    try {
      await api.admin('product', { ...v, id: p.id, image, hidden: !!v.hidden, stockWas: p.stock });
      await reload(); toast('সেভ হয়েছে'); go('admin-goods');
    } catch (x) { save.disabled = false; $('.err').textContent = x.message; }
  };
  if (p.id) sure($('#del'), async () => { if (await act('product-delete', { id: p.id })) { await reload(); go('admin-goods'); } });
}
function setupTab() {
  const s = owner.settings, inp = (k, t, more = '') => `<label class="field"><span>${t}</span><input id="s-${k}" name="${k}" value="${esc(s[k])}" ${more}></label>`;
  $('#tab').innerHTML = `<form class="stackd" style="max-width:720px" novalidate>${inp('name', 'দোকানের নাম')}<div class="pair">${inp('phone', 'দোকানের ফোন', 'inputmode="tel"')}${inp('address', 'দোকানের ঠিকানা')}</div>${inp('notice', 'ওপরের ঘোষণা')}<div class="pair">${inp('feeDhaka', 'ঢাকার ভেতরে ডেলিভারি', 'inputmode="numeric"')}${inp('feeOutside', 'ঢাকার বাইরে ডেলিভারি', 'inputmode="numeric"')}</div><div class="pair">${inp('bkash', 'বিকাশ নম্বর', 'inputmode="tel"')}${inp('nagad', 'নগদ নম্বর', 'inputmode="tel"')}</div><p class="small">নম্বর দিলে তবেই ক্রেতা বিকাশ বা নগদ বেছে নিতে পারবেন।</p>${inp('flashUntil', 'ফ্ল্যাশ সেল শেষ হবে (বাংলাদেশ সময়)', 'type="datetime-local"')}<label class="field"><span>ভাউচার, এক লাইনে একটি: কোড, কত টাকা ছাড়, কমপক্ষে কত টাকার কেনাকাটা</span><textarea id="s-vouchers" name="vouchers" placeholder="EID100, 100, 1000">${esc(s.vouchers)}</textarea></label><label class="field"><span>ফেরত ও বদলের নিয়ম</span><textarea id="s-policy" name="policy">${esc(s.policy)}</textarea></label><p class="err" role="alert"></p><button class="btn" style="justify-self:start">সেভ করুন</button></form>`;
  $('#tab form').onsubmit = async e => {
    e.preventDefault(); $('.err').textContent = '';
    try { owner.settings = await api.admin('settings', Object.fromEntries(new FormData(e.target))); await load(); top(); foot(); toast('সেভ হয়েছে'); } catch (x) { $('.err').textContent = x.message; }
  };
}
function invoice(id) {
  const o = owner.orders.find(o => o.id === id), s = owner.settings;
  if (!o) return missing('অর্ডারটি পাওয়া যায়নি।');
  $('#main').innerHTML = `<section class="band"><div class="acts noprint" style="max-width:760px;margin:0 auto 16px"><a class="btn line" href="#admin">অর্ডারে ফিরুন</a>${api.demo ? '<p class="small">আসল দোকানে এখানে প্রিন্ট বোতাম থাকবে।</p>' : '<button class="btn" id="print">প্রিন্ট করুন</button>'}</div><div class="paper"><div class="top"><div><h1>${esc(s.name)}</h1><p>${esc(s.address)}</p><p>${esc(s.phone)}</p></div><div><h2>ক্যাশ মেমো</h2><p>${esc(o.code)}</p><p>${when(o.at)}</p></div></div><div><b>${esc(o.name)}</b><p>${esc(o.phone)}</p><p>${esc(o.address)}</p></div><table><thead><tr><th>পণ্য</th><th>দর</th><th>সংখ্যা</th><th>দাম</th></tr></thead><tbody>${o.items.map(i => `<tr><td>${esc(i.name)}${i.opt ? `, ${esc(i.opt)}` : ''}</td><td>${tk(i.price)}</td><td>${num(i.qty)}</td><td>${tk(i.price * i.qty)}</td></tr>`).join('')}${o.off ? `<tr><td colspan="3">ভাউচার ${esc(o.voucher)}</td><td>-${tk(o.off)}</td></tr>` : ''}<tr><td colspan="3">ডেলিভারি</td><td>${tk(o.fee)}</td></tr><tr><td colspan="3"><b>মোট</b></td><td><b>${tk(o.total)}</b></td></tr></tbody></table><p>${esc(PAY[o.pay])}${o.trx ? `, TrxID ${esc(o.trx)}` : ''}</p></div></section>`;
  if ($('#print')) $('#print').onclick = () => window.print();
}

/* start */
async function load() { shop = await api.shop(); }
function draw(stay) {
  const h = page(); let m;
  $('#install').hidden = true; top();
  if (owns() && !h.startsWith('admin')) return go('admin');
  if ((m = /^cat-(\d+)$/.exec(h))) home(groups(shop.products)[m[1]]);
  else if ((m = /^product-(\d+)$/.exec(h))) product(+m[1]);
  else if (owns() && (m = /^admin(?:-(orders|goods|reviews|setup|edit|invoice))?(?:-(\d+))?$/.exec(h))) adminPage(m[1] || 'orders', +m[2]);
  else if (h === 'policy') $('#main').innerHTML = `<section class="band stackd"><h1>ফেরত ও বদলের নিয়ম</h1><p style="white-space:pre-line;max-width:65ch">${esc(shop.settings.policy || 'এখনো লেখা হয়নি।')}</p></section>`;
  else (({ cart: cartPage, checkout, done: donePage, track: trackPage, orders: ordersPage, wish: wishPage })[h] || (() => home()))();
  if (stay !== true) scrollTo(0, 0);
}
addEventListener('hashchange', () => { draw(); if (document.activeElement?.id !== 'find') $('#main').focus({ preventScroll: true }); });
// Buttons that appear on many pages.
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-chat]'); if (!b) return;
  const d = b.dataset;
  if (d.add) add(shop.products.find(p => p.id === +d.add), '', 1);
  if (d.wish) {
    toggleWish(+d.wish); const on = wish.includes(+d.wish);
    if (page() === 'wish') return wishPage();
    document.querySelectorAll(`.heart[data-wish="${d.wish}"]`).forEach(x => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if ($('span', b)) $('span', b).textContent = on ? 'পছন্দে আছে' : 'পছন্দে রাখুন';
  }
  if ('clear' in d) { find = $('#find').value = ''; go('home'); }
  if (d.code) { voucher = d.code; store.set('voucher', voucher); document.querySelectorAll('.voucher button').forEach(x => { x.textContent = x === b ? 'নেওয়া হয়েছে' : 'নিন'; }); toast('অর্ডার দেওয়ার সময় ভাউচার লেগে যাবে'); }
  if (d.move) { const t = $('.track'), n = t.children.length, i = (Math.round(t.scrollLeft / t.clientWidth) + +d.move + n) % n; t.scrollTo({ left: i * t.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  if (d.to === 'fit') { const i = groups(shop.products).indexOf('ফিটনেস'); go(i < 0 ? 'home' : 'cat-' + i); }
  if (d.to === 'list' || d.to === 'sale') ($('#' + (d.to === 'sale' ? 'sale' : 'goods')) || $('#goods')).scrollIntoView({ behavior: 'smooth' });
  if (d.bell) { const o = mine.find(m => m.code === d.bell) || { code: d.bell, phone: $('#t-phone')?.value }; turnOn(endpoint => api.push({ ...o, endpoint }), `অর্ডার ${d.bell}`, 'অর্ডারের খবর এভাবে আসবে'); }
  if ('chat' in d && api.demo) { e.preventDefault(); toast('আসল ফোন নম্বর বসালে এখানে WhatsApp খুলবে'); }
});
document.addEventListener('submit', async e => {
  if (!e.target.matches('.review')) return;
  e.preventDefault();
  const code = e.target.dataset.code, m = mine.find(m => m.code === code) || { code, phone: $('#t-phone')?.value };
  try { await api.review({ ...m, stars: 0, ...Object.fromEntries(new FormData(e.target)) }); e.target.innerHTML = '<p>ধন্যবাদ, আপনার রিভিউ পেয়েছি।</p>'; await load(); } catch (x) { toast(x.message); }
});
top();
load().then(() => { top(); foot(); draw(); }, x => {
  $('#main').innerHTML = `<section class="band"><div class="empty"><p></p><button class="btn">আবার চেষ্টা করুন</button></div></section>`;
  $('#main p').textContent = x.message; $('#main button').onclick = () => location.reload();
});
// The owner's order list looks for new orders by itself.
setInterval(() => { if (!api.demo && owner && ['admin', 'admin-orders'].includes(page()) && !document.hidden && !/INPUT|SELECT/.test(document.activeElement?.tagName)) refresh(); }, 60000);
