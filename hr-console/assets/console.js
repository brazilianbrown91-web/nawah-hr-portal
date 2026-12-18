/* نواة HR | البوابة الداخلية: دخول + لوحة الطلبات */
{
  const SESSION_KEY = 'nawah_hr_session';
  const LOCK_KEY = 'nawah_hr_lock';
  const MAX_TRIES = 5, LOCK_SECONDS = 60;
  const $ = id => document.getElementById(id);
  let session = null;   // { token, expires_at, user: { name, username, email, role } }
  let all = [];
  let tab = 'pending';
  let expiryTimer = null;

  const store = {
    get: (k, s) => { try { return JSON.parse((s ? sessionStorage : localStorage).getItem(k) || 'null'); } catch (e) { return null; } },
    set: (k, v, s) => { try { (s ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: (k, s) => { try { (s ? sessionStorage : localStorage).removeItem(k); } catch (e) {} }
  };
  const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2600); };

  /* ---------- الدخول ---------- */
  const showLogin = err => {
    clearTimeout(expiryTimer);
    $('appView').hidden = true; $('loginView').hidden = false;
    const m = $('loginMsg');
    if (err) { m.textContent = err; m.style.display = 'block'; } else m.style.display = 'none';
    $('password').value = '';
    ($('username').value ? $('password') : $('username')).focus();
  };

  const lockLeft = () => { const l = store.get(LOCK_KEY); return l && l.until > Date.now() ? Math.ceil((l.until - Date.now()) / 1000) : 0; };
  const failed = () => {
    const l = store.get(LOCK_KEY) || { fails: 0 };
    l.fails = (l.until && l.until < Date.now()) ? 1 : l.fails + 1;
    l.until = l.fails >= MAX_TRIES ? Date.now() + LOCK_SECONDS * 1000 : 0;
    if (l.until) l.fails = 0;
    store.set(LOCK_KEY, l);
    return l.until ? 0 : MAX_TRIES - l.fails;
  };

  $('pwToggle').addEventListener('click', e => {
    const p = $('password'), show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    e.target.textContent = show ? 'إخفاء' : 'إظهار';
    e.target.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  });

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const u = $('username').value.trim(), p = $('password').value;
    const wait = lockLeft();
    if (wait) return showLogin('تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة متكررة. حاول بعد ' + wait + ' ثانية.');
    if (!u || !p) return showLogin('اكتب اسم المستخدم وكلمة المرور.');
    const b = $('loginBtn'); b.disabled = true; b.textContent = 'جاري التحقق...';
    const r = await api('hr-login', { username: u, password: p });
    b.disabled = false; b.textContent = 'دخول';
    if (r.status === 423) return showLogin('الحساب مقفل مؤقتاً بسبب محاولات دخول خاطئة متكررة. حاول بعد 15 دقيقة أو تواصل مع مدير النظام.');
    if (r.status === 401) {
      const left = failed();
      return showLogin(left ? 'اسم المستخدم أو كلمة المرور غير صحيحة. (متبقي ' + left + ' محاولات)' : 'تم إيقاف الدخول ' + LOCK_SECONDS + ' ثانية بسبب محاولات خاطئة متكررة.');
    }
    if (!r.ok || !r.data.token) return showLogin('ما قدرنا نتحقق من بياناتك الحين، حاول مرة ثانية.');
    store.del(LOCK_KEY);
    session = { token: r.data.token, expires_at: r.data.expires_at, user: r.data.user || {} };
    store.set(SESSION_KEY, session, true);
    enterApp();
  });

  const endSession = (msg, callServer) => {
    if (callServer && session) api('hr-logout', { token: session.token });
    session = null; all = [];
    store.del(SESSION_KEY, true);
    closeModal();
    showLogin(msg);
  };

  /* ---------- النظام ---------- */
  const enterApp = async () => {
    const u = session.user || {};
    $('meName').textContent = u.name || u.username || '-';
    $('meRole').textContent = (u.role || 'الموارد البشرية') + ' · ' + (u.username || '');
    $('meAvatar').textContent = (u.name || u.username || '?').trim().charAt(0);
    $('sessionInfo').textContent = 'الجلسة فعّالة حتى ' + new Date(session.expires_at).toLocaleTimeString('ar-u-nu-latn', { timeZone: 'Asia/Riyadh', hour: 'numeric', minute: '2-digit' });
    clearTimeout(expiryTimer);
    const ms = new Date(session.expires_at) - Date.now();
    if (ms <= 0) return endSession('انتهت الجلسة، سجّل دخولك مرة ثانية.');
    expiryTimer = setTimeout(() => endSession('انتهت الجلسة (8 ساعات)، سجّل دخولك مرة ثانية.'), Math.min(ms, 2147483000));
    $('loginView').hidden = true; $('appView').hidden = false;
    $('rows').innerHTML = '<tr><td colspan="6" class="none">جاري تحميل الطلبات...</td></tr>';
    await load();
  };

  const load = async () => {
    const r = await api('hr-requests', { token: session.token });
    if (r.status === 401) { endSession('انتهت الجلسة، سجّل دخولك مرة ثانية.'); return false; }
    if (!r.ok) { toast('ما قدرنا نجيب الطلبات، حاول مرة ثانية'); return false; }
    all = r.data.requests || [];
    render();
    return true;
  };

  const render = () => {
    const pending = all.filter(x => x.status !== 'تم التنفيذ');
    const done = all.filter(x => x.status === 'تم التنفيذ');
    $('sTotal').textContent = all.length; $('sPending').textContent = pending.length; $('sDone').textContent = done.length;
    $('tPending').textContent = pending.length; $('tDone').textContent = done.length;
    const q = $('q').value.trim().toLowerCase();
    const list = (tab === 'pending' ? pending : tab === 'done' ? done : all)
      .filter(x => !q || (x.employee_name || '').toLowerCase().includes(q) || (x.request_id || '').toLowerCase().includes(q));
    $('rows').innerHTML = list.length ? list.map(x =>
      '<tr>' +
        '<td class="id">' + esc(x.request_id) + '</td>' +
        '<td><div class="who"><b>' + esc(x.employee_name) + '</b><small>' + esc(x.employee_email) + '</small></div></td>' +
        '<td class="dept">' + esc(x.department) + '<small>' + esc(x.job_title) + '</small></td>' +
        '<td class="date">' + fmtDate(x.created_at) + '</td>' +
        '<td>' + statusBadge(x.status) + '</td>' +
        '<td class="act">' + (x.status === 'تم التنفيذ'
          ? '<button class="btn ghost sm" data-view="' + esc(x.request_id) + '">عرض</button>'
          : '<button class="btn sm" data-do="' + esc(x.request_id) + '">تنفيذ الطلب</button>') + '</td>' +
      '</tr>').join('')
      : '<tr><td colspan="6" class="none">' + (tab === 'pending' ? 'ما فيه طلبات قيد التنفيذ 🎉' : 'ما فيه طلبات') + '</td></tr>';
  };

  const openModal = html => { $('modal').innerHTML = html; $('overlay').classList.add('open'); document.body.style.overflow = 'hidden'; const f = $('modal').querySelector('input,select,button'); if (f) f.focus(); };
  const closeModal = () => { $('overlay').classList.remove('open'); document.body.style.overflow = ''; };

  const summary = x =>
    '<dl class="details">' +
      '<div><dt>الموظف</dt><dd>' + esc(x.employee_name) + '</dd></div>' +
      '<div><dt>الإيميل</dt><dd dir="ltr" style="text-align:right">' + esc(x.employee_email) + '</dd></div>' +
      '<div><dt>المسمى الوظيفي</dt><dd>' + esc(x.job_title) + '</dd></div>' +
      '<div><dt>القسم</dt><dd>' + esc(x.department) + '</dd></div>' +
    '</dl>';

  const openExecute = id => {
    const x = all.find(r => r.request_id === id); if (!x) return;
    openModal(
      '<div class="mh"><div><h3 id="mTitle">تنفيذ الطلب</h3><small class="hint" dir="ltr">' + esc(x.request_id) + '</small></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>' +
      summary(x) +
      '<form id="doForm" novalidate><div class="grid">' +
        '<div class="f"><label for="start_date">تاريخ المباشرة</label><input id="start_date" name="start_date" type="date" required min="' + todayISO() + '" value="' + todayISO(3) + '"></div>' +
        '<div class="f"><label for="device">الجهاز المطلوب</label><select id="device" name="device" required></select></div>' +
        '<div class="f full"><label for="manager_email">إيميل المدير المباشر</label><input id="manager_email" name="manager_email" type="email" required dir="ltr"></div>' +
        '<div class="f full"><label for="hr_email">إيميل مسؤول الموارد البشرية</label><input id="hr_email" name="hr_email" type="email" required dir="ltr" value="' + esc(session.user.email || '') + '"><span class="hint">توصله قائمة التجهيز للتأكيد ونسخة من إشعارات المدير</span></div>' +
      '</div><div class="msg" id="doMsg" role="alert"></div>' +
      '<div class="actions"><button class="btn" type="submit" id="doBtn">تأكيد التنفيذ</button><button class="btn ghost" type="button" data-close>إلغاء</button></div></form>'
    );
    fillSelect($('device'), PORTAL.DEVICES, 'اختر الجهاز...');
    $('doForm').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, m = $('doMsg');
      const err = (t, el) => { m.textContent = t; m.style.display = 'block'; if (el) { el.classList.add('bad'); el.focus(); } };
      m.style.display = 'none';
      const missing = [...f.querySelectorAll('[required]')].find(el => !el.value.trim());
      if (missing) return err('فضلاً عبّ كل الحقول.', missing);
      if (!isEmail(f.manager_email.value)) return err('صيغة إيميل المدير غير صحيحة.', f.manager_email);
      if (!isEmail(f.hr_email.value)) return err('صيغة إيميل الموارد البشرية غير صحيحة.', f.hr_email);
      const b = $('doBtn'); b.disabled = true; b.textContent = 'جاري التنفيذ...';
      const r = await api('hr-complete', { token: session.token, request_id: x.request_id, start_date: f.start_date.value, device: f.device.value, manager_email: f.manager_email.value.trim(), hr_email: f.hr_email.value.trim() });
      b.disabled = false; b.textContent = 'تأكيد التنفيذ';
      if (r.status === 401) return endSession('انتهت الجلسة، سجّل دخولك مرة ثانية.');
      if (r.status === 404) return err('هذا الطلب منفّذ مسبقاً أو غير موجود. حدّث القائمة.');
      if (!r.ok) return err('ما قدرنا ننفذ الطلب الحين، حاول مرة ثانية.');
      closeModal();
      toast('تم تنفيذ طلب ' + x.employee_name);
      await load();
    });
  };

  const openView = id => {
    const x = all.find(r => r.request_id === id); if (!x) return;
    openModal(
      '<div class="mh"><div><h3 id="mTitle">تفاصيل الطلب</h3><small class="hint" dir="ltr">' + esc(x.request_id) + '</small></div><button class="x" type="button" data-close aria-label="إغلاق">×</button></div>' +
      summary(x) +
      '<dl class="details">' +
        '<div><dt>تاريخ المباشرة</dt><dd>' + fmtDate(x.start_date) + '</dd></div>' +
        '<div><dt>الجهاز</dt><dd>' + esc(x.device || '-') + '</dd></div>' +
        '<div><dt>المدير المباشر</dt><dd dir="ltr" style="text-align:right">' + esc(x.manager_email || '-') + '</dd></div>' +
        '<div><dt>مسؤول HR</dt><dd dir="ltr" style="text-align:right">' + esc(x.hr_email || '-') + '</dd></div>' +
        '<div><dt>نفّذه</dt><dd>' + esc(x.executed_by || '-') + '</dd></div>' +
        '<div><dt>تاريخ التنفيذ</dt><dd>' + fmtDate(x.completed_at, true) + '</dd></div>' +
      '</dl><div class="actions"><button class="btn ghost" type="button" data-close>إغلاق</button></div>'
    );
  };

  $('refreshBtn').addEventListener('click', async e => { e.target.disabled = true; if (await load()) toast('تم تحديث القائمة'); e.target.disabled = false; });
  $('logoutBtn').addEventListener('click', () => endSession('', true));
  $('q').addEventListener('input', render);
  document.querySelector('.tabs').addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (!t) return;
    tab = t.dataset.tab;
    document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b === t));
    render();
  });
  $('rows').addEventListener('click', e => {
    const d = e.target.closest('[data-do]'), v = e.target.closest('[data-view]');
    if (d) openExecute(d.dataset.do);
    if (v) openView(v.dataset.view);
  });
  $('overlay').addEventListener('click', e => { if (e.target.id === 'overlay' || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.addEventListener('input', e => e.target.classList && e.target.classList.remove('bad'));

  session = store.get(SESSION_KEY, true);
  if (session && session.token && new Date(session.expires_at) > new Date()) enterApp(); else { store.del(SESSION_KEY, true); showLogin(); }
}
