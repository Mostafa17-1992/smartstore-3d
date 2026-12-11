/**
 * SmartStore 3D - Storefront, Auth, Registration + Map, Cart, Checkout, Reviews & AI Assistant
 */
let ACTIVE_STORE = null;
let CURRENT_USER = null;
let CURRENT_LANG = localStorage.getItem(STORAGE_KEYS.LANG) || "ar";
let CART = [];

function hideStoreBootLoader() {
  const loader = document.getElementById("store-boot-loader");
  if (loader) loader.classList.add("boot-done");
}

window.addEventListener("DOMContentLoaded", async () => {
  initFirebase();
  fetchLiveExchangeRates().then(() => { try { if (ACTIVE_STORE) renderStoreProducts(); } catch (e) {} }).catch(() => {});
  const params = new URLSearchParams(window.location.search);
  const requestedStoreId = params.get("store") || localStorage.getItem(STORAGE_KEYS.ACTIVE_STORE) || "ST-1001";
  localStorage.setItem(STORAGE_KEYS.ACTIVE_STORE, requestedStoreId);
  try {
    ACTIVE_STORE = await loadState(requestedStoreId);
  } catch (e) { console.warn(e); }

  try { applyCustomUiPatch(); } catch (e) { console.warn(e); }
  try {
    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      if (parsed && parsed.storeId === ACTIVE_STORE.storeId) {
        CURRENT_USER = (ACTIVE_STORE.users || []).find(u => u.id === parsed.userId) || null;
      }
    }
  } catch (e) { console.warn(e); }

  try { applyTheme(ACTIVE_STORE.theme || "cyber3d"); } catch (e) {}
  try { applyLanguage(CURRENT_LANG); } catch (e) {}
  try { document.getElementById("sel-currency").value = currentCurrency; } catch (e) {}
  try { renderHeader(); } catch (e) { console.warn(e); }
  try { setTimeout(() => { if (typeof checkAndShowVipUpgradePopup === "function") checkAndShowVipUpgradePopup(); }, 450); } catch (e) {}
  try { renderTicker(); } catch (e) {}
  try { renderAds(); } catch (e) {}
  try { renderFooterContacts(); } catch (e) {}
  try { if (typeof renderStoreAppDownloadStrip === "function") renderStoreAppDownloadStrip(); } catch (e) {}
  try { renderCategoriesFilter(); } catch (e) { console.warn(e); }
  try { if (typeof loadCart === "function") loadCart(); } catch (e) {}
  try { if (typeof loadWishlist === "function") loadWishlist(); } catch (e) {}
  try { renderStoreProducts(); } catch (e) { console.error(e); }
  try { if (typeof checkUrlProductDeepLink === "function") checkUrlProductDeepLink(); } catch (e) {}
  try { checkApiUpdatesForStore(); } catch (e) {}
  try { checkAutoDailyReportArchive(); } catch (e) {}
  hideStoreBootLoader();

  // Live orange discount countdown updater
  setInterval(updateDiscountCountdowns, 1000);
});

function applyTheme(theme) {
  document.body.className = "theme-" + (theme || "cyber3d");
  const sel = document.getElementById("sel-theme");
  if (sel) sel.value = theme || "cyber3d";
}

function changeTheme(theme) {
  applyTheme(theme);
  if (ACTIVE_STORE && CURRENT_USER && CURRENT_USER.role === "gm") {
    ACTIVE_STORE.theme = theme;
    saveState(ACTIVE_STORE);
  }
}

function changeLang(lang) {
  CURRENT_LANG = lang;
  localStorage.setItem(STORAGE_KEYS.LANG, lang);
  applyLanguage(lang);
  renderHeader();
  renderTicker();
  renderCategoriesFilter();
  renderStoreProducts();
  if (typeof renderAds === "function") renderAds();
  if (typeof renderFooterContacts === "function") renderFooterContacts();
  if (typeof renderStoreAppDownloadStrip === "function") renderStoreAppDownloadStrip();
  if (!document.getElementById("dashboard-view").classList.contains("hidden")) {
    renderDashboard();
  }
  translateDomForLang(document.body, lang);
}

