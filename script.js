// ===== إعدادات المتجر (عدّلها هنا فقط) =====
const WHATSAPP = '213660018673';   // رقم واتساب بالصيغة الدولية
const TELEGRAM_USER = '';          // اسم مستخدم تليغرام بدون @ (اتركه فارغاً لاستعمال الرقم)
const DISCOUNT_FROM = 10;          // الخصم عند 10 باكيات أو أكثر
const SOLD_OUT = ['satin-2', 'satin-4', 'crepe-2'];  // منتجات غير متوفرة (احذف الرمز لإعادة المنتج)
const DISCOUNT_RATE = 0.03;        // 3%
const BAR_FROM = 7;                // يظهر شريط التحفيز ابتداءً من 7 باكيات

// ===== المنتجات =====
// الصور: ترفع مع الملفات مباشرة بنفس الاسم (مثلاً qatifa-1.jpg)
const ALL_CAT = { id: 'all', name: 'الكل' };
const CATS = [
  { id: 'qatifa', name: 'شوشوات قطيفة', fabric: 'قطيفة', keys: [1, 2, 3, 4, 's1', 's2', 'v1', 'v2'] },
  { id: 'satin',  name: 'شوشوات ساتان', fabric: 'ساتان', keys: [1, 2, 3, 4, 's1', 's2', 'v1', 'v2'] },
  { id: 'crepe',  name: 'شوشوات كريب',  fabric: 'كريب',  keys: [1, 2, 'v1'] }
];
const MODELS = {
  1:    { label: 'ملون بسيط', price: 700 },
  2:    { label: 'ملون مزين بالعقروش', price: 900 },
  3:    { label: 'أسود بسيط', price: 700 },
  4:    { label: 'أسود مزين بالعقروش', price: 900 },
  's1': { label: 'ملون صغير الحجم', price: 500 },
  's2': { label: 'أسود صغير الحجم', price: 500 },
  'v1': { label: 'ملون بسيط كبيرة الحجم (شوشو فوليم)', price: 960, pack: 12 },
  'v2': { label: 'أسود بسيط كبيرة الحجم (شوشو فوليم)', price: 960, pack: 12 }
};
const PRODUCTS = [];
CATS.forEach(c => {
  c.keys.forEach(k => {
    const m = MODELS[k];
    PRODUCTS.push({
      id: c.id + '-' + k, cat: c.id,
      name: 'شوشوات ' + c.fabric + ' ' + m.label, pack: m.pack || 20,
      soldout: SOLD_OUT.includes(c.id + '-' + k), price: m.price, img: c.id + '-' + k + '.jpg'
    });
  });
});
// ترتيب عشوائي لفئة "الكل" (يتغير مع كل زيارة أو تحديث للصفحة)
const SHUFFLED = PRODUCTS.slice();
for (let i = SHUFFLED.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [SHUFFLED[i], SHUFFLED[j]] = [SHUFFLED[j], SHUFFLED[i]];
}

// ===== الحالة =====
const cart = {};   // id -> الكمية
let activeCat = ALL_CAT.id;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n) + ' د.ج';

function totals() {
  let qty = 0, sum = 0;
  PRODUCTS.forEach(p => { const q = cart[p.id] || 0; qty += q; sum += q * p.price; });
  const disc = qty >= DISCOUNT_FROM ? sum * DISCOUNT_RATE : 0;
  return { qty, sum, disc, total: sum - disc };
}

