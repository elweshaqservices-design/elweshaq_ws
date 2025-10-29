# نشر المشروع على Railway

## خطوات النشر

### 1. تجهيز المشروع
- تأكد أن المشروع على GitHub
- أو ارفعه على حساب GitHub الخاص بك

### 2. إنشاء مشروع على Railway
1. اذهب إلى [railway.app](https://railway.app)
2. سجل دخول بحساب GitHub
3. اضغط "New Project"
4. اختر "Deploy from GitHub repo"
5. اختر المشروع الخاص بك

### 3. إعدادات Environment Variables (اختياري)
إذا كنت تريد تفعيل بوت التليجرام:
1. اذهب إلى Settings > Variables
2. أضف المتغير التالي:
   ```
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   ```

### 4. النشر
- Railway سيكتشف تلقائياً أن المشروع Node.js
- سيستخدم الأمر `npm start` من package.json
- سينشر المشروع تلقائياً

### 5. الحصول على الرابط
- بعد النشر، اذهب إلى Settings > Networking
- اضغط "Generate Domain"
- ستحصل على رابط مثل: `https://your-app.up.railway.app`

## ملاحظات مهمة

✅ **المزايا:**
- Railway مناسب تماماً لهذا المشروع
- يدعم WebSocket والاتصالات الدائمة
- لا يوجد حد زمني للطلبات
- مجاني حتى 5$ شهرياً

⚠️ **تنبيهات:**
- احتفظ بـ TELEGRAM_BOT_TOKEN في مكان آمن
- لا تشارك المتغيرات السرية مع أحد
- Railway له حد استخدام مجاني (500 ساعة/شهر)

## البورتات
- المشروع يستمع على البورت من متغير `PORT`
- Railway يعين البورت تلقائياً
- الكود يستخدم `process.env.PORT || 5000`

## الدعم الفني
إذا واجهت مشاكل، تحقق من:
1. Logs في لوحة Railway
2. تأكد من تثبيت كل الـ dependencies
3. تأكد من Node.js version في package.json (>=20.0.0)