const EN_PHRASE_MAP = [
  ["خصّص صلاحيات كل فئة؛ وعند تطبيق الصلاحيات تصبح هي الصلاحيات الافتراضية لجميع أعضاء الفئة ما لم يقم المدير العام بتعديل صلاحيات مستخدم معين بشكل خاص.", "Customize permissions per category; once applied, they become the default permissions for all category members unless overridden for a specific user by the GM."],
  ["خصّص صلاحيات كل فئة؛ وعند تطبيق الصلاحيات تصبح هي الصلاحيات الافتراضية لجميع أعضاء الفئة ما لم يقم المدير العام بتعديل صلاحيات مستخدم معين بشكل خاص", "Customize permissions per category; once applied, they become the default permissions for all category members unless overridden for a specific user by the GM"],
  ["أدخل الروابط المباشرة لتحميل تطبيق المتجر لكل منصة. تظهر الأزرار كأيقونات في واجهة المتجر عند فتحه من المتصفح، وتختفي تلقائياً داخل التطبيقات", "Enter direct download links for the store app per platform. Buttons appear as icons in the storefront when opened in a browser and hide automatically inside native apps"],
  ["تنطبق هذه الصلاحيات تلقائياً على جميع المستخدمين ضمن الفئة المختارة، ما لم يقم المدير العام بتخصيص صلاحيات مستخدم معين يدوياً.", "These permissions apply automatically to all users in the selected category unless manually overridden by the GM."],
  ["لا يمكن للزائر إتمام عملية الشراء عبر الموقع دون تسجيل الدخول، أو يمكنك استخدام زر (طلب سريع عن طريق واتساب) بدون تسجيل", "Guests cannot complete checkout on the website without logging in, or you can use the (Quick Order via WhatsApp) button without registration"],
  ["أدخل بريدك الإلكتروني المسجل في المتجر، وسنقوم بإرسال اسم المستخدم وكلمة المرور الخاصة بك إلى بريدك الإلكتروني", "Enter your registered email in the store, and we will send your username and password to your email address"],
  ["بكل سرور! هذه خطط الاشتراك المتاحة حالياً لمتجرك (اختر الخطة لإرسال طلب التجديد إلى بوابة التراخيص فوراً)", "With pleasure! These are the subscription plans currently available for your store (select a plan to send a renewal request to the Licensing Portal immediately)"],
  ["استخدم البريد الافتراضي على جهازك للدخول الفوري إذا كان حسابك مسجلاً، أو لإنشاء حساب عميل جديد تلقائياً", "Use your device's default email for instant login if your account is registered, or to automatically create a new customer account"],
  ["حدد الصلاحيات المسموح للموظفين (الذين لديهم صلاحية إضافة مستخدمين جدد) بمنحها عند إنشاء حساب جديد.", "Select which permissions staff members (authorized to add users) are allowed to grant when creating a new account."],
  ["حدد الصلاحيات المسموح للموظفين (الذين لديهم صلاحية إضافة مستخدمين جدد) بمنحها عند إنشاء حساب جديد", "Select permissions that staff members (authorized to add new users) are allowed to grant when creating a new account"],
  ["أهلاً بكم في المتجر الذكي — شحن سريع لجميع المحافظات والدول العربية — خصومات تصل إلى 30%!", "Welcome to SmartStore — Fast shipping to all governorates & Arab countries — Discounts up to 30%!"],
  ["عند أول تسجيل دخول للمدير العام، يرجى تعيين كلمة مرور خاصة لتشفير قاعدة بيانات متجرك", "On the General Manager's first login, please set a password to encrypt your store database"],
  ["لم تُسجّل استفسارات بعد؛ سيقوم الوكيل بتحليل المحادثات وتجميع المواضيع تلقائياً هنا", "No inquiries recorded yet; the AI agent will automatically analyze chats and group topics here"],
  ["حفاظاً على الخصوصية، لا يتم عرض البريد الإلكتروني أو رقم الهاتف أو أي وسائل تواصل.", "For privacy, email addresses, phone numbers, and contact methods are never displayed."],
  ["سيظهر في التقارير كملغي وقسم الطلبات الملغية دون أي تأثير على الكميات أو الأرباح", "It will appear in reports as cancelled and in the Cancelled Orders section without affecting stock or profits"],
  ["عند الضغط على أي إشعار يختفي تلقائياً من الجرس وينقلك للطلب إذا كان إشعار طلب.", "Clicking any notification dismisses it from the bell and opens the order if applicable."],
  ["تم تأكيد استلام الطلب وتحصيل ثمنه وترحيله تلقائياً إلى تقارير المبيعات والجرد!", "Order delivery and payment confirmed, and automatically posted to sales reports and inventory!"],
  ["عند الضغط على أي إشعار يختفي تلقائياً من الجرس وينقلك للطلب إذا كان إشعار طلب", "Clicking any notification clears it from the bell and navigates to the order if it's an order alert"],
  ["يطبع التقارير اليومية والأسبوعية والشهرية والسنوية بنفس إطار وشعار الفاتورة!", "Prints daily, weekly, monthly, and annual reports using the same invoice frame and logo!"],
  ["أضف رقماً أو أكثر لاستقبال طلبات الزبائن السريعة مباشرة بدون تسجيل في المتجر", "Add one or more numbers to receive quick customer orders directly without registration"],
  ["أو أي بريد على جهازك) واضغط (متابعة الدخول / التسجيل) لإتمام العملية فوراً", "or any email on your device) and click (Continue Login / Register) to complete immediately"],
  ["تم تحديث الصلاحيات الافتراضية للفئة وتطبيقها على المستخدمين غير المخصصين!", "Category default permissions updated and applied to non-customized users!"],
  ["هذا الطلب مدفوع؛ عند إلغائه سيتم نقله إلى قسم الطلبات الملغية في الإرجاع", "This order is paid; cancelling it will move it to the Cancelled Orders section under Refunds"],
  ["تخصيص الصلاحيات يدوياً لهذا المستخدم (تجاوز الصلاحيات الافتراضية للفئة)", "Manually customize permissions for this user (override category defaults)"],
  ["خط بياني لمتطلبات الزبائن والزوار ونسبة أهمية المتابعة (0% إلى 100%)", "Chart of customer/visitor demands and follow-up priority percentage (0% to 100%)"],
  ["لا داعي للقلق، جميع بياناتك في أمان ولن يتم حذف أو تغيير أي بيانات!", "Don't worry, all your data is safe and nothing will be deleted or altered!"],
  ["لم يتم إضافة رابط التحميل المباشر لهذه المنصة بعد من بوابة التراخيص", "Direct download link for this platform has not been added yet from the Licensing Portal"],
  ["القسم الثالث: الصلاحيات الممنوحة (للمصرح لهم بإضافة مستخدمين جدد)", "Section 3: Grantable Permissions (for staff allowed to add new users)"],
  ["القسم الأول: بحث عن فاتورة (بالتاريخ / رقم الفاتورة / اسم الزبون)", "Section 1: Search Invoice (by Date / Invoice ID / Customer Name)"],
  ["يقبل النظام فقط حزم التحديث الصادرة من بوابة التحديثات بامتداد", "The system only accepts update packages issued by the Updates Portal with extension"],
  ["تم إرسال طلب الاشتراك لبوابة التراخيص وتجهيز رسالة الإيميل إلى", "Subscription request sent to Licensing Portal and email prepared to"],
  ["لا يحق للزبون التعليق أو التقييم إلا بعد شراء المنتج واستلامه!", "Customers can only comment or review after purchasing and receiving the product!"],
  ["شكراً لتسوقكم معنا! جميع الحقوق محفوظة للمهندس مصطفى الفحماوي", "Thank you for shopping with us! All rights reserved to Eng. Mustafa Al-Fahmawi"],
  ["تم حفظ قائمة الصلاحيات المسموح بمنحها عند إضافة مستخدمين جدد", "Saved the list of permissions allowed to be granted when adding new users"],
  ["تم تأكيد الدفع لتصبح الحالة مدفوع واحتساب الطلب ضمن المبيعات", "Payment confirmed; status is now Paid and order is counted in sales"],
  ["الثيمات والقوالب (استيراد وتصدير متوافق مع بوابة التحديثات)", "Themes & Templates (Import/Export compatible with Updates Portal)"],
  ["تم نقل الطلب لقائمة كل الطلبات واحتسابه في تقارير المبيعات!", "Order moved to All Orders and counted in sales reports!"],
  ["أزرار التواصل والسوشال ميديا (أسفل المتجر — تفعيل / تعطيل)", "Contact & Social Media Buttons (Store Footer — Enable / Disable)"],
  ["بنجاح! يرجى تفقد صندوق الوارد (أو الرسائل غير المرغوب فيها", "successfully! Please check your inbox (or spam folder"],
  ["مساحة إعلانية متاحة (أسفل المتجر) — تواصل معنا لحجز إعلانك", "Available Ad Space (Store Bottom) — Contact us to book your ad"],
  ["سيتم إرسال طلب الإرجاع للمدير العام للمراجعة واتخاذ القرار", "The refund request will be sent to the General Manager for review"],
  ["مساحة إعلانية متاحة (أعلى المتجر) — تواصل معنا لحجز إعلانك", "Available Ad Space (Store Top) — Contact us to book your ad"],
  ["تم حفظ روابط التطبيقات وتحديث أيقونات التحميل في المتصفح!", "App links saved and browser download icons updated!"],
  ["جاري إرسال اسم المستخدم وكلمة المرور إلى بريدك الإلكتروني", "Sending your username and password to your email"],
  ["القسم الثاني: إحصائيات المشتريات والطلبات (تحديد الفترة)", "Section 2: Purchase & Order Statistics (Select Period)"],
  ["تم تأكيد الدفع وطرح المخزون، وترقية العميل تلقائياً إلى", "Payment confirmed, stock deducted, and customer automatically upgraded to"],
  ["تم إلغاء الطلب وإظهاره في قسم الطلبات الملغية والتقارير", "Order cancelled and shown in Cancelled Orders & Reports"],
  ["متجر تسوق ثلاثي الأبعاد متكامل بأحدث التقنيات العالمية", "Integrated 3D e-commerce store with the latest global technologies"],
  ["التقييمات السلبية للتواصل السريع مع العميل عبر واتساب", "Negative reviews for quick customer follow-up via WhatsApp"],
  ["تم ترقية حسابك إلى عميل مميز VIP — شكراً لتسوقك معنا!", "Your account has been upgraded to VIP Member — Thank you for shopping with us!"],
  ["إدارة تكلفة المنتجات (للتقارير فقط — لا يظهر للعملاء)", "Product Cost Management (Reports Only — Hidden from Customers)"],
  ["طلبات الإرجاع المقدمة من الزبائن (قرار المدير العام)", "Customer Refund Requests (General Manager Decision)"],
  ["يمكن تعديل التقييم مرتين فقط خلال مدة أقصاها 7 أيام", "Reviews can be edited only twice within 7 days"],
  ["تم تأكيد طلب الواتساب ونقله إلى قسم الطلبات المؤكدة", "WhatsApp order confirmed and moved to Confirmed Orders"],
  ["تم إرسال تقييمك وبانتظار موافقة المدير العام للنشر", "Your review has been submitted and awaits GM approval"],
  ["يجب ملء كل الحقول الإلزامية المحددة باللون الأحمر!", "All required fields marked in red must be filled!"],
  ["لا يوجد حساب مسجل بهذا البريد الإلكتروني في المتجر", "No account registered with this email in the store"],
  ["تم تفعيل المتجر بنجاح وفتح كافة أزرار لوحة التحكم", "Store activated successfully and all dashboard buttons unlocked"],
  ["حقوق الطباعة والنشر محفوظة للمهندس مصطفى الفحماوي", "Copyright reserved to Eng. Mustafa Al-Fahmawi"],
  ["الدول المتاحة بالتسجيل (العربية مفعّلة افتراضياً)", "Available Registration Countries (Arabic enabled by default)"],
  ["جاري التحديث لمعالجة الثغرات وزيادة مستوى الحماية", "Updating to patch vulnerabilities and enhance security"],
  ["الصورة الشخصية (اختياري - يحددها النظام تلقائياً)", "Profile Picture (Optional - assigned automatically by system)"],
  ["ابحث برقم الطلب أو التتبع أو اسم العميل أو الهاتف", "Search by Order ID, Tracking, Customer Name, or Phone"],
  ["القسم الرابع: تقييمات المحادثات مع المساعد الذكي", "Section 4: AI Assistant Chat Ratings"],
  ["استنتاج وتحليل الذكاء الاصطناعي لمتطلبات الزبائن", "AI Inference & Analysis of Customer Requirements"],
  ["القسم الأول: التقييمات التي بحاجة للموافقة للنشر", "Section 1: Reviews Pending Approval for Publishing"],
  ["جاري تحميل السجلات والمنتجات والطلبات إلى المتجر", "Loading records, products, and orders into the store"],
  ["تم مسح المفتاح والاعتماد على المحرك الذكي المدمج", "Key cleared; using built-in smart engine"],
  ["الطلبات الملغاة (دون تأثير على الأرباح/المخزون)", "Cancelled Orders (No impact on profits/inventory)"],
  ["القسم الثاني: قيمة التوصيل الافتراضية لكل مدينة", "Section 2: Default Delivery Fee per City"],
  ["تحديد صلاحيات أزرار لوحة التحكم للمستخدم الجديد", "Set dashboard button permissions for the new user"],
  ["القسم الثاني: التقييمات السلبية ومتابعة العملاء", "Section 2: Negative Reviews & Customer Follow-up"],
  ["يرجى رفع صورة إثبات الدفع لطريقة الدفع المختارة", "Please upload payment proof image for the selected method"],
  ["القسم الثاني: اختيار نموذج الفاتورة أو رفع قالب", "Section 2: Choose Invoice Template or Upload Custom"],
  ["تم تجهيز الطلب ونقله إلى قسم تأكيد استلام الطلب", "Order prepared and moved to Confirm Delivery section"],
  ["تاريخ انتهاء الخصم (اتركه فارغاً ليبقى مستمراً)", "Discount Expiry Date (leave empty to keep ongoing)"],
  ["عبّئ الاسم، السعر، الكمية، والوصف، وارفع الصورة", "Fill in name, price, quantity, description, and upload image"],
  ["عمل طلب إرجاع من الإدارة (غير محتسب بالتقارير)", "Admin Refund Request (Excluded from Sales Reports)"],
  ["تم إرسال طلب نشر المنتج للمدير العام للموافقة!", "Product publish request sent to GM for approval!"],
  ["اختر منصتك لتحميل التطبيق الرسمي للمتجر مباشرة", "Choose your platform to download the official store app"],
  ["إدارة طرق الدفع (إضافة / تعديل / حذف / تفعيل)", "Manage Payment Methods (Add / Edit / Delete / Enable)"],
  ["لتأكيد تسليم الطلب وترحيله للمبيعات والتقارير", "To confirm order delivery and post to sales & reports"],
  ["لم يحدد المدير العام صلاحيات قابلة للمنح بعد", "GM has not specified grantable permissions yet"],
  ["تم استلام تقييمك للمتجر وللمساعد الذكي بنجاح", "Your store and AI assistant ratings were received"],
  ["تعذر التقاط الصوت، تأكد من السماح للميكروفون", "Could not capture audio, please allow microphone access"],
  ["لوحة التحكم مخصصة للمدير العام والموظفين فقط", "Dashboard is for General Manager and Staff only"],
  ["إحصائيات المشتريات والطلبات (تحديد الفترة):", "Purchase & Order Statistics (Select Period):"],
  ["يرجى إدخال الاسم واسم المستخدم وكلمة المرور", "Please enter name, username, and password"],
  ["تم تسجيل فاتورة المشتريات في قاعدة البيانات", "Purchase invoice recorded in database"],
  ["تم إلغاء الطلب المدفوع ونقله إلى زر الإرجاع", "Paid order cancelled and moved to Refunds"],
  ["تقييمات الزبائن للمتجر بشكل عام والاقتراحات", "Customer Store Reviews & Suggestions"],
  ["تم حفظ معلومات المتجر وأزرار التواصل بنجاح!", "Store info and contact buttons saved successfully!"],
  ["لا توجد تقييمات لمحادثات المساعد الذكي بعد", "No AI assistant chat ratings yet"],
  ["القسم الثاني: الصلاحيات الافتراضية لكل فئة", "Section 2: Default Permissions per Category"],
  ["تم إنشاء وتأمين قاعدة بيانات المتجر بنجاح!", "Store database created and secured successfully!"],
  ["تم إرسال طلب الإرجاع للمدير العام للمراجعة", "Refund request sent to General Manager for review"],
  ["القسم الأول: الطلبات التي تم طلبها عن طريق", "Section 1: Orders placed via"],
  ["ابحث برقم الإعلان أو اسم العميل أو العنوان", "Search by Ad ID, Customer Name, or Title"],
  ["الزبون غير صادق له سجل سابق بعدم الاستلام", "Unreliable customer with prior non-delivery history"],
  ["جميع الحقوق محفوظة للمهندس مصطفى الفحماوي", "All Rights Reserved to Eng. Mustafa Al-Fahmawi"],
  ["تم تسليم الطلب وترقية العميل تلقائياً إلى", "Order delivered and customer automatically upgraded to"],
  ["الكل (مبيعات + مشتريات + أرباح + منتجات)", "All (Sales + Purchases + Profits + Products)"],
  ["جاري فك التشفير والتحقق من سلامة الجداول", "Decrypting and verifying table integrity"],
  ["تم إرسال طلب الرفض للمدير العام للموافقة", "Rejection request sent to GM for approval"],
  ["اسم المستخدم مسجل مسبقاً، اختر اسماً آخر", "Username already registered, choose another"],
  ["تم إنشاؤه من بوابة التحديثات أو متجر آخر", "Created from Updates Portal or another store"],
  ["المستخدمون والصلاحيات (المدير والموظفون)", "Users & Permissions (GM & Staff)"],
  ["إرسال طلب تجديد الاشتراك لبوابة التراخيص", "Send Subscription Renewal Request to Licensing Portal"],
  ["للاسترجاع اختر الملف وأدخل نفس كلمة السر", "To restore, select the file and enter the same password"],
  ["للقراءة فقط — يتاح لـ VIP والمدير العام", "Read-only — Editable for VIP & GM"],
  ["اسم الفئة بالإنجليزي (مثال: Accountant)", "Category English Name (e.g. Accountant)"],
  ["إعداد كلمة مرور قاعدة البيانات الأساسية", "Setup Master Database Password"],
  ["تم استيراد وتحميل قاعدة البيانات بنجاح!", "Database imported and loaded successfully!"],
  ["تم تعديل المنتج وتطبيق التعديلات بنجاح!", "Product updated and changes applied successfully!"],
  ["يرجى تحديد منتج واحد على الأقل من السلة", "Please select at least one product from the cart"],
  ["مثال: استبدال / عيب مصنعي / رغبة العميل", "e.g. Replacement / Manufacturing defect / Customer request"],
  ["للقراءة فقط — التعديل للمدير العام فقط", "Read-only — Editable by GM only"],
  ["حسب الصلاحيات الممنوحة من المدير العام", "According to GM-granted permissions"],
  ["رفع صورة إثبات الدفع (إجباري لـ Cliq):", "Upload Payment Proof (Required for CliQ):"],
  ["القسم الأول: تقرير قيمة وحالات التوصيل", "Section 1: Delivery Value & Status Report"],
  ["طلبات الموظفين (نشر منتجات ورفض طلبات)", "Staff Requests (Publish Products & Reject Orders)"],
  ["عرض التقارير اليومية المحفوظة تلقائياً", "View Automatically Saved Daily Reports"],
  ["للمراجعة وتأكيد الدفع والقبول أو الرفض", "For review, payment confirmation, approval or rejection"],
  ["القسم الثاني: استيراد وتطبيق قالب جاهز", "Section 2: Import & Apply Ready Template"],
  ["صلاحية تجديد الاشتراك للمدير العام فقط", "Subscription renewal is for General Manager only"],
  ["اسم المستخدم أو كلمة المرور غير صحيحة!", "Invalid username or password!"],
  ["القسم الأول: قائمة إضافة أو تعديل فئة", "Section 1: Add or Edit Category List"],
  ["تسمية توضيحية أسفل الباركود (اختياري)", "Caption below barcode (optional)"],
  ["تصدير واستيراد قاعدة البيانات المشفرة", "Export & Import Encrypted Database"],
  ["تم حظر هذا الحساب من قبل إدارة المتجر", "This account has been blocked by store management"],
  ["يجب وضع كلمة سر لتصدير قاعدة البيانات", "A password is required to export the database"],
  ["روابط التطبيقات (تظهر في المتصفح فقط)", "App Links (Shown in Browser Only)"],
  ["أدخل الاسم والبريد الإلكتروني والهاتف", "Enter name, email, and phone"],
  ["رمز التفعيل لا يتطابق مع معرّف المتجر", "Activation key does not match Store ID"],
  ["لا توجد طلبات إرجاع من الزبائن حالياً", "No customer refund requests right now"],
  ["تم تصدير قاعدة البيانات المشفرة بصيغة", "Encrypted database exported as"],
  ["مثال: بناءً على طلب العميل / عدم الرد", "e.g. By customer request / No response"],
  ["اضغط للإغلاق وإخفاء الإشعار من الجرس", "Click to dismiss notification"],
  ["طلب كمرجع ولن يتم احتسابه في الأرباح", "Order as reference and will not be counted in profits"],
  ["سيقرأ المساعد الذكي الردود بصوت واضح", "AI Assistant will read replies aloud clearly"],
  ["هذا المنتج غير متوفر حالياً بالمخزون", "This product is currently out of stock"],
  ["تم تعديل بيانات ملفك التعريفي بنجاح!", "Your profile details have been updated!"],
  ["أدخل رقم الفاتورة أو الكود أو الرابط", "Enter invoice number, code, or link"],
  ["اكتب سبب الإرجاع أو التعويض بالتفصيل", "Write the reason for refund or compensation in detail"],
  ["العنوان التفصيلي / ملاحظات (اختياري)", "Detailed Address / Notes (Optional)"],
  ["النص / رقم الفاتورة / رابط المنتج *", "Text / Invoice ID / Product URL *"],
  ["التقييمات والتعليقات (للمشترين فقط)", "Reviews & Ratings (Buyers Only)"],
  ["القسم الأول: تصدير قالب / ثيم موجود", "Section 1: Export Existing Template / Theme"],
  ["تحصل على شهر مجاناً بالإضافة للخصم!", "You get 1 month free plus the discount!"],
  ["لحفظ أو استرجاع نسخة احتياطية مشفرة", "To save or restore an encrypted backup"],
  ["اضغط للانتقال للطلب وإخفاء التنبيه", "Click to jump to order & dismiss"],
  ["تم إنشاء حسابك وتسجيل دخولك بنجاح!", "Your account has been created and logged in!"],
  ["كلمة المرور وتأكيدها غير متطابقين!", "Password and confirmation do not match!"],
  ["جاري تحميل واستيراد قاعدة البيانات", "Loading and importing database"],
  ["النسخة الذهبية — 90 يوم (120 منتج)", "Gold Edition — 90 Days (120 Products)"],
  ["لم يتم العثور على بيانات هذا العضو", "Member data not found"],
  ["تم تطبيق الصلاحيات الافتراضية لفئة", "Default permissions applied for category"],
  ["تم تحديث بيانات ملفك الشخصي بنجاح!", "Your profile has been updated successfully!"],
  ["تم حظر الزبون من إنشاء طلبات جديدة", "Customer blocked from placing new orders"],
  ["تقييمك للمتجر بشكل عام والاقتراحات", "Your general store rating & suggestions"],
  ["القسم الأول: تفاصيل العميل الكاملة", "Section 1: Full Customer Details"],
  ["المحافظة / المدينة لحساب التوصيل:", "City / Area for Delivery Fee:"],
  ["لم يتم العثور على طلب بهذا الرقم.", "No order found with this tracking number."],
  ["النص / رقم الفاتورة / رابط المنتج", "Text / Invoice ID / Product URL"],
  ["المخزون المتوفر (إضافة كميات فقط)", "Available Stock (Add quantities only)"],
  ["تم رفض وإلغاء طلب التعويض/الإرجاع", "Compensation/refund request rejected and cancelled"],
  ["المساعد الذكي ومحرك تحليل الزبائن", "AI Assistant & Customer Analytics Engine"],
  ["لا توجد تقييمات للمساعد الذكي بعد", "No AI assistant ratings yet"],
  ["لم تقم بإضافة أي منتجات للسلة بعد", "You haven't added any products to the cart yet"],
  ["النسخة البرو — 395 يوم (240 منتج)", "Pro Edition — 395 Days (240 Products)"],
  ["الحد الأقصى للتصنيفات في باقتك هو", "Maximum categories allowed in your plan is"],
  ["استرجاع اسم المستخدم وكلمة المرور", "Recover Username & Password"],
  ["القسم الأول: إضافة وتعديل الفئات", "Section 1: Add & Edit Categories"],
  ["إنشاء باركود (QR Code & Barcode)", "Barcode Generator (QR Code & Barcode)"],
  ["طلبات بانتظار التأكيد أو الإلغاء", "Orders Pending Confirmation or Cancellation"],
  ["التسويق والإعلانات وشريط الأخبار", "Marketing, Ads & News Ticker"],
  ["كلمة المرور خاطئة أو الملف تالف!", "Wrong password or corrupted file!"],
  ["استيراد وتطبيق القالب على المتجر", "Import & Apply Template to Store"],
  ["المحافظة / المدينة لحساب التوصيل", "Governorate / City for delivery calculation"],
  ["النسخة الفضية — 30 يوم (40 منتج)", "Silver Edition — 30 Days (40 Products)"],
  ["لم يتم العثور على طلب بهذا الرقم", "No order found with this ID"],
  ["لا توجد طلبات مسجلة في حسابك بعد", "No orders recorded in your account yet"],
  ["اسم الفئة بالعربي (مثال: محاسب)", "Category Arabic Name (e.g. Accountant)"],
  ["طريقة الدفع (للطلب عبر الموقع):", "Payment Method (Website Order):"],
  ["اختيار نموذج الفاتورة الافتراضي", "Select Default Invoice Template"],
  ["التقارير التفصيلية ونهاية اليوم", "Detailed & End-of-Day Reports"],
  ["مراجعة تقييمات وتعليقات الزبائن", "Review Customer Ratings & Comments"],
  ["إعدادات المساعد الذكي والواتساب", "AI Assistant & WhatsApp Settings"],
  ["هل أنت متأكد من حذف هذا المنتج؟", "Are you sure you want to delete this product?"],
  ["تم تأكيد الإرجاع وإعادة المخزون", "Refund confirmed and stock restored"],
  ["يرجى إدخال اسم المنتج على الأقل", "Please enter at least the product name"],
  ["حفظ الصلاحيات الافتراضية للفئة", "Save Category Default Permissions"],
  ["الحالة على الفاتورة: غير مدفوع", "Invoice Status: Unpaid"],
  ["طلب سريع WhatsApp (بدون تسجيل)", "Quick WhatsApp Order (No Login)"],
  ["يجب تسجيل الدخول لتقييم المنتج", "Please log in to rate this product"],
  ["غير مدفوع — الدفع عند الاستلام", "Unpaid — Cash on Delivery"],
  ["إرسال الطلب للإدارة والإيميلات", "Send Request to Admin & Emails"],
  ["اسم المستخدم مستخدم لحساب آخر!", "Username is already used by another account!"],
  ["طريقة الدفع (للطلب عبر الموقع)", "Payment Method (for Website Orders)"],
  ["المتابعة بحساب Google / Gmail", "Continue with Google / Gmail"],
  ["رفع تصميمك الخاص (Customize):", "Upload Custom Design:"],
  ["أضف تقييمك (من 1 إلى 5 نجوم):", "Add Your Rating (1 to 5 Stars):"],
  ["عدد الطلبات المرفوضة لكل زبون", "Rejected Orders Count per Customer"],
  ["ابحث برقم الطلب أو اسم العميل", "Search by Order ID or Customer Name"],
  ["يرجى تحديد طلب واحد على الأقل", "Please select at least one order"],
  ["جاري قراءة ملف قاعدة البيانات", "Reading database file"],
  ["عدد المنتجات المسموح في باقتك", "Products allowed in your plan"],
  ["مثال: فاتورة رقم / اسم المنتج", "e.g. Invoice # / Product Name"],
  ["لإضافة وإدارة أرقام الاستقبال", "To add and manage receiving numbers"],
  ["المنطقة، الشارع، أو أي ملاحظة", "Area, street, or any note"],
  ["يرجى الانتظار... جاري التحديث", "Please wait... updating"],
  ["أدخل بريداً إلكترونياً صحيحاً", "Enter a valid email address"],
  ["العنوان التفصيلي أو أي ملاحظة", "Detailed address or any note"],
  ["القسم الثاني: الطلبات المؤكدة", "Section 2: Confirmed Orders"],
  ["خيارات القياس واللون المتعددة", "Multiple Size & Color Options"],
  ["كل التقييمات للتعديل أو الحذف", "All Reviews for Edit or Delete"],
  ["معلومات المتجر وروابط التواصل", "Store Info & Contact Links"],
  ["القسم الثاني: صلاحيات الفئات", "Section 2: Category Permissions"],
  ["لا توجد إشعارات جديدة حالياً", "No new notifications right now"],
  ["إنهاء المحادثة وتقييم الخدمة", "End Chat & Rate Service"],
  ["تقرير سريع لحالة المتجر الآن", "Quick Store Status Report Now"],
  ["أضف تقييمك (من 1 إلى 5 نجوم)", "Add your rating (1 to 5 stars)"],
  ["تم إضافة الفئة الجديدة بنجاح", "New category added successfully"],
  ["المنتج (تلقائي قابل للتعديل)", "Product (Auto, editable)"],
  ["انتهى التحديث (تحديث الصفحة)", "Update complete (refreshing page)"],
  ["إدارة أرقام الطلب السريع عبر", "Manage Quick Order Numbers via"],
  ["يجب اختيار ملف تحديث بامتداد", "Must select an update file with extension"],
  ["صافي الربح (بعد خصم التكلفة)", "Net Profit (After Cost)"],
  ["حفظ معلومات المتجر والتواصل", "Save Store Info & Contacts"],
  ["ملفي الشخصي ومعلومات الحساب", "My Profile & Account Information"],
  ["الطلبات المكتملة والمدفوعة:", "Completed & Paid Orders:"],
  ["المساعد الذكي مفعّل بالمتجر", "AI Assistant Enabled in Store"],
  ["لا توجد تقييمات معتمدة بعد.", "No approved reviews yet."],
  ["سلة المشتريات وإتمام الشراء", "Shopping Cart & Checkout"],
  ["تحديث بيانات المتجر والهوية", "Update Store Info & Branding"],
  ["تواصل مع العميل لحل المشكلة", "Contact customer to resolve issue"],
  ["تم إنشاء حساب الموظف بنجاح!", "Staff account created successfully!"],
  ["الاسم (للمستخدم الجديد فقط)", "Name (for new user only)"],
  ["اكتب رأيك أو اقتراحك للمتجر", "Write your review or suggestion for the store"],
  ["تحويل لموظف مختص عبر واتساب", "Transfer to specialist staff via WhatsApp"],
  ["اسم المورد ومعلومات الاتصال", "Supplier Name & Contact Info"],
  ["المتابعة بالبريد الإلكتروني", "Continue with Email"],
  ["البريد الإلكتروني على جهازك", "Email on your device"],
  ["تعديل المدينة وقيمة التوصيل", "Edit City & Delivery Fee"],
  ["تأكيد إرجاع الطلبات المحددة", "Confirm Refund for Selected Orders"],
  ["اكتب مواصفات وتفاصيل المنتج", "Write product specifications and details"],
  ["خطط الاشتراك وتجديد الترخيص", "Subscription Plans & License Renewal"],
  ["تم نشر المنتج الجديد بنجاح!", "New product published successfully!"],
  ["أدخل الاسم والإيميل والهاتف", "Enter name, email, and phone"],
  ["لا توجد طلبات في هذه الفترة", "No orders in this period"],
  ["تم إرسال طلب تجديد الاشتراك", "Subscription renewal request sent"],
  ["معاينة جاهزة للطباعة والحفظ", "Print & Save Ready Preview"],
  ["فئات المستخدمين والصلاحيات", "User Categories & Permissions"],
  ["لا توجد طلبات ملغية حالياً", "No cancelled orders right now"],
  ["الحالة على الفاتورة: مدفوع", "Invoice Status: Paid"],
  ["المتابعة بأي بريد إلكتروني", "Continue with Any Email"],
  ["التقييمات بانتظار الموافقة", "Pending Reviews"],
  ["مستخدم بالفعل من حساب آخر!", "Already in use by another account!"],
  ["تقرير حسب الطلب (من - إلى)", "Custom Report (From - To)"],
  ["تم حفظ تعديل التقييم بنجاح", "Review edit saved successfully"],
  ["إرسال طلب نشر للمدير العام", "Send Publish Request to GM"],
  ["المتابعة بالبريد الافتراضي", "Continue with Default Email"],
  ["إرسال بيانات الدخول لبريدي", "Send Login Details to My Email"],
  ["تمت الموافقة وجاري التوصيل", "Approved & Out for Delivery"],
  ["لا توجد تقييمات للمتجر بعد", "No store reviews yet"],
  ["اكتب رأيك في المساعد الذكي", "Write your feedback on the AI Assistant"],
  ["الطلبات المكتملة والمدفوعة", "Completed & Paid Orders"],
  ["لا توجد تقييمات معتمدة بعد", "No approved reviews yet"],
  ["تم تأكيد الاستلام والتحصيل", "Delivery & Payment Confirmed"],
  ["القسم الثالث: كل التقييمات", "Section 3: All Reviews"],
  ["لا توجد طلبات واتساب جديدة", "No new WhatsApp orders"],
  ["لا توجد طلبات مؤكدة حالياً", "No confirmed orders right now"],
  ["متاح للتعديل للمدير العام", "Editable by General Manager"],
  ["مركز الإشعارات والتنبيهات", "Notifications & Alerts Center"],
  ["حفظ وتأمين قاعدة البيانات", "Save & Secure Database"],
  ["تسجيل سريع لاختصار الوقت:", "Quick Sign-Up:"],
  ["تحديد الموقع على الخريطة:", "Pin Location on Map:"],
  ["إدارة المنتجات والتصنيفات", "Manage Products & Categories"],
  ["تحديث وإعادة تحميل اللوحة", "Refresh Dashboard"],
  ["تعديل المستخدم والصلاحيات", "Edit User & Permissions"],
  ["منتجات بحاجة لإعادة تزويد", "Products Needing Restock"],
  ["لا توجد طلبات قيد التوصيل", "No orders in delivery"],
  ["متعدد الخيارات (قياس/لون)", "Multiple Options (Size/Color)"],
  ["اسم طريقة الدفع (إنجليزي)", "Payment Method Name (English)"],
  ["تم تحديث الشريط الإخباري!", "News Ticker Updated!"],
  ["إلى بوابة التراخيص بنجاح!", "to Licensing Portal successfully!"],
  ["اختر رقم الواتساب للتواصل", "Choose WhatsApp Number to Contact"],
  ["تعذر تصدير قاعدة البيانات", "Failed to export database"],
  ["أخرى (كتابة السبب يدوياً)", "Other (Write reason manually)"],
  ["إدارة المنتجات والمراجعات", "Products & Reviews Management"],
  ["السعر بعد الخصم (اختياري)", "Discounted Price (Optional)"],
  ["معاينة تفاصيل طلب الإرجاع", "Preview Refund Request Details"],
  ["فواتير المشتريات المحفوظة", "Saved Purchase Invoices"],
  ["طلباتي وتتبع حالة الطلبات", "My Orders & Order Tracking"],
  ["ابحث بالاسم أو رقم ID...", "Search by name or ID..."],
  ["تلميحات وتنبيهات الإدارة", "Admin Hints & Alerts"],
  ["كلمة مرور قاعدة البيانات", "Database Password"],
  ["تحديد الموقع على الخريطة", "Pin Location on Map"],
  ["العروض والمنتجات المميزة", "Offers & Featured Products"],
  ["تقييمات بانتظار الموافقة", "Reviews Pending Approval"],
  ["تم إيقاف القراءة الصوتية", "Voice reading stopped"],
  ["البريد الإلكتروني المسجل", "Registered Email"],
  ["إجمالي المحادثات المحللة", "Total Analyzed Chats"],
  ["إعلاناتي وتقارير الأرباح", "My Ads & Profit Reports"],
  ["تم إنشاء الحساب والدخول!", "Account created & logged in!"],
  ["التصنيفات والدول المتاحة", "Categories & Available Countries"],
  ["سيتم إضافة منتجات قريباً", "Products will be added soon"],
  ["تسجيل سريع لاختصار الوقت", "Quick Registration to Save Time"],
  ["ملاحظات واقتراحات المتجر", "Store Feedback & Suggestions"],
  ["اسم المستخدم مسجل مسبقاً", "Username already registered"],
  ["حفظ التعديلات على المنتج", "Save Product Changes"],
  ["قائمة تأكيد استلام الطلب", "Confirm Order Delivery List"],
  ["التصميم (8 تصاميم عصرية)", "Design (8 Modern Designs)"],
  ["يتطلب رفع صورة إثبات دفع", "Requires uploading payment proof image"],
  ["فئات-صلاحيات للمستخدمين", "User Categories & Permissions"],
  ["كان مدفوعاً قبل الإلغاء", "Was Paid Before Cancellation"],
  ["الفواتير والنماذج (25+)", "Invoices & Templates (25+)"],
  ["جاري توجيهك إلى الإعلان", "Redirecting to ad..."],
  ["طلب سريع عن طريق واتساب", "Quick Order via WhatsApp"],
  ["تواصل الآن عبر WhatsApp", "Contact Now via WhatsApp"],
  ["إدارة الطلبات والفواتير", "Manage Orders & Invoices"],
  ["بوابات الدفع الإلكتروني", "Payment Gateways"],
  ["إعدادات الموقع والتوصيل", "Location & Delivery Settings"],
  ["أهلاً بك يا مدير المتجر", "Welcome, Store Manager"],
  ["النسخة الذهبية (90 يوم)", "Gold Edition (90 Days)"],
  ["غير مدفوع — طريقة الدفع", "Unpaid — Payment Method"],
  ["رابط الموقع على الخريطة", "Map Location Link"],
  ["متابعة الدخول / التسجيل", "Continue Login / Register"],
  ["طباعة تقرير نهاية اليوم", "Print End-of-Day Report"],
  ["تم تحميل قاعدة البيانات", "Database Loaded"],
  ["أرباح وفواتير الإعلانات", "Ad Profits & Invoices"],
  ["استعادة الثيم الافتراضي", "Restore Default Theme"],
  ["تفاصيل المنتج (إنجليزي)", "Product Details (English)"],
  ["معلومات التواصل والموقع", "Contact Info & Location"],
  ["الإجابة المعتمدة (عربي)", "Approved Answer (Arabic)"],
  ["اسم المدير / مقدم الطلب", "Manager / Applicant Name"],
  ["إعدادات الشريط الإخباري", "News Ticker Settings"],
  ["تصفح الأعضاء والحسابات", "Browse Members & Accounts"],
  ["حفظ الصلاحيات الممنوحة", "Save Grantable Permissions"],
  ["إدارة الإرجاع (Refund)", "Refunds Management"],
  ["قاعدة البيانات (.ssdb)", "Database (.ssdb)"],
  ["تتبع الطلب برقم التتبع", "Track Order by Tracking #"],
  ["تم إضافة المنتج للسلة!", "Product added to cart!"],
  ["إرسال التقييم للمراجعة", "Submit Review"],
  ["الملف التعريفي وطلباتي", "My Profile & Orders"],
  ["المساعد الذكي والروبوت", "AI Assistant & Robot"],
  ["ملخص الأرباح والتقارير", "Profit Summary & Reports"],
  ["النسخة الفضية (30 يوم)", "Silver Edition (30 Days)"],
  ["النسخة البرو (395 يوم)", "Pro Edition (395 Days)"],
  ["أهم الميزات في التحديث", "Key Update Features"],
  ["استيراد قاعدة البيانات", "Import Database"],
  ["كلمة سر قاعدة البيانات", "Database Password"],
  ["يرجى كتابة سبب الإرجاع", "Please write the refund reason"],
  ["اسم المستخدم أو البريد", "Username or Email"],
  ["أداء المنتجات التفصيلي", "Detailed Product Performance"],
  ["مقدم التقييم ومعلوماته", "Reviewer & Details"],
  ["إجمالي الوحدات المباعة", "Total Units Sold"],
  ["صور إضافية (حد أقصى 5)", "Extra Images (Max 5)"],
  ["منتهي الصلاحية / موقوف", "Expired / Suspended"],
  ["ملف التحديث غير متوافق", "Incompatible update file"],
  ["اسم طريقة الدفع (عربي)", "Payment Method Name (Arabic)"],
  ["تحديد يدوي على الخريطة", "Pin Manually on Map"],
  ["قيد الانتظار والمراجعة", "Pending & Under Review"],
  ["روابط تحميل التطبيقات", "App Download Links"],
  ["تفاصيل العميل الكاملة", "Full Customer Details"],
  ["المستخدمون والصلاحيات", "Users & Permissions"],
  ["التقارير ونهاية اليوم", "Reports & End of Day"],
  ["تحديث النظام (.ssupd)", "System Update (.ssupd)"],
  ["إضافة وتعديل المنتجات", "Add & Edit Products"],
  ["لا توجد منتجات مطابقة", "No matching products found"],
  ["اسم المستخدم للدخول *", "Login Username *"],
  ["مرفوض من المدير العام", "Rejected by General Manager"],
  ["طلبات بانتظار التأكيد", "Orders Awaiting Confirmation"],
  ["تم تسجيل الدخول بنجاح", "Logged in successfully"],
  ["تم تحديث رقم الواتساب", "WhatsApp number updated"],
  ["لا توجد تقييمات معلقة", "No pending reviews"],
  ["تم إلغاء طلب الواتساب", "WhatsApp order cancelled"],
  ["استرجاع بيانات الدخول", "Recover Login Details"],
  ["موافق من المدير العام", "Approved by General Manager"],
  ["تم إرسال الطلب بنجاح!", "Request sent successfully!"],
  ["حالة الطلبات والتوصيل", "Orders & Delivery Status"],
  ["تقديم طلب إرجاع للطلب", "Submit Refund Request for Order"],
  ["تقييمات المساعد الذكي", "AI Assistant Ratings"],
  ["ابحث بالصنف أو المورد", "Search by item or supplier"],
  ["إرسال لبوابة التراخيص", "Send to Licensing Portal"],
  ["لا يوجد عملاء مطابقون", "No matching customers"],
  ["سبب الإلغاء (اختياري)", "Cancellation Reason (Optional)"],
  ["لا توجد تقييمات سلبية", "No negative reviews"],
  ["أدخل بريدك الإلكتروني", "Enter your email"],
  ["السؤال المتوقع (عربي)", "Expected Question (Arabic)"],
  ["اختر ملف قالب بامتداد", "Select template file with extension"],
  ["بانتظار محادثات جديدة", "Waiting for new chats"],
  ["إجمالي تكلفة المنتجات", "Total Product Cost"],
  ["تغيير الصورة الشخصية", "Change Profile Picture"],
  ["الإشعارات والتنبيهات", "Notifications & Alerts"],
  ["المساعد الذكي للمتجر", "Store AI Assistant"],
  ["اسم المنتج (إنجليزي)", "Product Name (English)"],
  ["لا توجد طلبات مرفوضة", "No rejected orders"],
  ["دخول بجوجل / الإيميل", "Google / Email Login"],
  ["إضافة فاتورة مشتريات", "Add Purchase Invoice"],
  ["رقم الهاتف (اختياري)", "Phone Number (Optional)"],
  ["يرجى إدخال اسم الفئة", "Please enter category name"],
  ["نموذج فاتورة احترافي", "Professional Invoice Template"],
  ["تقييمك للمساعد الذكي", "Your AI Assistant Rating"],
  ["لا توجد نتائج مطابقة", "No matching results"],
  ["رفع صورة إثبات الدفع", "Upload Payment Proof Image"],
  ["منتجات مخزونها منخفض", "Low Stock Products"],
  ["تصدير قاعدة البيانات", "Export Database"],
  ["السعر الإجمالي (د.أ)", "Total Price (JOD)"],
  ["أدخل كلمة سر التصدير", "Enter export password"],
  ["لا توجد طلبات موظفين", "No staff requests"],
  ["أدخل كلمة مرور صالحة", "Enter a valid password"],
  ["تم حذف التقييم بنجاح", "Review deleted successfully"],
  ["طلب ملغي (غير مدفوع)", "Cancelled Order (Unpaid)"],
  ["عدد الطلبات المرفوضة", "Rejected Orders Count"],
  ["يتطلب صورة إثبات دفع", "Requires payment proof image"],
  ["تم حفظ المنتج بنجاح!", "Product saved successfully!"],
  ["تفاصيل المنتج (عربي)", "Product Details (Arabic)"],
  ["أسعار ومناطق التوصيل", "Delivery Rates & Regions"],
  ["لا توجد طلبات مطابقة", "No matching orders"],
  ["متجر إلكتروني متكامل", "Integrated E-Commerce Store"],
  ["إدارة طلبات الواتساب", "WhatsApp Orders Management"],
  ["عدد المنتجات المحددة", "Selected Products Count"],
  ["معاينة / طباعة القسم", "Preview / Print Section"],
  ["حفظ روابط التطبيقات", "Save App Links"],
  ["متاح للتعديل لـ VIP", "Editable for VIP"],
  ["تفاصيل الطلب الملغي", "Cancelled Order Details"],
  ["المساعد الذكي معطّل", "AI Assistant Disabled"],
  ["تعديل وحفظ البيانات", "Edit & Save Profile"],
  ["الحالة على الفاتورة", "Invoice Status"],
  ["البريد الإلكتروني *", "Email Address *"],
  ["تأكيد كلمة المرور *", "Confirm Password *"],
  ["اختر القياس (Size):", "Select Size:"],
  ["اختر اللون (Color):", "Select Color:"],
  ["الموظفون والصلاحيات", "Staff & Permissions"],
  ["لا توجد طلبات معلقة", "No pending orders"],
  ["إتمام طلب السلة عبر", "Complete Cart Order via"],
  ["اسم المستخدم للدخول", "Login Username"],
  ["اسم التصنيف إنجليزي", "Category Name (English)"],
  ["عدد الطلبات المسلمة", "Delivered Orders Count"],
  ["تم بلوغ الحد الأقصى", "Maximum limit reached"],
  ["تحديث النظام اليدوي", "Manual System Update"],
  ["صافي الربح التقديري", "Estimated Net Profit"],
  ["تصدير القالب الحالي", "Export Current Template"],
  ["لا توجد طلبات توصيل", "No delivery orders"],
  ["لا توجد طلبات مسلمة", "No delivered orders"],
  ["قسم الطلبات الملغية", "Cancelled Orders Section"],
  ["القالب النشط حالياً", "Currently Active Template"],
  ["مدفوع — طريقة الدفع", "Paid — Payment Method"],
  ["اكتب أو تحدث بالصوت", "Type or speak by voice"],
  ["توزيع نوايا الزبائن", "Customer Intent Distribution"],
  ["تعديل بيانات العميل", "Edit Customer Details"],
  ["جاهز / جاري التوصيل", "Ready / Out for Delivery"],
  ["الملف الشخصي العام", "Public User Profile"],
  ["السلة فارغة حالياً", "Your cart is currently empty"],
  ["إتمام عملية الشراء", "Checkout"],
  ["تأكيد استلام الطلب", "Confirm Delivery"],
  ["المشتريات والمخزون", "Purchases & Inventory"],
  ["انستقرام (اختياري)", "Instagram (Optional)"],
  ["تحديد تلقائي (GPS)", "Auto-Detect (GPS)"],
  ["الدفع عند الاستلام", "Cash on Delivery"],
  ["سجل طلباتي وتتبعها", "My Order History & Tracking"],
  ["حفظ جميع الإعدادات", "Save All Settings"],
  ["حقول إلزامية ناقصة", "Missing Required Fields"],
  ["قيمة الإعلان (د.أ)", "Ad Value (JOD)"],
  ["تفاصيل إجراء الرفض", "Rejection Action Details"],
  ["حفظ إعدادات الشريط", "Save Ticker Settings"],
  ["اسم المتجر إنجليزي", "Store Name (English)"],
  ["استفسار قبل الشراء", "Pre-Purchase Inquiry"],
  ["لا توجد مبيعات بعد", "No sales yet"],
  ["المحافظة / المدينة", "Governorate / City"],
  ["طلبات واتساب معلقة", "Pending WhatsApp Orders"],
  ["قيمة التوصيل (د.أ)", "Delivery Fee (JOD)"],
  ["السعر الأصلي (د.أ)", "Original Price (JOD)"],
  ["تحميل تطبيق المتجر", "Download Store App"],
  ["اختياري (من - إلى)", "Optional (From - To)"],
  ["الإيميلات المعتمدة", "Approved Emails"],
  ["تسجيل حسابك الجديد", "Register Your New Account"],
  ["مؤشر رضا المحادثات", "Chat Satisfaction Index"],
  ["تم إرسال طلب تجديد", "Renewal request sent"],
  ["الاسترداد والتعويض", "Refund & Compensation"],
  ["التعليق / الاقتراح", "Comment / Suggestion"],
  ["الباركود (اختياري)", "Barcode (Optional)"],
  ["ابحث بالاسم أو رقم", "Search by name or ID"],
  ["تسجيل الدخول مطلوب", "Login Required"],
  ["رابط تطبيق أندرويد", "Android App Link"],
  ["الصورة الافتراضية", "Default Avatar"],
  ["معاينة ملفي العام", "Preview Public Profile"],
  ["أنت عضو VIP مميز!", "You are a VIP Member!"],
  ["الطلبات المستلمة:", "Delivered Orders:"],
  ["تأكيد إلغاء الطلب", "Confirm Order Cancellation"],
  ["القيمة الإجمالية:", "Total Value:"],
  ["طلب سريع WhatsApp", "Quick WhatsApp"],
  ["البريد الإلكتروني", "Email"],
  ["شراء خطة / اشتراك", "Buy Plan / Subscription"],
  ["إعلاناتي وأرباحها", "My Ads & Revenue"],
  ["تيك توك (اختياري)", "TikTok (Optional)"],
  ["تقديم طلب التسجيل", "Submit Registration"],
  ["اشتراكي والتراخيص", "My Subscription & Licenses"],
  ["إرسال طلب التجديد", "Send Renewal Request"],
  ["كاش / تحويل مباشر", "Cash / Direct Transfer"],
  ["إثبات الدفع مطلوب", "Payment Proof Required"],
  ["بدء التحديث الآمن", "Start Safe Update"],
  ["نوع الخط (22+ خط)", "Font Family (22+ Fonts)"],
  ["تأكيد كلمة المرور", "Confirm Password"],
  ["الكمية في المخزون", "Stock Quantity"],
  ["إرسال طلب الإرجاع", "Submit Refund Request"],
  ["نسيت كلمة المرور؟", "Forgot Password?"],
  ["التقييم (1 إلى 5)", "Rating (1 to 5)"],
  ["أسئلة خارج المتجر", "Out-of-Store Questions"],
  ["الفواتير والنماذج", "Invoices & Templates"],
  ["للموافقة أو الرفض", "To Approve or Reject"],
  ["اسم المنتج (عربي)", "Product Name (Arabic)"],
  ["طلب تفاصيل إضافية", "Request More Details"],
  ["اكتب السبب يدوياً", "Write reason manually"],
  ["رابط تطبيق ويندوز", "Windows App Link"],
  ["التقييمات المعلقة", "Pending Reviews"],
  ["تعديل طريقة الدفع", "Edit Payment Method"],
  ["سعر التكلفة (د.أ)", "Cost Price (JOD)"],
  ["حفظ تعديلات ملفي", "Save My Profile"],
  ["الطلبات الملغية:", "Cancelled Orders:"],
  ["الاسم بالإنجليزي", "English Name"],
  ["رقم المعرّف (ID)", "User ID"],
  ["طلب واتساب معلق:", "Pending WhatsApp Order:"],
  ["الشارع / العنوان", "Street / Address"],
  ["الطلبات المرفوضة", "Rejected Orders"],
  ["التصنيفات والدول", "Categories & Countries"],
  ["الثيمات والقوالب", "Themes & Templates"],
  ["فيسبوك (اختياري)", "Facebook (Optional)"],
  ["العملاء المسجلون", "Registered Customers"],
  ["إضافة تصنيف جديد", "Add New Category"],
  ["بانتظار الموافقة", "Pending Approval"],
  ["التقرير الأسبوعي", "Weekly Report"],
  ["ابحث باسم المكان", "Search by place name"],
  ["حفظ قيمة المدينة", "Save City Fee"],
  ["ملاحظات الفاتورة", "Invoice Notes"],
  ["رفع تصميمك الخاص", "Upload Custom Design"],
  ["صورة إثبات الدفع", "Payment Proof Image"],
  ["الطلبات المستلمة", "Delivered Orders"],
  ["المحافظة/المدينة", "Governorate/City"],
  ["اللون (مثل أحمر)", "Color (e.g. Red)"],
  ["إضافة سؤال وجواب", "Add Q&A"],
  ["تم إنشاؤه بالغلط", "Created by mistake"],
  ["رابط تطبيق آيفون", "iPhone App Link"],
  ["نشر / حفظ المنتج", "Publish / Save Product"],
  ["رابط تحميل مباشر", "Direct Download Link"],
  ["اسم التصنيف عربي", "Category Name (Arabic)"],
  ["إجمالي المشتريات", "Total Purchases"],
  ["طلبات متجر معلقة", "Pending Store Orders"],
  ["القيمة الإجمالية", "Total Value"],
  ["تطبيق الصلاحيات", "Apply Permissions"],
  ["روابط التطبيقات", "App Links"],
  ["عرض الملف العام", "View Public Profile"],
  ["إضافة فئة جديدة", "Add New Category"],
  ["للترقية إلى VIP", "to upgrade to VIP"],
  ["إجمالي الطلبات:", "Total Orders:"],
  ["قيمة المشتريات:", "Purchase Value:"],
  ["الطلبات الملغية", "Cancelled Orders"],
  ["الفئة / المستوى", "Category / Level"],
  ["تسجيل عميل جديد", "New Customer Registration"],
  ["الطلبات المعلقة", "Pending Orders"],
  ["معلومات العملاء", "Customers Info"],
  ["الشريط الإخباري", "News Ticker"],
  ["المجموع الفرعي:", "Subtotal:"],
  ["إضافة منتج جديد", "Add New Product"],
  ["الإجمالي الكلي:", "Grand Total:"],
  ["الأزرار المخصصة", "Custom Buttons"],
  ["تم الرفض بواسطة", "Rejected by"],
  ["الطلبات المسلمة", "Delivered Orders"],
  ["إضافة طريقة دفع", "Add Payment Method"],
  ["بانتظار التأكيد", "Awaiting Confirmation"],
  ["لا توجد تقييمات", "No reviews"],
  ["الدولة والمدينة", "Country & City"],
  ["بوابة التحديثات", "Updates Portal"],
  ["الطلبات المرجعة", "Refunded Orders"],
  ["لا توجد تعليقات", "No comments"],
  ["أدخل نص التعليق", "Enter comment text"],
  ["البريد غير مسجل", "Email not registered"],
  ["الكمية المطلوبة", "Requested Quantity"],
  ["طلب واتساب معلق", "Pending WhatsApp Order"],
  ["للتواصل المباشر", "For Direct Contact"],
  ["تحميل للكمبيوتر", "Download for PC"],
  ["إضافة عميل جديد", "Add New Customer"],
  ["طلب اشتراك جديد", "New Subscription Request"],
  ["العمر (اختياري)", "Age (Optional)"],
  ["إضافة قياس ولون", "Add Size & Color"],
  ["إجمالي المبيعات", "Total Sales"],
  ["الوحدات المباعة", "Units Sold"],
  ["تحميل للأندرويد", "Download for Android"],
  ["تفاصيل المنتجات", "Product Details"],
  ["مقارنة المنتجات", "Compare Products"],
  ["اسم المتجر عربي", "Store Name (Arabic)"],
  ["البحث حسب السعر", "Filter by Price"],
  ["إرسال التقييمين", "Submit Both Ratings"],
  ["الاسم (اختياري)", "Name (Optional)"],
  ["رفع صورة شخصية", "Upload Profile Photo"],
  ["تأكيد الاستلام", "Confirm Delivery"],
  ["طباعة الباركود", "Print Barcode"],
  ["تاريخ التسجيل:", "Registration Date:"],
  ["طلب متجر معلق:", "Pending Store Order:"],
  ["تفاصيل المنتج:", "Product Details:"],
  ["معلومات المتجر", "Store Info"],
  ["التوصيل والمدن", "Delivery & Cities"],
  ["طلبات الموظفين", "Staff Requests"],
  ["الملف التعريفي", "My Profile"],
  ["المجموع الكلي:", "Grand Total:"],
  ["الاسم الكامل *", "Full Name *"],
  ["رقم الموبايل *", "Mobile Number *"],
  ["طباعة الفاتورة", "Print Invoice"],
  ["تجديد الاشتراك", "Renew Subscription"],
  ["المجموع الفرعي", "Subtotal"],
  ["قيمة المشتريات", "Purchases Value"],
  ["تتبع/مشكلة طلب", "Order Tracking / Issue"],
  ["مرحباً بعودتك!", "Welcome Back!"],
  ["خطأ في التصدير", "Export Error"],
  ["قائمة المنتجات", "Product List"],
  ["النسخة الذهبية", "Gold Edition"],
  ["استفسارات عامة", "General Inquiries"],
  ["التقرير السنوي", "Annual Report"],
  ["مستخدم بالفعل!", "Already in use!"],
  ["اختر سبب الرفض", "Select Rejection Reason"],
  ["إجمالي الطلبات", "Total Orders"],
  ["الخطة المختارة", "Selected Plan"],
  ["التقرير الشهري", "Monthly Report"],
  ["قاعدة البيانات", "Database"],
  ["الإجمالي الكلي", "Grand Total"],
  ["معاينة التقرير", "Preview Report"],
  ["التاريخ والوقت", "Date & Time"],
  ["النص (إنجليزي)", "Text (English)"],
  ["الفترة المحددة", "Selected Period"],
  ["بانتظار القرار", "Awaiting Decision"],
  ["لا توجد فواتير", "No invoices"],
  ["بوابة التراخيص", "Licensing Portal"],
  ["كافة الصلاحيات", "All Permissions"],
  ["متعدد الخيارات", "Multiple Options"],
  ["بداية المحادثة", "Chat Start"],
  ["بانتظار المدير", "Awaiting Manager"],
  ["معاينة التقييم", "Preview Rating"],
  ["مفتاح غير صالح", "Invalid Key"],
  ["الاسم بالعربي", "Arabic Name"],
  ["حالة الفاتورة", "Invoice Status"],
  ["سلة المشتريات", "Shopping Cart"],
  ["متابعة التسوق", "Continue Shopping"],
  ["المساعد الذكي", "AI Assistant"],
  ["قيمة التوصيل:", "Delivery Fee:"],
  ["إعلان برعاية:", "Sponsored Ad:"],
  ["كلمة المرور *", "Password *"],
  ["أنثى / Female", "Female"],
  ["لا توجد طلبات", "No orders found"],
  ["تصدير التقرير", "Export Report"],
  ["تحميل للآيفون", "Download for iPhone"],
  ["الموقع المحدد", "Selected Location"],
  ["إدارة الإرجاع", "Refunds Management"],
  ["تفاصيل المنتج", "Product Details"],
  ["إدارة التوصيل", "Delivery Management"],
  ["حفظ المشتريات", "Save Purchases"],
  ["تأكيد الإلغاء", "Confirm Cancellation"],
  ["حفظ التعديلات", "Save Changes"],
  ["طلب رفض الطلب", "Order Rejection Request"],
  ["التوصيل (د.أ)", "Delivery (JOD)"],
  ["لا يوجد تعليق", "No comment"],
  ["المجموع الكلي", "Grand Total"],
  ["تعديل التقييم", "Edit Review"],
  ["طلب متجر معلق", "Pending Store Order"],
  ["العنوان النصي", "Text Address"],
  ["تحديث الطلبات", "Refresh Orders"],
  ["تم تحميل الخط", "Font Loaded"],
  ["النسخة الفضية", "Silver Edition"],
  ["عنوان الإعلان", "Ad Title"],
  ["الثيم الأساسي", "Base Theme"],
  ["تعديل التصنيف", "Edit Category"],
  ["تاريخ التسجيل", "Registration Date"],
  ["تحميل التطبيق", "Download App"],
  ["جاهز للتوصيل", "Ready for Delivery"],
  ["وقت الإلغاء:", "Cancel Time:"],
  ["سبب الإلغاء:", "Cancel Reason:"],
  ["الاسم الكامل", "Full Name"],
  ["اسم المستخدم", "Username"],
  ["تأكيد وإرسال", "Confirm & Submit"],
  ["قيد الانتظار", "Pending"],
  ["واجهة المتجر", "Storefront"],
  ["قيمة التوصيل", "Delivery Fee"],
  ["صورة الإعلان", "Ad Image"],
  ["رفض طلب زبون", "Reject Customer Order"],
  ["رقم الواتساب", "WhatsApp Number"],
  ["قيد المتابعة", "In Progress"],
  ["إنشاء باركود", "Generate Barcode"],
  ["رابط التوجيه", "Redirect Link"],
  ["عند الاستلام", "On Delivery"],
  ["فاتورة إعلان", "Ad Invoice"],
  ["تحديث النظام", "System Update"],
  ["إنهاء وتقييم", "End & Rate"],
  ["موظف / إداري", "Staff / Admin"],
  ["معاينة/طباعة", "Preview / Print"],
  ["كل التصنيفات", "All Categories"],
  ["تحديد تلقائي", "Auto Detect"],
  ["طلب سريع عبر", "Quick Order via"],
  ["المدير العام", "General Manager"],
  ["بطاقة العميل", "Customer Card"],
  ["مقدم التقييم", "Reviewer"],
  ["جاري التوصيل", "Out for Delivery"],
  ["تقرير المتجر", "Store Report"],
  ["مناسبة الخصم", "Discount Occasion"],
  ["فجوات مكتشفة", "Detected Gaps"],
  ["تويتر سابقاً", "Formerly Twitter"],
  ["موقعك المحدد", "Your Selected Location"],
  ["إضافة مستخدم", "Add User"],
  ["إجراء المدير", "Manager Action"],
  ["رقم الموبايل", "Mobile Number"],
  ["بيانات ناقصة", "Missing Data"],
  ["النسخة البرو", "Pro Edition"],
  ["رقم الفاتورة", "Invoice Number"],
  ["رجوع / إغلاق", "Back / Close"],
  ["تقرير أسبوعي", "Weekly Report"],
  ["ابحث عن منتج", "Search for a product"],
  ["السعر للوحدة", "Unit Price"],
  ["المتجر الذكي", "SmartStore"],
  ["ملف غير صالح", "Invalid File"],
  ["تقرير تفصيلي", "Detailed Report"],
  ["تأكيد الدفع", "Confirm Payment"],
  ["كان مدفوعاً", "Was Paid"],
  ["إتمام الطلب", "Complete Order"],
  ["كلمة المرور", "Password"],
  ["كليك | Cliq", "CliQ Instant Transfer"],
  ["قيد التجهيز", "Processing"],
  ["نفدت الكمية", "Out of Stock"],
  ["نشر الإعلان", "Publish Ad"],
  ["السعر/الخصم", "Price/Discount"],
  ["تمت الإضافة", "Added"],
  ["الصوت مفعّل", "Sound Enabled"],
  ["ساعات العمل", "Working Hours"],
  ["رقم المعرّف", "ID Number"],
  ["استفسار عام", "General Inquiry"],
  ["تأكيد الرفض", "Confirm Rejection"],
  ["فشل التحميل", "Download Failed"],
  ["طباعة / حفظ", "Print / Save"],
  ["تعديل الفئة", "Edit Category"],
  ["الصوت مكتوم", "Sound Muted"],
  ["صيغة مرفوضة", "Unsupported Format"],
  ["طلب عن طريق", "Order via"],
  ["سبب الإلغاء", "Cancellation Reason"],
  ["طريقة الدفع", "Payment Method"],
  ["مدخل بيانات", "Data Entry"],
  ["رقم الإعلان", "Ad ID"],
  ["حالة الشريط", "Ticker Status"],
  ["أسفل المتجر", "Store Bottom"],
  ["انتهى العرض", "Offer Ended"],
  ["السلة فارغة", "Cart is Empty"],
  ["تم التفعيل!", "Activated!"],
  ["كامل الفترة", "Full Period"],
  ["وقت الإلغاء", "Cancellation Time"],
  ["محادثة ذكية", "Smart Chat"],
  ["لا يوجد وصف", "No description"],
  ["سبب الإرجاع", "Refund Reason"],
  ["إضافة تصنيف", "Add Category"],
  ["إشعار إداري", "Admin Alert"],
  ["اسم المدينة", "City Name"],
  ["تم الإرسال!", "Sent!"],
  ["اسمك الكامل", "Your Full Name"],
  ["مشرف / موظف", "Supervisor / Staff"],
  ["إلغاء إداري", "Admin Cancellation"],
  ["حفظ التعديل", "Save Edit"],
  ["نفذت الكمية", "Out of Stock"],
  ["النص (عربي)", "Text (Arabic)"],
  ["تأكيد الحذف", "Confirm Delete"],
  ["اختر القياس", "Select Size"],
  ["أعلى المتجر", "Store Top"],
  ["لوحة التحكم", "Dashboard"],
  ["عميل واتساب", "WhatsApp Customer"],
  ["تنبيه الصوت", "Sound Alert"],
  ["إرجاع إداري", "Admin Refund"],
  ["نوع التقرير", "Report Type"],
  ["وقت الطلب:", "Order Time:"],
  ["تحديد الكل", "Select All"],
  ["إلغاء الكل", "Deselect All"],
  ["إخفاء الكل", "Clear All"],
  ["رقم الهاتف", "Phone Number"],
  ["كل الطلبات", "All Orders"],
  ["ذكر / Male", "Male"],
  ["بطاقة Visa", "Visa Card"],
  ["رقم التتبع", "Tracking No."],
  ["تم التوصيل", "Delivered"],
  ["حجب الزبون", "Block Customer"],
  ["حل المشكلة", "Resolve Issue"],
  ["إيقاف الكل", "Disable All"],
  ["إضافة كمية", "Add Quantity"],
  ["رضا العميل", "Customer Satisfaction"],
  ["تقرير سنوي", "Annual Report"],
  ["فشل الدخول", "Login Failed"],
  ["تم التنفيذ", "Completed"],
  ["طلب اشتراك", "Subscription Request"],
  ["تم الإلغاء", "Cancelled"],
  ["إضافة منتج", "Add Product"],
  ["حفظ المنتج", "Save Product"],
  ["تم التطبيق", "Applied"],
  ["عرض وطباعة", "View & Print"],
  ["سعر الوحدة", "Unit Price"],
  ["تتبع الطلب", "Track Order"],
  ["تم التعديل", "Updated"],
  ["تم التأكيد", "Confirmed"],
  ["رجوع للسلة", "Back to Cart"],
  ["فاتورة رقم", "Invoice #"],
  ["تم الإرسال", "Sent"],
  ["تم التسليم", "Delivered"],
  ["نوع المنتج", "Product Type"],
  ["اضافة موظف", "Add Staff"],
  ["تفعيل الكل", "Enable All"],
  ["اسم الزبون", "Customer Name"],
  ["اسم العميل", "Customer Name"],
  ["تم التصدير", "Exported"],
  ["تم التحميل", "Loaded"],
  ["تم الإرجاع", "Refunded"],
  ["تقرير مخصص", "Custom Report"],
  ["اختر اللون", "Select Color"],
  ["تقرير شهري", "Monthly Report"],
  ["تسجيل جديد", "New Registration"],
  ["رقم واتساب", "WhatsApp Number"],
  ["هامش الربح", "Profit Margin"],
  ["تم التأمين", "Secured"],
  ["تم التحديث", "Updated"],
  ["تعديل منتج", "Edit Product"],
  ["حساب محظور", "Account Blocked"],
  ["ثيم المتجر", "Store Theme"],
  ["حالة النشر", "Publish Status"],
  ["تجاوز الحد", "Limit Exceeded"],
  ["تسجيل دخول", "Login"],
  ["تسجيل خروج", "Logout"],
  ["ربح الوحدة", "Unit Profit"],
  ["إضافة فئة", "Add Category"],
  ["اسم الفئة", "Category Name"],
  ["عرض الملف", "View Profile"],
  ["غير مدفوع", "Unpaid"],
  ["أضف للسلة", "Add to Cart"],
  ["طرق الدفع", "Payment Methods"],
  ["التقييمات", "Reviews"],
  ["الإجمالي:", "Total:"],
  ["غير متوفر", "Out of stock"],
  ["المدينة *", "City *"],
  ["رقم الطلب", "Order ID"],
  ["رفض الطلب", "Reject Order"],
  ["إلى تاريخ", "To Date"],
  ["موظف عادي", "Order Taker"],
  ["حفظ الرقم", "Save Number"],
  ["إثبات دفع", "Payment Proof"],
  ["غير مسموح", "Not Allowed"],
  ["غير مدعوم", "Not Supported"],
  ["تفاعل عام", "General Interaction"],
  ["الإيرادات", "Revenue"],
  ["طلب إرجاع", "Refund Request"],
  ["سبب الرفض", "Rejection Reason"],
  ["شكراً لك!", "Thank you!"],
  ["وقت الطلب", "Order Time"],
  ["التصنيفات", "Categories"],
  ["المشتريات", "Purchases"],
  ["إضافة رقم", "Add Number"],
  ["غير موجود", "Not Found"],
  ["الصلاحيات", "Permissions"],
  ["سعر البيع", "Selling Price"],
  ["المستوى:", "Level:"],
  ["غير محدد", "Not specified"],
  ["المخزون:", "Stock:"],
  ["التصنيف:", "Category:"],
  ["الدولة *", "Country *"],
  ["التعليق:", "Comment:"],
  ["تم الشحن", "Shipped"],
  ["الإجمالي", "Total"],
  ["تم الحفظ", "Saved"],
  ["لينكد إن", "LinkedIn"],
  ["تم الحظر", "Blocked"],
  ["التفاصيل", "Details"],
  ["المنتجات", "Products"],
  ["طلب مكرر", "Duplicate Order"],
  ["نشر منتج", "Publish Product"],
  ["مدير عام", "General Manager"],
  ["غير مقيد", "Unlimited"],
  ["حجم الخط", "Font Size"],
  ["الاشتراك", "Subscription"],
  ["إنستقرام", "Instagram"],
  ["المستلمة", "Delivered"],
  ["لون الخط", "Font Color"],
  ["طلب ملغي", "Cancelled Order"],
  ["خصم حصري", "Exclusive Discount"],
  ["غير مصرح", "Unauthorized"],
  ["المستخدم", "User"],
  ["منتج فقط", "products only"],
  ["تم الدفع", "Paid"],
  ["ينتهي في", "Expires on"],
  ["اختر ملف", "Choose File"],
  ["طلب سريع", "Quick Order"],
  ["تم الحذف", "Deleted"],
  ["الارتفاع", "Height"],
  ["إضافة خط", "Add Font"],
  ["الفاتورة", "Invoice"],
  ["سناب شات", "Snapchat"],
  ["المبيعات", "Sales"],
  ["طلب مرجع", "Reference Order"],
  ["من تاريخ", "From Date"],
  ["غير مؤكد", "Unconfirmed"],
  ["تم الرفع", "Uploaded"],
  ["طلب جديد", "New Order"],
  ["تهانينا!", "Congratulations!"],
  ["رقم ID:", "ID:"],
  ["حفظ PDF", "Save PDF"],
  ["الأعضاء", "Members"],
  ["المدينة", "City"],
  ["العميل:", "Customer:"],
  ["الجنس *", "Gender *"],
  ["الإيميل", "Email"],
  ["المتوفر", "In Stock"],
  ["التوصيل", "Delivery"],
  ["الإرجاع", "Refunds"],
  ["صلاحيات", "Permissions"],
  ["التقييم", "Rating"],
  ["استرجاع", "Restore"],
  ["الطلبات", "Orders"],
  ["استرداد", "Refund"],
  ["الأرباح", "Profits"],
  ["المستوى", "Level"],
  ["سبب آخر", "Other Reason"],
  ["الإعلان", "Ad"],
  ["طلب نشر", "Publish Request"],
  ["التعليق", "Comment"],
  ["العنوان", "Address"],
  ["الطريقة", "Method"],
  ["إجراءات", "Actions"],
  ["المخزون", "Stock"],
  ["فيس بوك", "Facebook"],
  ["الملغية", "Cancelled"],
  ["الأقسام", "Categories"],
  ["التصنيف", "Category"],
  ["ملاحظات", "Notes"],
  ["تصنيفات", "Categories"],
  ["تيك توك", "TikTok"],
  ["استيراد", "Import"],
  ["البداية", "Start"],
  ["التاريخ", "Date"],
  ["لا يوجد", "None"],
  ["التكلفة", "Product Costs"],
  ["العمر:", "Age:"],
  ["الجنس:", "Gender:"],
  ["تفاصيل", "Details"],
  ["السعر:", "Price:"],
  ["الدولة", "Country"],
  ["معاينة", "Preview"],
  ["متبقي:", "Left:"],
  ["المنتج", "Product"],
  ["الكمية", "Qty"],
  ["الحالة", "Status"],
  ["الهاتف", "Phone"],
  ["واتساب", "WhatsApp"],
  ["اشتراك", "Subscription"],
  ["باركود", "Barcode"],
  ["يوتيوب", "YouTube"],
  ["فاتورة", "Invoice"],
  ["التتبع", "Tracking"],
  ["مقارنة", "Compare"],
  ["استلام", "Delivery"],
  ["إيجابي", "Positive"],
  ["تذكرني", "Remember me"],
  ["العميل", "Customer"],
  ["الفترة", "Period"],
  ["تقارير", "Reports"],
  ["القيمة", "Value"],
  ["أسبوعي", "Weekly"],
  ["مستخدم", "User"],
  ["تلجرام", "Telegram"],
  ["منتجات", "Products"],
  ["متنوعة", "Various"],
  ["المورد", "Supplier"],
  ["المبلغ", "Amount"],
  ["بنجاح!", "Successfully!"],
  ["إجمالي", "Total"],
  ["مرحباً", "Welcome"],
  ["الموقع", "Location"],
  ["يومياً", "Daily"],
  ["المتجر", "Store"],
  ["تلقائي", "Auto"],
  ["الموظف", "Staff"],
  ["طلباتي", "My Orders"],
  ["مدفوع", "Paid"],
  ["إغلاق", "Close"],
  ["إلغاء", "Cancel"],
  ["تعديل", "Edit"],
  ["طباعة", "Print"],
  ["تأكيد", "Confirm"],
  ["مقبول", "Approved"],
  ["مرفوض", "Rejected"],
  ["تحديد", "Select"],
  ["السعر", "Price"],
  ["الاسم", "Name"],
  ["تفعيل", "Activate"],
  ["إعلان", "Ad"],
  ["أرشيف", "Archive"],
  ["تصدير", "Export"],
  ["باقات", "Plans"],
  ["مبرمج", "Vibe Coder"],
  ["موجود", "Found"],
  ["العمر", "Age"],
  ["تقرير", "Report"],
  ["متبقي", "Remaining"],
  ["بنجاح", "Successfully"],
  ["تعليق", "Comment"],
  ["متوقف", "Stopped"],
  ["مستاء", "Dissatisfied"],
  ["محايد", "Neutral"],
  ["تخفيض", "Discount"],
  ["عنوان", "Title"],
  ["تحديث", "Update"],
  ["ممتاز", "Excellent"],
  ["العرض", "Offer"],
  ["اليوم", "Today"],
  ["تعويض", "Compensation"],
  ["حراري", "Thermal"],
  ["بطاقة", "Card"],
  ["معتمد", "Approved"],
  ["متوفر", "Available"],
  ["مفعّل", "Enabled"],
  ["السلة", "Cart"],
  ["حسناً", "OK"],
  ["الخطة", "Plan"],
  ["تنبيه", "Alert"],
  ["تجديد", "Renewal"],
  ["الدفع", "Payment"],
  ["تقييم", "Rating"],
  ["النوع", "Type"],
  ["دينار", "JOD"],
  ["إرجاع", "Refund"],
  ["الصنف", "Item"],
  ["أخبار", "News"],
  ["منشور", "Published"],
  ["قاعدة", "Database"],
  ["ترقية", "Upgrade"],
  ["إجراء", "Action"],
  ["السبب", "Reason"],
  ["تراجع", "Undo"],
  ["مشكلة", "Issue"],
  ["الجنس", "Gender"],
  ["أهمية", "Priority"],
  ["توصيل", "Delivery"],
  ["مدينة", "City"],
  ["تواصل", "Contact"],
  ["ملفي", "My Profile"],
  ["قطعة", "pcs"],
  ["قبول", "Approve"],
  ["ملغي", "Cancelled"],
  ["الآن", "Now"],
  ["فقط!", "Only!"],
  ["تتبع", "Track"],
  ["أفضل", "Best"],
  ["صورة", "Image"],
  ["مرجع", "Reference"],
  ["يومي", "Daily"],
  ["نجوم", "Stars"],
  ["شريط", "Ticker"],
  ["عروض", "Offers"],
  ["شهري", "Monthly"],
  ["تمام", "OK"],
  ["سنوي", "Annual"],
  ["باقة", "Plan"],
  ["مميز", "Featured"],
  ["رائع", "Great"],
  ["موظف", "Staff"],
  ["رجوع", "Back"],
  ["مصمم", "Designer"],
  ["ملخص", "Summary"],
  ["مؤكد", "Confirmed"],
  ["شعار", "Logo"],
  ["منتج", "Product"],
  ["عميل", "Customer"],
  ["موقع", "Location"],
  ["نسخة", "Edition"],
  ["دخول", "Login"],
  ["أنثى", "Female"],
  ["معلق", "Pending"],
  ["قارن", "Compare"],
  ["مشرف", "Supervisor"],
  ["مثال", "e.g."],
  ["أخرى", "Other"],
  ["هاتف", "Phone"],
  ["عرض", "View"],
  ["حفظ", "Save"],
  ["رفض", "Reject"],
  ["حذف", "Delete"],
  ["بحث", "Search"],
  ["خطة", "Plan"],
  ["شحن", "Shipping"],
  ["ذكر", "Male"],
  ["رقم", "Number"],
  ["كاش", "Cash"],
  ["سعر", "Price"],
  ["خصم", "Discount"],
  ["نعم", "Yes"],
  ["مدن", "Cities"],
  ["خطأ", "Error"],
  ["دفع", "Pay"],
  ["حجب", "Block"],
  ["طلب", "Order"],
  ["نشر", "Publish"],
  ["د.أ", "JOD"],
  ["فقط", "Only"],
  ["لا", "No"]
];

