<div dir="rtl">

# نواة HR · نظام تهيئة الموظفين الجدد

نظام موارد بشرية مستقل مبني على **n8n**، بواجهتين منفصلتين تماماً:

- **بوابة الموظف** (عامة): الموظف الجديد يسجّل بياناته، ويتابع حالة طلبه.
- **بوابة HR الداخلية** (محمية): موظفو الموارد البشرية يدخلون **باسم مستخدم وكلمة مرور**، ويراجعون الطلبات وينفّذونها. بعد التنفيذ يكمل n8n الترحيب والتجهيز والمتابعة تلقائياً.

| الواجهة | الاستضافة |
|---|---|
| بوابة الموظف | **https://nawah-onboarding.vercel.app** |
| بوابة HR الداخلية | دومين مستقل غير معلن (ما ينكتب هنا، ويُعطى لموظفي HR فقط) |

> البوابتين منشورتين على Vercel كمشروعين منفصلين. صفحة الموظف ما فيها أي رابط للبوابة الداخلية، وكتابة `/hr.html` على دومين الموظف ترجع 404.

![بوابة HR الداخلية](docs/5-hr-dashboard.png)

---

## الواجهتين

### 1) بوابة الموظف · `employee-portal/`
تبويبين في نفس الصفحة:
- **طلب جديد**: الاسم، الإيميل، المسمى الوظيفي، القسم ← يستلم **رقم طلب** وحالته «قيد التنفيذ»، ويوصله إيميل تأكيد.
- **متابعة طلب**: برقم الطلب **والإيميل معاً** ← يشوف «قيد التنفيذ» أو «تم التنفيذ» مع تفاصيل يومه الأول.

رابط المتابعة في الإيميل (`?track=EMP-...`) يفتح تبويب المتابعة مباشرة.

| طلب جديد | قيد التنفيذ | متابعة الطلب بعد التنفيذ |
|---|---|---|
| ![](docs/1-request.png) | ![](docs/2-pending.png) | ![](docs/7-track-done.png) |

### 2) بوابة HR الداخلية · `hr-console/`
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
| **قفل الحساب (من السيرفر)** | بعد 5 محاولات خاطئة يُقفل الحساب **15 دقيقة** في n8n نفسه (رد 423)، مو بس في المتصفح |
| **CORS** | كل Webhook يقبل الطلبات من دومينه فقط: روابط الموظف من دومين الموظف، وروابط HR من دومين HR |
| **Security Headers** | CSP صارم (بدون سكربتات inline)، HSTS، X-Frame-Options: DENY، nosniff، Referrer-Policy، Permissions-Policy |
| **فصل الدومينات** | بوابة HR على دومين غير معلن + `noindex` + `robots.txt` يمنع الأرشفة + `Cache-Control: no-store` |
| **تنظيف المدخلات** | n8n يشيل الرموز الخطرة ويحدد الطول، ويتحقق من صيغة الإيميل والقسم من قائمة ثابتة |
| **حماية من البوتات** | حقل فخ (Honeypot) مخفي في فورم الموظف، أي طلب يعبّيه يُرفض |
| **متابعة الموظف** | تحتاج رقم الطلب والإيميل معاً، عشان ما أحد يشوف طلب غيره بالتخمين |
| **عدم التكرار** | التحديث يشترط إن الحالة «قيد التنفيذ»، فما ينفّذ الطلب مرتين |
| **حقن HTML** | كل نص من قاعدة البيانات يمر على `esc()` قبل العرض |

ما فيه أي كلمة مرور أو Token في هذا المستودع.

---

## الإيميلات

كل الإيميلات اللي يرسلها n8n بقالب HTML موحّد بهوية الشركة (RTL، ألوان نواة، شعار، جدول تفاصيل، زر إجراء، تذييل):

| استلام الطلب (للموظف) | الترحيب بعد التنفيذ (للموظف) | موظف جديد (للمدير) |
|---|---|---|
| ![](docs/email-1-received.png) | ![](docs/email-2-welcome.png) | ![](docs/email-3-manager.png) |

وفيه كمان: إشعار جاهزية للمدير (أخضر/برتقالي حسب حالة التجهيز)، وتذكير جلسة 1:1 بعد أسبوع، وقائمة تجهيز لفريق IT بزر «✅ تم التجهيز».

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
   - `hr_users`: `username, full_name, email, role, password_salt, password_hash, active (boolean), failed_attempts (number), locked_until (date)`
   - `hr_sessions`: `token_hash, username, full_name, email, expires_at (date)`
3. أضف مستخدم HR في `hr_users`. الـ hash يتولّد كذا:
   ```bash
   python3 -c "import hashlib,secrets;s=secrets.token_hex(16);p=input('password: ');print(s, hashlib.sha256((s+p).encode()).hexdigest())"
   ```
   حط الناتج الأول في `password_salt` والثاني في `password_hash`، و `active = true`
4. اربط حساب **Gmail** في نودات الإيميل، واضغط **Publish**
5. عدّل `API` في `assets/portal.js` (في المجلدين) لرابط n8n حقك، و `connect-src` في `vercel.json`
6. انشر كل مجلد كمشروع Vercel مستقل (`employee-portal` و `hr-console`)، وحط الدومينين في `allowedOrigins` لكل Webhook بدل `YOUR-...-DOMAIN`

---

## هيكل المشروع

```
employee-portal/          بوابة الموظف (مشروع Vercel مستقل)
  index.html              طلب جديد + متابعة طلب
  assets/app.js           منطق الصفحة
  vercel.json             Security headers
hr-console/               بوابة HR الداخلية (مشروع Vercel مستقل)
  index.html              دخول + لوحة الطلبات
  assets/console.js       الجلسات والتنفيذ
  vercel.json             Security headers + noindex
workflows/hr-portal.json  الـ workflow للاستيراد في n8n
docs/                     صور الشاشات والإيميلات
```

> «نواة» شركة وهمية، والمشروع مبني لعرض مهارات الأتمتة باستخدام n8n.

</div>

---

### English summary

**Nawah HR** is a standalone new-hire onboarding system powered by n8n, with two completely separate front ends: a public **employee page** (submit a request, track its status) and an internal **HR portal** with username/password login (SHA-256 + per-user salt), 8-hour server-side sessions, an execution audit trail (`executed_by`), branded HTML emails, server-side account lockout, per-origin CORS, strict CSP, and automated onboarding (approval checklist, one-week follow-up). Each front end is deployed as a separate Vercel project. Built with core n8n nodes only (no Code nodes).
