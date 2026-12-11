# دليل إعداد الأمان لـ SmartStore 3D

1. **لا تضع كلمات المرور في المستودع**: تم حذف `passwords_and_users.txt` وإضافته إلى `.gitignore`.
2. **نشر قواعد Firestore وStorage**:
   ```bash
   firebase deploy --only firestore:rules,storage:rules
   ```
3. **تفعيل Firebase Authentication**: فعّل مزود `Email/Password` و`Google` في لوحة تحكم Firebase Authentication.
4. **مفاتيح التراخيص وبوابات الإدارة**: لا تضع كلمات مرور بوابات التراخيص أو مفاتيح تفعيل عامة في كود الواجهة الأمامية؛ استخدم حسابات مشرفين عبر Firebase Auth أو Cloud Functions.