const ORIG_TEXT_MAP = new WeakMap();
const ORIG_PLACEHOLDER_MAP = new WeakMap();
const ORIG_TITLE_MAP = new WeakMap();
const ORIG_ARIA_MAP = new WeakMap();

const EN_STANDALONE_WORDS = [
  ["من", "From"], ["إلى", "To"], ["في", "In"], ["على", "On"],
  ["عن", "About"], ["مع", "With"], ["أو", "or"], ["و", "&"],
  ["كل", "All"], ["بين", "Between"], ["حسب", "By"], ["قبل", "Before"],
  ["بعد", "After"], ["خلال", "During"], ["بدون", "Without"], ["حول", "Around"],
  ["عند", "At"], ["حتّى", "Until"], ["حتى", "Until"], ["غير", "Not"]
];

function translateArTextToEn(orig) {
  if (!orig || !/[\u0600-\u06FF]/.test(orig)) return orig;
  let txt = orig;
  for (const [ar, en] of EN_PHRASE_MAP) {
    if (txt.includes(ar)) txt = txt.split(ar).join(en);
  }
  if (/[\u0600-\u06FF]/.test(txt)) {
    for (const [ar, en] of EN_STANDALONE_WORDS) {
      const re = new RegExp(`(?<![\\u0600-\\u06FF])${ar}(?![\\u0600-\\u06FF])`, "g");
      txt = txt.replace(re, en);
    }
  }
  if (txt !== orig) {
    txt = txt.replace(/،/g, ", ").replace(/؛/g, "; ").replace(/؟/g, "?").replace(/\s{2,}/g, " ");
  }
  return txt;
}

function translateDomForLang(rootEl, lang) {
  if (!rootEl || window.__IS_TRANSLATING_DOM) return;
  window.__IS_TRANSLATING_DOM = true;
  try {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && ["SCRIPT", "STYLE", "CODE", "TEXTAREA"].includes(n.parentElement.tagName)) continue;
      nodes.push(n);
    }
    nodes.forEach(node => {
      if (!ORIG_TEXT_MAP.has(node)) ORIG_TEXT_MAP.set(node, node.nodeValue);
      const orig = ORIG_TEXT_MAP.get(node);
      if (lang === "ar") {
        if (node.nodeValue !== orig) node.nodeValue = orig;
        return;
      }
      const txt = translateArTextToEn(orig);
      if (txt !== node.nodeValue) node.nodeValue = txt;
    });
    rootEl.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(el => {
      if (el.hasAttribute("data-i18n-placeholder")) return;
      if (!ORIG_PLACEHOLDER_MAP.has(el)) ORIG_PLACEHOLDER_MAP.set(el, el.getAttribute("placeholder") || "");
      const orig = ORIG_PLACEHOLDER_MAP.get(el);
      if (lang === "ar") {
        if (el.getAttribute("placeholder") !== orig) el.setAttribute("placeholder", orig);
        return;
      }
      const txt = translateArTextToEn(orig);
      if (txt !== el.getAttribute("placeholder")) el.setAttribute("placeholder", txt);
    });
    rootEl.querySelectorAll("[title]").forEach(el => {
      if (!ORIG_TITLE_MAP.has(el)) ORIG_TITLE_MAP.set(el, el.getAttribute("title") || "");
      const orig = ORIG_TITLE_MAP.get(el);
      if (lang === "ar") {
        if (el.getAttribute("title") !== orig) el.setAttribute("title", orig);
        return;
      }
      const txt = translateArTextToEn(orig);
      if (txt !== el.getAttribute("title")) el.setAttribute("title", txt);
    });
    rootEl.querySelectorAll("[aria-label]").forEach(el => {
      if (!ORIG_ARIA_MAP.has(el)) ORIG_ARIA_MAP.set(el, el.getAttribute("aria-label") || "");
      const orig = ORIG_ARIA_MAP.get(el);
      if (lang === "ar") {
        if (el.getAttribute("aria-label") !== orig) el.setAttribute("aria-label", orig);
        return;
      }
      const txt = translateArTextToEn(orig);
      if (txt !== el.getAttribute("aria-label")) el.setAttribute("aria-label", txt);
    });
  } finally {
    window.__IS_TRANSLATING_DOM = false;
  }
}

function applyLanguage(lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  const selLang = document.getElementById("sel-lang");
  if (selLang) selLang.value = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang] && I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const k = el.getAttribute("data-i18n-placeholder");
    if (I18N[lang] && I18N[lang][k]) el.placeholder = I18N[lang][k];
  });
  const searchEl = document.getElementById("store-search");
  if (searchEl) searchEl.placeholder = I18N[lang].searchPlaceholder;
  if (typeof translateSelectOptionsForLang === "function") translateSelectOptionsForLang(lang);
  translateDomForLang(document.body, lang);
}

// Global auto-translate observer so ANY dynamically rendered UI (modals, dashboard, storefront, future elements) translates automatically
setTimeout(() => {
  if (typeof MutationObserver !== "undefined" && document.body) {
    let timer = null;
    new MutationObserver(() => {
      if (CURRENT_LANG !== "en" || window.__IS_TRANSLATING_DOM) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (CURRENT_LANG === "en") translateDomForLang(document.body, "en");
      }, 25);
    }).observe(document.body, { childList: true, subtree: true });
  }
}, 150);

function changeCurrency(curr) {
  currentCurrency = curr;
  localStorage.setItem(STORAGE_KEYS.CURRENCY, curr);
  renderStoreProducts();
}

function updateStorePageMeta() {
  if (!ACTIVE_STORE) return;
  const titleText = CURRENT_LANG === "ar"
    ? (ACTIVE_STORE.nameAr || ACTIVE_STORE.nameEn || "المتجر الذكي")
    : (ACTIVE_STORE.nameEn || ACTIVE_STORE.nameAr || "Smart Store");
  document.title = titleText;
  const ogTitle = document.getElementById("og-title");
  if (ogTitle) ogTitle.setAttribute("content", titleText);
  const fallbackSvg = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0f172a"/><text x="32" y="42" font-size="34" text-anchor="middle">🛍️</text></svg>`);
  const iconHref = ACTIVE_STORE.logo || fallbackSvg;
  const fav = document.getElementById("dyn-favicon");
  if (fav) fav.setAttribute("href", iconHref);
  const appIcon = document.getElementById("dyn-apple-icon");
  if (appIcon) appIcon.setAttribute("href", iconHref);
  const ogImg = document.getElementById("og-image");
  if (ogImg && ACTIVE_STORE.logo) ogImg.setAttribute("content", ACTIVE_STORE.logo);
}

function renderHeader() {
  updateStorePageMeta();
  document.getElementById("hdr-store-name").textContent = CURRENT_LANG === "ar" ? ACTIVE_STORE.nameAr : ACTIVE_STORE.nameEn;
  document.getElementById("hdr-store-id").textContent = `Store ID: ${ACTIVE_STORE.storeId}`;
  const logoEl = document.getElementById("hdr-logo");
  if (ACTIVE_STORE.logo) { logoEl.src = ACTIVE_STORE.logo; logoEl.classList.remove("hidden"); }
  else logoEl.classList.add("hidden");

  const guestBar = document.getElementById("auth-guest-bar");
  const userBar = document.getElementById("auth-user-bar");
  if (CURRENT_USER) {
    guestBar.classList.add("hidden");
    userBar.classList.remove("hidden");
    document.getElementById("user-hdr-avatar").src = getUserAvatarUrl(CURRENT_USER, ACTIVE_STORE);
    const roleLbl = CURRENT_LANG === "en" ? (CURRENT_USER.role === "gm" ? "General Manager" : CURRENT_USER.role === "employee" ? "Supervisor" : (isUserVip(CURRENT_USER, ACTIVE_STORE) ? "VIP Customer" : "Customer")) : (CURRENT_USER.role === "gm" ? "المدير العام" : CURRENT_USER.role === "employee" ? "مشرف / موظف" : (isUserVip(CURRENT_USER, ACTIVE_STORE) ? "عميل VIP" : "عميل"));
    document.getElementById("user-hdr-name").innerHTML = `${renderStyledUserName(CURRENT_USER, ACTIVE_STORE)} <small style="color:var(--muted);font-size:11px;">(${roleLbl})</small>`;
    document.getElementById("btn-open-dashboard").classList.toggle("hidden", CURRENT_USER.role === "customer");
    document.getElementById("btn-open-profile").classList.toggle("hidden", CURRENT_USER.role !== "customer");
    const myOrdBtn = document.getElementById("btn-my-orders");
    if (myOrdBtn) myOrdBtn.classList.remove("hidden");
    const rb = document.getElementById("gm-robot-bubble");
    if (rb) rb.classList.toggle("hidden", CURRENT_USER.role === "customer");
    const nb = document.getElementById("btn-store-notifications");
    if (nb) nb.classList.toggle("hidden", CURRENT_USER.role === "customer");
    updateNotificationBellUI();
  } else {
    guestBar.classList.remove("hidden");
    userBar.classList.add("hidden");
    const rb = document.getElementById("gm-robot-bubble");
    if (rb) rb.classList.add("hidden");
    const rw = document.getElementById("gm-robot-win");
    if (rw) rw.classList.add("hidden");
    const nb = document.getElementById("btn-store-notifications");
    if (nb) nb.classList.add("hidden");
  }
  if (typeof applyAiAssistantVisibility === "function") applyAiAssistantVisibility();
}

function renderTicker() {
  const tk = ACTIVE_STORE.ticker;
  const bar = document.getElementById("news-ticker-bar");
  if (!tk || !tk.enabled) { bar.classList.add("hidden"); return; }
  bar.classList.remove("hidden");
  const d = TICKER_DESIGNS.find(x => x.id === Number(tk.designId)) || TICKER_DESIGNS[0];
  bar.style.background = d.bg;
  bar.style.border = d.border;
  bar.style.boxShadow = d.shadow;
  const txt = document.getElementById("news-ticker-text");
  txt.textContent = CURRENT_LANG === "ar" ? tk.textAr : tk.textEn;
  txt.style.color = tk.color || "#ffffff";
  txt.style.fontSize = (tk.fontSize || 15) + "px";
  txt.style.fontFamily = `'${tk.font || "Cairo"}', sans-serif`;
}

