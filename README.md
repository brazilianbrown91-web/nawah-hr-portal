<div dir="rtl">

# نواة HR · نظام تهيئة الموظفين الجدد

نظام موارد بشرية مستقل مبني على **n8n**، بواجهتين منفصلتين تماماً:

- **بوابة الموظف** (عامة): الموظف الجديد يسجّل بياناته، ويتابع حالة طلبه.
- **بوابة HR الداخلية** (محمية): موظفو الموارد البشرية يدخلون **باسم مستخدم وكلمة مرور**، ويراجعون الطلبات وينفّذونها. بعد التنفيذ يكمل n8n الترحيب والتجهيز والمتابعة تلقائياً.

| الصفحة | الرابط |
|---|---|
| بوابة الموظف | https://brazilianbrown91-web.github.io/nawah-hr-portal/ |
| بوابة HR الداخلية | https://brazilianbrown91-web.github.io/nawah-hr-portal/hr.html |

> صفحة الموظف ما فيها أي رابط لبوابة HR. البوابة الداخلية تنفتح برابطها المباشر فقط، مثل الأنظمة الداخلية في الشركات.

![بوابة HR الداخلية](docs/5-hr-dashboard.png)

---

## الواجهتين

### 1) بوابة الموظف · `index.html`
تبويبين في نفس الصفحة:
- **طلب جديد**: الاسم، الإيميل، المسمى الوظيفي، القسم ← يستلم **رقم طلب** وحالته «قيد التنفيذ»، ويوصله إيميل تأكيد.
- **متابعة طلب**: برقم الطلب **والإيميل معاً** ← يشوف «قيد التنفيذ» أو «تم التنفيذ» مع تفاصيل يومه الأول.

رابط المتابعة في الإيميل (`?track=EMP-...`) يفتح تبويب المتابعة مباشرة.

| طلب جديد | قيد التنفيذ | متابعة الطلب بعد التنفيذ |
|---|---|---|
| ![](docs/1-request.png) | ![](docs/2-pending.png) | ![](docs/7-track-done.png) |

### 2) بوابة HR الداخلية · `hr.html`
- شاشة دخول مستقلة: **اسم مستخدم + كلمة مرور**
- لوحة: إحصائيات، تبويبات (قيد التنفيذ / تم التنفيذ / الكل)، بحث
- **تنفيذ الطلب**: تاريخ المباشرة، الجهاز، إيميل المدير، إيميل مسؤول HR
- كل طلب منفّذ يُسجَّل **باسم الموظف اللي نفّذه** ووقت التنفيذ
- اسم المستخدم ودوره في الشريط العلوي، وتسجيل خروج

| الدخول | تنفيذ الطلب | الجوال |
|---|---|---|
| ![](docs/4-hr-login.png) | ![](docs/6-hr-execute.png) | ![](docs/mobile-hr.png) |

---

## الأمان

| | كيف |
|---|---|
| **كلمات المرور** | مخزنة في جدول `hr_users` كـ **SHA-256 مع salt** لكل مستخدم، وما تنحفظ نصاً أبداً |
| **الجلسات** | الدخول الصحيح يولّد Token عشوائي، ويُخزَّن **الـ hash حقه فقط** في `hr_sessions` مع انتهاء بعد **8 ساعات** |
| **كل طلب HR** | `hr-requests` و `hr-complete` يرفضون أي طلب بدون جلسة صالحة (401) |
| **تسجيل الخروج** | يحذف الجلسة من n8n، والصفحة تطلع تلقائياً لما تنتهي الجلسة |
| **المحاولات الخاطئة** | رسالة موحّدة («اسم المستخدم أو كلمة المرور غير صحيحة») وإيقاف مؤقت 60 ثانية بعد 5 محاولات |
| **متابعة الموظف** | تحتاج رقم الطلب والإيميل معاً، عشان ما أحد يشوف طلب غيره بالتخمين |
| **عدم التكرار** | التحديث يشترط إن الحالة «قيد التنفيذ»، فما ينفّذ الطلب مرتين |
| **حقن HTML** | كل نص من قاعدة البيانات يمر على `esc()` قبل العرض |

