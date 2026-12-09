# النشر على Google Play — كل اللي فاضل

الملف ده بيقول إيه اللي جاهز، وإيه اللي محتاج تدوس عليه بنفسك. مفيش حاجة اترفعت، ومفيش حساب اتفتح، ومفيش فلوس اتصرفت.

## ١. الملفات الجاهزة

| الملف | من فين |
|---|---|
| `dist/yawmi.aab` (مُوقّع بمفتاح الرفع) | GitHub Actions → workflow «Android APK» → job «bundleRelease (Play)» → artifact `yawmi-aab` |
| `yawmi-0.1.29.apk` (زي ما هو للـside-load) | نفس الـworkflow → job `assembleDebug` → artifact `yawmi-apk` |
| أيقونة 512×512 | `icon-512.png` |
| صورة الغلاف 1024×500 | `store/feature-1024x500.png` |
| سكرين شوتس | `store/screenshot-*.png` (٤ صور من التطبيق نفسه) |
| سياسة الخصوصية | https://ahmedeliwa0.github.io/yawmi/privacy.html |

## ٢. مفاتيح التوقيع — أهم حاجة في الملف ده

- **مفتاح الرفع (upload key)**: موجود في GitHub Secrets باسم `YAWMI_UPLOAD_KEYSTORE_B64` (الملف نفسه base64) و`YAWMI_UPLOAD_KEYSTORE_PASS` (الباسورد) و`YAWMI_UPLOAD_KEY_ALIAS` (`yawmi-upload`). الباسورد كمان في الـvault باسم «Yawmi Play upload key».
- **مفتاح توقيع التطبيق (app signing key)**: جوجل هي اللي بتحتفظ بيه بعد ما تفعّل Play App Signing في أول رفع. مش معانا ومش محتاجينه.
- لو مفتاح الرفع ضاع: من Play Console → App integrity → Upload key reset، جوجل بتعملك مفتاح جديد. عشان كده ضياعه مش نهاية العالم، بس محتاج تعمل الخطوة دي.
- إعادة بناء الـAAB: شغّل الـworkflow «Android APK» (workflow_dispatch) وهو بيطلّع الاتنين APK وAAB.

## ٣. اللي هتدوس عليه في Play Console

1. **افتح حساب مطوّر** (developer account) بـ٢٥ دولار مرة واحدة — ده عليك إنت، مفيش حد عمله عنك.
2. **Create app**: الاسم «يومي»، اللغة الأساسية العربية (مصر)، نوع App، مجاني.
3. **App content** (قبل الرفع، ده اللي بيسأل عنه):
   - **Privacy policy**: `https://ahmedeliwa0.github.io/yawmi/privacy.html`
   - **Ads**: لا، مفيش إعلانات.
   - **App access**: التطبيق محتاج تسجيل دخول (إيميل وباسورد). اكتب إن فيه حساب، وحط بيانات حساب تجريبي للفريق لو مطلوب.
   - **Content rating**: املأ استبيان IARC: عنف/جنس/ألفاظ/مخدرات/رهان = لا، مفيش محتوى من المستخدمين ولا مشاركة موقع مع ناس تانية. النتيجة المتوقعة: Everyone / 3+.
   - **Target audience**: ١٨+ (أو ١٣+). اختار «No» على «موجّه للأطفال».
   - **Data safety**: التفاصيل تحت في القسم ٤.
   - **AI-generated content**: أيوه، التطبيق بيستخدم موديل ذكاء اصطناعي (Gemini) عشان يفهم أوامر المستخدم. محتاجه تقول إن الردود بتتولد آليًا وإن المستخدم بيشوفها قبل التنفيذ (التأكيد والتراجع).
   - **Government apps / Financial features / Health**: لا.
4. **Store listing**:
   - **Short description** (٨٠ حرف كتير): «مهامك ومواعيدك ومصاريفك بالعامية المصرية. اكتب أو قول، ويومي ينفّذ.»
   - **Full description**: في `store/description-ar.txt`.
   - **App icon** 512×512، **Feature graphic** 1024×500، **Phone screenshots** ٤ على الأقل (اللي في `store/`).
   - **Category**: Productivity. **Tags**: productivity, reminders.
   - **Contact email**: ahmedeliwa2007@gmail.com
5. **Testing → Internal testing**: اعمل release جديد، ارفع `yawmi.aab`، اكتب Release notes، وضيف نفسك كتيستر. (ده أول رفع، وساعتها بتوافق على Play App Signing.)
6. بعد ما تتأكد إنه شغال: **Production → Create release** وارفع نفس الـAAB، وابعت للمراجعة.

## ٤. Data safety — الإجابات الجاهزة

| السؤال | الإجابة |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (بيتبعت نص الأوامر للمعالجة) |
| Data types collected | **App activity → Other user-generated content** (نص الأوامر اللي بيكتبه) — Collected, not shared with third parties beyond processors. **Personal info → Email address** (تسجيل الدخول عبر Firebase). **Messages → Other in-app messages** لو اعتبرت نص الأوامر رسائل. |
| Is the data encrypted in transit? | **Yes** (HTTPS لكل الاتصالات) |
| Can users request data deletion? | **Yes** — عن طريق الإيميل المذكور، وكمان مسح التطبيق بيمسح كل حاجة على الجهاز |
| Purpose | **App functionality** فقط (مش analytics ولا إعلانات) |
| Data shared with third parties | **No** للبيع/الإعلانات. المعالجة عند Google (Gemini API) وCloudflare كـprocessors. |
| Location collected? | **نعم لو المستخدم فعّل تتبّع الرحلات** — Precise location، الغرض App functionality، مش بتتبعت لسيرفر (بتفضل على الجهاز). لو مش عايز تدخلها، خليها «Not collected» واذكر في الوصف إن التتبّع محلي. |
| Notifications permission | مستخدمة للتذكيرات بس. |

> ملاحظة مهمة: جوجل بتقارن الـData safety بالسياسة وبنص التطبيق. لو غيّرت حاجة في التطبيق (زي تحليلات أو مزامنة سحابية) لازم تحدّث الاتنين.

## ٥. حاجات تقنية متأكدين منها

- الـAAB بيتبني بـ`targetSdk 36` و`compileSdk 36` (المطلوب من ٣١ أغسطس ٢٠٢٦) و`minSdk 23`.
- `versionCode` بيزيد مع كل بناء (دلوقتي ٣٠) — جوجل بترفض نفس الرقم مرتين.
- الـAPK القديم للـside-loading لسه بيتبني زي ما هو، ومفتاحه مختلف عن مفتاح الرفع.
- مفيش `android:debuggable` في الـrelease، ومفيش توقيع debug.