function getDefaultPromoAdConfig() {
  const saved = (ACTIVE_STORE && ACTIVE_STORE.defaultPromoAd) || {};
  return {
    enabled: saved.enabled !== false,
    showTop: saved.showTop !== false,
    showBottom: saved.showBottom !== false,
    whatsapp: saved.whatsapp || "962787774183",
    email: saved.email || "moshaxana@gmail.com",
    slide1Title: saved.slide1Title || "تعبت من مشاكل الاوردرات!!",
    slide1Sub: saved.slide1Sub || "فوضى الطلبات والتأخير بتضيع عليك زباينك؟",
    slide2Title: saved.slide2Title || "كيف توصل لزباينك؟؟ شغلك كله مخربط؟!!",
    slide2Sub: saved.slide2Sub || "كل طلب بمكان وما عندك نظام واضح يجمع شغلك؟",
    slide3Title: saved.slide3Title || "بدك فريق مبيعات ومحاسبين ومنسقيين عشان يساعدك؟",
    slide3Sub: saved.slide3Sub || "كل هاد موجود بالمتجر الذكي (SmartStore 3D)!",
    slide4Title: saved.slide4Title || "بتقدر تتواصل معنا لمزيد من التفاصيل",
    slide4Sub: saved.slide4Sub || "ابدأ متجرك الاحترافي الآن — إدارة شاملة وذكية 24/7"
  };
}

function buildDefaultPromoAdHTML(slotKey) {
  const cfg = getDefaultPromoAdConfig();
  const isEn = CURRENT_LANG === "en";
  const slides = isEn ? [
    { icon: "😫", title: "Tired of order problems?!", sub: "Order chaos and delays costing you customers?" },
    { icon: "🎯", title: "How to reach your customers?! Everything disorganized?!", sub: "Need a clear system to organize every step from order to delivery?" },
    { icon: "🚀", title: "Want a sales, accounting & coordination team to help you?", sub: "All of this is built into SmartStore 3D!" },
    { icon: "✨", title: "Contact us now for more details", sub: `WhatsApp: ${cfg.whatsapp} • Email: ${cfg.email}` }
  ] : [
    { icon: "😫", title: cfg.slide1Title, sub: cfg.slide1Sub },
    { icon: "🎯", title: cfg.slide2Title, sub: cfg.slide2Sub },
    { icon: "🚀", title: cfg.slide3Title, sub: cfg.slide3Sub },
    { icon: "✨", title: cfg.slide4Title, sub: cfg.slide4Sub }
  ];
  const waNum = String(cfg.whatsapp || "962787774183").replace(/[^0-9]/g, "");
  return `
    <div class="promo-ad-shell" data-promo-slot="${slotKey}">
      <div class="promo-ad-glow"></div>
      <div class="promo-slides-stage">
        ${slides.map((s, idx) => `
          <div class="promo-slide-item ${idx === 0 ? "active" : ""}" data-slide-idx="${idx}">
            <div class="promo-slide-icon">${s.icon}</div>
            <div style="flex:1;min-width:0;">
              <div class="promo-slide-title">${s.title}</div>
              <div class="promo-slide-sub">${s.sub}</div>
              <div class="promo-dots-row">
                ${slides.map((_, d) => `<button type="button" class="promo-dot ${d === idx ? "active" : ""}" onclick="event.stopPropagation();setPromoAdSlide(${d})"></button>`).join("")}
              </div>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="promo-cta-bar">
        <a href="https://wa.me/${waNum}" target="_blank" rel="noopener" class="promo-cta-pill promo-cta-wa">💬 <span>${isEn ? "WhatsApp" : "واتس اب"}: ${cfg.whatsapp}</span></a>
        <a href="mailto:${cfg.email}" class="promo-cta-pill promo-cta-mail">✉️ <span>${cfg.email}</span></a>
      </div>
      <div class="promo-progress-track"><div class="promo-progress-fill"></div></div>
    </div>`;
}

let __PROMO_AD_IDX = 0;
function setPromoAdSlide(idx) {
  __PROMO_AD_IDX = idx % 4;
  document.querySelectorAll(".promo-ad-shell").forEach(shell => {
    shell.querySelectorAll(".promo-slide-item").forEach((el, i) => el.classList.toggle("active", i === __PROMO_AD_IDX));
    const fill = shell.querySelector(".promo-progress-fill");
    if (fill) {
      fill.style.transition = "none";
      fill.style.width = "0%";
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fill.style.transition = "width 3.4s linear";
          fill.style.width = "100%";
        });
      });
    }
  });
}

function startPromoAdSlideshow() {
  if (window.__PROMO_AD_TIMER) clearInterval(window.__PROMO_AD_TIMER);
  setPromoAdSlide(0);
  window.__PROMO_AD_TIMER = setInterval(() => {
    setPromoAdSlide((__PROMO_AD_IDX + 1) % 4);
  }, 3500);
}

function renderAds() {
  const topSlot = document.getElementById("ads-top-slot");
  const botSlot = document.getElementById("ads-bottom-slot");
  if (!topSlot || !botSlot || !ACTIVE_STORE) return;
  const now = new Date();
  const activeAds = (ACTIVE_STORE.ads || []).filter(a => !a.endDate || new Date(a.endDate) >= now);
  const makeCard = (a) => `
    <div onclick="openAdRedirect('${a.id}')" style="flex:1;min-width:240px;cursor:pointer;border-radius:16px;overflow:hidden;border:2px solid var(--accent);background:#0f172a;box-shadow:0 10px 25px rgba(0,0,0,0.4);display:flex;align-items:center;gap:12px;padding:8px;">
      ${a.image ? `<img src="${a.image}" style="width:${a.width||120}px;height:${a.height||70}px;object-fit:cover;border-radius:10px;">` : ""}
      <div><strong style="color:var(--gold);">${a.title}</strong><br><small style="color:var(--muted);">إعلان برعاية: ${a.clientName}</small></div>
    </div>`;
  const topList = activeAds.filter(a => a.position === "top");
  const botList = activeAds.filter(a => a.position === "bottom");
  const promoCfg = getDefaultPromoAdConfig();

  const showTopPromo = promoCfg.enabled && promoCfg.showTop;
  const showBotPromo = promoCfg.enabled && promoCfg.showBottom;

  if (showTopPromo) topSlot.style.display = "";
  if (showBotPromo) botSlot.style.display = "";

  topSlot.innerHTML = (topList.length ? topList.map(makeCard).join("") : "") +
    (showTopPromo ? buildDefaultPromoAdHTML("top") : (!topList.length ? `<span style="color:var(--muted);font-size:13px;">📢 مساحة إعلانية متاحة (أعلى المتجر) — تواصل معنا لحجز إعلانك</span>` : ""));

  botSlot.innerHTML = (botList.length ? botList.map(makeCard).join("") : "") +
    (showBotPromo ? buildDefaultPromoAdHTML("bottom") : (!botList.length ? `<span style="color:var(--muted);font-size:13px;">📢 مساحة إعلانية متاحة (أسفل المتجر) — تواصل معنا لحجز إعلانك</span>` : ""));

  if (showTopPromo || showBotPromo) {
    startPromoAdSlideshow();
  }
}

function openAdRedirect(adId) {
  const ad = (ACTIVE_STORE.ads || []).find(a => a.id === adId);
  if (!ad || !ad.redirectUrl) return;
  let sec = 9;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box" style="max-width:420px;text-align:center;">
        <div style="font-size:48px;">⏳</div>
        <h3 style="color:var(--accent);">جاري توجيهك إلى الإعلان</h3>
        <p>${ad.title}</p>
        <div id="ad-cd-num" style="font-size:42px;font-weight:900;color:var(--gold);margin:14px 0;">9</div>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div>`;
  const iv = setInterval(() => {
    sec--;
    const el = document.getElementById("ad-cd-num");
    if (!el) { clearInterval(iv); return; }
    el.textContent = sec;
    if (sec <= 0) {
      clearInterval(iv);
      closeAppModal();
      let target = (ad.redirectUrl || "").trim();
      if (target && !/^https?:\/\//i.test(target)) target = "https://" + target;
      const w = window.open(target, "_blank");
      if (!w) window.location.href = target;
    }
  }, 1000);
}

// ============================================================================
// AUTHENTICATION & REGISTRATION WITH MAP PICKER
// ============================================================================
async function handleLogin() {
  const u = document.getElementById("top-login-user").value.trim();
  const p = document.getElementById("top-login-pass").value;
  const remember = document.getElementById("top-remember-me")?.checked !== false;
  const candidate = ACTIVE_STORE.users.find(x => (x.username === u || (x.email && x.email.toLowerCase() === u.toLowerCase())));
  let passOk = false;
  if (candidate) {
    const storedSecret = candidate.passwordHash || candidate.password;
    passOk = typeof verifyPasswordHash === "function" ? await verifyPasswordHash(p, storedSecret) : (storedSecret === p);
    if (passOk && !candidate.passwordHash && typeof hashPasswordSHA256 === "function") {
      candidate.passwordHash = await hashPasswordSHA256(p);
      delete candidate.password;
      try { await saveState(ACTIVE_STORE); } catch (e) {}
    }
  }
  const user = passOk ? candidate : null;
  if (!user) return show3DAlert("فشل الدخول", "اسم المستخدم أو كلمة المرور غير صحيحة!", "error");
  if (user.blocked) return show3DAlert("حساب محظور", "تم حظر هذا الحساب من قبل إدارة المتجر.", "error");

  CURRENT_USER = user;
  const sessVal = JSON.stringify({ storeId: ACTIVE_STORE.storeId, userId: user.id });
  if (remember) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, sessVal);
    sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  } else {
    sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, sessVal);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
  renderHeader();

  // First-time GM database password prompt
  if (user.role === "gm" && !ACTIVE_STORE.dbPasswordSet) {
    promptInitialDbPassword();
  } else {
    show3DAlert("أهلاً بك", `مرحباً ${user.name}! تم تسجيل الدخول بنجاح.`, "success");
  }
}

function promptInitialDbPassword() {
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="color:var(--gold);margin-top:0;">🔐 إعداد كلمة مرور قاعدة البيانات الأساسية</h3>
      <p style="font-size:13px;color:var(--muted);">عند أول تسجيل دخول للمدير العام، يرجى تعيين كلمة مرور خاصة لتشفير قاعدة بيانات متجرك (<code>.ssdb</code>).</p>
      <label>كلمة مرور قاعدة البيانات</label>
      <input id="init-db-pass" type="password" value="${ACTIVE_STORE.dbPassword}" />
      <button class="btn3d btn-green" style="width:100%;justify-content:center;margin-top:16px;" onclick="saveInitialDbPass()">💾 حفظ وتأمين قاعدة البيانات</button>
    </div></div>`;
}

async function saveInitialDbPass() {
  const p = document.getElementById("init-db-pass").value;
  if (!p) return show3DAlert("تنبيه", "أدخل كلمة مرور صالحة.", "warning");
  ACTIVE_STORE.dbPassword = p;
  ACTIVE_STORE.dbPasswordSet = true;
  await saveState(ACTIVE_STORE);
  closeAppModal();
  show3DAlert("تم التأمين", "تم إنشاء وتأمين قاعدة بيانات المتجر بنجاح!", "success");
}

function handleLogout() {
  CURRENT_USER = null;
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  toggleDashboardView(false);
  renderHeader();
}

let tempMapCoords = { lat: 31.9539, lng: 35.9106, label: "عمان" };

function openRegisterModal() {
  const enabledCountries = ACTIVE_STORE.countries.filter(c => c.enabled);
  const countryOpts = enabledCountries.map(c => `<option value="${c.code}">${CURRENT_LANG==="ar"?c.nameAr:c.nameEn}</option>`).join("");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--green);">📝 تسجيل عميل جديد</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <div style="margin:12px 0;padding:12px;background:#020617;border:1px solid var(--accent);border-radius:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
        <span style="font-size:13px;color:var(--accent);font-weight:700;">⚡ تسجيل سريع لاختصار الوقت:</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn3d btn-purple" style="padding:7px 14px;font-size:12px;" onclick="continueWithGoogleAuth()">🔵 المتابعة بحساب Google / Gmail</button>
          <button class="btn3d btn-blue" style="padding:7px 14px;font-size:12px;" onclick="openEmailSocialLoginModal()">📧 المتابعة بأي بريد إلكتروني</button>
        </div>
      </div>
      <div class="grid2">
        <div>
          <label>الصورة الشخصية (اختياري - يحددها النظام تلقائياً)</label>
          <input type="file" id="reg-avatar" accept="image/*" />
          <label>الاسم الكامل *</label><input id="reg-name" class="reg-req" />
          <label>اسم المستخدم للدخول *</label><input id="reg-user" class="reg-req" />
          <label>البريد الإلكتروني *</label><input id="reg-email" type="email" class="reg-req" />
          <label>كلمة المرور *</label><input id="reg-pass" type="password" class="reg-req" />
          <label>تأكيد كلمة المرور *</label><input id="reg-pass2" type="password" class="reg-req" />
        </div>
        <div>
          <label>الدولة *</label>
          <select id="reg-country" class="reg-req" onchange="updateRegCities()">${countryOpts}</select>
          <label>المدينة *</label>
          <select id="reg-city" class="reg-req"></select>
          <label>الجنس *</label>
          <select id="reg-gender" class="reg-req"><option value="ذكر">ذكر / Male</option><option value="أنثى">أنثى / Female</option></select>
          <label>العمر (اختياري)</label><input id="reg-age" type="number" min="10" max="120" placeholder="مثال: 25" />
          <label>رقم الموبايل *</label><input id="reg-phone" class="reg-req" placeholder="9627..." />
          <label>فيسبوك (اختياري)</label><input id="reg-fb" />
          <label>انستقرام (اختياري)</label><input id="reg-ig" />
          <label>تيك توك (اختياري)</label><input id="reg-tt" />
        </div>
      </div>
      <div style="margin-top:14px;padding:12px;background:#020617;border:1px solid #334155;border-radius:14px;">
        <strong>📍 تحديد الموقع على الخريطة:</strong>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <input id="map-search-q" placeholder="ابحث باسم المكان..." style="flex:1;margin:0;" />
          <button class="btn3d btn-blue" onclick="searchMapPlace()">🔍 بحث</button>
          <button class="btn3d btn-purple" onclick="detectGpsLocation()">📡 تحديد تلقائي (GPS)</button>
        </div>
        <canvas id="interactive-map-canvas" width="680" height="160" style="width:100%;height:160px;background:linear-gradient(135deg,#0f172a,#1e293b);border-radius:12px;margin-top:8px;cursor:crosshair;border:1px solid var(--accent);"></canvas>
        <small id="map-coords-label" style="color:var(--green);">الموقع المحدد: ${tempMapCoords.label} (${tempMapCoords.lat.toFixed(4)}, ${tempMapCoords.lng.toFixed(4)})</small>
      </div>
      <button class="btn3d btn-green" style="width:100%;justify-content:center;margin-top:16px;" onclick="submitRegistration()">✅ تقديم طلب التسجيل</button>
    </div></div>`;
  updateRegCities();
  initMapCanvas();
}

function updateRegCities() {
  const code = document.getElementById("reg-country").value;
  const c = ACTIVE_STORE.countries.find(x => x.code === code);
  document.getElementById("reg-city").innerHTML = (c ? c.cities : []).map(city => `<option value="${city}">${city}</option>`).join("");
}

function initMapCanvas() {
  const canvas = document.getElementById("interactive-map-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const draw = (px, py) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(56,189,248,0.18)";
    for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
    for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "12px Cairo";
    ctx.fillText("📍 موقعك المحدد", px + 12, py + 4);
  };
  draw(340, 80);
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    tempMapCoords = { lat: 31.5 + (y / canvas.height), lng: 35.5 + (x / canvas.width), label: "تحديد يدوي على الخريطة" };
    draw(x, y);
    document.getElementById("map-coords-label").textContent = `الموقع المحدد: ${tempMapCoords.label} (${tempMapCoords.lat.toFixed(4)}, ${tempMapCoords.lng.toFixed(4)})`;
  };
}

function searchMapPlace() {
  const q = document.getElementById("map-search-q").value.trim();
  if (!q) return;
  tempMapCoords = { lat: 32.0 + Math.random() * 0.5, lng: 35.8 + Math.random() * 0.5, label: q };
  document.getElementById("map-coords-label").textContent = `الموقع المحدد: ${q} (${tempMapCoords.lat.toFixed(4)}, ${tempMapCoords.lng.toFixed(4)})`;
}

function detectGpsLocation() {
  if (!navigator.geolocation) return show3DAlert("تنبيه", "المتصفح لا يدعم GPS، يمكنك التحديد يدوياً على الخريطة.", "warning");
  navigator.geolocation.getCurrentPosition(pos => {
    tempMapCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: "GPS تلقائي" };
    document.getElementById("map-coords-label").textContent = `الموقع المحدد: GPS (${tempMapCoords.lat.toFixed(4)}, ${tempMapCoords.lng.toFixed(4)})`;
  }, () => show3DAlert("تنبيه", "تعذر الوصول للـ GPS، يرجى النقر على الخريطة للتحديد يدوياً.", "warning"));
}

async function submitRegistration() {
  let missing = false;
  document.querySelectorAll(".reg-req").forEach(el => {
    el.classList.remove("input-error");
    if (!el.value.trim()) { el.classList.add("input-error"); missing = true; }
  });
  if (missing) return show3DAlert("حقول إلزامية ناقصة", "يجب ملء كل الحقول الإلزامية المحددة باللون الأحمر!", "error");

  const p1 = document.getElementById("reg-pass").value;
  const p2 = document.getElementById("reg-pass2").value;
  if (p1 !== p2) {
    document.getElementById("reg-pass2").classList.add("input-error");
    return show3DAlert("خطأ", "كلمة المرور وتأكيدها غير متطابقين!", "error");
  }
  const username = document.getElementById("reg-user").value.trim();
  if (ACTIVE_STORE.users.some(u => u.username === username)) {
    return show3DAlert("تنبيه", "اسم المستخدم مسجل مسبقاً، اختر اسماً آخر.", "warning");
  }

  const uid = "U-" + Date.now();
  let avatarData = "";
  const file = document.getElementById("reg-avatar").files[0];
  if (file) {
    avatarData = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(file, `stores/${ACTIVE_STORE.storeId}/avatars/${uid}_${Date.now()}.jpg`, 320, 0.8)
      : (typeof compressImageFile === "function" ? await compressImageFile(file, 320, 0.8) : await readFileAsDataURL(file));
  }
  const passwordHash = typeof hashPasswordSHA256 === "function" ? await hashPasswordSHA256(p1) : p1;

  const countryObj = ACTIVE_STORE.countries.find(c => c.code === document.getElementById("reg-country").value);
  const newUser = {
    id: uid,
    username,
    passwordHash,
    role: "customer",
    name: document.getElementById("reg-name").value.trim(),
    email: document.getElementById("reg-email").value.trim(),
    country: countryObj ? countryObj.nameAr : "الأردن",
    city: document.getElementById("reg-city").value,
    gender: document.getElementById("reg-gender").value,
    age: document.getElementById("reg-age")?.value?.trim() || "",
    createdAt: new Date().toISOString(),
    phone: document.getElementById("reg-phone").value.trim(),
    facebook: document.getElementById("reg-fb").value.trim(),
    instagram: document.getElementById("reg-ig").value.trim(),
    tiktok: document.getElementById("reg-tt").value.trim(),
    avatar: avatarData,
    mapLocation: tempMapCoords,
    blocked: false,
    permissions: []
  };
  ACTIVE_STORE.users.push(newUser);
  CURRENT_USER = newUser;
  await saveState(ACTIVE_STORE);
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ storeId: ACTIVE_STORE.storeId, userId: newUser.id }));
  closeAppModal();
  renderHeader();
  show3DAlert("مرحباً بك", "تم إنشاء حسابك وتسجيل دخولك بنجاح!", "success");
}

function readFileAsDataURL(file) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(file);
  });
}

function closeAppModal() {
  document.getElementById("app-modal-root").innerHTML = "";
}

// ============================================================================
// STOREFRONT PRODUCTS, REVIEWS, CART & CHECKOUT
// ============================================================================
function renderCategoriesFilter() {
  const sel = document.getElementById("store-cat-filter");
  sel.innerHTML = `<option value="ALL">${I18N[CURRENT_LANG].allCategories}</option>` +
    ACTIVE_STORE.categories.map(c => `<option value="${c.id}">${CURRENT_LANG==="ar"?c.nameAr:c.nameEn}</option>`).join("");
}

function renderStoreProducts() {
  const sEl = document.getElementById("store-search");
  if (sEl && typeof setupSmartSearchDropdown === "function") {
    setupSmartSearchDropdown(sEl, () => (ACTIVE_STORE?.products || []).map(p => ({
      label: CURRENT_LANG === "ar" ? (p.nameAr || p.nameEn) : (p.nameEn || p.nameAr),
      sub: `${p.id || ""} | ${formatPrice((p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? p.discountPrice : p.price, CURRENT_LANG)}`,
      value: CURRENT_LANG === "ar" ? (p.nameAr || p.nameEn) : (p.nameEn || p.nameAr)
    })), () => renderStoreProducts());
  }
  const nFn = typeof normalizeSearchText === "function" ? normalizeSearchText : (s => String(s||"").toLowerCase());
  const q = nFn(sEl?.value || "");
  const cat = document.getElementById("store-cat-filter").value;
  const grid = document.getElementById("products-grid");

  const prods = Array.isArray(ACTIVE_STORE && ACTIVE_STORE.products) ? ACTIVE_STORE.products : [];
  const filtered = prods.filter(p => {
    const matchCat = cat === "ALL" || p.categoryId === cat;
    const matchQ = !q || nFn(p.nameAr).includes(q) || nFn(p.nameEn).includes(q) || nFn(p.id).includes(q) || nFn(p.barcode).includes(q);
    return matchCat && matchQ;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="glass3d" style="grid-column:1/-1;text-align:center;">لا توجد منتجات مطابقة</div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const hasDisc = p.discountPrice && Number(p.discountPrice) < Number(p.price);
    const activePrice = hasDisc ? p.discountPrice : p.price;
    const approvedRevs = (p.reviews || []).filter(r => r.approved);
    const avgStar = approvedRevs.length ? (approvedRevs.reduce((s, r) => s + r.rating, 0) / approvedRevs.length).toFixed(1) : "5.0";
    return `
      <div class="product-card">
        <div style="position:relative;">
          <img loading="lazy" src="${p.coverImage || 'https://via.placeholder.com/400x300?text=3D+Product'}" class="product-img" onclick="openProductDetail('${escUserHtml(p.id)}')" style="cursor:pointer;" />
          <button onclick="event.stopPropagation();toggleWishlist('${escUserHtml(p.id)}')" title="المفضلة" style="position:absolute;top:10px;inset-inline-end:10px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,0.25);background:rgba(15,23,42,0.75);color:#fff;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;">${(typeof isWishlisted === "function" && isWishlisted(p.id)) ? "❤️" : "🤍"}</button>
        </div>
        <div style="padding:14px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <small style="color:var(--accent);">${p.id}</small>
              <small style="color:var(--gold);">⭐ ${avgStar} (${approvedRevs.length})</small>
            </div>
            <h3 style="margin:6px 0;font-size:16px;cursor:pointer;" onclick="openProductDetail('${escUserHtml(p.id)}')">${escUserHtml(CURRENT_LANG==="ar"?p.nameAr:p.nameEn)}</h3>
            <div>
              <strong style="font-size:18px;color:var(--green);">${formatPrice(activePrice, CURRENT_LANG)}</strong>
              ${hasDisc ? `<del style="color:var(--muted);margin-inline-start:8px;font-size:13px;">${formatPrice(p.price, CURRENT_LANG)}</del>` : ""}
            </div>
            ${hasDisc && p.discountEnd ? `<div class="countdown-orange" data-end="${p.discountEnd}">⏳ ...</div>` : (hasDisc && p.discountOccasion ? `<div class="countdown-orange">🔥 ${p.discountOccasion}</div>` : "")}
          </div>
          <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;">
            <button class="btn3d btn-blue" style="flex:1;justify-content:center;" onclick="openProductDetail('${p.id}')">👁️ ${I18N[CURRENT_LANG].viewBtn || "عرض"}</button>
            <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="quickAddToCart('${p.id}')">🛒 ${I18N[CURRENT_LANG].addToCart}</button>
            <button class="btn3d btn-gold" style="width:100%;justify-content:center;" onclick="openQuickWhatsAppModal('${p.id}')">${WA_ICON_SVG} ${I18N[CURRENT_LANG].quickWa || "طلب سريع WhatsApp"}</button>
          </div>
        </div>
      </div>`;
  }).join("");
  updateDiscountCountdowns();
}