ما فيه أي كلمة مرور أو Token في هذا المستودع.

---

## الأتمتة في n8n

workflow واحد: **نواة HR: تهيئة الموظفين الجدد**، فيه 6 روابط Webhook:

| الرابط | مين يستخدمه | وش يسوي |
|---|---|---|
| `hr-request` | بوابة الموظف | يحفظ الطلب بحالة «قيد التنفيذ» ويرسل رقم الطلب على الإيميل |
| `hr-status` | بوابة الموظف | يرجّع حالة الطلب برقمه وإيميل الموظف |
| `hr-login` | بوابة HR | يتحقق من المستخدم وكلمة المرور ويفتح جلسة 8 ساعات |
| `hr-requests` | بوابة HR | يتحقق من الجلسة ويرجّع كل الطلبات |
| `hr-complete` | بوابة HR | يتحقق من الجلسة، يحدّث الطلب إلى «تم التنفيذ» ويسجّل منفّذه، ثم يشغّل أتمتة التجهيز |
| `hr-logout` | بوابة HR | ينهي الجلسة |

```mermaid
flowchart LR
    A[بوابة الموظف] -->|hr-request| B[(onboarding<br/>قيد التنفيذ)]
    A -->|hr-status| B
    L[بوابة HR] -->|hr-login| S[(hr_sessions)]
    L -->|hr-requests + Token| S
    L -->|hr-complete + Token| S
    S -->|جلسة صالحة| F[(onboarding<br/>تم التنفيذ)]
    F --> G[ترحيب الموظف] --> H[إشعار المدير] --> I[قائمة تجهيز لـ HR بزر تأكيد] --> J[إبلاغ المدير بالجاهزية] --> K[بعد أسبوع: تذكير جلسة 1:1]
```

**النودات:** Webhook · Edit Fields · If · Data Table · Aggregate · Respond to Webhook · Gmail · Send and Wait · Wait
بدون Code ولا نودات AI. التشفير بدالة `hash('sha256')` المدمجة في تعابير n8n.

---

## التشغيل على حسابك

1. في n8n: **Import from File** واستورد [`workflows/hr-portal.json`](workflows/hr-portal.json)
2. سوّ 3 جداول Data Tables واربطها بالنودات:
   - `onboarding`: `employee_id, employee_name, employee_email, job_title, department, start_date (date), manager_email, device, status, created_at (date), hr_email, executed_by, completed_at (date)`
   - `hr_users`: `username, full_name, email, role, password_salt, password_hash, active (boolean)`
   - `hr_sessions`: `token_hash, username, full_name, email, expires_at (date)`
3. أضف مستخدم HR في `hr_users`. الـ hash يتولّد كذا:
   ```bash
   python3 -c "import hashlib,secrets;s=secrets.token_hex(16);p=input('password: ');print(s, hashlib.sha256((s+p).encode()).hexdigest())"
   ```
   حط الناتج الأول في `password_salt` والثاني في `password_hash`، و `active = true`
4. اربط حساب **Gmail** في نودات الإيميل، واضغط **Publish**
5. عدّل `API` في [`assets/portal.js`](assets/portal.js) لرابط n8n حقك

---

## هيكل المشروع

```
index.html          بوابة الموظف (طلب جديد + متابعة طلب)
hr.html             بوابة HR الداخلية (دخول + لوحة الطلبات)
assets/portal.js    إعدادات ودوال مشتركة
assets/portal.css   تنسيق بوابة الموظف + الأساسيات
assets/hr.css       تنسيق البوابة الداخلية
workflows/          ملف الـ workflow للاستيراد في n8n
docs/               صور الشاشات
```

> «نواة» شركة وهمية، والمشروع مبني لعرض مهارات الأتمتة باستخدام n8n.

</div>

---

### English summary

**Nawah HR** is a standalone new-hire onboarding system powered by n8n, with two completely separate front ends: a public **employee page** (submit a request, track its status) and an internal **HR portal** with username/password login (SHA-256 + per-user salt), 8-hour server-side sessions, an execution audit trail (`executed_by`), and automated onboarding emails, an approval checklist and a one-week follow-up. Built with core n8n nodes only (no Code nodes).
