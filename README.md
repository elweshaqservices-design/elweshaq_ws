# elweshaq - WhatsApp Bot Pairing

<div dir="rtl">

## نظرة عامة
تطبيق لربط حسابات WhatsApp باستخدام Pair Code أو QR Code، مع واجهة ويب جميلة و API كامل للإدارة البرمجية.

## المميزات

### واجهة الويب
- 🔑 **توليد Pair Code**: احصل على كود ربط من 8 أرقام
- 📱 **مسح QR Code**: امسح كود QR مباشرة من تطبيق WhatsApp
- 🎨 **تصميم عصري**: ثيم داكن مع تدرجات لونية وانيميشن
- 📱 **متجاوب**: يعمل على الموبايل والكمبيوتر
- ✨ **تأثيرات حركية**: شعار متحرك وأزرار بتأثيرات لامعة

### API RESTful
- 🚀 **إنشاء جلسات**: أنشئ جلسات برمجياً
- 📊 **متابعة الحالة**: راقب حالة الجلسة
- 💾 **تحميل البيانات**: احصل على ملف الجلسة JSON أو ملف
- 🗑️ **إدارة الجلسات**: حذف وإدارة جلسات متعددة
- 🧹 **تنظيف تلقائي**: حذف الجلسات القديمة تلقائياً
- 📚 **توثيق كامل**: صفحة توثيق شاملة بالعربية

## التثبيت والتشغيل

### المتطلبات
- Node.js 20+
- npm

### الخطوات
```bash
# تثبيت المكتبات
npm install

# تشغيل السيرفر
npm start
```

السيرفر سيعمل على: `http://localhost:5000`

## استخدام API

### 1. إنشاء جلسة جديدة
```bash
curl -X POST http://localhost:5000/api/create-session \
  -H "Content-Type: application/json" \
  -d '{"phone": "201012345678"}'
```

**الرد:**
```json
{
  "success": true,
  "sessionId": "session_1234567890_abc123",
  "pairCode": "1234-5678",
  "message": "Pair code generated successfully"
}
```

### 2. فحص حالة الجلسة
```bash
curl http://localhost:5000/api/session-status/session_1234567890_abc123
```

### 3. الحصول على بيانات الجلسة
```bash
curl http://localhost:5000/api/get-session/session_1234567890_abc123
```

### 4. تحميل ملف الجلسة
```bash
curl -O http://localhost:5000/api/download-session/session_1234567890_abc123
```

### 5. عرض جميع الجلسات
```bash
curl http://localhost:5000/api/sessions
```

### 6. حذف جلسة
```bash
curl -X DELETE http://localhost:5000/api/delete-session/session_1234567890_abc123
```

## مثال بـ JavaScript

```javascript
// إنشاء جلسة
const response = await fetch('/api/create-session', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ phone: '201012345678' })
});

const { sessionId, pairCode } = await response.json();
console.log('Pair Code:', pairCode);

// انتظر المستخدم لإدخال الكود في WhatsApp...

// الحصول على الجلسة
const sessionResponse = await fetch(`/api/get-session/${sessionId}`);
const sessionData = await sessionResponse.json();
console.log('Session:', sessionData.credentials);
```

## مثال بـ Python

```python
import requests
import time

# إنشاء جلسة
response = requests.post('http://localhost:5000/api/create-session', 
    json={'phone': '201012345678'})
data = response.json()
session_id = data['sessionId']
pair_code = data['pairCode']
print(f'Pair Code: {pair_code}')

# انتظر...
time.sleep(30)

# الحصول على الجلسة
session = requests.get(f'http://localhost:5000/api/get-session/{session_id}')
session_data = session.json()
print('Session:', session_data)
```

## البنية

```
.
├── index.js          # السيرفر الرئيسي
├── pair.js           # endpoint لتوليد Pair Code
├── qr.js             # endpoint لتوليد QR Code
├── api.js            # RESTful API للجلسات
├── pair.html         # واجهة المستخدم
├── api-docs.html     # صفحة التوثيق
├── logo.jpg          # الشعار
└── package.json      # المكتبات
```

## الصفحات

- `/` - الصفحة الرئيسية (Pair Code / QR Code)
- `/api-docs` - صفحة توثيق API

## الأمان

- يتم حذف الجلسات تلقائياً بعد التحميل
- تنظيف الجلسات القديمة تلقائياً كل 10 دقائق
- لا يتم حفظ البيانات الحساسة

## الترخيص
© 2025 elweshaq

</div>