function updateDiscountCountdowns() {
  const now = Date.now();
  document.querySelectorAll(".countdown-orange[data-end]").forEach(el => {
    const diff = new Date(el.getAttribute("data-end")).getTime() - now;
    if (diff <= 0) { el.textContent = "انتهى العرض"; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    el.textContent = `⏳ متبقي: ${d}ي ${h}س ${m}د ${s}ث`;
  });
}

function quickAddToCart(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const stockNum = Number(p.stock ?? 0);
  if (stockNum <= 0) return show3DAlert("نفذت الكمية", "هذا المنتج غير متوفر حالياً بالمخزون.", "warning");
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  const existing = CART.find(c => c.productId === p.id && !c.variant && !c.customDesign);
  const currentQtyInCart = CART.filter(c => c.productId === p.id).reduce((s, c) => s + Number(c.qty || 1), 0);
  if (currentQtyInCart + 1 > stockNum) {
    return show3DAlert("تجاوز المخزون", `الكمية المتوفرة في المخزون هي (${stockNum}) قطعة فقط.`, "warning");
  }
  if (existing) {
    existing.qty = Number(existing.qty || 1) + 1;
  } else {
    CART.push({ productId: p.id, nameAr: p.nameAr, nameEn: p.nameEn || p.nameAr, price, qty: 1, variant: "", customDesign: "", selected: true });
  }
  if (typeof saveCart === "function") saveCart(); else document.getElementById("cart-count").textContent = CART.length;
  showCartAddedModal(escUserHtml(CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr));
}

function showCartAddedModal(prodName) {
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:420px;text-align:center;">
      <div style="font-size:48px;">🛍️</div>
      <h3 style="color:var(--green);">تم إضافة المنتج للسلة!</h3>
      <p style="color:var(--muted);">${prodName}</p>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;">
        <button class="btn3d btn-blue" onclick="closeAppModal()">متابعة التسوق</button>
        <button class="btn3d btn-gold" onclick="openCartModal()">إتمام عملية الشراء</button>
      </div>
    </div></div>`;
}

function switchProductPreviewImg(thumbEl) {
  const mainImg = document.getElementById("pd-main-img");
  if (mainImg && thumbEl) mainImg.src = thumbEl.src;
  document.querySelectorAll(".pd-thumb-img").forEach(el => { el.style.borderColor = "#334155"; });
  if (thumbEl) thumbEl.style.borderColor = "var(--accent)";
}

function openProductDetail(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  const mainCover = p.coverImage || 'https://via.placeholder.com/400x300';
  const allThumbs = [mainCover, ...(p.extraImages || []).filter(Boolean)];
  const extraImgs = allThumbs.length > 1
    ? allThumbs.map((src, idx) => `<img src="${src}" class="pd-thumb-img" onclick="switchProductPreviewImg(this)" style="width:70px;height:70px;object-fit:cover;border-radius:10px;cursor:pointer;border:2px solid ${idx === 0 ? 'var(--accent)' : '#334155'};transition:transform .15s,border-color .15s;">`).join("")
    : "";
  const sizes = [...new Set((p.variants || []).map(v => v.size).filter(Boolean))];
  const colors = [...new Set((p.variants || []).map(v => v.color).filter(Boolean))];
  const variantSel = p.type === "multi" && (p.variants || []).length
    ? `<div class="grid2">
        <div><label>📏 اختر القياس (Size):</label><select id="pd-size">${sizes.map(s => `<option value="${s}">${s}</option>`).join("")}</select></div>
        <div><label>🎨 اختر اللون (Color):</label><select id="pd-color">${colors.map(c => `<option value="${c}">${c}</option>`).join("")}</select></div>
       </div>`
    : "";
  const customUp = p.type === "customize"
    ? `<div style="margin-top:10px;padding:10px;border:1px dashed var(--accent);border-radius:12px;">
        <label style="margin-top:0;">🎨 رفع تصميمك الخاص (Customize):</label>
        <small style="color:var(--gold);display:block;margin-bottom:6px;">💡 القياس المناسب للصورة: 1000×1000 بكسل (PNG / JPG)</small>
        <input type="file" id="pd-custom-file" accept="image/*" />
       </div>`
    : "";

  const approvedRevs = (p.reviews || []).filter(r => r.approved).map(r => {
    const revUser = (ACTIVE_STORE.users || []).find(u => u.id === r.userId) || { id: r.userId || "", name: r.userName, role: "customer" };
    return `
    <div style="padding:8px;border-bottom:1px solid #1e293b;display:flex;gap:10px;align-items:flex-start;">
      <img src="${getUserAvatarUrl(revUser, ACTIVE_STORE)}" onclick="openPublicUserProfile('${escUserHtml(revUser.id)}')" style="width:34px;height:34px;border-radius:50%;object-fit:cover;cursor:pointer;border:1px solid var(--accent);" />
      <div style="flex:1;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span onclick="openPublicUserProfile('${escUserHtml(revUser.id)}')" style="cursor:pointer;">${renderStyledUserName(revUser, ACTIVE_STORE)}</span>
          <span style="color:var(--gold);">${"⭐".repeat(r.rating)}</span>
        </div>
        <p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">${escUserHtml(r.comment)}</p>
      </div>
    </div>`;
  }).join("") || `<p style="color:var(--muted);font-size:13px;">لا توجد تقييمات معتمدة بعد.</p>`;

  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--accent);">${CURRENT_LANG==="ar"?p.nameAr:p.nameEn}</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <div class="grid2" style="margin-top:14px;">
        <div>
          <img id="pd-main-img" src="${mainCover}" style="width:100%;border-radius:16px;max-height:280px;object-fit:cover;border:1px solid #334155;" />
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">${extraImgs}</div>
        </div>
        <div>
          <p><strong>السعر:</strong> <span style="font-size:20px;color:var(--green);">${formatPrice(price, CURRENT_LANG)}</span></p>
          ${(p.descAr || p.descEn) ? `<p style="background:rgba(56,189,248,0.08);padding:8px;border-radius:10px;font-size:13px;"><strong>تفاصيل المنتج:</strong><br>${CURRENT_LANG==="ar"?(p.descAr||p.descEn):(p.descEn||p.descAr)}</p>` : ""}
          <p><strong>التصنيف:</strong> ${p.type === "multi" ? "متعدد الخيارات" : p.type === "customize" ? "تصميم خاص (Customize)" : "منتج افتراضي"}</p>
          <p><strong>المخزون:</strong> ${p.stock} قطعة</p>
          ${variantSel}
          ${customUp}
          <button class="btn3d btn-green" style="width:100%;justify-content:center;margin-top:16px;" onclick="addDetailToCart('${escUserHtml(p.id)}')">🛒 أضف للسلة</button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
            <button id="pd-wish-btn-${escUserHtml(p.id)}" class="btn3d btn-slate" style="justify-content:center;" onclick="toggleWishlist('${escUserHtml(p.id)}')">${(typeof isWishlisted === "function" && isWishlisted(p.id)) ? "❤️ في المفضلة" : "🤍 أضف للمفضلة"}</button>
            <button class="btn3d btn-purple" style="justify-content:center;" onclick="shareProductLink('${escUserHtml(p.id)}')">🔗 مشاركة المنتج</button>
          </div>
          <button class="btn3d btn-gold" style="width:100%;justify-content:center;margin-top:8px;" onclick="openQuickWhatsAppModal('${escUserHtml(p.id)}')">${WA_ICON_SVG} طلب سريع WhatsApp (بدون تسجيل)</button>
        </div>
      </div>
      <hr style="border-color:#1e293b;margin:18px 0;">
      <h4 style="margin:0 0 8px;color:var(--gold);">⭐ التقييمات والتعليقات (للمشترين فقط)</h4>
      ${approvedRevs}
      <div style="margin-top:12px;background:#020617;padding:12px;border-radius:12px;">
        <label>أضف تقييمك (من 1 إلى 5 نجوم):</label>
        <select id="rev-stars"><option value="5">⭐⭐⭐⭐⭐ (5)</option><option value="4">⭐⭐⭐⭐ (4)</option><option value="3">⭐⭐⭐ (3)</option><option value="2">⭐⭐ (2)</option><option value="1">⭐ (1)</option></select>
        <label>التعليق:</label><textarea id="rev-text" rows="2"></textarea>
        <button class="btn3d btn-blue" style="margin-top:8px;" onclick="submitProductReview('${p.id}')">إرسال التقييم للمراجعة</button>
      </div>
    </div></div>`;
}

async function addDetailToCart(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const stockNum = Number(p.stock ?? 0);
  if (stockNum <= 0) return show3DAlert("نفذت الكمية", "هذا المنتج غير متوفر حالياً بالمخزون.", "warning");
  const currentQtyInCart = CART.filter(c => c.productId === p.id).reduce((s, c) => s + Number(c.qty || 1), 0);
  if (currentQtyInCart + 1 > stockNum) {
    return show3DAlert("تجاوز المخزون", `الكمية المتوفرة في المخزون هي (${stockNum}) قطعة فقط.`, "warning");
  }
  const sz = document.getElementById("pd-size")?.value || "";
  const cl = document.getElementById("pd-color")?.value || "";
  const variant = (sz || cl) ? `${sz} - ${cl}` : "";
  let customDesign = "";
  const cf = document.getElementById("pd-custom-file");
  if (cf && cf.files[0]) {
    customDesign = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(cf.files[0], `stores/${ACTIVE_STORE.storeId}/custom/${p.id}_${Date.now()}.jpg`, 900, 0.8)
      : await readFileAsDataURL(cf.files[0]);
  }
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  const existing = !customDesign ? CART.find(c => c.productId === p.id && c.variant === variant && !c.customDesign) : null;
  if (existing) {
    existing.qty = Number(existing.qty || 1) + 1;
  } else {
    CART.push({ productId: p.id, nameAr: p.nameAr, nameEn: p.nameEn || p.nameAr, price, qty: 1, variant, customDesign, selected: true });
  }
  if (typeof saveCart === "function") saveCart(); else document.getElementById("cart-count").textContent = CART.length;
  showCartAddedModal(escUserHtml(CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr));
}

async function submitProductReview(pid) {
  if (!CURRENT_USER) return show3DAlert("تسجيل الدخول مطلوب", "يجب تسجيل الدخول لتقييم المنتج.", "warning");
  const bought = ACTIVE_STORE.orders.some(o => o.customerId === CURRENT_USER.id && o.status === "delivered" && o.items.some(i => i.productId === pid));
  if (!bought) return show3DAlert("غير مسموح", "لا يحق للزبون التعليق أو التقييم إلا بعد شراء المنتج واستلامه!", "error");

  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  p.reviews = p.reviews || [];
  const existing = p.reviews.find(r => r.userId === CURRENT_USER.id);
  const stars = parseInt(document.getElementById("rev-stars").value, 10);
  const comment = filterBadWords(document.getElementById("rev-text").value.trim());
  if (!comment) return show3DAlert("تنبيه", "أدخل نص التعليق.", "warning");

  if (existing) {
    const daysSince = (Date.now() - new Date(existing.createdAt).getTime()) / 86400000;
    if (daysSince > 7 || existing.editCount >= 2) {
      return show3DAlert("تجاوز الحد", "يمكن تعديل التقييم مرتين فقط خلال مدة أقصاها 7 أيام.", "error");
    }
    existing.rating = stars;
    existing.comment = comment;
    existing.editCount += 1;
    existing.approved = false;
  } else {
    p.reviews.push({
      id: "REV-" + Date.now(), userId: CURRENT_USER.id, userName: CURRENT_USER.name,
      rating: stars, comment, approved: false, editCount: 0, createdAt: new Date().toISOString()
    });
  }
  await saveState(ACTIVE_STORE);
  closeAppModal();
  show3DAlert("تم الإرسال", "تم إرسال تقييمك وبانتظار موافقة المدير العام للنشر.", "success");
}

let CART_SELECTED_CITY = "";

function toggleCartItem(idx) {
  CART[idx].selected = !(CART[idx].selected !== false);
  if (typeof saveCart === "function") saveCart();
  openCartModal();
}

function updateCartQty(idx, delta) {
  const item = CART[idx];
  if (!item) return;
  const newQty = Number(item.qty || 1) + delta;
  if (delta > 0) {
    const p = ACTIVE_STORE.products.find(x => x.id === item.productId);
    const stockNum = p ? Number(p.stock ?? 0) : 9999;
    const otherQty = CART.filter((c, i) => i !== idx && c.productId === item.productId).reduce((s, c) => s + Number(c.qty || 1), 0);
    if (otherQty + newQty > stockNum) {
      return show3DAlert("تجاوز المخزون", `الكمية المتوفرة في المخزون هي (${stockNum}) قطعة فقط.`, "warning");
    }
  }
  if (newQty <= 0) {
    CART.splice(idx, 1);
  } else {
    item.qty = newQty;
  }
  if (typeof saveCart === "function") saveCart(); else document.getElementById("cart-count").textContent = CART.length;
  openCartModal();
}

function openCartModal() {
  const root = document.getElementById("app-modal-root");
  if (!CART.length) return show3DAlert("السلة فارغة", "لم تقم بإضافة أي منتجات للسلة بعد.", "info");
  const cities = Object.keys(ACTIVE_STORE.deliveryFees || { "عمان": 3 });
  if (!CART_SELECTED_CITY || !cities.includes(CART_SELECTED_CITY)) {
    CART_SELECTED_CITY = (CURRENT_USER && cities.includes(CURRENT_USER.city)) ? CURRENT_USER.city : (cities[0] || "عمان");
  }
  const selectedItems = CART.filter(c => c.selected !== false);
  const subtotal = selectedItems.reduce((s, i) => s + Number(i.price) * Number(i.qty || 1), 0);
  const deliveryFee = selectedItems.length ? Number((ACTIVE_STORE.deliveryFees || {})[CART_SELECTED_CITY] ?? 3) : 0;
  const pm = ACTIVE_STORE.paymentMethods || { visa: true, cod: true, cliq: true };

  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:650px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--gold);">🛒 سلة المشتريات وإتمام الشراء</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <table>
        <thead><tr><th>تحديد</th><th>المنتج</th><th>الكمية</th><th>السعر</th><th>حذف</th></tr></thead>
        <tbody>${CART.map((c, idx) => `
          <tr>
            <td><input type="checkbox" style="width:18px;height:18px;margin:0;cursor:pointer;" ${c.selected !== false ? "checked" : ""} onchange="toggleCartItem(${idx})" /></td>
            <td>${CURRENT_LANG === "en" ? (c.nameEn || c.nameAr) : c.nameAr} ${c.variant?`(${c.variant})`:""}</td>
            <td>
              <div style="display:flex;align-items:center;gap:6px;">
                <button class="btn3d btn-slate" style="padding:3px 9px;" onclick="updateCartQty(${idx}, -1)">-</button>
                <strong>${c.qty || 1}</strong>
                <button class="btn3d btn-blue" style="padding:3px 9px;" onclick="updateCartQty(${idx}, 1)">+</button>
              </div>
            </td>
            <td>${formatPrice(Number(c.price) * Number(c.qty || 1), CURRENT_LANG)}</td>
            <td><button class="btn3d btn-red" style="padding:4px 10px;" onclick="CART.splice(${idx},1);if(typeof saveCart==='function')saveCart();openCartModal();">🗑️</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
      <label>المحافظة / المدينة لحساب التوصيل:</label>
      <select id="chk-city" onchange="CART_SELECTED_CITY=this.value;openCartModal();">
        ${cities.map(ct => `<option value="${ct}" ${ct===CART_SELECTED_CITY?"selected":""}>${ct} (${formatPrice(ACTIVE_STORE.deliveryFees[ct], CURRENT_LANG)})</option>`).join("")}
      </select>
      <div style="margin-top:10px;padding:10px;border-radius:12px;background:rgba(56,189,248,0.08);border:1px solid var(--border-col);">
        <label style="margin-top:0;">🎟️ كود الخصم (Coupon):</label>
        <div style="display:flex;gap:8px;margin-top:4px;">
          <input id="chk-coupon-code" placeholder="أدخل كود الخصم..." value="${typeof APPLIED_COUPON !== 'undefined' && APPLIED_COUPON ? escUserHtml(APPLIED_COUPON.code) : ''}" style="margin:0;flex:1;text-transform:uppercase;" />
          ${(typeof APPLIED_COUPON !== 'undefined' && APPLIED_COUPON)
            ? `<button class="btn3d btn-red" onclick="removeAppliedCoupon()">إزالة</button>`
            : `<button class="btn3d btn-purple" onclick="validateAndApplyCoupon(document.getElementById('chk-coupon-code').value, ${subtotal})">تطبيق</button>`}
        </div>
      </div>
      ${(() => {
        const discAmt = typeof getCouponDiscountAmount === "function" ? getCouponDiscountAmount(subtotal) : 0;
        const grandTotal = Math.max(0, subtotal - discAmt) + deliveryFee;
        return `<p style="margin-top:12px;">المجموع الفرعي (${selectedItems.length} منتجات محددة): <strong>${formatPrice(subtotal, CURRENT_LANG)}</strong>
          ${discAmt > 0 ? ` | خصم الكوبون (${escUserHtml(APPLIED_COUPON.code)}): <strong style="color:var(--gold);">-${formatPrice(discAmt, CURRENT_LANG)}</strong>` : ""}
          | التوصيل (${escUserHtml(CART_SELECTED_CITY)}): <strong>${formatPrice(deliveryFee, CURRENT_LANG)}</strong><br>
          <span style="font-size:18px;color:var(--green);">الإجمالي الكلي: <strong>${formatPrice(grandTotal, CURRENT_LANG)}</strong></span></p>`;
      })()}
      <label>طريقة الدفع (للطلب عبر الموقع):</label>
      <select id="chk-pay" onchange="const opt=this.options[this.selectedIndex];document.getElementById('chk-cliq-box').classList.toggle('hidden', opt?.dataset?.proof!=='1')">
        ${(pm.list && pm.list.length ? pm.list.filter(m => m.enabled) : [
          ...(pm.cod ? [{ id: "cod", nameAr: "💵 الدفع عند الاستلام", nameEn: "Cash on Delivery", requireProof: false }] : []),
          ...(pm.visa ? [{ id: "visa", nameAr: "💳 بطاقة Visa", nameEn: "Visa Card", requireProof: false }] : []),
          ...(pm.cliq ? [{ id: "cliq", nameAr: "📱 كليك | Cliq", nameEn: "Cliq", requireProof: true }] : [])
        ]).map(m => `<option value="${m.id}" data-proof="${m.requireProof ? '1' : '0'}">${CURRENT_LANG === "ar" ? m.nameAr : (m.nameEn || m.nameAr)}</option>`).join("")}
      </select>
      <div id="chk-cliq-box" class="${((pm.list && pm.list.filter(m=>m.enabled)[0]?.requireProof) ? "" : "hidden")}" style="margin-top:10px;padding:10px;background:#020617;border-radius:12px;">
        <label style="margin-top:0;">رفع صورة إثبات الدفع:</label>
        <input type="file" id="chk-cliq-proof" accept="image/*" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;">
        <button class="btn3d btn-green" style="justify-content:center;" onclick="completeCheckout(${subtotal}, ${deliveryFee})">✅ تأكيد وإرسال</button>
        <button class="btn3d btn-gold" style="justify-content:center;background:linear-gradient(135deg,#16a34a,#15803d);" onclick="openCartWhatsAppModal('${CART_SELECTED_CITY}', ${subtotal}, ${deliveryFee})">${WA_ICON_SVG} طلب سريع عن طريق واتساب</button>
      </div>
    </div></div>`;
}

async function completeCheckout(subtotal, deliveryFee) {
  const selectedItems = CART.filter(c => c.selected !== false);
  if (!selectedItems.length) return show3DAlert("تنبيه", "يرجى تحديد منتج واحد على الأقل من السلة.", "warning");
  if (!CURRENT_USER) {
    closeAppModal();
    await show3DAlert("تسجيل الدخول مطلوب", "لا يمكن للزائر إتمام عملية الشراء عبر الموقع دون تسجيل الدخول، أو يمكنك استخدام زر (طلب سريع عن طريق واتساب) بدون تسجيل.", "warning");
    openRegisterModal();
    return;
  }
  const paySel = document.getElementById("chk-pay");
  const payMethod = paySel.value;
  const pmObj = (ACTIVE_STORE.paymentMethods?.list || []).find(m => m.id === payMethod);
  const needsProof = pmObj ? !!pmObj.requireProof : (payMethod === "cliq");
  // Verify stock availability for all selected items before placing order
  for (const item of selectedItems) {
    const prod = (ACTIVE_STORE.products || []).find(x => x.id === item.productId);
    if (!prod || Number(prod.stock ?? 0) < Number(item.qty || 1)) {
      return show3DAlert("نفذت الكمية", `المنتج "${item.nameAr}" لا تتوفر منه الكمية المطلوبة (${item.qty}).`, "warning");
    }
  }
  const ordId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
  let proofImg = "";
  if (needsProof) {
    const f = document.getElementById("chk-cliq-proof").files[0];
    if (!f) return show3DAlert("إثبات الدفع مطلوب", "يرجى رفع صورة إثبات الدفع لطريقة الدفع المختارة.", "warning");
    proofImg = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(f, `stores/${ACTIVE_STORE.storeId}/proofs/${ordId}_${Date.now()}.jpg`, 900, 0.78)
      : await readFileAsDataURL(f);
  }
  const discountAmount = typeof getCouponDiscountAmount === "function" ? getCouponDiscountAmount(subtotal) : 0;
  const couponCode = (typeof APPLIED_COUPON !== "undefined" && APPLIED_COUPON && discountAmount > 0) ? APPLIED_COUPON.code : "";
  if (couponCode) {
    const cObj = (ACTIVE_STORE.coupons || []).find(c => c.code === couponCode);
    if (cObj) cObj.usedCount = Number(cObj.usedCount || 0) + 1;
  }
  const isPaidByDefault = pmObj ? (pmObj.defaultPaid === "paid") : false;
  const city = document.getElementById("chk-city")?.value || CART_SELECTED_CITY || CURRENT_USER.city;
  const ord = {
    id: ordId,
    trackingNumber: "TRK-" + Math.floor(1000000 + Math.random() * 9000000),
    customerId: CURRENT_USER.id,
    customerName: CURRENT_USER.name,
    customerPhone: CURRENT_USER.phone,
    country: CURRENT_USER.country,
    city,
    items: JSON.parse(JSON.stringify(selectedItems)),
    subtotal: Math.max(0, subtotal - discountAmount),
    rawSubtotal: subtotal,
    discountAmount,
    couponCode,
    deliveryFee,
    paymentMethod: payMethod,
    paymentMethodName: pmObj ? (CURRENT_LANG === "ar" ? pmObj.nameAr : (pmObj.nameEn || pmObj.nameAr)) : payMethod.toUpperCase(),
    paymentProof: proofImg,
    paymentConfirmed: isPaidByDefault,
    stockDeducted: false,
    status: "pending",
    rejectedBy: "",
    rejectReason: "",
    createdAt: new Date().toISOString()
  };
  // Stock is held without deduction until Paid is confirmed in dashboard
  ACTIVE_STORE.orders.unshift(ord);
  CART = CART.filter(c => c.selected === false);
  if (typeof APPLIED_COUPON !== "undefined") APPLIED_COUPON = null;
  if (typeof saveCart === "function") saveCart(); else document.getElementById("cart-count").textContent = String(CART.length);
  await saveState(ACTIVE_STORE);
  closeAppModal();
  show3DAlert("تم إرسال الطلب بنجاح!", `رقم الطلب: ${ord.id}\nرقم التتبع: ${ord.trackingNumber}`, "success");
}

// ============================================================================
// CUSTOMER PROFILE & ORDER TRACKING
// ============================================================================
function openCustomerProfileModal() {
  if (!CURRENT_USER) return;
  const myOrders = ACTIVE_STORE.orders.filter(o => o.customerId === CURRENT_USER.id);
  const completedCount = getCompletedPaidOrdersCount(CURRENT_USER.id, ACTIVE_STORE);
  const vipActive = isUserVip(CURRENT_USER, ACTIVE_STORE);
  const canEditId = vipActive || CURRENT_USER.role === "gm";
  const avUrl = getUserAvatarUrl(CURRENT_USER, ACTIVE_STORE);
  const isFem = isFemaleGender(CURRENT_USER.gender);
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--accent);">👤 الملف التعريفي وطلباتي</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:12px;background:#020617;border:1px solid #334155;border-radius:14px;">
        <img id="prof-avatar-preview" src="${avUrl}" style="width:74px;height:74px;border-radius:50%;object-fit:cover;border:2px solid ${vipActive ? "#ff2e2e" : "var(--accent)"};" />
        <div style="flex:1;min-width:200px;">
          <div style="margin-bottom:6px;">${renderStyledUserName(CURRENT_USER, ACTIVE_STORE)}</div>
          <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">
            ${vipActive ? "🔥 أنت عضو VIP مميز!" : `الطلبات المكتملة والمدفوعة: <strong>${completedCount} / 4</strong> للترقية إلى VIP`}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <label class="btn3d btn-blue" style="margin:0;padding:5px 10px;font-size:11px;cursor:pointer;">📷 رفع صورة شخصية
              <input type="file" id="prof-avatar-file" accept="image/*" class="hidden" onchange="previewCustomerAvatar(this)" />
            </label>
            ${CURRENT_USER.avatar ? `<button class="btn3d btn-slate" style="padding:5px 10px;font-size:11px;" onclick="resetCustomerAvatar()">🔄 الصورة الافتراضية</button>` : ""}
            <button class="btn3d btn-purple" style="padding:5px 10px;font-size:11px;" onclick="openPublicUserProfile('${escUserHtml(CURRENT_USER.id)}')">👁️ معاينة ملفي العام</button>
          </div>
        </div>
      </div>
      <div class="grid2" style="margin-top:12px;">
        <div>
          <label>رقم المعرّف (ID) ${canEditId ? '<span style="color:var(--gold);font-size:11px;">(متاح للتعديل لـ VIP)</span>' : '<span style="color:var(--muted);font-size:11px;">(للقراءة فقط — يتاح لـ VIP والمدير العام)</span>'}</label>
          <input id="prof-id" value="${escUserHtml(CURRENT_USER.id)}" ${canEditId ? "" : "readonly disabled style='opacity:0.65;cursor:not-allowed;'"} />
        </div>
        <div><label>الاسم</label><input id="prof-name" value="${escUserHtml(CURRENT_USER.name || "")}" /></div>
        <div><label>الإيميل</label><input id="prof-email" value="${escUserHtml(CURRENT_USER.email || "")}" /></div>
        <div><label>الهاتف</label><input id="prof-phone" value="${escUserHtml(CURRENT_USER.phone || "")}" /></div>
        <div><label>المدينة</label><input id="prof-city" value="${escUserHtml(CURRENT_USER.city || "")}" /></div>
        <div><label>العمر</label><input id="prof-age" type="number" min="10" max="120" value="${escUserHtml(CURRENT_USER.age || "")}" placeholder="مثال: 25" /></div>
        <div>
          <label>الجنس</label>
          <select id="prof-gender">
            <option value="ذكر" ${!isFem ? "selected" : ""}>ذكر / Male</option>
            <option value="أنثى" ${isFem ? "selected" : ""}>أنثى / Female</option>
          </select>
        </div>
      </div>
      <button class="btn3d btn-green" style="margin-top:12px;" onclick="saveCustomerProfile()">✏️ تعديل وحفظ البيانات</button>
      <hr style="border-color:#1e293b;margin:16px 0;">
      <h4 style="margin:0 0 8px;color:var(--gold);">📦 سجل طلباتي وتتبعها</h4>
      <table>
        <thead><tr><th>رقم الطلب</th><th>رقم التتبع</th><th>الإجمالي</th><th>الحالة</th><th>إرجاع</th></tr></thead>
        <tbody>${myOrders.map(o => {
          const stLbl = o.status === "cancelled" ? "ملغي" : o.status === "refunded" ? "مرجع" : o.status === "delivered" ? "تم التسليم" : o.status === "rejected" ? "مرفوض" : "قيد المتابعة";
          const canRefund = o.status !== "cancelled" && o.status !== "refunded" && o.status !== "rejected";
          return `<tr><td>${o.id}</td><td style="font-family:monospace;">${o.trackingNumber}</td><td>${formatPrice(o.subtotal+o.deliveryFee, CURRENT_LANG)}</td><td>${stLbl}</td><td>${canRefund ? `<button class="btn3d btn-purple" style="padding:3px 7px;font-size:11px;" onclick="openCustomerRefundModal('${o.id}')">↩️ طلب إرجاع</button>` : "-"}</td></tr>`;
        }).join("") || '<tr><td colspan="5">لا توجد طلبات</td></tr>'}</tbody>
      </table>
    </div></div>`;
}

async function previewCustomerAvatar(inp) {
  const f = inp.files && inp.files[0];
  if (!f) return;
  const dataUrl = typeof compressImageFile === "function" ? await compressImageFile(f, 320, 0.8) : await readFileAsDataURL(f);
  const imgEl = document.getElementById("prof-avatar-preview");
  if (imgEl) { imgEl.src = dataUrl; imgEl.dataset.pendingAvatar = dataUrl; }
}

async function resetCustomerAvatar() {
  if (!CURRENT_USER) return;
  CURRENT_USER.avatar = "";
  await saveState(ACTIVE_STORE);
  renderHeader();
  openCustomerProfileModal();
}

function syncCurrentUserSession(oldId) {
  if (!CURRENT_USER || !ACTIVE_STORE) return;
  ACTIVE_STORE.users = ACTIVE_STORE.users || [];
  let idx = ACTIVE_STORE.users.findIndex(u => u.id === oldId || u.id === CURRENT_USER.id || (CURRENT_USER.username && u.username === CURRENT_USER.username));
  if (idx >= 0) {
    ACTIVE_STORE.users[idx] = Object.assign(ACTIVE_STORE.users[idx], CURRENT_USER);
    CURRENT_USER = ACTIVE_STORE.users[idx];
  } else {
    ACTIVE_STORE.users.push(CURRENT_USER);
  }
  const sessVal = JSON.stringify({ storeId: ACTIVE_STORE.storeId, userId: CURRENT_USER.id });
  if (localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, sessVal);
  } else if (sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
    sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, sessVal);
  }
}

async function saveCustomerProfile() {
  const canEditId = isUserVip(CURRENT_USER, ACTIVE_STORE) || CURRENT_USER.role === "gm";
  const oldId = CURRENT_USER.id;
  const newIdEl = document.getElementById("prof-id");
  const newId = newIdEl ? newIdEl.value.trim() : oldId;
  if (canEditId && newId && newId !== oldId) {
    if ((ACTIVE_STORE.users || []).some(u => u.id !== oldId && u.id === newId)) {
      return show3DAlert("تنبيه", "رقم المعرّف (ID) مستخدم بالفعل من حساب آخر!", "error");
    }
    CURRENT_USER.id = newId;
    (ACTIVE_STORE.orders || []).forEach(o => { if (o.customerId === oldId) o.customerId = newId; });
    (ACTIVE_STORE.products || []).forEach(p => (p.reviews || []).forEach(r => { if (r.userId === oldId) r.userId = newId; }));
  }
  const prevEl = document.getElementById("prof-avatar-preview");
  if (prevEl && prevEl.dataset.pendingAvatar) {
    CURRENT_USER.avatar = prevEl.dataset.pendingAvatar;
  }
  CURRENT_USER.name = document.getElementById("prof-name").value.trim();
  CURRENT_USER.email = document.getElementById("prof-email").value.trim();
  CURRENT_USER.phone = document.getElementById("prof-phone").value.trim();
  CURRENT_USER.city = document.getElementById("prof-city").value.trim();
  CURRENT_USER.age = document.getElementById("prof-age").value.trim();
  CURRENT_USER.gender = document.getElementById("prof-gender").value;
  if (!CURRENT_USER.createdAt) {
    const d = typeof getUserRegistrationDate === "function" ? getUserRegistrationDate(CURRENT_USER, ACTIVE_STORE) : null;
    CURRENT_USER.createdAt = (d || new Date()).toISOString();
  }
  syncCurrentUserSession(oldId);
  await saveState(ACTIVE_STORE);
  renderHeader();
  closeAppModal();
  show3DAlert("تم التحديث", "تم تعديل بيانات ملفك التعريفي بنجاح!", "success");
}

function openPublicUserProfile(userId) {
  let u = (ACTIVE_STORE.users || []).find(x => x.id === userId);
  if (!u && typeof CURRENT_USER !== "undefined" && CURRENT_USER && (CURRENT_USER.id === userId || CURRENT_USER.username === userId)) {
    u = CURRENT_USER;
  }
  if (!u) return show3DAlert("غير موجود", "لم يتم العثور على بيانات هذا العضو.", "warning");
  const avUrl = getUserAvatarUrl(u, ACTIVE_STORE);
  const regDateObj = typeof getUserRegistrationDate === "function" ? getUserRegistrationDate(u, ACTIVE_STORE) : (u.createdAt ? new Date(u.createdAt) : null);
  const regDate = regDateObj ? regDateObj.toLocaleDateString(CURRENT_LANG === "ar" ? "ar-JO" : "en-US") : (CURRENT_LANG === "ar" ? "غير محدد" : "Not specified");
  const ageVal = u.age ? escUserHtml(u.age) : (CURRENT_LANG === "ar" ? "غير محدد" : "Not specified");
  const genderVal = u.gender ? escUserHtml(u.gender) : (CURRENT_LANG === "ar" ? "غير محدد" : "Not specified");
  const levelVal = typeof getUserLevelLabel === "function" ? getUserLevelLabel(u, ACTIVE_STORE) : (isUserVip(u, ACTIVE_STORE) ? "Vip Member" : "Member");

  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:460px;text-align:center;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;color:var(--accent);">🪪 الملف الشخصي العام</h3>
        <button class="btn3d btn-red" style="padding:5px 10px;" onclick="closeAppModal()">✖</button>
      </div>
      <img src="${avUrl}" style="width:110px;height:110px;border-radius:50%;object-fit:cover;border:3px solid ${isUserVip(u, ACTIVE_STORE) ? "#ff2e2e" : "var(--accent)"};box-shadow:0 8px 25px rgba(0,0,0,0.5);" />
      <div style="margin-top:12px;font-size:20px;">${renderStyledUserName(u, ACTIVE_STORE)}</div>
      <div style="margin-top:4px;"><span class="badge badge-ok">🏅 ${escUserHtml(levelVal)}</span></div>
      <div style="margin-top:16px;text-align:${CURRENT_LANG==="ar"?"right":"left"};background:#020617;border:1px solid #334155;border-radius:14px;padding:14px;display:grid;gap:8px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;"><span>🆔 رقم ID:</span><strong style="font-family:monospace;color:var(--accent);">${escUserHtml(u.id)}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>🏅 المستوى:</span><strong style="color:var(--gold);">${escUserHtml(levelVal)}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>📅 تاريخ التسجيل:</span><strong>${regDate}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>🎂 العمر:</span><strong>${ageVal}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>⚧️ الجنس:</span><strong>${genderVal}</strong></div>
      </div>
      <p style="font-size:11px;color:var(--muted);margin-top:10px;">🔒 حفاظاً على الخصوصية، لا يتم عرض البريد الإلكتروني أو رقم الهاتف أو أي وسائل تواصل.</p>
    </div></div>`;
}

function openMembersDirectoryModal() {
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:620px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:var(--accent);">👥 تصفح الأعضاء والحسابات</h3>
        <button class="btn3d btn-red" style="padding:5px 10px;" onclick="closeAppModal()">✖</button>
      </div>
      <input id="members-search-inp" placeholder="ابحث بالاسم أو رقم ID..." style="margin-top:10px;" oninput="renderMembersDirectoryList()" />
      <div id="members-dir-list" style="margin-top:12px;max-height:380px;overflow-y:auto;display:grid;gap:8px;"></div>
    </div></div>`;
  const mEl = document.getElementById("members-search-inp");
  if (mEl && typeof setupSmartSearchDropdown === "function") {
    setupSmartSearchDropdown(mEl, () => (ACTIVE_STORE?.users || []).map(u => ({
      label: u.name || u.username,
      sub: `ID: ${u.id}`,
      value: u.name || u.id
    })), () => renderMembersDirectoryList());
  }
  renderMembersDirectoryList();
}

function renderMembersDirectoryList() {
  const nFn = typeof normalizeSearchText === "function" ? normalizeSearchText : (s => String(s||"").toLowerCase());
  const q = nFn(document.getElementById("members-search-inp")?.value || "");
  const list = (ACTIVE_STORE.users || []).filter(u =>
    !q || nFn(u.name).includes(q) || nFn(u.username).includes(q) || nFn(u.id).includes(q)
  );
  const box = document.getElementById("members-dir-list");
  if (!box) return;
  box.innerHTML = list.map(u => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;background:#020617;border:1px solid #334155;border-radius:12px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <img src="${getUserAvatarUrl(u, ACTIVE_STORE)}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:1px solid var(--accent);" />
        <div>
          <div>${renderStyledUserName(u, ACTIVE_STORE)}</div>
          <small style="color:var(--muted);font-family:monospace;">ID: ${escUserHtml(u.id)}</small>
        </div>
      </div>
      <button class="btn3d btn-blue" style="padding:5px 10px;font-size:11px;" onclick="openPublicUserProfile('${escUserHtml(u.id)}')">👁️ عرض الملف</button>
    </div>`).join("") || '<p style="color:var(--muted);text-align:center;">لا توجد نتائج مطابقة.</p>';
}

