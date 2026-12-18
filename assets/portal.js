/* بوابة الموظفين - نواة | إعدادات ودوال مشتركة بين كل الصفحات */
const PORTAL = {
  API: 'https://haiii2.app.n8n.cloud/webhook',
  COMPANY_SITE: 'https://brazilianbrown91-web.github.io/nawah-automation/',
  DEPARTMENTS: ['التطوير', 'التصميم UI/UX', 'الدعم الفني', 'البنية التحتية DevOps', 'إدارة المنتجات', 'المبيعات', 'الموارد البشرية'],
  DEVICES: ['MacBook Pro', 'لابتوب Windows', 'لابتوب Linux', 'لا يحتاج جهاز']
};

/* يرسل طلب POST لـ n8n ويرجّع { ok, status, data } */
async function api(path, body) {
  try {
    const res = await fetch(PORTAL.API + '/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: {} };
  }
}

/* حماية النصوص قبل إدخالها في HTML */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* تاريخ بالعربي (ميلادي) بتوقيت الرياض */
const fmtDate = (iso, withTime) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d)) return '-';
  const opt = { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' };
  if (withTime) { opt.hour = 'numeric'; opt.minute = '2-digit'; }
  return d.toLocaleString('ar-u-ca-gregory-nu-latn', opt);
};

/* تاريخ اليوم بصيغة yyyy-mm-dd (محلي) */
const todayISO = (plusDays = 0) => {
  const d = new Date(); d.setDate(d.getDate() + plusDays);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

const isEmail = v => /^\S+@\S+\.\S+$/.test(String(v).trim());

const fillSelect = (el, items, placeholder) => {
  el.innerHTML = '<option value="" disabled selected>' + placeholder + '</option>' + items.map(i => '<option>' + esc(i) + '</option>').join('');
};

/* شارة الحالة */
const statusBadge = s => s === 'تم التنفيذ'
  ? '<span class="badge done">تم التنفيذ</span>'
  : '<span class="badge pending">قيد التنفيذ</span>';