// ===== العرض =====
function renderCats() {
  $('cats').innerHTML = [ALL_CAT].concat(CATS).map(c =>
    `<button class="cat ${c.id === activeCat ? 'on' : ''}" data-cat="${c.id}">${c.name}</button>`).join('');
}
const unitPrice = p => +(p.price / p.pack).toFixed(1);
function qtyInput(id) {
  return `<input class="qty" data-qty="${id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="الكمية" value="${cart[id] || 0}">`;
}
function renderProducts() {
  const list = activeCat === 'all' ? SHUFFLED : PRODUCTS.filter(p => p.cat === activeCat);
  $('products').innerHTML = list.map((p, i) => `
    <article class="card ${p.soldout ? 'sold' : ''}" style="--i:${i}">
      <div class="pic" style="background-image:url('${p.img}')">${p.soldout ? '<em class="badge">غير متوفر حالياً</em>' : ''}</div>
      <h4>${p.name}</h4>
      <div class="price">${p.price} د.ج / ${p.pack} قطعة في الباكي<span class="unit">${unitPrice(p)} د.ج للقطعة</span></div>
      ${p.soldout ? '<div class="na">غير متوفر حالياً - نفدت الكمية</div>' : `<div class="step">
        <button data-add="${p.id}" aria-label="زيادة">+</button>
        ${qtyInput(p.id)}
        <button data-sub="${p.id}" aria-label="إنقاص">-</button>
      </div>`}
    </article>`).join('');
}
function bump(el) {
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}
function setText(el, v) {
  const t = String(v);
  if (el.textContent !== t) { el.textContent = t; bump(el); }
}
function barText(q) {
  const n = DISCOUNT_FROM - q, pct = Math.round(DISCOUNT_RATE * 100);
  const more = n === 1 ? 'باكي واحداً آخر' : n === 2 ? 'باكيين آخرين' : n + ' باكيات أخرى';
  return q >= DISCOUNT_FROM ? `مبروك! تم تفعيل خصم ${pct}% على طلبيتك 🎉`
    : `أضف ${more} لتفعيل خصم ${pct}% الفوري`;
}
function placeBar() {
  const b = $('cartBtn'), bar = $('discBar');
  if (!b.offsetWidth) return;
  const cs = getComputedStyle(b);
  const bottom = parseFloat(cs.bottom), left = parseFloat(cs.left);
  if (isNaN(bottom) || isNaN(left)) return;
  bar.style.left = left + 'px'; bar.style.right = 'auto';
  bar.style.width = b.offsetWidth + 'px';
  bar.style.bottom = (bottom + b.offsetHeight + 8) + 'px';
}
function updateBar(q) {
  const bar = $('discBar');
  const show = q >= BAR_FROM;
  if (show) {
    placeBar();
    $('dbText').textContent = barText(q);
    $('dbFill').style.width = Math.min(100, q / DISCOUNT_FROM * 100) + '%';
  }
  bar.classList.toggle('show', show);
  bar.classList.toggle('done', q >= DISCOUNT_FROM);
}
function renderCart(fromInput) {
  const t = totals();
  $('cartTotal').textContent = fmt(t.total);
  setText($('cartCount'), t.qty);
  $('sumQty').textContent = t.qty;
  $('sumTotal').textContent = fmt(t.total);
  $('discRow').classList.toggle('hidden', t.disc === 0);
  $('sumDisc').textContent = '- ' + fmt(t.disc);
  $('cartBtn').classList.toggle('is-off', t.qty === 0);
  updateBar(t.qty);

  const ae = document.activeElement;
  const editing = fromInput === true && ae && ae.closest && ae.closest('#items');
  if (!editing) {
    const lines = PRODUCTS.filter(p => cart[p.id]).map(p => `
      <div class="line">
        <div><b>${p.name}</b><small data-ls="${p.id}">${cart[p.id]} × ${p.price} د.ج</small></div>
        <div class="mini">
          <button data-add="${p.id}">+</button>${qtyInput(p.id)}<button data-sub="${p.id}">-</button>
          <b class="lt" data-lt="${p.id}">${fmt(cart[p.id] * p.price)}</b>
        </div>
      </div>`).join('');
    $('items').innerHTML = lines || '<p class="empty">الفاتورة فارغة، اختر منتجات أولاً.</p>';
  } else {
    PRODUCTS.forEach(p => {
      const ls = document.querySelector(`[data-ls="${p.id}"]`), lt = document.querySelector(`[data-lt="${p.id}"]`);
      if (ls) ls.textContent = `${cart[p.id] || 0} × ${p.price} د.ج`;
      if (lt) lt.textContent = fmt((cart[p.id] || 0) * p.price);
    });
  }
  document.querySelectorAll('input[data-qty]').forEach(el => {
    if (el === ae) return;
    const v = String(cart[el.dataset.qty] || 0);
    if (el.value !== v) { el.value = v; bump(el); }
  });
}
function setQty(id, n) {
  const pr = PRODUCTS.find(x => x.id === id);
  if (!pr || pr.soldout) return;
  n = Math.max(0, Math.min(999, n || 0));
  if (n) cart[id] = n; else delete cart[id];
}
function change(id, d) {
  setQty(id, (cart[id] || 0) + d);
  renderCart();
}