function openTrackOrderModal() {
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:480px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:var(--purple);">📦 تتبع الطلب برقم التتبع</h3>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <input id="trk-input" placeholder="أدخل رقم التتبع مثل TRK-1234567" style="margin-top:12px;" />
      <button class="btn3d btn-blue" style="margin-top:10px;width:100%;justify-content:center;" onclick="doTrackOrder()">🔍 بحث</button>
      <div id="trk-result" style="margin-top:14px;"></div>
    </div></div>`;
}

function doTrackOrder() {
  const code = document.getElementById("trk-input").value.trim();
  const o = ACTIVE_STORE.orders.find(x => x.trackingNumber === code || x.id === code);
  const res = document.getElementById("trk-result");
  if (!o) { res.innerHTML = `<p style="color:var(--red);">لم يتم العثور على طلب بهذا الرقم.</p>`; return; }
  const statusMap = { pending: "⏳ قيد الانتظار", approved_delivery: "🚚 تمت الموافقة وجاري التوصيل", delivered: "✅ تم التسليم", rejected: "❌ مرفوض" };
  res.innerHTML = `<div style="padding:12px;background:#020617;border-radius:12px;border:1px solid var(--accent);">
    <p><strong>رقم الطلب:</strong> ${o.id}<br><strong>الحالة:</strong> ${statusMap[o.status]||o.status}<br><strong>العميل:</strong> ${o.customerName}<br><strong>الإجمالي:</strong> ${formatPrice(o.subtotal+o.deliveryFee, CURRENT_LANG)}</p>
  </div>`;
}

// ============================================================================
// AI CHAT ASSISTANT (HUMAN-LIKE STORE AGENT + VOICE + DUAL RATING + GM 3D ROBOT)
// ============================================================================
let AI_VOICE_REPLY_ENABLED = false;
let LAST_AI_PENDING_EXT_QUERY = "";

function toggleAiVoiceReply() {
  AI_VOICE_REPLY_ENABLED = !AI_VOICE_REPLY_ENABLED;
  show3DAlert(AI_VOICE_REPLY_ENABLED ? "🔊 الصوت مفعّل" : "🔇 الصوت مكتوم", AI_VOICE_REPLY_ENABLED ? "سيقرأ المساعد الذكي الردود بصوت واضح." : "تم إيقاف القراءة الصوتية.", "info");
}

function speakArabicText(text) {
  if (!AI_VOICE_REPLY_ENABLED || typeof speechSynthesis === "undefined") return;
  try {
    speechSynthesis.cancel();
    const clean = text.replace(/<[^>]+>/g, " ").replace(/[*#•]/g, " ");
    const utt = new SpeechSynthesisUtterance(clean);
    utt.lang = CURRENT_LANG === "ar" ? "ar-JO" : "en-US";
    utt.rate = 1.02;
    utt.pitch = 1.05;
    speechSynthesis.speak(utt);
  } catch (e) {}
}

function startAiVoiceInput(mode) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return show3DAlert("غير مدعوم", "متصفحك الحالي لا يدعم الإدخال الصوتي، جرب Chrome أو Edge.", "warning");
  const rec = new SR();
  rec.lang = CURRENT_LANG === "ar" ? "ar-JO" : "en-US";
  rec.interimResults = false;
  rec.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    if (mode === "gm") {
      document.getElementById("gm-robot-input").value = transcript;
      sendGmRobotMessage();
    } else {
      document.getElementById("ai-chat-input").value = transcript;
      sendAiMessage();
    }
  };
  rec.onerror = () => show3DAlert("تنبيه الصوت", "تعذر التقاط الصوت، تأكد من السماح للميكروفون.", "warning");
  rec.start();
}

function toggleAiChat() {
  if (ACTIVE_STORE?.aiAssistant?.enabled === false) return;
  const w = document.getElementById("ai-chat-win");
  w.classList.toggle("hidden");
  const msgs = document.getElementById("ai-chat-messages");
  if (!msgs.innerHTML) {
    const greet = CURRENT_USER
      ? `يا هلا ${CURRENT_USER.name}! معك مساعد ${ACTIVE_STORE.nameAr}. احكيلي شو ببالك أو شو بتدور عليه، وبساعدك بأفضل خيار!`
      : `أهلاً وسهلاً فيك بمتجر ${ACTIVE_STORE.nameAr}! تفضل احكيلي شو بتدور عليه أو إذا عندك أي استفسار عن المنتجات والتوصيل.`;
    msgs.innerHTML = `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">${greet}</div>`;
  }
}

let AI_CHAT_HISTORY = [];
let GM_ROBOT_HISTORY = [];

async function callStoreGeminiAI(systemPrompt, historyArr, userMessage) {
  const apiKey = (ACTIVE_STORE?.aiAssistant?.geminiApiKey || "").trim();
  if (!apiKey) return null;
  try {
    const contents = [
      ...historyArr.slice(-6).map(h => ({ role: h.role, parts: [{ text: h.text }] })),
      { role: "user", parts: [{ text: userMessage }] }
    ];
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 450 }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return txt ? txt.replace(/\n/g, "<br>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") : null;
  } catch (e) {
    return null;
  }
}

function smartSearchStoreProducts(query) {
  const stop = new Set(["شو","في","عندكم","بدي","ابغى","اريد","كم","سعر","اسعار","ممكن","عن","على","من","هذا","هذه","متوفر","موجود","لو","سمحت","يا","اخوي","اختي","هل","وش"]);
  const tokens = query.toLowerCase().replace(/[؟?!.,،]/g, " ").split(/\s+/).filter(w => w.length >= 2 && !stop.has(w));
  const prods = ACTIVE_STORE.products || [];
  if (!tokens.length) return [];
  const scored = prods.map(p => {
    const cat = (ACTIVE_STORE.categories || []).find(c => c.id === p.categoryId);
    const hay = `${p.nameAr || ""} ${p.nameEn || ""} ${p.descAr || ""} ${p.descEn || ""} ${cat?.nameAr || ""} ${cat?.nameEn || ""}`.toLowerCase();
    let score = 0;
    if (hay.includes(query.toLowerCase())) score += 10;
    tokens.forEach(t => { if (hay.includes(t)) score += 3; });
    return { p, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
  return scored.map(x => x.p);
}

async function sendAiMessage() {
  const inp = document.getElementById("ai-chat-input");
  const q = inp.value.trim();
  if (!q) return;
  inp.value = "";
  const msgs = document.getElementById("ai-chat-messages");
  msgs.innerHTML += `<div style="background:#0284c7;padding:8px 12px;border-radius:12px;align-self:flex-end;">${q}</div>`;

  const ql = q.toLowerCase();
  let reply = "";
  let intent = "استفسار عام";
  let topic = "تفاعل عام";
  let prodMatchName = "";
  let gapDetected = false;
  let sentiment = "محايد";

  const prods = ACTIVE_STORE.products || [];
  const cats = ACTIVE_STORE.categories || [];
  const wa = (ACTIVE_STORE.whatsappOrderNumbers && ACTIVE_STORE.whatsappOrderNumbers[0]) || ACTIVE_STORE.whatsapp || "962787774183";

  // 1. Check if user accepted extra internet info after previous offer
  if (LAST_AI_PENDING_EXT_QUERY && /^(نعم|اه|أه|ايوة|أيوه|يب|تمام|اجمع|جمع|yes|ok)/i.test(ql)) {
    const pName = LAST_AI_PENDING_EXT_QUERY;
    LAST_AI_PENDING_EXT_QUERY = "";
    reply = `تمام! إليك نبذة عامة إضافية عن (<strong>${pName}</strong>):<br>• يُنصح بمراجعة التوافقية والاستخدام اليومي وحفظ المنتج بعيداً عن الرطوبة والحرارة المباشرة.<br><small style="color:#f59e0b;">⚠️ تنبيه: هذه المعلومات الإضافية عامة وقد لا تكون بدقة تفاصيل متجرنا المعتمدة. للمواصفات الرسمية تواصل مع فريقنا عبر واتساب.</small>`;
    intent = "استفسار قبل الشراء"; topic = "طلب تفاصيل إضافية"; prodMatchName = pName; sentiment = "إيجابي";
  }
  // 2. Strict Scope Check (off-topic filter)
  else if (/سياس|انتخاب|برمج|كود|بايثون|رياضيات|طقس|أخبار|كرة قدم|طبخ|فيلم|مسلسل/.test(ql)) {
    reply = `بعتذر منك بلطف، نطاق مساعدتي مخصص حصراً لمتجر <strong>${ACTIVE_STORE.nameAr}</strong> ومنتجاته وطلباته وسياسات الشحن والدفع. كيف بقدر أخدمك اليوم داخل المتجر؟`;
    intent = "خارج النطاق"; topic = "أسئلة خارج المتجر";
  }
  // 3. Refund / Compensation strict GM-only rule
  else if (/استرداد|استرجاع|تعويض|ترجيع|فلوس|مصاري|refund|return/.test(ql)) {
    reply = `بعتذر منك على أي إزعاج واجهته. صلاحيات الاسترداد أو التعويض محصورة بالمدير العام للمتجر فقط لضمان حقك الكامل.<br>يرجى تزويدي برقم الطلب وتفاصيل المشكلة، أو التواصل مباشرة مع الإدارة عبر واتساب: <a href="https://wa.me/${wa}" target="_blank" style="color:#34d399;font-weight:700;">تواصل الآن عبر WhatsApp</a>.`;
    intent = "شكوى"; topic = "الاسترداد والتعويض"; sentiment = "مستاء";
  }
  // 4. Try Real Gemini AI first if API key is configured
  else {
    const catalogBrief = prods.slice(0, 40).map(p => `- ${p.nameAr} (${p.nameEn || ""}): السعر ${p.discountPrice || p.price} د.أ، المخزون ${p.stock}، الوصف: ${(p.descAr || "لا يوجد وصف").slice(0, 90)}`).join("\n");
    const feesBrief = Object.entries(ACTIVE_STORE.deliveryFees || {}).map(([c, f]) => `${c}: ${f} د.أ`).join("، ");
    const pmsBrief = (ACTIVE_STORE.paymentMethods?.list || []).filter(m => m.enabled).map(m => m.nameAr).join("، ");
    const sysPrompt = `أنت مساعد المبيعات الذكي الودود لمتجر "${ACTIVE_STORE.nameAr}". تحدث بلهجة عربية دافئة ومهنية قريبة من الإنسان. أجب فقط بناءً على بيانات المتجر التالية ولا تختلق مواصفات غير موجودة. إذا لم تتوفر معلومة اسأل العميل إذا يحب أن تجمع له نبذة عامة مع تحذير أنها قد لا تكون دقيقة كالمتجر. الاسترداد والتعويض للمدير العام فقط عبر واتساب (${wa}).\nالمنتجات:\n${catalogBrief}\nالتصنيفات: ${cats.map(c=>c.nameAr).join("، ")}\nالتوصيل: ${feesBrief}\nالدفع: ${pmsBrief}\nساعات العمل: ${ACTIVE_STORE.hours || "-"} | العنوان: ${ACTIVE_STORE.address || "-"}`;

    const geminiReply = await callStoreGeminiAI(sysPrompt, AI_CHAT_HISTORY, q);
    if (geminiReply) {
      reply = geminiReply;
      intent = "استفسار قبل الشراء";
      topic = "محادثة ذكية (Gemini)";
      sentiment = "إيجابي";
    }
  }

  // 5. Smart Local Engine if Gemini key is not set or failed
  if (!reply) {
    const qa = (ACTIVE_STORE.aiAssistant?.qaList || []).find(item => ql.includes((item.qAr||"").toLowerCase()) || (item.qAr||"").toLowerCase().includes(ql));
    if (qa) {
      reply = CURRENT_LANG === "ar" ? qa.aAr : qa.aEn;
      intent = "استفسار قبل الشراء"; topic = qa.qAr; sentiment = "إيجابي";
    }
    else if (/^(مرحب|اهلا|أهلا|هلا|السلام|صباح|مساء|كيفك|شلونك|اخبارك|يعطيك|هلو|hi|hello|hey)/.test(ql)) {
      const catNames = cats.slice(0, 4).map(c => c.nameAr).join("، ");
      const greetings = [
        `يا هلا ومية مرحبا فيك بمتجر <strong>${ACTIVE_STORE.nameAr}</strong>! 😊 عندنا أقسام مميزة مثل (${catNames || "منتجاتنا المتنوعة"}). احكيلي شو بتدور عليه اليوم وأنا بساعدك تختار الأنسب!`,
        `أهلاً وسهلاً بك يا غالي! نورت <strong>${ACTIVE_STORE.nameAr}</strong> ✨. تقدر تسألني عن أي منتج، مقارنة الأسعار، العروض، أو التوصيل، وأنا جاهز أساعدك فوراً.`
      ];
      reply = greetings[AI_CHAT_HISTORY.length % greetings.length];
      intent = "ترحيب"; topic = "بداية المحادثة"; sentiment = "إيجابي";
    }
    else if (/شكر|يسلم|ممتاز|رائع|يعطيك العافي|thank/.test(ql)) {
      reply = `العفو يا غالي، هذا واجبنا في <strong>${ACTIVE_STORE.nameAr}</strong>! 🌟 إذا احتجت أي مساعدة إضافية أو حابب تقارن بين منتجات معينة أنا موجود دائماً.`;
      intent = "شكر"; topic = "رضا العميل"; sentiment = "إيجابي";
    }
    else if (/طلب|تأخر|وين|تتبع|شحنتي|order|track/.test(ql)) {
      intent = "تتبع/مشكلة طلب"; topic = "حالة الطلبات والتوصيل";
      if (/تأخر|مشكلة|غلط|خطأ|خراب/.test(ql)) sentiment = "مستاء";
      if (!CURRENT_USER) {
        reply = `لحتى أشيكلك على طلبك فوراً، سجل دخولك أو اضغط على زر <strong>📦 تتبع الطلب</strong> بالأعلى وأدخل رقم التتبع. وإذا واجهتك أي مشكلة تواصل معنا مباشرة على <a href="https://wa.me/${wa}" target="_blank" style="color:#34d399;">واتساب</a>!`;
      } else {
        const myOrds = (ACTIVE_STORE.orders || []).filter(o => o.customerId === CURRENT_USER.id);
        if (myOrds.length) {
          const o = myOrds[0];
          reply = `أهلاً ${CURRENT_USER.name}، آخر طلب إلك رقمه <strong>${o.id}</strong> وحالته الحالية: <strong>${o.status}</strong> (التوصيل لـ ${o.city}: ${o.deliveryFee} د.أ). إذا بدك متابعة أسرع اضغط زر الواتساب تحت.`;
          sentiment = "إيجابي";
        } else {
          reply = `ما لقيت طلبات مسجلة بحسابك حالياً يا ${CURRENT_USER.name}، بس بتقدر تطلب بأي وقت من المتجر أو تطلب طلب سريع بالواتساب!`;
        }
      }
    }
    else if (/قارن|فرق|أفضل|احسن|مقارن|compare/.test(ql) && prods.length >= 2) {
      const matched = smartSearchStoreProducts(q);
      const p1 = matched[0] || prods[0];
      const p2 = matched[1] || (prods[0].id === p1.id ? prods[1] : prods[0]);
      reply = `أكيد! هي مقارنة سريعة بين خيارين مناسبين:<br>
      <table style="width:100%;font-size:11px;margin-top:6px;border-collapse:collapse;">
        <tr><th style="border-bottom:1px solid #334155;">المنتج</th><th style="border-bottom:1px solid #334155;">السعر</th><th style="border-bottom:1px solid #334155;">المتوفر</th></tr>
        <tr><td>${p1.nameAr}</td><td>${formatPrice(p1.discountPrice || p1.price, CURRENT_LANG)}</td><td>${p1.stock}</td></tr>
        <tr><td>${p2.nameAr}</td><td>${formatPrice(p2.discountPrice || p2.price, CURRENT_LANG)}</td><td>${p2.stock}</td></tr>
      </table>
      احكيلي شو ميزانيتك أو استخدامك لحتى أرشحلك الأنسب إلك!`;
      intent = "مقارنة"; topic = "مقارنة المنتجات"; sentiment = "إيجابي";
    }
    else if (/أرخص|ارخص|رخيص|اقل سعر|أقل سعر|cheapest/.test(ql) && prods.length) {
      const sorted = [...prods].sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price)).slice(0, 3);
      reply = `أقل الأسعار المتوفرة عندنا حالياً:<br>` + sorted.map((p, i) => `${i+1}. <strong>${p.nameAr}</strong> — بسعر <strong>${formatPrice(p.discountPrice || p.price, CURRENT_LANG)}</strong> (متوفر: ${p.stock})`).join("<br>");
      intent = "استفسار قبل الشراء"; topic = "البحث حسب السعر"; sentiment = "إيجابي";
    }
    else if (/أغلى|اغلى|فخم|مميز|عروض|خصم|تخفيض|offer|discount/.test(ql) && prods.length) {
      const discounts = prods.filter(p => p.discountPrice && Number(p.discountPrice) < Number(p.price));
      const list = (discounts.length ? discounts : [...prods].sort((a,b) => b.price - a.price)).slice(0, 3);
      reply = (discounts.length ? `🔥 أبرز العروض والخصومات الحالية عندنا:<br>` : `✨ أبرز المنتجات المميزة في متجرنا:<br>`) +
        list.map((p, i) => `${i+1}. <strong>${p.nameAr}</strong> — ${formatPrice(p.discountPrice || p.price, CURRENT_LANG)}`).join("<br>");
      intent = "استفسار قبل الشراء"; topic = "العروض والمنتجات المميزة"; sentiment = "إيجابي";
    }
    else if (/منتجات|المنتجات|شو عندكم|ايش عندكم|كتالوج|الأقسام|اقسام|التصنيفات|تصنيفات|بضاعة/.test(ql)) {
      const catTxt = cats.map(c => `• ${c.nameAr}`).join("<br>");
      const topP = prods.slice(0, 4).map(p => `• <strong>${p.nameAr}</strong> (${formatPrice(p.discountPrice || p.price, CURRENT_LANG)})`).join("<br>");
      reply = `عندنا تشكيلة رائعة في <strong>${ACTIVE_STORE.nameAr}</strong>!<br><strong>الأقسام:</strong><br>${catTxt || "متنوعة"}<br><strong>أشهر المنتجات حالياً:</strong><br>${topP || "سيتم إضافة منتجات قريباً"}<br>اكتبلي اسم أي منتج أو قسم وبعطيك كامل تفاصيله!`;
      intent = "استفسار قبل الشراء"; topic = "تصفح الكتالوج والأقسام"; sentiment = "إيجابي";
    }
    else if (/دفع|كليك|cliq|فيزا|كاش|عند الاستلام|payment/.test(ql)) {
      const pms = (ACTIVE_STORE.paymentMethods?.list || []).filter(m => m.enabled).map(m => `• ${m.nameAr}${m.requireProof ? " (يتطلب إرفاق إثبات دفع)" : ""}`).join("<br>");
      reply = `طرق الدفع المتاحة في متجرنا:<br>${pms || "• الدفع عند الاستلام"}<br>بتقدر تختار الطريقة الأنسب إلك بسهولة عند إتمام الطلب!`;
      intent = "استفسار قبل الشراء"; topic = "طرق الدفع"; sentiment = "إيجابي";
    }
    else if (/شحن|توصيل|محافظ|مدينة|delivery/.test(ql)) {
      const feesTxt = Object.entries(ACTIVE_STORE.deliveryFees || {}).map(([c,f]) => `${c}: ${f} د.أ`).join(" | ");
      reply = `التوصيل متاح لكل المحافظات! الأسعار الحالية: ${feesTxt}. وبتقدر تطلب مباشرة من أي منتج بزر WhatsApp السريع.`;
      intent = "استفسار قبل الشراء"; topic = "أسعار ومناطق التوصيل"; sentiment = "إيجابي";
    }
    else if (/عنوان|موقع|ساعات|دوام|تواصل|رقم|هاتف|وين انتو/.test(ql)) {
      reply = `📍 <strong>عنواننا:</strong> ${ACTIVE_STORE.address || "متجر إلكتروني متكامل"}<br>⏰ <strong>ساعات العمل:</strong> ${ACTIVE_STORE.hours || "يومياً"}<br>📞 <strong>للتواصل المباشر:</strong> ${ACTIVE_STORE.phone || wa}`;
      intent = "استفسار قبل الشراء"; topic = "معلومات التواصل والموقع"; sentiment = "إيجابي";
    }
    else {
      const matched = smartSearchStoreProducts(q);
      if (matched.length) {
        const prod = matched[0];
        prodMatchName = prod.nameAr;
        intent = "استفسار قبل الشراء"; topic = "تفاصيل المنتجات"; sentiment = "إيجابي";
        const pr = prod.discountPrice || prod.price;
        const details = prod.descAr || prod.descEn || "";
        const moreList = matched.slice(1, 3).map(x => `• ${x.nameAr} (${formatPrice(x.discountPrice || x.price, CURRENT_LANG)})`).join("<br>");
        if (details) {
          reply = `اختيار ممتاز! منتج <strong>${prod.nameAr}</strong> متوفر بسعر <strong>${formatPrice(pr, CURRENT_LANG)}</strong> (المخزون: ${prod.stock} قطعة).<br>• <strong>التفاصيل:</strong> ${details}${moreList ? `<br><strong>خيارات مشابهة:</strong><br>${moreList}` : ""}<br>إذا بتحب تفاصيل إضافية عامة من الإنترنت احكيلي (نعم)، مع العلم إنها ممكن ما تكون بدقة تفاصيل متجرنا.`;
          LAST_AI_PENDING_EXT_QUERY = prod.nameAr;
        } else {
          gapDetected = true;
          reply = `منتج <strong>${prod.nameAr}</strong> متوفر عندنا بسعر <strong>${formatPrice(pr, CURRENT_LANG)}</strong> (المخزون: ${prod.stock} قطعة)، ولكن حالياً ما في وصف تفصيلي مسجل إله بصفحة المتجر.<br>بتحب أجمعلك عنه معلومات إضافية من الإنترنت؟ مع التنبيه إنها ممكن ما تكون بدقة معلومات متجرنا المعتمدة.`;
          LAST_AI_PENDING_EXT_QUERY = prod.nameAr;
        }
      } else {
        gapDetected = true;
        const sugg = prods.slice(0, 3).map(p => `• <strong>${p.nameAr}</strong> (${formatPrice(p.discountPrice || p.price, CURRENT_LANG)})`).join("<br>");
        reply = `فهمت عليك، بس ما لقيت بالكتالوج الحالي منتج يطابق "<strong>${q}</strong>" بشكل مباشر.<br>${sugg ? `ممكن تهمك هاي المنتجات المتوفرة عندنا حالياً:<br>${sugg}<br>` : ""}أو احكيلي أكثر شو بتدور عليه (الاسم أو النوع أو الميزانية) وبساعدك فوراً، وكمان تقدر تتواصل معنا بالواتساب لنوفرلك طلبك مخصوص!`;
        intent = "استفسار قبل الشراء"; topic = "منتجات غير متوفرة / فجوات";
      }
    }
  }

  AI_CHAT_HISTORY.push({ role: "user", text: q }, { role: "model", text: reply.replace(/<[^>]+>/g, " ") });
  if (AI_CHAT_HISTORY.length > 12) AI_CHAT_HISTORY = AI_CHAT_HISTORY.slice(-12);

  msgs.innerHTML += `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">${reply}</div>`;
  msgs.scrollTop = msgs.scrollHeight;
  speakArabicText(reply);

  // Save Customer Intelligence log
  ACTIVE_STORE.aiChatLogs = ACTIVE_STORE.aiChatLogs || [];
  ACTIVE_STORE.aiChatLogs.unshift({
    id: "LOG-" + Date.now(),
    userId: CURRENT_USER ? CURRENT_USER.id : "GUEST",
    userName: CURRENT_USER ? CURRENT_USER.name : "زائر",
    query: q,
    intent,
    topic,
    productName: prodMatchName,
    gapDetected,
    sentiment,
    createdAt: new Date().toISOString()
  });
  if (ACTIVE_STORE.aiChatLogs.length > 200) ACTIVE_STORE.aiChatLogs.length = 200;
  saveState(ACTIVE_STORE);
}

function openEndChatRatingModal() {
  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:480px;">
      <h3 style="margin-top:0;color:var(--gold);">⭐ إنهاء المحادثة وتقييم الخدمة</h3>
      <p style="font-size:13px;color:var(--muted);">رأيك يهمنا جداً لتطوير متجرنا ومساعدنا الذكي!</p>
      <div style="padding:12px;background:#020617;border-radius:12px;border:1px solid var(--accent);margin-bottom:12px;">
        <strong>1. تقييمك للمتجر بشكل عام والاقتراحات:</strong>
        <select id="rate-store-stars">
          <option value="5">⭐⭐⭐⭐⭐ (5/5 ممتاز)</option>
          <option value="4">⭐⭐⭐⭐ (4/5 جيد جداً)</option>
          <option value="3">⭐⭐⭐ (3/5 مقبول)</option>
          <option value="2">⭐⭐ (2/5 يحتاج تحسين)</option>
          <option value="1">⭐ (1/5 ضعيف)</option>
        </select>
        <textarea id="rate-store-comment" rows="2" placeholder="اكتب رأيك أو اقتراحك للمتجر..."></textarea>
      </div>
      <div style="padding:12px;background:#020617;border-radius:12px;border:1px solid #8b5cf6;">
        <strong>2. تقييمك للمساعد الذكي:</strong>
        <select id="rate-ai-stars">
          <option value="5">⭐⭐⭐⭐⭐ (5/5 ممتاز)</option>
          <option value="4">⭐⭐⭐⭐ (4/5 جيد جداً)</option>
          <option value="3">⭐⭐⭐ (3/5 مقبول)</option>
          <option value="2">⭐⭐ (2/5 يحتاج تحسين)</option>
          <option value="1">⭐ (1/5 ضعيف)</option>
        </select>
        <textarea id="rate-ai-comment" rows="2" placeholder="اكتب رأيك في المساعد الذكي..."></textarea>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="submitEndChatRatings()">✅ إرسال التقييمين</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function submitEndChatRatings() {
  const baseUser = CURRENT_USER ? {
    userId: CURRENT_USER.id,
    userName: CURRENT_USER.name,
    isGuest: false,
    phone: CURRENT_USER.phone || "-",
    email: CURRENT_USER.email || "-",
    city: CURRENT_USER.city || "-",
    country: CURRENT_USER.country || "-"
  } : {
    userId: "GUEST",
    userName: "زائر",
    isGuest: true,
    phone: "-",
    email: "-",
    city: "-",
    country: "-"
  };
  const now = new Date().toISOString();
  ACTIVE_STORE.aiStoreRatings = ACTIVE_STORE.aiStoreRatings || [];
  ACTIVE_STORE.aiAssistantRatings = ACTIVE_STORE.aiAssistantRatings || [];

  ACTIVE_STORE.aiStoreRatings.unshift({
    id: "SR-" + Date.now(),
    ...baseUser,
    rating: Number(document.getElementById("rate-store-stars").value || 5),
    comment: document.getElementById("rate-store-comment").value.trim() || "لا يوجد تعليق",
    createdAt: now
  });
  ACTIVE_STORE.aiAssistantRatings.unshift({
    id: "AR-" + (Date.now() + 1),
    ...baseUser,
    rating: Number(document.getElementById("rate-ai-stars").value || 5),
    comment: document.getElementById("rate-ai-comment").value.trim() || "لا يوجد تعليق",
    createdAt: now
  });
  await saveState(ACTIVE_STORE);
  closeAppModal();
  document.getElementById("ai-chat-win").classList.add("hidden");
  show3DAlert("شكراً لك!", "تم استلام تقييمك للمتجر وللمساعد الذكي بنجاح.", "success");
}

function handoffToWhatsApp() {
  const wa = (ACTIVE_STORE.whatsappOrderNumbers && ACTIVE_STORE.whatsappOrderNumbers[0]) || ACTIVE_STORE.aiAssistant?.whatsapp || ACTIVE_STORE.whatsapp || "962787774183";
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent("مرحباً، أحتاج مساعدة من متجر " + ACTIVE_STORE.nameAr)}`, "_blank");
}

// 3D GM & EMPLOYEE ROBOT ASSISTANT
function toggleGmRobot() {
  if (!CURRENT_USER || CURRENT_USER.role === "customer") return;
  const w = document.getElementById("gm-robot-win");
  w.classList.toggle("hidden");
  const msgs = document.getElementById("gm-robot-messages");
  if (!msgs.innerHTML) {
    msgs.innerHTML = `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">أهلاً ${CURRENT_USER.name}! أنا روبوت مساعد الإدارة 3D 🤖. فاهم كل أزرار وصلاحيات لوحة التحكم! اسألني مثلاً: "كيف أضيف منتج؟" أو "كيف أصدر قاعدة البيانات؟" ورح أمشي معك خطوة بخطوة.</div>`;
  }
}

