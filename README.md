<div dir="rtl">

# بوابة تسجيل الموظفين الجدد · Employee Onboarding Portal

بوابة موارد بشرية بخطوتين، مربوطة بنظام أتمتة على **n8n** يجهّز كل شي للموظف الجديد قبل يومه الأول، ويتابعه بعد أول أسبوع، بدون أي تدخل يدوي.

**🔗 البوابة:** https://brazilianbrown91-web.github.io/nawah-hr-portal/
**🏢 موقع الشركة:** [nawah-automation](https://github.com/brazilianbrown91-web/nawah-automation)

| الخطوة 1: بيانات الموظف | الخطوة 2: المباشرة والتجهيز |
|---|---|
| ![بيانات الموظف](docs/hr-step1.png) | ![المباشرة والتجهيز](docs/hr-step2.png) |

---

## وش المشكلة اللي تحلها؟

| بدون أتمتة | مع البوابة |
|---|---|
| HR يرسل إيميلات يدوية لكل قسم | نموذج واحد يشغّل كل الإجراءات |
| الموظف يوصل وجهازه وحساباته مو جاهزة | فريق IT يستلم قائمة تجهيز ويأكدها بزر |
| المدير ما يدري متى يباشر الموظف | إشعار فوري بالمطلوب منه قبل المباشرة |
| ما أحد يتابع الموظف بعد أول أسبوع | تذكير تلقائي للمدير بجلسة متابعة 1:1 |
| ما فيه سجل واضح لحالة كل موظف | كل موظف محفوظ في جدول بحالته المحدّثة |

---

## رحلة التسجيل

```mermaid
flowchart LR
    A[index.html<br/>بيانات الموظف] -->|التالي| B[setup.html<br/>المباشرة والتجهيز]
    B -->|POST JSON| C[n8n Webhook<br/>new-employee]
    C --> D{رمز HR صحيح؟}
    D -->|لا| E[رفض 401]
    D -->|نعم| F[(onboarding)]
    F --> G[ترحيب الموظف]
    G --> H[إشعار المدير]
    H --> I[قائمة IT<br/>بانتظار التأكيد]
    I --> J[إبلاغ المدير بالجاهزية]
    J --> K[انتظار أسبوع<br/>بعد المباشرة]
    K --> L[تذكير جلسة 1:1]
```

### الواجهة
1. **`index.html`: بيانات الموظف.** الاسم، والإيميل الشخصي، والمسمى الوظيفي، والقسم. يتحقق من الحقول وينتقل للخطوة الثانية.
2. **`setup.html`: المباشرة والتجهيز.** ملخّص الخطوة الأولى مع زر تعديل، وتاريخ المباشرة، والجهاز المطلوب، وإيميل المدير، ورمز HR. يرسل كل البيانات لـ n8n في طلب واحد.
3. **شاشة النجاح.** تعرض اللي بدأ النظام يسويه.

### الأتمتة في n8n
| # | الخطوة | النود |
|---|---|---|
| 1 | استقبال الطلب من البوابة | Webhook |
| 2 | التحقق من رمز HR، والرد على البوابة (200 أو 401) | If · Respond to Webhook |
| 3 | حفظ الموظف بحالة «بانتظار تجهيز IT» | Data Table |
| 4 | رسالة ترحيب بتفاصيل اليوم الأول | Gmail |
| 5 | إشعار المدير المباشر بالمطلوب منه | Gmail |
| 6 | قائمة تجهيز لفريق IT بزر «تم التجهيز» (ينتظر حتى 5 أيام) | Gmail · Send and Wait |
| 7 | تحديث الحالة وإبلاغ المدير بالجاهزية | Data Table · Gmail |
| 8 | الانتظار لين يمر أسبوع على المباشرة | Wait |
| 9 | تذكير المدير بجلسة متابعة، وتحديث الحالة | Gmail · Data Table |

![شاشة النجاح](docs/hr-done.png)

---

## الأمان

- البوابة صفحة عامة، فالـ workflow ما يكمل إلا إذا كان **رمز HR** صحيح، وإذا كان غلط يرفض الطلب بدون ما يرسل أي إيميل.
- الرمز محفوظ في n8n فقط، وما هو موجود في كود البوابة ولا في هذا المستودع.
- بيانات الخطوة الأولى تنحفظ مؤقتاً في `sessionStorage` داخل المتصفح، وتنمسح بعد التسجيل.

---

## التشغيل على حسابك

1. في n8n: **Import from File** واستورد [`workflows/employee-onboarding.json`](workflows/employee-onboarding.json)
2. سوّ Data Table اسمه `onboarding` بالأعمدة:
   `employee_id, employee_name, employee_email, job_title, department, start_date (date), manager_email, device, status, created_at (date)`
3. اربط حساب **Gmail**، وحط إيميل فريق IT في نود «قائمة تجهيز IT»
4. غيّر `YOUR_HR_CODE` في نود «التحقق من رمز HR» لرمز خاص فيك
5. اضغط **Publish**
6. عدّل `WEBHOOK_URL` في `setup.html` لرابط الـ Webhook حقك

---

## هيكل المشروع

```
├── index.html                       الخطوة 1: بيانات الموظف
├── setup.html                       الخطوة 2: المباشرة والتجهيز + الإرسال
├── assets/hr.css                    تنسيق مشترك للصفحتين
├── workflows/
│   └── employee-onboarding.json     workflow الأتمتة على n8n
└── docs/                            صور العرض
```

## التقنيات
- **n8n**: Webhook · If · Respond to Webhook · Edit Fields · Data Table · Gmail (إرسال وانتظار موافقة) · Wait
- **الواجهة**: HTML و CSS و JavaScript بدون مكتبات، عربي RTL، ومتجاوبة مع الجوال
- **الاستضافة**: GitHub Pages

<p align="center"><img src="docs/mobile.png" width="260" alt="البوابة على الجوال"></p>

> «نواة» شركة وهمية مسوّاة لعرض المشروع. الأسماء والبيانات في الصور تجريبية.

</div>

---

### English summary

A two-step **HR onboarding portal** wired to an **n8n** workflow. Step 1 collects the employee's details, and step 2 collects the start date, device and manager. The data is sent to an n8n webhook, which checks an HR access code, stores the hire in a Data Table, welcomes the employee, briefs the manager, emails IT a provisioning checklist with an approval button (send-and-wait), confirms readiness to the manager, and after the first week reminds the manager to hold a 1:1. Built with core n8n nodes only and vanilla HTML/CSS/JS, hosted on GitHub Pages.
