<div dir="rtl">

# بوابة الموظفين الجدد · Employee Onboarding Portal

نظام متكامل لاستقبال الموظفين الجدد: **الموظف** يسجّل بياناته ويتابع حالة طلبه، و**الموارد البشرية** تراجع الطلبات من لوحة تحكم وتنفّذها. وبعدها **n8n** يكمل الترحيب والتجهيز والمتابعة تلقائياً.

**🔗 البوابة:** https://brazilianbrown91-web.github.io/nawah-hr-portal/
**🏢 موقع الشركة:** [nawah-automation](https://github.com/brazilianbrown91-web/nawah-automation)

![لوحة الموارد البشرية](docs/5-hr-dashboard.png)

---

## الصفحات

| الصفحة | لمين؟ | وش تسوي |
|---|---|---|
| [`index.html`](index.html) | الموظف الجديد | يسجّل اسمه وإيميله ومسماه وقسمه، ويستلم **رقم طلب** وحالته «قيد التنفيذ» |
| [`status.html`](status.html) | الموظف الجديد | يتابع طلبه برقم الطلب والإيميل: **قيد التنفيذ** أو **تم التنفيذ** |
| [`hr.html`](hr.html) | الموارد البشرية | لوحة محمية برمز: إحصائيات، وبحث، وتبويبات، وتنفيذ الطلب بتحديد المباشرة والجهاز والمدير |

| تسجيل الموظف | طلبه قيد التنفيذ | تنفيذ الطلب من HR | الحالة بعد التنفيذ |
|---|---|---|---|
| ![](docs/1-request.png) | ![](docs/2-pending.png) | ![](docs/6-hr-execute.png) | ![](docs/7-status-done.png) |

---

## رحلة الطلب

```mermaid
flowchart LR
    A[الموظف يسجّل<br/>index.html] -->|hr-request| B[(الطلب: قيد التنفيذ)]
    B --> C[إيميل برقم الطلب<br/>ورابط المتابعة]
    D[الموظف يتابع<br/>status.html] -->|hr-status| B
    E[لوحة HR<br/>hr.html] -->|hr-requests| B
    E -->|hr-complete| F[(الطلب: تم التنفيذ)]
    F --> G[ترحيب الموظف<br/>بتفاصيل يومه الأول]
    G --> H[إشعار المدير المباشر]
    H --> I[قائمة التجهيز لـ HR<br/>بزر تأكيد]
    I --> J[إبلاغ المدير بالجاهزية]
    J --> K[بعد أسبوع من المباشرة:<br/>تذكير جلسة 1:1]
```

---

## الأتمتة في n8n

workflow واحد فيه **4 روابط Webhook**، كل رابط يخدم صفحة:

| الرابط | الصفحة | الخطوات | النودات |
|---|---|---|---|
| `hr-request` | تسجيل الموظف | تنظيف البيانات ← التحقق ← حفظ بحالة «قيد التنفيذ» ← رد برقم الطلب ← إيميل تأكيد | Webhook · Edit Fields · If · Data Table · Respond to Webhook · Gmail |
| `hr-status` | متابعة الطلب | البحث برقم الطلب **والإيميل معاً** ← رد بالحالة أو 404 | Webhook · Data Table · If · Respond to Webhook |
| `hr-requests` | لوحة HR | التحقق من الرمز ← جلب كل الطلبات ← رد بالقائمة أو 401 | Webhook · If · Data Table · Aggregate · Respond to Webhook |
| `hr-complete` | لوحة HR | التحقق من الرمز ← تحديث الطلب إلى «تم التنفيذ» ← رد ← أتمتة التجهيز كاملة | Webhook · If · Data Table · Respond to Webhook · Gmail · Send and Wait · Wait |

بدون Code ولا نودات معقدة. كل المنطق مبني بنودات n8n الأساسية.

---

## الأمان والجودة

- **لوحة HR محمية برمز** يتحقق منه n8n في كل طلب. الرمز ما هو موجود في كود الموقع ولا في هذا المستودع.
- **المتابعة تحتاج رقم الطلب والإيميل معاً**، عشان ما أحد يقدر يشوف طلب غيره بتخمين الأرقام.
- **ما ينفّذ الطلب مرتين**: التحديث يشترط إن الحالة «قيد التنفيذ».
- **حماية من حقن HTML** في كل نص يجي من قاعدة البيانات.
- **متجاوبة مع الجوال**، وتدعم الكيبورد، وتحترم إعداد «تقليل الحركة».

---

## التشغيل على حسابك

1. في n8n: **Import from File** واستورد [`workflows/hr-portal.json`](workflows/hr-portal.json)
2. سوّ Data Table اسمه `onboarding` بالأعمدة:
   `employee_id, employee_name, employee_email, job_title, department, start_date (date), manager_email, device, status, created_at (date), hr_email, completed_at (date)`
3. اربط حساب **Gmail** في نودات الإيميل
4. غيّر `YOUR_HR_CODE` في نودي «رمز HR صحيح؟» لرمز خاص فيك
5. اضغط **Publish**
6. عدّل `API` في [`assets/portal.js`](assets/portal.js) لرابط n8n حقك

---

## هيكل المشروع

```
├── index.html               تسجيل الموظف الجديد
├── status.html              متابعة حالة الطلب
├── hr.html                  لوحة الموارد البشرية
├── assets/
│   ├── portal.css           التنسيق المشترك
│   └── portal.js            الإعدادات والدوال المشتركة (رابط n8n، الأقسام، الأجهزة)
├── workflows/
│   └── hr-portal.json       workflow الأتمتة على n8n
└── docs/                    صور العرض
```

## التقنيات
- **n8n**: Webhook · If · Edit Fields · Data Table · Aggregate · Respond to Webhook · Gmail (إرسال وانتظار موافقة) · Wait
- **الواجهة**: HTML و CSS و JavaScript بدون مكتبات، عربي RTL
- **الاستضافة**: GitHub Pages

<p align="center"><img src="docs/mobile.png" width="260" alt="لوحة HR على الجوال"></p>

> «نواة» شركة وهمية مسوّاة لعرض المشروع. الأسماء والبيانات في الصور تجريبية.

</div>

---

### English summary

A complete **new-hire onboarding portal** backed by a single **n8n** workflow with four webhooks:

- **Employees** submit their details (`index.html`), get a request number with status *In progress*, and can track it any time (`status.html`, which requires both the request ID and the email).
- **HR** signs in to a code-protected dashboard (`hr.html`) with stats, tabs and search. HR completes a request by setting the start date, device and manager.
- Completion flips the status to *Done* and triggers the automation: a welcome email, a manager brief, a provisioning checklist with an approval button (send-and-wait), a readiness notice, and a 1:1 reminder one week after the start date.

Built only with core n8n nodes and no Code nodes. The front end is vanilla HTML/CSS/JS, hosted on GitHub Pages.