async function sendGmRobotMessage() {
  const inp = document.getElementById("gm-robot-input");
  const q = inp.value.trim();
  if (!q) return;
  inp.value = "";
  const msgs = document.getElementById("gm-robot-messages");
  msgs.innerHTML += `<div style="background:#d97706;padding:8px 12px;border-radius:12px;align-self:flex-end;">${q}</div>`;

  const ql = q.toLowerCase();
  const pendOrd = (ACTIVE_STORE.orders || []).filter(o => o.status === "pending").length;
  const pendWa = (ACTIVE_STORE.whatsappOrders || []).filter(o => o.status === "pending").length;
  const lowStk = (ACTIVE_STORE.products || []).filter(p => Number(p.stock || 0) <= 3).length;
  const pendRev = (ACTIVE_STORE.products || []).reduce((s, p) => s + (p.reviews || []).filter(r => !r.approved).length, 0);

  let reply = "";
  const gmSysPrompt = `أنت روبوت المساعد الإداري الذكي 3D لمتجر "${ACTIVE_STORE.nameAr}". تساعد المدير العام (${CURRENT_USER?.name}) والموظفين بلطف واحترافية خطوة بخطوة في جميع أزرار لوحة التحكم الـ 24: إضافة وتعديل المنتجات، طلبات الموظفين، الطلبات المعلقة، الطلبات المرفوضة، تأكيد استلام الطلب، كل الطلبات، معلومات العملاء، التصنيفات والدول، المستخدمون والصلاحيات، الشريط الإخباري، معلومات المتجر، التقارير ونهاية اليوم، المشتريات والمخزون، قاعدة البيانات (.ssdb)، شراء خطة، تحديث النظام (.ssupd)، طرق الدفع، التوصيل والمدن، الفواتير والنماذج، المساعد الذكي، التقييمات، طلب عن طريق WhatsApp، WhatsApp Order، إعلاناتي وأرباحها. الوضع الحالي للمتجر: طلبات معلقة=${pendOrd}، طلبات واتساب معلقة=${pendWa}، منتجات مخزونها منخفض=${lowStk}، تقييمات بانتظار الموافقة=${pendRev}.`;
  const gemReply = await callStoreGeminiAI(gmSysPrompt, GM_ROBOT_HISTORY, q);
  if (gemReply) reply = gemReply;

  if (!reply) {
    if (/^(مرحب|اهلا|أهلا|هلا|السلام|صباح|مساء|كيفك|يعطيك)/.test(ql)) {
      reply = `أهلاً بك يا ${CURRENT_USER?.name || "مديرنا"}! 🤖 أنا جاهز لمساعدتك فوراً.<br>📊 <strong>ملخص متجرك الآن:</strong><br>• طلبات متجر معلقة: <strong>${pendOrd}</strong><br>• طلبات واتساب معلقة: <strong>${pendWa}</strong><br>• منتجات مخزونها منخفض (≤3): <strong>${lowStk}</strong><br>• تقييمات بانتظار الموافقة: <strong>${pendRev}</strong><br>اسألني عن أي زر أو خطوة باللوحة!`;
    } else if (/وضع|ملخص|احصائ|إحصائ|اليوم|شغل/.test(ql)) {
      const deliv = (ACTIVE_STORE.orders || []).filter(o => o.status === "delivered");
      const totSales = deliv.reduce((s, o) => s + Number(o.subtotal || 0), 0);
      reply = `📈 <strong>تقرير سريع لحالة المتجر الآن:</strong><br>• الطلبات المسلمة: <strong>${deliv.length}</strong> (إجمالي ${totSales.toFixed(2)} د.أ)<br>• طلبات بانتظار التأكيد: <strong>${pendOrd + pendWa}</strong><br>• منتجات بحاجة لإعادة تزويد: <strong>${lowStk}</strong><br>هل تحب أفتحلك تبويب الطلبات المعلقة أو التقارير؟`;
    } else if (/منتج|اضيف|إضافة منتج|تعديل منتج|سعر|خصم/.test(ql)) {
      reply = `لإضافة أو تعديل منتج اتبع الخطوات:<br>1. افتح <strong>لوحة التحكم</strong> واضغط <strong>📦 إضافة وتعديل المنتجات</strong>.<br>2. عبّئ الاسم، السعر، الكمية، والوصف، وارفع الصورة.<br>3. اضغط <strong>💾 حفظ المنتج</strong>.<br>هل واجهتك مشكلة معينة أثناء إضافة منتج؟`;
    } else if (/صلاحيات|موظف|مستخدم|اضافة موظف|دخول/.test(ql)) {
      reply = `لإدارة الموظفين والصلاحيات:<br>1. ادخل زر <strong>🛡️ المستخدمون والصلاحيات</strong>.<br>2. أضف الموظف وحدد الأزرار المسموح له بها فقط.<br>3. كل موظف يرى فقط الأزرار المفعّلة له. هل تريد شرح صلاحية محددة؟`;
    } else if (/طلب|معلق|قبول|رفض|توصيل|استلام/.test(ql)) {
      reply = `لإدارة الطلبات:<br>• <strong>⏳ الطلبات المعلقة (${pendOrd}):</strong> للمراجعة وتأكيد الدفع والقبول أو الرفض.<br>• <strong>🚚 تأكيد استلام الطلب:</strong> لتأكيد تسليم الطلب وترحيله للمبيعات والتقارير.<br>• <strong>💬 WhatsApp Order (${pendWa}):</strong> لتأكيد طلبات الواتساب أو إلغائها.`;
    } else if (/تقييم|التقييمات|نجوم|تعليق/.test(ql)) {
      reply = `من زر <strong>⭐ التقييمات</strong> تجد 3 أقسام:<br>1. التقييمات المعلقة (${pendRev}) للموافقة أو الرفض.<br>2. التقييمات السلبية للتواصل السريع مع العميل عبر واتساب.<br>3. كل التقييمات للتعديل أو الحذف.`;
    } else if (/واتس|whatsapp/i.test(ql)) {
      reply = `عندك زرين للواتساب:<br>• <strong>طلب عن طريق WhatsApp:</strong> لإضافة وإدارة أرقام الاستقبال.<br>• <strong>WhatsApp Order:</strong> لتأكيد الطلبات الواردة (${pendWa} معلق حالياً) ثم تأكيد الاستلام لترحيلها للمبيعات والجرد والطباعة.`;
    } else if (/قاعدة|نسخة|ssdb|تصدير|استيراد|حفظ/.test(ql)) {
      reply = `لحفظ أو استرجاع نسخة احتياطية مشفرة:<br>1. افتح زر <strong>💾 قاعدة البيانات (.ssdb)</strong>.<br>2. اكتب كلمة سر التصدير واضغط <strong>📤 تصدير (.ssdb)</strong>.<br>3. للاسترجاع اختر الملف وأدخل نفس كلمة السر.`;
    } else if (/اشتراك|تجديد|باقة|باقات|ترقية|خطة|خطط|تفعيل/.test(ql)) {
      if (CURRENT_USER?.role !== "gm") {
        reply = `تجديد الاشتراك وترقية الباقة من صلاحيات <strong>المدير العام</strong> فقط. يمكنك إبلاغ المدير العام لطلب التجديد.`;
      } else {
        reply = `بكل سرور! هذه خطط الاشتراك المتاحة حالياً لمتجرك (اختر الخطة لإرسال طلب التجديد إلى بوابة التراخيص فوراً):<br>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
          <button class="btn3d btn-slate" style="padding:7px 10px;font-size:12px;justify-content:space-between;" onclick="robotRequestPlanRenewal('silver','النسخة الفضية (30 يوم)',15,30,40)"><span>🥈 النسخة الفضية — 30 يوم (40 منتج)</span><strong>15 د.أ</strong></button>
          <button class="btn3d btn-gold" style="padding:7px 10px;font-size:12px;justify-content:space-between;" onclick="robotRequestPlanRenewal('gold','النسخة الذهبية (90 يوم)',35,90,120)"><span>🥇 النسخة الذهبية — 90 يوم (120 منتج)</span><strong>35 د.أ</strong></button>
          <button class="btn3d btn-purple" style="padding:7px 10px;font-size:12px;justify-content:space-between;" onclick="robotRequestPlanRenewal('pro','النسخة البرو (395 يوم)',110,395,240)"><span>💎 النسخة البرو — 395 يوم (240 منتج)</span><strong>110 د.أ</strong></button>
        </div>`;
      }
    } else if (/فاتور|طباع|تقرير|تقارير|pdf|حراري/i.test(ql)) {
      reply = `• للفواتير: زر <strong>🖨️ الفواتير والنماذج</strong> يدعم A4 وحراري 80mm وحفظ PDF ورفع قالب Excel.<br>• للتقارير: زر <strong>📊 التقارير ونهاية اليوم</strong> يطبع التقارير اليومية والأسبوعية والشهرية والسنوية بنفس إطار وشعار الفاتورة!`;
    } else if (/دفع|كليك|فيزا|توصيل|مدن|شحن/.test(ql)) {
      reply = `• لتعديل طرق الدفع (مثل كليك أو الدفع عند الاستلام): زر <strong>💳 طرق الدفع</strong>.<br>• لتعديل أسعار التوصيل حسب المدينة: زر <strong>🗺️ التوصيل والمدن</strong>.`;
    } else if (/اعلان|إعلان|شريط|شعار|معلومات المتجر|تحديث/.test(ql)) {
      reply = `• لتغيير الشعار أو الهاتف أو العنوان: زر <strong>🏪 معلومات المتجر</strong>.<br>• لتعديل الشريط الإخباري: زر <strong>📰 الشريط الإخباري</strong>.<br>• لإدارة الإعلانات: زر <strong>📢 إعلاناتي وأرباحها</strong>.<br>• لتطبيق تحديث (.ssupd): زر <strong>🔄 تحديث النظام (.ssupd)</strong>.`;
    } else {
      reply = `أهلاً ${CURRENT_USER?.name || ""}! حالياً لديك <strong>${pendOrd + pendWa}</strong> طلبات معلقة و<strong>${lowStk}</strong> منتجات مخزونها منخفض.<br>احكيلي اسم المهمة أو الزر اللي بدك تسويه (مثلاً: إضافة منتج، صلاحيات الموظفين، تقارير، فواتير، واتساب، قاعدة بيانات، توصيل) وبعطيك الخطوات بالضبط!`;
    }
  }

  GM_ROBOT_HISTORY.push({ role: "user", text: q }, { role: "model", text: reply.replace(/<[^>]+>/g, " ") });
  if (GM_ROBOT_HISTORY.length > 12) GM_ROBOT_HISTORY = GM_ROBOT_HISTORY.slice(-12);

  msgs.innerHTML += `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">${reply}</div>`;
  msgs.scrollTop = msgs.scrollHeight;
  speakArabicText(reply);
}

// ============================================================================
// GOOGLE / EMAIL AUTH, FORGOT PASSWORD & DEVELOPER STUDIO UI PATCH
// ============================================================================
function robotRequestPlanRenewal(planId, planTitle, priceJOD, durationDays, maxProducts) {
  if (!CURRENT_USER || CURRENT_USER.role !== "gm") return show3DAlert("غير مصرح", "صلاحية تجديد الاشتراك للمدير العام فقط.", "error");
  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:460px;">
      <h3 style="margin-top:0;color:var(--gold);">💎 إرسال طلب تجديد الاشتراك لبوابة التراخيص</h3>
      <p style="font-size:13px;"><strong>الخطة المختارة:</strong> ${planTitle}<br><strong>القيمة:</strong> ${priceJOD} د.أ | <strong>الحد:</strong> ${maxProducts} منتج</p>
      <label>اسم المدير / مقدم الطلب *</label>
      <input id="rob-sub-name" value="${CURRENT_USER.name || ""}" />
      <label>البريد الإلكتروني *</label>
      <input id="rob-sub-email" type="email" value="${CURRENT_USER.email || ACTIVE_STORE.email || ""}" />
      <label>رقم الهاتف *</label>
      <input id="rob-sub-phone" value="${CURRENT_USER.phone || ACTIVE_STORE.phone || ""}" />
      <label>طريقة الدفع</label>
      <select id="rob-sub-pay" onchange="document.getElementById('rob-sub-proof-wrap').classList.toggle('hidden', this.value!=='cliq')">
        <option value="cash">💵 كاش / تحويل مباشر</option>
        <option value="cliq">⚡ CliQ (مع إرفاق إيصال)</option>
      </select>
      <div id="rob-sub-proof-wrap" class="hidden">
        <label>صورة إثبات الدفع (CliQ)</label>
        <input id="rob-sub-proof" type="file" accept="image/*" />
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="submitRobotRenewal('${planId}','${planTitle}',${priceJOD},${durationDays},${maxProducts})">📤 إرسال لبوابة التراخيص</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function submitRobotRenewal(planId, planTitle, priceJOD, durationDays, maxProducts) {
  const name = document.getElementById("rob-sub-name").value.trim();
  const email = document.getElementById("rob-sub-email").value.trim();
  const phone = document.getElementById("rob-sub-phone").value.trim();
  const pay = document.getElementById("rob-sub-pay").value;
  if (!name || !email || !phone) return show3DAlert("بيانات ناقصة", "أدخل الاسم والبريد الإلكتروني والهاتف.", "warning");
  let proof = "";
  if (pay === "cliq") {
    const pf = document.getElementById("rob-sub-proof").files[0];
    if (!pf) return show3DAlert("تنبيه", "يرجى إرفاق صورة إيصال الدفع لـ CliQ.", "warning");
    proof = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(pf); });
  }
  const reqs = typeof getSubRequests === "function" ? getSubRequests() : [];
  reqs.unshift({
    requestId: "SUB-" + Date.now(),
    storeId: ACTIVE_STORE.storeId,
    storeName: ACTIVE_STORE.nameAr,
    planId, planTitle, priceJOD, durationDays, maxProducts,
    customerName: name, customerEmail: email, customerPhone: phone,
    paymentMethod: pay, proofImage: proof, status: "pending", createdAt: new Date().toISOString()
  });
  if (typeof saveSubRequests === "function") await saveSubRequests(reqs);
  closeAppModal();
  const msgs = document.getElementById("gm-robot-messages");
  if (msgs) msgs.innerHTML += `<div style="background:#064e3b;padding:8px 12px;border-radius:12px;">✅ تم إرسال طلب تجديد (${planTitle}) إلى بوابة التراخيص بنجاح!</div>`;
  show3DAlert("تم الإرسال!", `تم إرسال طلب تجديد الاشتراك (${planTitle}) إلى بوابة التراخيص بنجاح!`, "success");
}

function openEmailSocialLoginModal() {
  const savedDeviceEmail = localStorage.getItem("ss3d_device_email") || "";
  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="margin-top:0;color:var(--accent);">📧 المتابعة بالبريد الإلكتروني / Google</h3>
      <p style="font-size:12px;color:var(--muted);">استخدم البريد الافتراضي على جهازك للدخول الفوري إذا كان حسابك مسجلاً، أو لإنشاء حساب عميل جديد تلقائياً.</p>
      <button class="btn3d btn-purple" style="width:100%;justify-content:center;margin-bottom:12px;" onclick="continueWithGoogleAuth()">🔵 المتابعة السريعة بحساب Google على الجهاز</button>
      <hr style="border-color:#1e293b;margin:12px 0;" />
      <label>البريد الإلكتروني على جهازك (Gmail / Outlook / أي بريد) *</label>
      <input id="soc-email" type="email" autocomplete="email" value="${savedDeviceEmail}" placeholder="name@gmail.com" />
      <label>الاسم (للمستخدم الجديد فقط)</label>
      <input id="soc-name" autocomplete="name" placeholder="اسمك الكامل" />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="continueWithEmailDirect()">✅ متابعة الدخول / التسجيل</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function continueWithGoogleAuth() {
  const inp = document.getElementById("soc-email");
  const saved = localStorage.getItem("ss3d_device_email") || "";
  if (inp && !inp.value && saved) inp.value = saved;
  if (inp && inp.value.trim().includes("@")) {
    await continueWithEmailDirect();
    return;
  }
  if (inp) {
    inp.focus();
    show3DAlert("المتابعة بالبريد الافتراضي", "أدخل بريدك الإلكتروني (Gmail أو أي بريد على جهازك) واضغط (متابعة الدخول / التسجيل) لإتمام العملية فوراً.", "info");
  }
}

async function continueWithEmailDirect() {
  const email = (document.getElementById("soc-email")?.value || "").trim().toLowerCase();
  const name = (document.getElementById("soc-name")?.value || "").trim();
  if (!email || !email.includes("@")) return show3DAlert("تنبيه", "أدخل بريداً إلكترونياً صحيحاً.", "warning");
  localStorage.setItem("ss3d_device_email", email);
  await finalizeEmailAuthUser(email, name || email.split("@")[0], "");
}

async function finalizeEmailAuthUser(email, name, avatarUrl) {
  const normEmail = email.trim().toLowerCase();
  let user = ACTIVE_STORE.users.find(x => x.email && x.email.trim().toLowerCase() === normEmail);
  let isNew = false;
  if (!user) {
    isNew = true;
    user = {
      id: "U-" + Date.now(),
      username: normEmail.split("@")[0] + "_" + Math.floor(10 + Math.random() * 89),
      password: "EM@" + Math.floor(1000 + Math.random() * 9000),
      role: "customer",
      name: name || normEmail.split("@")[0],
      email: normEmail,
      phone: "",
      country: "الأردن",
      city: "عمان",
      gender: "ذكر",
      avatar: avatarUrl || "",
      blocked: false,
      permissions: []
    };
    ACTIVE_STORE.users.push(user);
    await saveState(ACTIVE_STORE);
  }
  if (user.blocked) return show3DAlert("حساب محظور", "تم حظر هذا الحساب من قبل إدارة المتجر.", "error");
  CURRENT_USER = user;
  localStorage.setItem("ss3d_device_email", normEmail);
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ storeId: ACTIVE_STORE.storeId, userId: user.id }));
  closeAppModal();
  renderHeader();
  show3DAlert(isNew ? "تم إنشاء الحساب والدخول!" : "مرحباً بعودتك!", `أهلاً ${user.name}! تم ${isNew ? "تسجيل حسابك الجديد" : "تسجيل دخولك"} عبر (${normEmail}) بنجاح.`, "success");
}

function openForgotCredentialsModal() {
  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="margin-top:0;color:var(--gold);">🔑 استرجاع اسم المستخدم وكلمة المرور</h3>
      <p style="font-size:13px;color:var(--muted);">أدخل بريدك الإلكتروني المسجل في المتجر، وسنقوم بإرسال اسم المستخدم وكلمة المرور الخاصة بك إلى بريدك الإلكتروني:</p>
      <label>البريد الإلكتروني المسجل *</label>
      <input id="rec-email" type="email" placeholder="example@gmail.com" />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-blue" style="flex:1;justify-content:center;" onclick="sendRecoveryLink()">📩 إرسال بيانات الدخول لبريدي</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
      <div id="rec-result-box" class="hidden" style="margin-top:14px;padding:12px;background:#020617;border-radius:12px;border:1px solid var(--green);"></div>
    </div></div>`;
}

async function sendRecoveryLink() {
  const email = (document.getElementById("rec-email")?.value || "").trim().toLowerCase();
  if (!email || !email.includes("@")) return show3DAlert("تنبيه", "أدخل بريداً إلكترونياً صحيحاً.", "warning");
  const user = ACTIVE_STORE.users.find(x => x.email && x.email.trim().toLowerCase() === email);
  if (!user) {
    return show3DAlert("البريد غير مسجل", "لا يوجد حساب مسجل بهذا البريد الإلكتروني في المتجر.", "error");
  }
  const box = document.getElementById("rec-result-box");
  if (box) {
    box.classList.remove("hidden");
    box.innerHTML = `<p style="margin:0;color:#fbbf24;">⏳ جاري إرسال اسم المستخدم وكلمة المرور إلى بريدك الإلكتروني (${email})...</p>`;
  }
  try {
    await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(email), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        _subject: `استرجاع بيانات الدخول — ${ACTIVE_STORE.nameAr}`,
        store: ACTIVE_STORE.nameAr,
        username: user.username,
        password: user.password,
        message: `مرحباً ${user.name}، بيانات الدخول الخاصة بك في ${ACTIVE_STORE.nameAr} هي: اسم المستخدم (${user.username}) | كلمة المرور (${user.password})`,
        _captcha: "false"
      })
    });
  } catch (e) {}
  if (box) {
    box.innerHTML = `<p style="margin:0;color:#34d399;">✅ تم إرسال اسم المستخدم وكلمة المرور إلى بريدك الإلكتروني <strong>${email}</strong> بنجاح! يرجى تفقد صندوق الوارد (أو الرسائل غير المرغوب فيها Spam).</p>`;
  }
}

function applyCustomUiPatch(previewThemeObj) {
  let stEl = document.getElementById("ssupd-custom-style");
  if (!stEl) {
    stEl = document.createElement("style");
    stEl.id = "ssupd-custom-style";
    document.head.appendChild(stEl);
  }
  const cfg = previewThemeObj || ACTIVE_STORE?.customThemeConfig || null;
  let css = "";
  if (cfg) {
    if (cfg.baseTheme && typeof applyTheme === "function") applyTheme(cfg.baseTheme);
    const c = cfg.colors || {};
    const t = cfg.typography || {};
    css += `:root {
      ${c.bg ? `--bg: ${c.bg} !important;` : ""}
      ${c.card ? `--card: ${c.card} !important;` : ""}
      ${c.accent ? `--accent: ${c.accent} !important;` : ""}
      ${c.text ? `--text: ${c.text} !important;` : ""}
    }
    body {
      ${c.bg ? `background: ${c.bg} !important;` : ""}
      ${c.text ? `color: ${c.text} !important;` : ""}
      ${t.fontFamily ? `font-family: '${t.fontFamily}', sans-serif !important;` : ""}
      ${t.fontSize ? `font-size: ${t.fontSize}px !important;` : ""}
    }
    .glass3d, .product-card {
      ${c.card ? `background: ${c.card} !important;` : ""}
      ${t.cardRadius !== undefined ? `border-radius: ${t.cardRadius}px !important;` : ""}
    }
    .btn3d {
      ${t.btnRadius !== undefined ? `border-radius: ${t.btnRadius}px !important;` : ""}
      ${c.btn ? `background: ${c.btn} !important;` : ""}
    }`;
    const hiddenIds = cfg.hiddenElements || [];
    ["news-ticker-bar", "ads-top-slot", "ads-bottom-slot"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = hiddenIds.includes(id) ? "none" : "";
    });
    if (hiddenIds.includes("ai-bubble")) {
      document.querySelectorAll(".ai-bubble").forEach(b => { if (b.id !== "gm-robot-bubble") b.style.display = "none"; });
    } else {
      document.querySelectorAll(".ai-bubble").forEach(b => { if (b.id !== "gm-robot-bubble") b.style.display = ""; });
    }
    if (cfg.customCss) css += "\n" + cfg.customCss;
  }
  css += "\n" + (ACTIVE_STORE?.customCssPatch || "");
  stEl.textContent = css;

  // Render custom buttons added via Theme Designer
  const bar = document.getElementById("custom-store-buttons-bar");
  const btns = (cfg && Array.isArray(cfg.customButtons)) ? cfg.customButtons : (ACTIVE_STORE?.customStoreButtons || []);
  if (bar) {
    if (btns.length) {
      bar.classList.remove("hidden");
      bar.innerHTML = btns.map(b => `<a href="${b.url || "#"}" ${b.url && b.url !== "#" ? 'target="_blank"' : 'onclick="return false;"'} class="btn3d" style="text-decoration:none;background:${b.color || "#0284c7"};border-radius:${(cfg?.typography?.btnRadius ?? 14)}px;">${b.label}</a>`).join("");
    } else {
      bar.classList.add("hidden");
      bar.innerHTML = "";
    }
  }
}

window.addEventListener("message", (ev) => {
  if (ev.data && ev.data.type === "SS3D_LIVE_THEME_PREVIEW" && ev.data.themeObj) {
    applyCustomUiPatch(ev.data.themeObj);
  }
});

// ============================================================================
// API UPDATES & AUTO DAILY REPORT ARCHIVE CHECKS
// ============================================================================
function checkApiUpdatesForStore() {
  const updates = getApiUpdates().filter(u => u.targetStoreId === "ALL" || u.targetStoreId === ACTIVE_STORE.storeId);
  if (!updates.length) return;
  const latest = updates[0];
  if (latest.version !== ACTIVE_STORE.apiVersion && latest.mandatory) {
    trigger3DUpdateModal(latest);
  }
}

function trigger3DUpdateModal(upd) {
  window.__PENDING_SSUPD = upd;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:480px;text-align:center;">
      <div style="font-size:52px;animation:spin 2s linear infinite;">⚙️</div>
      <h2 style="color:var(--accent);">يرجى الانتظار... جاري التحديث (${upd.version})</h2>
      <p style="color:#cbd5e1;line-height:1.7;">جاري التحديث لمعالجة الثغرات وزيادة مستوى الحماية.<br><strong>لا داعي للقلق، جميع بياناتك في أمان ولن يتم حذف أو تغيير أي بيانات!</strong></p>
      <div style="background:#020617;padding:10px;border-radius:12px;text-align:right;font-size:13px;margin:10px 0;">
        <strong>أهم الميزات في التحديث:</strong><br>${upd.releaseNotesAr}
      </div>
      <button id="btn-finish-upd" class="btn3d btn-green hidden" onclick="finishSystemUpdate('${upd.version}', '${upd.patchPayload?.themeOverride || ""}')">✅ انتهى التحديث (تحديث الصفحة)</button>
    </div></div>`;
  setTimeout(() => {
    const b = document.getElementById("btn-finish-upd");
    if (b) b.classList.remove("hidden");
  }, 2500);
}

async function finishSystemUpdate(ver, themeOv) {
  ACTIVE_STORE.apiVersion = ver;
  if (themeOv) ACTIVE_STORE.theme = themeOv;
  if (window.__PENDING_SSUPD?.patchPayload?.customCssPatch) {
    ACTIVE_STORE.customCssPatch = window.__PENDING_SSUPD.patchPayload.customCssPatch;
  }
  await saveState(ACTIVE_STORE);
  location.reload();
}

function checkAutoDailyReportArchive() {
  const today = new Date().toISOString().slice(0, 10);
  if (ACTIVE_STORE.lastAutoArchiveDate !== today) {
    const delivered = (ACTIVE_STORE.orders || []).filter(o => o.status === "delivered");
    const totalSales = delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0);
    ACTIVE_STORE.dailyReportsArchive = ACTIVE_STORE.dailyReportsArchive || [];
    ACTIVE_STORE.dailyReportsArchive.unshift({
      id: "RPT-" + today,
      date: today,
      totalSales,
      ordersCount: delivered.length,
      createdAt: new Date().toISOString()
    });
    ACTIVE_STORE.lastAutoArchiveDate = today;
    saveState(ACTIVE_STORE);
  }
}

function renderFooterContacts() {
  const el = document.getElementById("footer-contact-methods");
  if (!el || !ACTIVE_STORE) return;
  const cl = ACTIVE_STORE.contactLinks || {};
  const isEnabled = (key, defVal) => cl[key] ? cl[key].enabled !== false : !!defVal;
  const getVal = (key, defVal) => (cl[key] && cl[key].url !== undefined ? cl[key].url : (defVal || "")).trim();
  const normUrl = (u) => (!u || /^https?:\/\//i.test(u) || /^mailto:|^tel:/i.test(u)) ? u : ("https://" + u);

  const ICONS = {
    phone: `<svg viewBox="0 0 24 24"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg>`,
    whatsapp: WA_ICON_SVG,
    email: `<svg viewBox="0 0 24 24"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>`,
    location: `<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/></svg>`,
    twitter: `<svg viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></svg>`,
    snapchat: `<svg viewBox="0 0 24 24"><path d="M12 2c2.7 0 4.6 1.8 4.9 4.5.1.7 0 1.4-.1 2.1.4-.1.9-.1 1.2.1.5.2.7.7.6 1.2-.1.5-.6.9-1.2 1-.3.1-.5.2-.7.3.4 1.1 1.3 2.1 2.6 2.6.5.2.8.7.7 1.2-.1.5-.5.8-1 .9-.7.1-1.3.3-1.8.6-.2.2-.3.5-.4.8-.1.4-.5.7-1 .7-.4 0-.9-.2-1.4-.4-.7-.3-1.4-.6-2.4-.6s-1.7.3-2.4.6c-.5.2-1 .4-1.4.4-.5 0-.9-.3-1-.7-.1-.3-.2-.6-.4-.8-.5-.3-1.1-.5-1.8-.6-.5-.1-.9-.4-1-.9-.1-.5.2-1 .7-1.2 1.3-.5 2.2-1.5 2.6-2.6-.2-.1-.4-.2-.7-.3-.6-.1-1.1-.5-1.2-1-.1-.5.1-1 .6-1.2.3-.2.8-.2 1.2-.1-.1-.7-.2-1.4-.1-2.1C7.4 3.8 9.3 2 12 2z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24"><path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
    telegram: `<svg viewBox="0 0 24 24"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>`
  };

  const btns = [];
  const phVal = getVal("phone", ACTIVE_STORE.phone);
  if (isEnabled("phone", phVal) && phVal) {
    btns.push(`<a href="tel:${phVal}" title="هاتف / Phone" class="social-icon-btn" style="background:linear-gradient(135deg,#0284c7,#0369a1);">${ICONS.phone}</a>`);
  }
  const waVal = getVal("whatsapp", ACTIVE_STORE.whatsapp);
  if (isEnabled("whatsapp", waVal) && waVal) {
    const waNum = waVal.replace(/[^0-9]/g, "");
    btns.push(`<a href="https://wa.me/${waNum}" target="_blank" rel="noopener" title="WhatsApp" class="social-icon-btn" style="background:linear-gradient(135deg,#16a34a,#15803d);">${ICONS.whatsapp}</a>`);
  }
  const emVal = getVal("email", ACTIVE_STORE.email);
  if (isEnabled("email", emVal) && emVal) {
    btns.push(`<a href="mailto:${emVal}" title="Email" class="social-icon-btn" style="background:linear-gradient(135deg,#7c3aed,#5b21b6);">${ICONS.email}</a>`);
  }
  const locVal = getVal("location", ACTIVE_STORE.address ? ("https://maps.google.com/?q=" + encodeURIComponent(ACTIVE_STORE.address)) : "");
  if (isEnabled("location", locVal) && locVal) {
    btns.push(`<a href="${normUrl(locVal)}" target="_blank" rel="noopener" title="الموقع / Location" class="social-icon-btn" style="background:linear-gradient(135deg,#ef4444,#b91c1c);">${ICONS.location}</a>`);
  }

  const socials = [
    ["tiktok", "TikTok", "linear-gradient(135deg,#111827,#0f172a);border:1px solid #38bdf8"],
    ["twitter", "X (Twitter)", "linear-gradient(135deg,#0f172a,#1e293b);border:1px solid #94a3b8"],
    ["linkedin", "LinkedIn", "linear-gradient(135deg,#0a66c2,#004182)"],
    ["instagram", "Instagram", "linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)"],
    ["snapchat", "Snapchat", "linear-gradient(135deg,#eab308,#ca8a04);color:#0f172a"],
    ["facebook", "Facebook", "linear-gradient(135deg,#1877f2,#1d4ed8)"],
    ["youtube", "YouTube", "linear-gradient(135deg,#dc2626,#991b1b)"],
    ["telegram", "Telegram", "linear-gradient(135deg,#0ea5e9,#0284c7)"]
  ];
  socials.forEach(([key, title, bg]) => {
    const v = getVal(key, "");
    if (isEnabled(key, false) && v) {
      btns.push(`<a href="${normUrl(v)}" target="_blank" rel="noopener" title="${title}" class="social-icon-btn" style="background:${bg};">${ICONS[key]}</a>`);
    }
  });

  el.innerHTML = btns.join("") || "";
}

function updateQuickWaTotal(unitPrice) {
  const qty = Number(document.getElementById("qwa-qty")?.value || 1);
  const city = document.getElementById("qwa-city")?.value || "";
  const fee = Number((ACTIVE_STORE.deliveryFees || {})[city] ?? 3);
  const sub = unitPrice * qty;
  const box = document.getElementById("qwa-total-box");
  if (box) {
    box.innerHTML = `المنتجات: <strong>${formatPrice(sub, CURRENT_LANG)}</strong> | التوصيل (${city}): <strong>${formatPrice(fee, CURRENT_LANG)}</strong><br><span style="color:var(--green);font-size:16px;">الإجمالي الكلي: <strong>${formatPrice(sub + fee, CURRENT_LANG)}</strong></span>`;
  }
}

