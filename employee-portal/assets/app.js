/* نواة HR | بوابة الموظف: طلب جديد + متابعة طلب */
{
  const $ = id => document.getElementById(id);
  const tabs = { new: [$('tabNew'), $('newPane')], track: [$('tabTrack'), $('trackPane')] };
  const showTab = name => {
    Object.entries(tabs).forEach(([k, [t, p]]) => { t.setAttribute('aria-selected', k === name); p.hidden = k !== name; });
  };
  $('tabNew').addEventListener('click', () => showTab('new'));
  $('tabTrack').addEventListener('click', () => showTab('track'));

  const errorIn = box => (t, el) => { box.textContent = t; box.style.display = 'block'; if (el) { el.classList.add('bad'); el.focus(); } };
  document.addEventListener('input', e => e.target.classList && e.target.classList.remove('bad'));

  /* ---------- طلب جديد ---------- */
  const form = $('reqForm'), msg = $('msg'), btn = $('sendBtn'), showErr = errorIn(msg);
  fillSelect(form.elements.department, PORTAL.DEPARTMENTS, 'اختر القسم...');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    msg.style.display = 'none';
    const missing = [...form.querySelectorAll('[required]')].find(el => !el.value.trim());
    if (missing) return showErr('فضلاً عبّ كل الحقول.', missing);
    if (!isEmail(form.elements.employee_email.value)) return showErr('صيغة البريد الإلكتروني غير صحيحة.', form.elements.employee_email);

    const body = Object.fromEntries(new FormData(form));
    btn.disabled = true; btn.textContent = 'جاري الإرسال...';
    const r = await api('hr-request', body);
    btn.disabled = false; btn.textContent = 'إرسال الطلب';
    if (!r.ok) return showErr('ما قدرنا نرسل الطلب الحين، حاول مرة ثانية بعد شوي.');

    const id = r.data.request_id;
    $('refNo').textContent = id;
    $('receivedAt').textContent = fmtDate(new Date().toISOString(), true);
    $('request_id').value = id;
    $('email').value = body.employee_email.trim();
    form.hidden = true;
    $('result').hidden = false;
    form.reset();
  });

  $('copyBtn').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText($('refNo').textContent); e.target.textContent = 'تم النسخ'; } catch (err) {}
  });
  $('goTrack').addEventListener('click', () => { showTab('track'); lookup(); });

  /* ---------- متابعة طلب ---------- */
  const tForm = $('trackForm'), tMsg = $('tMsg'), findBtn = $('findBtn'), panel = $('statusPanel'), tErr = errorIn(tMsg);

  const render = q => {
    const done = q.status === 'تم التنفيذ';
    panel.innerHTML =
      '<div class="panel-head"><h2>' + esc(q.employee_name) + '</h2>' + statusBadge(q.status) + '</div>' +
      '<p class="sub">' + esc(q.request_id) + '</p>' +
      '<ol class="track">' +
        '<li class="ok"><span class="dot">✓</span><div><b>تم استلام الطلب</b><small>' + fmtDate(q.created_at, true) + '</small></div></li>' +
        '<li class="' + (done ? 'ok' : 'now') + '"><span class="dot">' + (done ? '✓' : '2') + '</span><div><b>' + (done ? 'تمت مراجعة الموارد البشرية' : 'قيد التنفيذ') + '</b><small>' + (done ? 'تم تحديد المباشرة والتجهيز' : 'طلبك عند فريق الموارد البشرية الحين') + '</small></div></li>' +
        '<li class="' + (done ? 'ok' : 'wait') + '"><span class="dot">' + (done ? '✓' : '3') + '</span><div><b>تم التنفيذ</b><small>' + (done ? fmtDate(q.completed_at, true) : 'بانتظار الموارد البشرية') + '</small></div></li>' +
      '</ol>' +
      '<dl class="details">' +
        '<div><dt>المسمى الوظيفي</dt><dd>' + esc(q.job_title || '-') + '</dd></div>' +
        '<div><dt>القسم</dt><dd>' + esc(q.department || '-') + '</dd></div>' +
        (done ? '<div><dt>تاريخ المباشرة</dt><dd>' + fmtDate(q.start_date) + '</dd></div><div><dt>الجهاز</dt><dd>' + esc(q.device || '-') + '</dd></div>' : '') +
      '</dl>' +
      (done ? '<p class="empty">أرسلنا لك تفاصيل يومك الأول على إيميلك. نتطلع لشغلك معنا 🚀</p>' : '<p class="empty">يوصلك إيميل أول ما يتم تنفيذ طلبك.</p>');
    panel.hidden = false;
  };

  const lookup = async () => {
    tMsg.style.display = 'none'; panel.hidden = true;
    const missing = [...tForm.querySelectorAll('[required]')].find(el => !el.value.trim());
    if (missing) return tErr('اكتب رقم الطلب والإيميل.', missing);
    if (!isEmail(tForm.elements.email.value)) return tErr('صيغة البريد الإلكتروني غير صحيحة.', tForm.elements.email);
    findBtn.disabled = true; findBtn.textContent = 'جاري البحث...';
    const r = await api('hr-status', { request_id: tForm.elements.request_id.value.trim(), email: tForm.elements.email.value.trim() });
    findBtn.disabled = false; findBtn.textContent = 'عرض الحالة';
    if (r.status === 404) return tErr('ما لقينا طلب بهذا الرقم والإيميل. تأكد من البيانات.');
    if (!r.ok || !r.data.request) return tErr('ما قدرنا نجيب حالة الطلب الحين، حاول مرة ثانية.');
    render(r.data.request);
  };
  tForm.addEventListener('submit', e => { e.preventDefault(); lookup(); });

  /* رابط الإيميل: ?track=EMP-... يفتح المتابعة مباشرة */
  const qs = new URLSearchParams(location.search);
  if (qs.get('track')) { $('request_id').value = qs.get('track'); showTab('track'); $('email').focus(); }
}