// ===== الأحداث =====
document.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.cat && t.dataset.cat !== activeCat) {
    activeCat = t.dataset.cat;
    document.querySelectorAll('#cats .cat').forEach(b => b.classList.toggle('on', b === t));
    const nav = $('cats'), nr = nav.getBoundingClientRect(), br = t.getBoundingClientRect();
    nav.scrollBy({ left: (br.left + br.width / 2) - (nr.left + nr.width / 2), behavior: 'smooth' });
    renderProducts();
  }
  if (t.dataset.add) change(t.dataset.add, 1);
  if (t.dataset.sub) change(t.dataset.sub, -1);
});
// إدخال الكمية يدوياً
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset || !el.dataset.qty) return;
  const clean = el.value.replace(/\D/g, '').slice(0, 3);
  if (clean !== el.value) el.value = clean;
  setQty(el.dataset.qty, parseInt(clean || '0', 10));
  renderCart(true);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset && el.dataset.qty) el.value = cart[el.dataset.qty] || 0;
});
document.addEventListener('focusin', e => {
  if (e.target.dataset && e.target.dataset.qty) e.target.select();
});
window.addEventListener('resize', () => { if ($('discBar').classList.contains('show')) placeBar(); });

function openModal() {
  renderCart();
  const m = $('modal');
  m.classList.remove('hidden'); void m.offsetWidth; m.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  const m = $('modal');
  m.classList.remove('show');
  document.body.style.overflow = '';
  setTimeout(() => { if (!m.classList.contains('show')) m.classList.add('hidden'); }, 320);
}
$('cartBtn').onclick = openModal;
$('closeModal').onclick = closeModal;
$('modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

let gpsLink = '';
$('gpsBtn').onclick = () => {
  if (!navigator.geolocation) { $('msg').textContent = 'متصفحك لا يدعم تحديد الموقع.'; return; }
  $('gpsBtn').textContent = '⏳ جارٍ تحديد الموقع...';
  navigator.geolocation.getCurrentPosition(pos => {
    gpsLink = `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`;
    $('gpsBtn').textContent = '✅ تم تحديد موقعك';
  }, () => {
    $('gpsBtn').textContent = '📍 مشاركة موقعي الجغرافي (GPS)';
    $('msg').textContent = 'تعذر تحديد الموقع، اسمح للمتصفح بالوصول إليه.';
  });
};

function buildMessage() {
  const t = totals();
  const lines = PRODUCTS.filter(p => cart[p.id])
    .map(p => `- ${p.name}: ${cart[p.id]} × ${p.price} = ${cart[p.id] * p.price} د.ج`).join('\n');
  return `طلبية جملة - Crown Elite\n\n${lines}\n\nعدد الباكيات: ${t.qty}\n` +
    (t.disc ? `خصم 3%: -${Math.round(t.disc)} د.ج\n` : '') +
    `المجموع النهائي: ${Math.round(t.total)} د.ج\n\n` +
    `الاسم: ${$('fName').value.trim()}\nالهاتف: ${$('fPhone').value.trim()}\n` +
    `العنوان: ${$('fAddr').value.trim()}` + (gpsLink ? `\nالموقع: ${gpsLink}` : '');
}
function validate() {
  if (!totals().qty) { $('msg').textContent = 'اختر منتجاً واحداً على الأقل.'; return false; }
  if (!$('fName').value.trim() || !$('fPhone').value.trim() || !$('fAddr').value.trim()) {
    $('msg').textContent = 'املأ الاسم ورقم الهاتف والعنوان.'; return false;
  }
  $('msg').textContent = ''; return true;
}
$('sendWA').onclick = () => {
  if (validate()) { saveCustomer(); window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(buildMessage())}`, '_blank'); }
};
$('sendTG').onclick = () => {
  if (!validate()) return;
  saveCustomer();
  const text = encodeURIComponent(buildMessage());
  const target = TELEGRAM_USER ? TELEGRAM_USER : '+' + WHATSAPP;
  window.open(`https://t.me/${target}?text=${text}`, '_blank');
};

// ===== تذكّر بيانات الزبون (تُحفظ في جهازه هو فقط) =====
const KEY = 'ce_customer';
function loadCustomer() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) { $('fName').value = d.n || ''; $('fPhone').value = d.p || ''; $('fAddr').value = d.a || ''; }
  } catch (e) {}
}
function saveCustomer() {
  try {
    if ($('remember').checked) {
      localStorage.setItem(KEY, JSON.stringify({ n: $('fName').value.trim(), p: $('fPhone').value.trim(), a: $('fAddr').value.trim() }));
    } else localStorage.removeItem(KEY);
  } catch (e) {}
}
loadCustomer();

renderCats(); renderProducts(); renderCart();
