// ===== إعدادات المتجر (عدّلها هنا فقط) =====
const WHATSAPP = '213660018673';   // رقم واتساب بالصيغة الدولية
const TELEGRAM_USER = '';          // اسم مستخدم تليغرام بدون @ (اتركه فارغاً لاستعمال الرقم)
const DISCOUNT_FROM = 10;          // الخصم عند 10 باكيات أو أكثر
const SOLD_OUT = ['satin-2', 'satin-4', 'crepe-2'];  // منتجات غير متوفرة (احذف الرمز لإعادة المنتج)
const DISCOUNT_RATE = 0.03;        // 3%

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
function renderProducts() {
  $('products').innerHTML = (activeCat === 'all' ? SHUFFLED : PRODUCTS.filter(p => p.cat === activeCat)).map(p => `
    <article class="card ${p.soldout ? 'sold' : ''}">
      <div class="pic" style="background-image:url('${p.img}')">${p.soldout ? '<em class="badge">غير متوفر حالياً</em>' : ''}</div>
      <h4>${p.name}</h4>
      <div class="price">${p.price} د.ج / ${p.pack} قطعة في الباكي</div>
      ${p.soldout ? '<div class="na">غير متوفر حالياً - نفدت الكمية</div>' : `<div class="step">
        <button data-add="${p.id}" aria-label="زيادة">+</button>
        <span id="q-${p.id}">${cart[p.id] || 0}</span>
        <button data-sub="${p.id}" aria-label="إنقاص">-</button>
      </div>`}
    </article>`).join('');
}
function renderCart() {
  const t = totals();
  $('cartTotal').textContent = fmt(t.total);
  $('cartCount').textContent = t.qty;
  $('sumQty').textContent = t.qty;
  $('sumTotal').textContent = fmt(t.total);
  $('discRow').classList.toggle('hidden', t.disc === 0);
  $('sumDisc').textContent = '- ' + fmt(t.disc);
  const lines = PRODUCTS.filter(p => cart[p.id]).map(p => `
    <div class="line">
      <div><b>${p.name}</b><small>${cart[p.id]} × ${p.price} د.ج</small></div>
      <div class="mini">
        <button data-add="${p.id}">+</button><b>${cart[p.id]}</b><button data-sub="${p.id}">-</button>
        <b>${fmt(cart[p.id] * p.price)}</b>
      </div>
    </div>`).join('');
  $('items').innerHTML = lines || '<p class="empty">الفاتورة فارغة، اختر منتجات أولاً.</p>';
  PRODUCTS.forEach(p => { const el = $('q-' + p.id); if (el) el.textContent = cart[p.id] || 0; });
}
function change(id, d) {
  const pr = PRODUCTS.find(x => x.id === id);
  if (!pr || pr.soldout) return;
  cart[id] = Math.max(0, (cart[id] || 0) + d);
  if (!cart[id]) delete cart[id];
  renderCart();
}

// ===== الأحداث =====
document.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.cat) { activeCat = t.dataset.cat; renderCats(); renderProducts(); }
  if (t.dataset.add) change(t.dataset.add, 1);
  if (t.dataset.sub) change(t.dataset.sub, -1);
});
$('cartBtn').onclick = () => $('modal').classList.remove('hidden');
$('closeModal').onclick = () => $('modal').classList.add('hidden');
$('modal').onclick = e => { if (e.target.id === 'modal') $('modal').classList.add('hidden'); };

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