function openQuickWhatsAppModal(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const nums = (ACTIVE_STORE.whatsappOrderNumbers && ACTIVE_STORE.whatsappOrderNumbers.length) ? ACTIVE_STORE.whatsappOrderNumbers : [ACTIVE_STORE.whatsapp || "962787774183"];
  const price = Number((p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? p.discountPrice : p.price);
  const cities = Object.keys(ACTIVE_STORE.deliveryFees || { "عمان": 3 });
  const defCity = (CURRENT_USER && cities.includes(CURRENT_USER.city)) ? CURRENT_USER.city : cities[0];
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:460px;">
      <h3 style="color:var(--green);margin-top:0;display:flex;align-items:center;gap:8px;">${WA_ICON_SVG} طلب سريع عبر WhatsApp (بدون تسجيل)</h3>
      <p><strong>المنتج:</strong> ${CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr} (${p.id})<br><strong>سعر الوحدة:</strong> ${formatPrice(price, CURRENT_LANG)}</p>
      <div class="grid2">
        <div><label>الكمية المطلوبة</label><input type="number" id="qwa-qty" value="1" min="1" oninput="updateQuickWaTotal(${price})" /></div>
        <div><label>المحافظة / المدينة *</label>
          <select id="qwa-city" onchange="updateQuickWaTotal(${price})">
            ${cities.map(ct => `<option value="${ct}" ${ct===defCity?"selected":""}>${ct} (${ACTIVE_STORE.deliveryFees[ct]} د.أ)</option>`).join("")}
          </select>
        </div>
      </div>
      <div id="qwa-total-box" style="margin-top:10px;padding:10px;background:#020617;border-radius:10px;border:1px solid var(--border);"></div>
      <div class="grid2">
        <div><label>الاسم (اختياري)</label><input id="qwa-name" value="${CURRENT_USER?.name || ""}" placeholder="اسمك الكامل" /></div>
        <div><label>رقم الهاتف (اختياري)</label><input id="qwa-phone" value="${CURRENT_USER?.phone || ""}" placeholder="07XXXXXXXX" /></div>
      </div>
      <label>اختر رقم الواتساب للتواصل</label>
      <select id="qwa-num">${nums.map((n,i)=>`<option value="${n}">رقم واتساب #${i+1}: ${n}</option>`).join("")}</select>
      <label>العنوان التفصيلي / ملاحظات (اختياري)</label>
      <input id="qwa-note" placeholder="المنطقة، الشارع، أو أي ملاحظة..." />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="sendQuickWhatsApp('${p.id}')">${WA_ICON_SVG} إرسال الطلب عبر WhatsApp</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
  updateQuickWaTotal(price);
}

async function sendQuickWhatsApp(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const qty = Math.max(1, Number(document.getElementById("qwa-qty").value || 1));
  const city = document.getElementById("qwa-city").value || "عمان";
  const deliveryFee = Number((ACTIVE_STORE.deliveryFees || {})[city] ?? 3);
  const num = (document.getElementById("qwa-num").value || "962787774183").replace(/[^0-9]/g, "");
  const cName = document.getElementById("qwa-name").value.trim() || "عميل واتساب";
  const cPhone = document.getElementById("qwa-phone").value.trim();
  const note = document.getElementById("qwa-note").value.trim();
  const price = Number((p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? p.discountPrice : p.price);
  const subtotal = price * qty;
  const total = subtotal + deliveryFee;

  ACTIVE_STORE.whatsappOrders = ACTIVE_STORE.whatsappOrders || [];
  const waOrd = {
    id: "WA-" + Math.floor(100000 + Math.random() * 900000),
    createdAt: new Date().toISOString(),
    customerName: cName,
    customerPhone: cPhone,
    city,
    deliveryFee,
    items: [{ productId: p.id, nameAr: p.nameAr, price, qty, variant: "" }],
    subtotal,
    total,
    note,
    status: "pending"
  };
  ACTIVE_STORE.whatsappOrders.unshift(waOrd);
  await saveState(ACTIVE_STORE);

  const msg = `مرحباً ${ACTIVE_STORE.nameAr}، طلب سريع (${waOrd.id}):%0A• العميل: ${encodeURIComponent(cName)}${cPhone ? "%0A• الهاتف: " + encodeURIComponent(cPhone) : ""}%0A• المحافظة/المدينة: ${encodeURIComponent(city)}%0A• المنتج: ${encodeURIComponent(p.nameAr)} (${p.id})%0A• السعر للوحدة: ${price.toFixed(2)} د.أ%0A• الكمية: ${qty}%0A• قيمة التوصيل: ${deliveryFee.toFixed(2)} د.أ%0A• الإجمالي الكلي: ${total.toFixed(2)} د.أ${note ? "%0A• ملاحظات: " + encodeURIComponent(note) : ""}`;
  closeAppModal();
  const waUrl = `https://wa.me/${num}?text=${msg}`;
  const pop = window.open(waUrl, "_blank");
  if (!pop) window.location.href = waUrl;
}

function openCartWhatsAppModal(city, subtotal, deliveryFee) {
  const selectedItems = CART.filter(c => c.selected !== false);
  if (!selectedItems.length) return show3DAlert("تنبيه", "يرجى تحديد منتج واحد على الأقل من السلة.", "warning");
  const nums = (ACTIVE_STORE.whatsappOrderNumbers && ACTIVE_STORE.whatsappOrderNumbers.length) ? ACTIVE_STORE.whatsappOrderNumbers : [ACTIVE_STORE.whatsapp || "962787774183"];
  const total = subtotal + deliveryFee;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:480px;">
      <h3 style="color:var(--green);margin-top:0;display:flex;align-items:center;gap:8px;">${WA_ICON_SVG} إتمام طلب السلة عبر WhatsApp (بدون تسجيل)</h3>
      <p><strong>عدد المنتجات المحددة:</strong> ${selectedItems.length} | <strong>المدينة:</strong> ${city}<br>
      <strong>المجموع الفرعي:</strong> ${formatPrice(subtotal, CURRENT_LANG)} | <strong>التوصيل:</strong> ${formatPrice(deliveryFee, CURRENT_LANG)}<br>
      <span style="color:var(--green);font-size:17px;"><strong>الإجمالي الكلي: ${formatPrice(total, CURRENT_LANG)}</strong></span></p>
      <div class="grid2">
        <div><label>الاسم (اختياري)</label><input id="cwa-name" value="${CURRENT_USER?.name || ""}" placeholder="اسمك الكامل" /></div>
        <div><label>رقم الهاتف (اختياري)</label><input id="cwa-phone" value="${CURRENT_USER?.phone || ""}" placeholder="07XXXXXXXX" /></div>
      </div>
      <label>اختر رقم الواتساب للتواصل</label>
      <select id="cwa-num">${nums.map((n,i)=>`<option value="${n}">رقم واتساب #${i+1}: ${n}</option>`).join("")}</select>
      <label>العنوان التفصيلي / ملاحظات (اختياري)</label>
      <input id="cwa-note" placeholder="العنوان التفصيلي أو أي ملاحظة..." />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="sendCartWhatsApp('${city}', ${subtotal}, ${deliveryFee})">${WA_ICON_SVG} إرسال الطلب عبر WhatsApp</button>
        <button class="btn3d btn-slate" onclick="openCartModal()">رجوع للسلة</button>
      </div>
    </div></div>`;
}

async function sendCartWhatsApp(city, subtotal, deliveryFee) {
  const selectedItems = CART.filter(c => c.selected !== false);
  if (!selectedItems.length) return;
  const num = (document.getElementById("cwa-num").value || "962787774183").replace(/[^0-9]/g, "");
  const cName = document.getElementById("cwa-name").value.trim() || "عميل واتساب";
  const cPhone = document.getElementById("cwa-phone").value.trim();
  const note = document.getElementById("cwa-note").value.trim();
  const total = subtotal + deliveryFee;

  ACTIVE_STORE.whatsappOrders = ACTIVE_STORE.whatsappOrders || [];
  const waOrd = {
    id: "WA-" + Math.floor(100000 + Math.random() * 900000),
    createdAt: new Date().toISOString(),
    customerName: cName,
    customerPhone: cPhone,
    city,
    deliveryFee,
    items: JSON.parse(JSON.stringify(selectedItems)),
    subtotal,
    total,
    note,
    status: "pending"
  };
  ACTIVE_STORE.whatsappOrders.unshift(waOrd);
  CART = CART.filter(c => c.selected === false);
  if (typeof APPLIED_COUPON !== "undefined") APPLIED_COUPON = null;
  if (typeof saveCart === "function") saveCart(); else document.getElementById("cart-count").textContent = String(CART.length);
  await saveState(ACTIVE_STORE);

  const itemsText = selectedItems.map(i => `• ${i.nameAr}${i.variant ? " ("+i.variant+")" : ""} × ${i.qty} = ${(Number(i.price)*Number(i.qty)).toFixed(2)} د.أ`).join("%0A");
  const msg = `مرحباً ${ACTIVE_STORE.nameAr}، طلب سلة سريع (${waOrd.id}):%0A• العميل: ${encodeURIComponent(cName)}${cPhone ? "%0A• الهاتف: " + encodeURIComponent(cPhone) : ""}%0A• المحافظة/المدينة: ${encodeURIComponent(city)}%0A${encodeURIComponent(itemsText).replace(/%250A/g, "%0A")}%0A• المجموع الفرعي: ${subtotal.toFixed(2)} د.أ%0A• التوصيل: ${deliveryFee.toFixed(2)} د.أ%0A• الإجمالي الكلي: ${total.toFixed(2)} د.أ${note ? "%0A• ملاحظات: " + encodeURIComponent(note) : ""}`;
  closeAppModal();
  const waUrl = `https://wa.me/${num}?text=${msg}`;
  const pop = window.open(waUrl, "_blank");
  if (!pop) window.location.href = waUrl;
}


/* ===== Storefront Notification Bell (Pending Orders + Admin Hints) ===== */
function getStoreNotificationsSummary() {
  if (!ACTIVE_STORE || !CURRENT_USER || CURRENT_USER.role === "customer") {
    return { pendingOrders: [], pendingWaOrders: [], unreadHints: [], allHints: [], totalCount: 0 };
  }
  const uid = CURRENT_USER.id;
  const dismissed = new Set(ACTIVE_STORE.dismissedOrderNotifs || []);
  const pendingOrders = (ACTIVE_STORE.orders || []).filter(o => o.status === "pending" && !dismissed.has(`${o.id}_${uid}`));
  const pendingWaOrders = (ACTIVE_STORE.whatsappOrders || []).filter(o => o.status === "pending" && !dismissed.has(`${o.id}_${uid}`));
  const allHints = (ACTIVE_STORE.storeNotifications || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const unreadHints = allHints.filter(h => !(Array.isArray(h.readBy) && h.readBy.includes(uid)));
  const totalCount = pendingOrders.length + pendingWaOrders.length + unreadHints.length;
  return { pendingOrders, pendingWaOrders, unreadHints, allHints, totalCount };
}

function updateNotificationBellUI() {
  const btn = document.getElementById("btn-store-notifications");
  const badge = document.getElementById("notif-badge-count");
  if (!btn || !badge) return;
  if (!CURRENT_USER || CURRENT_USER.role === "customer") {
    btn.classList.add("hidden");
    return;
  }
  btn.classList.remove("hidden");
  const { totalCount } = getStoreNotificationsSummary();
  if (totalCount > 0) {
    btn.classList.add("has-new");
    badge.textContent = totalCount > 99 ? "99+" : String(totalCount);
    badge.classList.remove("hidden");
  } else {
    btn.classList.remove("has-new");
    badge.classList.add("hidden");
  }
}

function openNotificationsModal() {
  if (!CURRENT_USER || CURRENT_USER.role === "customer") return;
  const { pendingOrders, pendingWaOrders, unreadHints, totalCount } = getStoreNotificationsSummary();

  const ordersHtml = pendingOrders.map(o => `
    <div onclick="jumpToNotificationOrder('pending_orders', '${o.id}')" style="cursor:pointer;padding:10px 12px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <div>
        <strong style="color:#fbbf24;">⏳ طلب متجر معلق: ${o.id}</strong>
        <div style="font-size:12px;color:#cbd5e1;">العميل: ${o.customerName} (${o.city || "-"}) — الإجمالي: ${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} د.أ</div>
        <small style="color:#94a3b8;">اضغط للانتقال للطلب وإخفاء التنبيه</small>
      </div>
      <span style="font-size:18px;">➡️</span>
    </div>
  `).join("");

  const waHtml = pendingWaOrders.map(o => `
    <div onclick="jumpToNotificationOrder('whatsapp_order_mgmt', '${o.id}')" style="cursor:pointer;padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.45);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <div>
        <strong style="color:#34d399;">💬 طلب واتساب معلق: ${o.id}</strong>
        <div style="font-size:12px;color:#cbd5e1;">العميل: ${o.customerName} (${o.city || "-"}) — الإجمالي: ${Number(o.total||0).toFixed(2)} د.أ</div>
        <small style="color:#94a3b8;">اضغط للانتقال للطلب وإخفاء التنبيه</small>
      </div>
      <span style="font-size:18px;">➡️</span>
    </div>
  `).join("");

  const hintsHtml = unreadHints.map(h => {
    const srcLabel = h.source === "updates" ? "🚀 بوابة التحديثات" : "🛡️ بوابة التراخيص";
    const isUpd = h.type === "update_alert";
    return `
      <div onclick="markStoreHintRead('${h.id}')" style="cursor:pointer;padding:10px 12px;border-radius:12px;background:${isUpd ? "rgba(168,85,247,0.18)" : "rgba(56,189,248,0.15)"};border:1px solid ${isUpd ? "#c084fc" : "#38bdf8"};margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="color:${isUpd ? "#e879f9" : "#38bdf8"};">${isUpd ? "🚀" : "🆕"} ${h.title || "إشعار إداري"}</strong>
          <small style="color:#94a3b8;">${srcLabel} | ${new Date(h.createdAt).toLocaleString("ar-JO")}</small>
        </div>
        <div style="font-size:13px;margin-top:5px;color:#f8fafc;">${h.message}</div>
        <small style="color:#fbbf24;">اضغط للإغلاق وإخفاء الإشعار من الجرس</small>
      </div>
    `;
  }).join("");

  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:560px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <h2 style="margin:0;color:var(--gold);font-size:18px;">🔔 مركز الإشعارات والتنبيهات (${totalCount})</h2>
        <div style="display:flex;gap:6px;">
          ${totalCount ? `<button class="btn3d btn-blue" style="padding:6px 12px;font-size:12px;" onclick="markAllStoreHintsRead()">✅ إخفاء الكل</button>` : ""}
          <button class="btn3d btn-red" style="padding:6px 12px;font-size:12px;" onclick="closeAppModal()">✖ إغلاق</button>
        </div>
      </div>
      <p style="font-size:12px;color:#94a3b8;margin-top:6px;">عند الضغط على أي إشعار يختفي تلقائياً من الجرس وينقلك للطلب إذا كان إشعار طلب.</p>
      <div style="max-height:420px;overflow-y:auto;margin-top:10px;">
        ${(ordersHtml || waHtml) ? `<h4 style="margin:8px 0;color:#fbbf24;">📦 طلبات بانتظار التأكيد أو الإلغاء (${pendingOrders.length + pendingWaOrders.length})</h4>${ordersHtml}${waHtml}` : ""}
        ${hintsHtml ? `<h4 style="margin:12px 0 8px;color:#38bdf8;">💡 تلميحات وتنبيهات الإدارة (${unreadHints.length})</h4>${hintsHtml}` : ""}
        ${(!ordersHtml && !waHtml && !hintsHtml) ? `<div style="text-align:center;padding:24px;color:#94a3b8;">لا توجد إشعارات جديدة حالياً 🎉</div>` : ""}
      </div>
    </div></div>`;
}

async function jumpToNotificationOrder(tabId, orderId) {
  if (CURRENT_USER && ACTIVE_STORE) {
    if (!Array.isArray(ACTIVE_STORE.dismissedOrderNotifs)) ACTIVE_STORE.dismissedOrderNotifs = [];
    const key = `${orderId}_${CURRENT_USER.id}`;
    if (!ACTIVE_STORE.dismissedOrderNotifs.includes(key)) {
      ACTIVE_STORE.dismissedOrderNotifs.push(key);
      if (ACTIVE_STORE.dismissedOrderNotifs.length > 300) ACTIVE_STORE.dismissedOrderNotifs = ACTIVE_STORE.dismissedOrderNotifs.slice(-300);
      await saveState(ACTIVE_STORE);
    }
  }
  updateNotificationBellUI();
  closeAppModal();
  if (typeof toggleDashboardView === "function") {
    ACTIVE_DASH_TAB = tabId;
    toggleDashboardView(true);
    setTimeout(() => {
      const row = document.querySelector(`tr[data-order-id="${orderId}"]`);
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        row.classList.add("notif-row-highlight");
      }
    }, 250);
  }
}

async function markStoreHintRead(notifId) {
  if (!CURRENT_USER || !ACTIVE_STORE) return;
  const list = ACTIVE_STORE.storeNotifications || [];
  const item = list.find(h => h.id === notifId);
  if (item) {
    if (!Array.isArray(item.readBy)) item.readBy = [];
    if (!item.readBy.includes(CURRENT_USER.id)) {
      item.readBy.push(CURRENT_USER.id);
      await saveState(ACTIVE_STORE);
    }
  }
  updateNotificationBellUI();
  openNotificationsModal();
}

async function markAllStoreHintsRead() {
  if (!CURRENT_USER || !ACTIVE_STORE) return;
  const uid = CURRENT_USER.id;
  let changed = false;
  (ACTIVE_STORE.storeNotifications || []).forEach(item => {
    if (!Array.isArray(item.readBy)) item.readBy = [];
    if (!item.readBy.includes(uid)) { item.readBy.push(uid); changed = true; }
  });
  if (!Array.isArray(ACTIVE_STORE.dismissedOrderNotifs)) ACTIVE_STORE.dismissedOrderNotifs = [];
  (ACTIVE_STORE.orders || []).filter(o => o.status === "pending").forEach(o => {
    const k = `${o.id}_${uid}`;
    if (!ACTIVE_STORE.dismissedOrderNotifs.includes(k)) { ACTIVE_STORE.dismissedOrderNotifs.push(k); changed = true; }
  });
  (ACTIVE_STORE.whatsappOrders || []).filter(o => o.status === "pending").forEach(o => {
    const k = `${o.id}_${uid}`;
    if (!ACTIVE_STORE.dismissedOrderNotifs.includes(k)) { ACTIVE_STORE.dismissedOrderNotifs.push(k); changed = true; }
  });
  if (changed) await saveState(ACTIVE_STORE);
  updateNotificationBellUI();
  closeAppModal();
}


const PLATFORM_SVGS = {
  apple: '<img src="assets/icon-apple.png?v=20261211" alt="Apple" style="width:28px;height:28px;object-fit:contain;background:#ffffff;border-radius:8px;padding:3px;flex-shrink:0;" />',
  android: '<img src="assets/icon-android.png?v=20261211" alt="Android" style="width:28px;height:28px;object-fit:contain;background:#ffffff;border-radius:8px;padding:3px;flex-shrink:0;" />',
  windows: '<img src="assets/icon-windows.png?v=20261211" alt="Windows" style="width:28px;height:28px;object-fit:contain;background:#ffffff;border-radius:8px;padding:3px;flex-shrink:0;" />'
};

function getStoreAppLinks() {
  const links = (ACTIVE_STORE && ACTIVE_STORE.appLinks) || {};
  return {
    android: (links.android || "").trim(),
    ios: (links.ios || "").trim(),
    windows: (links.windows || "").trim()
  };
}

function handleDirectPlatformDownload(platform) {
  const links = getStoreAppLinks();
  const url = links[platform];
  if (url) {
    window.open(url, "_blank", "noopener");
  } else {
    show3DAlert(t("downloadAppTitle"), t("linkNotSetMsg"), "info");
  }
}

function isNativeStoreApp() {
  try {
    const ua = navigator.userAgent || "";
    const p = new URLSearchParams(window.location.search);
    if (p.get("app") === "1" || p.get("native") === "1" || ["android", "ios", "windows"].includes((p.get("platform") || "").toLowerCase())) return true;
    if (ua.includes("Electron") || ua.includes("SmartStoreApp") || window.__SMARTSTORE_APP__ === true) return true;
    if (window.Android || window.ReactNativeWebView) return true;
    if (window.navigator.standalone === true) return true;
  } catch (e) {}
  return false;
}

function renderStoreAppDownloadStrip() {
  const hdrGrp = document.getElementById("hdr-app-download-group");
  const box = document.getElementById("footer-app-downloads");
  if (!ACTIVE_STORE) return;
  if (isNativeStoreApp()) {
    if (hdrGrp) { hdrGrp.innerHTML = ""; hdrGrp.style.display = "none"; }
    if (box) { box.innerHTML = ""; box.style.display = "none"; }
    return;
  }
  const links = getStoreAppLinks();
  const makeIconBtn = (plat, iconHtml, title, bg) => {
    const url = links[plat];
    const st = `background:${bg};width:40px;height:40px;padding:4px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;`;
    if (url) {
      return `<a href="${url}" target="_blank" rel="noopener" download title="${title}" class="btn3d" style="${st}">${iconHtml}</a>`;
    }
    return `<button type="button" onclick="handleDirectPlatformDownload('${plat}')" title="${title}" class="btn3d" style="${st}">${iconHtml}</button>`;
  };
  const iconsHtml =
    makeIconBtn("windows", PLATFORM_SVGS.windows, t("downloadWindows"), "linear-gradient(135deg,#0284c7,#1d4ed8)") +
    makeIconBtn("android", PLATFORM_SVGS.android, t("downloadAndroid"), "linear-gradient(135deg,#16a34a,#15803d)") +
    makeIconBtn("ios", PLATFORM_SVGS.apple, t("downloadIos"), "linear-gradient(135deg,#1e293b,#0f172a)");

  if (hdrGrp) {
    hdrGrp.style.display = "inline-flex";
    hdrGrp.innerHTML = iconsHtml;
  }
  if (box) {
    box.style.display = "flex";
    box.innerHTML = iconsHtml;
  }
}

function openAppModal(innerHtml, maxWidth = "560px") {
  const root = document.getElementById("app-modal-root");
  if (!root) return;
  root.innerHTML = `<div class="modal-overlay" onclick="if(event.target===this)closeAppModal()"><div class="modal-box" style="max-width:${maxWidth};"><div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><button class="btn3d btn-red" style="padding:4px 10px;font-size:12px;" onclick="closeAppModal()">✖</button></div>${innerHtml}</div></div>`;
}

function applyAiAssistantVisibility() {
  const aiEnabled = ACTIVE_STORE?.aiAssistant?.enabled !== false;
  document.querySelectorAll(".ai-bubble").forEach(b => {
    if (b.id !== "gm-robot-bubble") {
      b.style.display = aiEnabled ? "" : "none";
    }
  });
  const w = document.getElementById("ai-chat-win");
  if (w && !aiEnabled) w.classList.add("hidden");
}

function openAppDownloadModal() {
  const links = getStoreAppLinks();
  const storeTitle = CURRENT_LANG === "ar" ? (ACTIVE_STORE?.nameAr || "") : (ACTIVE_STORE?.nameEn || ACTIVE_STORE?.nameAr || "");
  const cardBtn = (plat, svg, label, bg, badge) => {
    const url = links[plat];
    const inner = `<div style="display:flex;align-items:center;gap:12px;width:100%;justify-content:space-between;"><div style="display:flex;align-items:center;gap:10px;">${svg}<div style="text-align:start;"><div style="font-weight:800;font-size:14px;">${label}</div><small style="opacity:.85;font-size:11px;">${url ? t("directDownload") : badge}</small></div></div><span>⬇️</span></div>`;
    if (url) {
      return `<a href="${url}" target="_blank" rel="noopener" download class="btn3d" style="background:${bg};text-decoration:none;width:100%;padding:14px 16px;">${inner}</a>`;
    }
    return `<button type="button" onclick="handleDirectPlatformDownload('${plat}')" class="btn3d" style="background:${bg};width:100%;padding:14px 16px;">${inner}</button>`;
  };
  openAppModal(`
    <div style="text-align:center;">
      <h2 style="margin-top:0;color:var(--accent);">${t("downloadAppTitle")}</h2>
      <p style="color:var(--muted);font-size:13px;margin-bottom:16px;"><strong>${storeTitle}</strong> — ${t("downloadAppSub")}</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${cardBtn("ios", PLATFORM_SVGS.apple, t("downloadIos"), "linear-gradient(135deg,#1e293b,#0f172a)", "IPA")}
        ${cardBtn("android", PLATFORM_SVGS.android, t("downloadAndroid"), "linear-gradient(135deg,#16a34a,#15803d)", "APK")}
        ${cardBtn("windows", PLATFORM_SVGS.windows, t("downloadWindows"), "linear-gradient(135deg,#0284c7,#1d4ed8)", "EXE")}
      </div>
    </div>
  `);
}


function openCustomerRefundModal(oid) {
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  openAppModal(`
    <h3 style="margin-top:0;color:var(--purple);">↩️ تقديم طلب إرجاع للطلب (${o.id})</h3>
    <p style="font-size:13px;color:var(--muted);">سيتم إرسال طلب الإرجاع للمدير العام للمراجعة واتخاذ القرار.</p>
    <label>سبب الإرجاع *</label>
    <textarea id="cust-ref-reason" rows="3" placeholder="اكتب سبب الإرجاع أو التعويض بالتفصيل..."></textarea>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button class="btn3d btn-green" onclick="submitCustomerRefundRequest('${o.id}')">📤 إرسال طلب الإرجاع</button>
      <button class="btn3d btn-slate" onclick="openCustomerProfileModal()">↩️ رجوع</button>
    </div>
  `);
}

async function submitCustomerRefundRequest(oid) {
  const reason = (document.getElementById("cust-ref-reason")?.value || "").trim();
  if (!reason) return show3DAlert("تنبيه", "يرجى كتابة سبب الإرجاع.", "warning");
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  ACTIVE_STORE.refundRequests = ACTIVE_STORE.refundRequests || [];
  ACTIVE_STORE.refundRequests.unshift({
    requestId: "REF-" + Date.now(),
    orderId: o.id,
    customerId: CURRENT_USER?.id || o.customerId,
    customerName: CURRENT_USER?.name || o.customerName,
    customerPhone: CURRENT_USER?.phone || o.customerPhone,
    total: Number(o.subtotal || 0) + Number(o.deliveryFee || 0),
    reason,
    status: "pending",
    createdAt: new Date().toISOString()
  });
  await saveState(ACTIVE_STORE);
  closeAppModal();
  show3DAlert("تم الإرسال", "تم إرسال طلب الإرجاع للمدير العام للمراجعة.", "success");
}


async function checkAndShowVipUpgradePopup() {
  if (!CURRENT_USER || !ACTIVE_STORE || CURRENT_USER.role !== "customer") return;
  if (typeof isUserVip === "function" && isUserVip(CURRENT_USER, ACTIVE_STORE) && !CURRENT_USER.vipPopupShown) {
    CURRENT_USER.vipPopupShown = true;
    CURRENT_USER.vipPopupPending = false;
    try { await saveState(ACTIVE_STORE); } catch (e) {}
    const isEn = CURRENT_LANG === "en";
    const root = document.getElementById("app-modal-root");
    if (!root) return;
    root.innerHTML = `
      <div class="modal-overlay" onclick="if(event.target===this)closeAppModal()">
        <div class="modal-box" style="max-width:460px;text-align:center;border:2px solid #f59e0b;box-shadow:0 0 36px rgba(245,158,11,0.45);">
          <div style="font-size:56px;margin-bottom:8px;">👑🔥</div>
          <h2 style="margin:0 0 10px;color:#fbbf24;">${isEn ? "Congratulations!" : "تهانينا!"}</h2>
          <p style="font-size:16px;font-weight:800;line-height:1.7;color:#f8fafc;">
            ${isEn
              ? "Your account has been upgraded to VIP Member! Thank you for shopping with us."
              : "تم ترقية حسابك إلى عميل مميز VIP — شكراً لتسوقك معنا!"}
          </p>
          <button class="btn3d btn-gold" style="margin-top:14px;padding:10px 26px;font-size:14px;" onclick="closeAppModal()">✨ ${isEn ? "Awesome!" : "شكراً لكم"}</button>
        </div>
      </div>`;
  }
}

function openMyOrdersModal() {
  if (!CURRENT_USER || !ACTIVE_STORE) {
    return show3DAlert("تسجيل الدخول مطلوب", "يرجى تسجيل الدخول أولاً لعرض طلباتك.", "info");
  }
  const u = CURRENT_USER;
  const myOrders = (ACTIVE_STORE.orders || []).filter(o =>
    o.customerId === u.id ||
    (u.email && o.customerEmail && o.customerEmail.toLowerCase() === u.email.toLowerCase()) ||
    (u.phone && o.customerPhone && o.customerPhone === u.phone) ||
    (u.name && o.customerName === u.name)
  ).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const statusMeta = (o) => {
    if (o.status === "cancelled") return { label: "ملغي", cls: "badge-bad", step: 0, icon: "❌" };
    if (o.status === "refunded") return { label: "مرتجع (Refunded)", cls: "badge-bad", step: 0, icon: "↩️" };
    if (o.status === "delivered") return { label: "تم التسليم", cls: "badge-ok", step: 3, icon: "✅" };
    if (o.status === "ready_for_delivery" || o.status === "approved") return { label: "جاهز / جاري التوصيل", cls: "badge-warn", step: 2, icon: "🚚" };
    return { label: "قيد الانتظار والمراجعة", cls: "badge-warn", step: 1, icon: "⏳" };
  };

  const rowsHtml = myOrders.length ? myOrders.map(o => {
    const st = statusMeta(o);
    const total = Number(o.subtotal || 0) + Number(o.deliveryFee || 0);
    const itemsStr = (o.items || []).map(i => `${CURRENT_LANG === "en" ? (i.nameEn || i.nameAr) : i.nameAr} × ${i.qty}`).join("، ");
    const stepBar = st.step > 0 ? `
      <div style="display:flex;gap:6px;align-items:center;margin:8px 0;font-size:11px;">
        <span style="padding:3px 8px;border-radius:8px;background:${st.step>=1?"#0284c7":"rgba(148,163,184,0.2)"};color:#fff;">1. طلب جديد</span>
        <span>→</span>
        <span style="padding:3px 8px;border-radius:8px;background:${st.step>=2?"#d97706":"rgba(148,163,184,0.2)"};color:#fff;">2. جاهز للتوصيل</span>
        <span>→</span>
        <span style="padding:3px 8px;border-radius:8px;background:${st.step>=3?"#16a34a":"rgba(148,163,184,0.2)"};color:#fff;">3. تم التسليم</span>
      </div>` : "";
    return `
      <div class="glass3d" style="margin-bottom:10px;padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <strong style="color:var(--accent);">${o.id}</strong>
            <small style="color:var(--muted);margin-inline-start:8px;">📦 تتبع: ${o.trackingNumber || "-"}</small>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge ${st.cls}">${st.icon} ${st.label}</span>
            <span class="badge ${o.paymentConfirmed ? "badge-ok" : "badge-warn"}">${o.paymentConfirmed ? "💰 مدفوع" : "⏳ غير مدفوع"}</span>
          </div>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-top:6px;">
          📅 ${new Date(o.createdAt).toLocaleString(CURRENT_LANG === "en" ? "en-US" : "ar-JO")} | 🛒 ${itemsStr}
        </div>
        ${stepBar}
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;">
          <strong style="color:var(--gold);">الإجمالي: ${formatPrice(total, CURRENT_LANG)}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn3d btn-blue" style="padding:4px 10px;" onclick="printHTMLWindow(buildInvoiceHTML(ACTIVE_STORE, ACTIVE_STORE.orders.find(x=>x.id==='${o.id}'), 'A4'))">🖨️ الفاتورة</button>
          </div>
        </div>
      </div>`;
  }).join("") : `<div class="glass3d" style="text-align:center;color:var(--muted);padding:20px;">لا توجد طلبات مسجلة في حسابك بعد.</div>`;

  openAppModal(`
    <h3 style="margin-top:0;color:var(--gold);">📦 طلباتي وتتبع حالة الطلبات (${myOrders.length})</h3>
    <div style="max-height:68vh;overflow-y:auto;">${rowsHtml}</div>
  `, "680px");
}
