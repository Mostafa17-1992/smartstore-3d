/**
 * SmartStore 3D - GM & Employee Dashboard (All 21 3D Symbolic Sections - Audited & Enhanced)
 */
let ACTIVE_DASH_TAB = "products";

const DASH_BUTTONS = [
  { id: "products", icon: "📦", labelAr: "إضافة وتعديل المنتجات", labelEn: "Products" },
  { id: "emp_requests", icon: "📨", labelAr: "طلبات الموظفين", labelEn: "Staff Requests" },
  { id: "pending_orders", icon: "⏳", labelAr: "الطلبات المعلقة", labelEn: "Pending Orders" },
  { id: "rejected_orders", icon: "🚫", labelAr: "الطلبات المرفوضة", labelEn: "Rejected Orders" },
  { id: "confirm_delivery", icon: "🚚", labelAr: "تأكيد استلام الطلب", labelEn: "Delivery Confirm" },
  { id: "all_orders", icon: "🧾", labelAr: "كل الطلبات", labelEn: "All Orders" },
  { id: "refunds", icon: "↩️", labelAr: "الإرجاع (Refund)", labelEn: "Refunds" },
  { id: "customers", icon: "👥", labelAr: "معلومات العملاء", labelEn: "Customers" },
  { id: "cat_countries", icon: "🌍", labelAr: "التصنيفات والدول", labelEn: "Categories & Countries" },
  { id: "users", icon: "🛡️", labelAr: "المستخدمون والصلاحيات", labelEn: "Users & Roles" },
  { id: "user_categories", icon: "🏷️", labelAr: "فئات-صلاحيات للمستخدمين", labelEn: "User Categories & Permissions" },
  { id: "my_profile", icon: "👤", labelAr: "ملفي", labelEn: "My Profile" },
  { id: "ticker", icon: "📰", labelAr: "الشريط الإخباري", labelEn: "News Ticker" },
  { id: "store_info", icon: "🏪", labelAr: "معلومات المتجر", labelEn: "Store Info" },
  { id: "app_links", icon: "📲", labelAr: "روابط التطبيقات", labelEn: "App Links" },
  { id: "reports", icon: "📊", labelAr: "التقارير ونهاية اليوم", labelEn: "Reports" },
  { id: "purchases_inv", icon: "📥", labelAr: "المشتريات والمخزون", labelEn: "Purchases & Stock" },
  { id: "product_costs", icon: "💲", labelAr: "التكلفة", labelEn: "Product Costs" },
  { id: "database", icon: "💾", labelAr: "قاعدة البيانات (.ssdb)", labelEn: "Database" },
  { id: "buy_plan", icon: "💎", labelAr: "شراء خطة / اشتراك", labelEn: "Buy Plan" },
  { id: "sys_update", icon: "🔄", labelAr: "تحديث النظام (.ssupd)", labelEn: "System Update" },
  { id: "payment_methods", icon: "💳", labelAr: "طرق الدفع", labelEn: "Payment Methods" },
  { id: "delivery", icon: "🗺️", labelAr: "التوصيل والمدن", labelEn: "Delivery Fees" },
  { id: "invoices", icon: "🖨️", labelAr: "الفواتير والنماذج (25+)", labelEn: "Invoices" },
  { id: "barcode_gen", icon: "🏁", labelAr: "إنشاء باركود", labelEn: "Barcode Generator" },
  { id: "ai_assistant", icon: "🤖", labelAr: "المساعد الذكي", labelEn: "AI Assistant" },
  { id: "review_approvals", icon: "⭐", labelAr: "التقييمات", labelEn: "Reviews" },
  { id: "whatsapp_orders", icon: WA_ICON_SVG, labelAr: "طلب عن طريق WhatsApp", labelEn: "WhatsApp Settings" },
  { id: "whatsapp_order_mgmt", icon: WA_ICON_SVG, labelAr: "WhatsApp Order", labelEn: "WhatsApp Order" },
  { id: "my_ads", icon: "📢", labelAr: "إعلاناتي وأرباحها", labelEn: "My Ads" },
  { id: "themes_mgr", icon: "🎨", labelAr: "الثيمات والقوالب", labelEn: "Themes & Templates" },
  { id: "coupons_loyalty", icon: "🎟️", labelAr: "الكوبونات والولاء", labelEn: "Coupons & Loyalty" }
];

const ALL_PERMISSIONS = DASH_BUTTONS.map(b => ({ id: b.id, labelAr: `${b.icon} ${b.labelAr}`, labelEn: `${b.icon} ${b.labelEn}` }));


function selectDashTab(tabId) {
  window.__DASH_SCROLL_PENDING = true;
  ACTIVE_DASH_TAB = tabId;
  renderDashboard();
  if (typeof smartAutoScrollTo === "function") {
    setTimeout(() => smartAutoScrollTo("dash-content-area"), 60);
  }
  if (["whatsapp_order_mgmt", "pending_orders", "all_orders", "review_approvals"].includes(tabId)) {
    refreshActiveStoreFromCloud();
  }
}

function toggleDashboardView(showDash) {
  if (showDash && (!CURRENT_USER || CURRENT_USER.role === "customer")) {
    return show3DAlert("غير مصرح", "لوحة التحكم مخصصة للمدير العام والموظفين فقط.", "error");
  }
  document.getElementById("storefront-view").classList.toggle("hidden", showDash);
  document.getElementById("dashboard-view").classList.toggle("hidden", !showDash);
  if (showDash) {
    renderDashboard();
    refreshActiveStoreFromCloud();
    if (typeof smartAutoScrollTo === "function") smartAutoScrollTo("dashboard-view");
  } else {
    if (typeof smartAutoScrollTo === "function") smartAutoScrollTo("storefront-view");
  }
}

function isStoreSubscriptionValid() {
  return ACTIVE_STORE.active && new Date(ACTIVE_STORE.expiresAt) >= new Date();
}

async function activateManualKey() {
  const key = document.getElementById("manual-license-key").value.trim();
  if (!validateLicenseKey(key, ACTIVE_STORE.storeId)) {
    return show3DAlert("مفتاح غير صالح", "رمز التفعيل لا يتطابق مع معرّف المتجر (" + ACTIVE_STORE.storeId + ").", "error");
  }
  ACTIVE_STORE.active = true;
  ACTIVE_STORE.licenseKey = key;
  ACTIVE_STORE.expiresAt = new Date(Date.now() + 90 * 86400000).toISOString();
  await saveState(ACTIVE_STORE);
  renderDashboard();
  show3DAlert("تم التفعيل!", "تم تفعيل المتجر بنجاح وفتح كافة أزرار لوحة التحكم.", "success");
}

function renderDashboard() {
  if (typeof updateNotificationBellUI === "function") updateNotificationBellUI();
  const valid = isStoreSubscriptionValid();
  if (!valid && ACTIVE_DASH_TAB !== "buy_plan") ACTIVE_DASH_TAB = "buy_plan";

  document.getElementById("dash-role-label").textContent = CURRENT_USER.role === "gm"
    ? (CURRENT_LANG === "ar" ? "المدير العام" : "General Manager")
    : (CURRENT_LANG === "ar" ? "الموظف" : "Employee");

  document.getElementById("dash-license-status").innerHTML = `
    Store ID: <strong style="color:var(--accent);">${ACTIVE_STORE.storeId}</strong> |
    ${CURRENT_LANG==="ar"?"الاشتراك":"Plan"}: <strong>${ACTIVE_STORE.planName}</strong> |
    ${CURRENT_LANG==="ar"?"الحالة":"Status"}: <span class="badge ${valid?"badge-ok":"badge-bad"}">${valid?(CURRENT_LANG==="ar"?"مفعّل":"Active"):(CURRENT_LANG==="ar"?"منتهي الصلاحية / موقوف":"Expired / Suspended")}</span> |
    ${CURRENT_LANG==="ar"?"ينتهي في":"Expires"}: ${new Date(ACTIVE_STORE.expiresAt).toLocaleDateString(CURRENT_LANG==="ar"?"ar-JO":"en-US")}
  `;

  const grid = document.getElementById("dash-buttons-grid");
  const isEmp = CURRENT_USER.role === "employee";
  const perms = typeof getEffectiveUserPermissions === 'function' ? getEffectiveUserPermissions(CURRENT_USER, ACTIVE_STORE) : (CURRENT_USER.permissions || []);

  grid.innerHTML = DASH_BUTTONS.map(b => {
    const allowedBySub = valid || b.id === "buy_plan";
    let empBlocked = false;
    if (isEmp && !perms.includes("all") && b.id !== "my_profile") {
      empBlocked = !perms.includes(b.id);
    }
    const disabled = !allowedBySub || empBlocked;
    return `<button class="dash-btn ${ACTIVE_DASH_TAB===b.id?"active":""}" ${disabled?"disabled":""} onclick="selectDashTab('${b.id}')">
      <span class="dash-icon">${b.icon}</span>
      <span style="font-size:12px;font-weight:700;">${CURRENT_LANG==="ar"?b.labelAr:b.labelEn}</span>
    </button>`;
  }).join("");

  renderDashTabContent();
  if (typeof translateDomForLang === "function") translateDomForLang(document.getElementById("dashboard-view"), CURRENT_LANG);
}

function renderDashTabContent() {
  setTimeout(() => { const b = document.getElementById("dash-content-area"); if (b && typeof translateDomForLang === "function" && CURRENT_LANG === "en") translateDomForLang(b, "en"); }, 10);
  const box = document.getElementById("dash-content-area");
  const isEmp = CURRENT_USER.role === "employee";

  switch (ACTIVE_DASH_TAB) {
    case "products": {
      const catOpts = ACTIVE_STORE.categories.map(c => `<option value="${c.id}">${CURRENT_LANG==="en"?(c.nameEn||c.nameAr):c.nameAr}</option>`).join("");
      const prodRows = ACTIVE_STORE.products.map((p, idx) => `
        <tr>
          <td>${p.id}</td><td>${CURRENT_LANG==="en"?(p.nameEn||p.nameAr):p.nameAr}</td><td>${p.price} / ${p.discountPrice||"-"}</td><td>${p.stock}</td>
          <td style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn3d btn-blue" style="padding:5px 10px;" onclick="editProductForm(${idx})">✏️ تعديل</button>
            ${!isEmp ? `<button class="btn3d btn-red" style="padding:5px 10px;" onclick="deleteProduct(${idx})">🗑️ حذف</button>` : ""}
          </td>
        </tr>`).join("");

      const allReviews = [];
      ACTIVE_STORE.products.forEach((p, pIdx) => {
        (p.reviews || []).forEach((r, rIdx) => {
          allReviews.push({ pIdx, rIdx, prodName: p.nameAr, ...r });
        });
      });

      const revRows = allReviews.map(r => `
        <tr>
          <td>${r.prodName}</td><td>${r.userName}</td><td>${"⭐".repeat(r.rating)}</td>
          <td>${r.comment}</td>
          <td><span class="badge ${r.approved?"badge-ok":"badge-warn"}">${r.approved?"معتمد":"بانتظار الموافقة"}</span></td>
          <td style="display:flex;gap:5px;">
            ${!isEmp ? `<button class="btn3d btn-green" style="padding:4px 8px;" onclick="toggleReviewApprove(${r.pIdx},${r.rIdx},true)">✅ نشر</button>
            <button class="btn3d btn-red" style="padding:4px 8px;" onclick="toggleReviewApprove(${r.pIdx},${r.rIdx},false)">🚫 حجب</button>` : "-"}
          </td>
        </tr>`).join("");

      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📦 إدارة المنتجات والمراجعات</h3>
        <div style="margin-bottom:10px;padding:8px 12px;border-radius:10px;background:rgba(56,189,248,0.12);font-size:13px;">
          📊 عدد المنتجات المسموح في باقتك: <strong>${ACTIVE_STORE.products.length} / ${Number(ACTIVE_STORE.maxProducts) < 0 ? "غير مقيد ♾️" : (ACTIVE_STORE.maxProducts || 240)}</strong>
        </div>
        <div class="grid2">
          <div>
            <label>ID المنتج (تلقائي قابل للتعديل)</label><input id="p-id" value="PRD-${Math.floor(1000+Math.random()*9000)}" />
            <label>الباركود (اختياري)</label><input id="p-bar" />
            <label>اسم المنتج (عربي) *</label><input id="p-ar" />
            <label>اسم المنتج (إنجليزي) *</label><input id="p-en" />
            <label>التصنيف</label><select id="p-cat">${catOpts}</select>
          </div>
          <div>
            <label>السعر الأصلي (د.أ) *</label><input id="p-price" type="number" step="0.01" />
            <label>السعر بعد الخصم (اختياري)</label><input id="p-dprice" type="number" step="0.01" />
            <label>مناسبة الخصم</label><input id="p-docc" placeholder="مثال: عروض رمضان" />
            <label>تاريخ انتهاء الخصم (اتركه فارغاً ليبقى مستمراً)</label><input id="p-dend" type="datetime-local" />
            <label>نوع المنتج</label>
            <select id="p-type" onchange="toggleProductTypePanels()"><option value="standard">منتج افتراضي</option><option value="multi">متعدد الخيارات (قياس/لون)</option><option value="customize">منتج Customize</option></select>
          </div>
        </div>
        <div class="grid2">
          <div><label>صورة الغلاف (القياس المناسب: 800×800px)</label><input type="file" id="p-cover" accept="image/*" /></div>
          <div><label>صور إضافية (حد أقصى 5)</label><input type="file" id="p-extra" accept="image/*" multiple /></div>
        </div>
        <div id="p-multi-panel" class="hidden" style="margin-top:10px;padding:12px;border:1px solid var(--accent);border-radius:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📏 خيارات القياس واللون المتعددة:</strong>
            <button type="button" class="btn3d btn-blue" style="padding:5px 12px;" onclick="addVariantRow()">➕ إضافة قياس ولون</button>
          </div>
          <div id="p-variants-list" style="margin-top:8px;display:flex;flex-direction:column;gap:6px;"></div>
        </div>
        <div id="p-custom-hint" class="hidden" style="margin-top:10px;padding:10px;border:1px dashed var(--gold);border-radius:12px;color:var(--gold);font-size:13px;">
          🎨 <strong>منتج Customize:</strong> سيظهر زر "رفع تصميمك الخاص" للزبون في صفحة المنتج مع تلميح القياس المناسب (1000×1000px PNG/JPG).
        </div>
        <div class="grid2">
          <div><label>تفاصيل المنتج (عربي)</label><textarea id="p-desc-ar" rows="2" placeholder="اكتب مواصفات وتفاصيل المنتج..."></textarea></div>
          <div><label>تفاصيل المنتج (إنجليزي)</label><textarea id="p-desc-en" rows="2" placeholder="Product details in English..."></textarea></div>
        </div>
        <label>الكمية في المخزون</label><input id="p-stock" type="number" value="10" />
        <input type="hidden" id="p-edit-idx" value="-1" />
        <button id="p-save-btn" class="btn3d btn-green" style="margin-top:12px;" onclick="saveProductAction()">${isEmp ? "📨 إرسال طلب نشر للمدير العام" : "💾 نشر / حفظ المنتج"}</button>
        <h4 style="margin-top:20px;color:var(--gold);">قائمة المنتجات</h4>
        <table><thead><tr><th>ID</th><th>الاسم</th><th>السعر/الخصم</th><th>المخزون</th><th>إجراءات</th></tr></thead><tbody>${prodRows}</tbody></table>
        <h4 style="margin-top:20px;color:var(--accent);">⭐ مراجعة تقييمات وتعليقات الزبائن</h4>
        <table><thead><tr><th>المنتج</th><th>العميل</th><th>التقييم</th><th>التعليق</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>${revRows || '<tr><td colspan="6">لا توجد تعليقات</td></tr>'}</tbody></table>
      `;
      break;
    }
    case "emp_requests": {
      const reqs = ACTIVE_STORE.employeeRequests || [];
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📨 طلبات الموظفين (نشر منتجات ورفض طلبات)</h3>
        <table><thead><tr><th>النوع</th><th>الموظف</th><th>التفاصيل</th><th>الحالة</th><th>إجراء المدير</th></tr></thead>
        <tbody>${reqs.map((r, i) => `
          <tr>
            <td>${r.type==="product"?"نشر منتج":"رفض طلب زبون"}</td>
            <td>${r.staffName}</td>
            <td>${r.summary} ${r.reason?`<br><small style="color:var(--gold);">السبب: ${r.reason}</small>`:""}</td>
            <td>${r.status}</td>
            <td>${!isEmp && r.status==="pending" ? `<button class="btn3d btn-green" onclick="decideEmpReq(${i},'approved')">قبول</button> <button class="btn3d btn-red" onclick="decideEmpReq(${i},'rejected')">رفض</button>` : (r.gmReply||"-")}</td>
          </tr>`).join("") || '<tr><td colspan="5">لا توجد طلبات موظفين</td></tr>'}</tbody></table>`;
      break;
    }
    case "pending_orders": {
      const list = ACTIVE_STORE.orders.filter(o => o.status === "pending");
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--gold);">⏳ الطلبات المعلقة</h3>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الدفع</th><th>الإجمالي</th><th>إجراءات</th></tr></thead>
        <tbody>${list.map(o => `
          <tr data-order-id="${o.id}">
            <td>${o.id}</td><td>${o.customerName} (${o.city})</td>
            <td>${o.paymentMethod.toUpperCase()} ${o.paymentConfirmed?"✅":"⚠️ بانتظار التأكيد"}</td>
            <td>${(o.subtotal+o.deliveryFee).toFixed(2)} د.أ</td>
            <td style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="btn3d btn-slate" style="padding:4px 8px;font-size:11px;" onclick="previewOrderInvoice('${o.id}')">👁️ معاينة</button>
              <button class="btn3d btn-blue" style="padding:4px 8px;font-size:11px;" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة</button>
              <button class="btn3d btn-purple" style="padding:4px 8px;font-size:11px;" onclick="printOrderInvoice('${o.id}','A4')">📄 PDF</button>
              ${!o.paymentConfirmed ? `<button class="btn3d btn-green" style="padding:4px 8px;font-size:11px;" onclick="markOrderPaid('${o.id}')">✅ تم الدفع</button>` : ""}
              <button class="btn3d btn-gold" style="padding:4px 8px;font-size:11px;" onclick="acceptPendingOrder('${o.id}')">📦 جاهز للتوصيل</button>
              <button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="cancelOrderAction('${o.id}')">❌ ملغي</button>
              <button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="openRejectOrderModal('${o.id}')">🚫 رفض</button>
            </td>
          </tr>`).join("") || '<tr><td colspan="5">لا توجد طلبات معلقة</td></tr>'}</tbody></table>`;
      break;
    }
    case "rejected_orders": {
      const list = ACTIVE_STORE.orders.filter(o => o.status === "rejected");
      const rejCounts = {};
      list.forEach(o => { rejCounts[o.customerName] = (rejCounts[o.customerName] || 0) + 1; });
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--red);">🚫 الطلبات المرفوضة</h3>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>السبب</th><th>إجراءات</th></tr></thead>
        <tbody>${list.map(o => `
          <tr>
            <td>${o.id}</td><td>${o.customerName}</td><td>${o.rejectReason||"-"}</td>
            <td style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn3d btn-slate" style="padding:5px 9px;" onclick="previewOrderInvoice('${o.id}')">👁️ عرض</button>
              <button class="btn3d btn-purple" style="padding:5px 9px;" onclick="showWhoActionModal('${o.id}')">🕵️ Who Action</button>
              <button class="btn3d btn-blue" style="padding:5px 9px;" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة</button>
              ${!isEmp ? `<button class="btn3d btn-red" style="padding:5px 9px;" onclick="blockCustomer('${o.customerId}')">⛔ حجب الزبون</button>` : ""}
            </td>
          </tr>`).join("") || '<tr><td colspan="4">لا توجد طلبات مرفوضة</td></tr>'}</tbody></table>
        <h4 style="margin-top:18px;color:var(--gold);">📊 عدد الطلبات المرفوضة لكل زبون</h4>
        <table><thead><tr><th>اسم الزبون</th><th>عدد الطلبات المرفوضة</th></tr></thead>
        <tbody>${Object.entries(rejCounts).map(([n,c])=>`<tr><td>${n}</td><td><strong>${c}</strong></td></tr>`).join("") || '<tr><td colspan="2">لا يوجد</td></tr>'}</tbody></table>`;
      break;
    }
    case "confirm_delivery": {
      const list = ACTIVE_STORE.orders.filter(o => o.status === "approved_delivery");
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--green);">🚚 قائمة تأكيد استلام الطلب</h3>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>التوصيل (د.أ)</th><th>الدفع</th><th>إجراءات</th></tr></thead>
        <tbody>${list.map(o => `
          <tr>
            <td>${o.id}</td><td>${o.customerName}</td>
            <td><input type="number" value="${o.deliveryFee}" style="width:80px;margin:0;" onchange="updateOrderDeliveryFee('${o.id}',this.value)" /></td>
            <td>${o.paymentConfirmed?"✅ مدفوع":"⚠️ غير مؤكد"}</td>
            <td style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="btn3d btn-slate" style="padding:4px 8px;font-size:11px;" onclick="previewOrderInvoice('${o.id}')">👁️ معاينة</button>
              ${!o.paymentConfirmed ? `<button class="btn3d btn-green" style="padding:4px 8px;font-size:11px;" onclick="markOrderPaid('${o.id}', true)">💰 تأكيد الدفع</button>` : ""}
              <button class="btn3d btn-gold" style="padding:4px 8px;font-size:11px;" onclick="confirmOrderDelivered('${o.id}')">🚚 تأكيد الاستلام</button>
              <button class="btn3d btn-blue" style="padding:4px 8px;font-size:11px;" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة</button>
              <button class="btn3d btn-purple" style="padding:4px 8px;font-size:11px;" onclick="printOrderInvoice('${o.id}','80mm')">🧾 حرارية</button>
              <button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="cancelOrderAction('${o.id}')">❌ ملغي</button>
            </td>
          </tr>`).join("") || '<tr><td colspan="5">لا توجد طلبات قيد التوصيل</td></tr>'}</tbody></table>`;
      break;
    }
    case "all_orders": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🧾 كل الطلبات</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="all-ord-q" placeholder="ابحث برقم الطلب أو اسم العميل..." oninput="filterAllOrdersDashTable()" style="max-width:340px;margin:0;" />
          <button class="btn3d btn-blue" onclick="filterAllOrdersDashTable()">🔍 بحث</button>
        </div>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>الفاتورة</th></tr></thead>
        <tbody id="all-ord-tbody"></tbody></table>`;
      setTimeout(() => {
        filterAllOrdersDashTable();
        const el = document.getElementById("all-ord-q");
        if (el && typeof setupSmartSearchDropdown === "function") {
          setupSmartSearchDropdown(el, () => (ACTIVE_STORE.orders || []).map(o => ({
            label: `${o.id} — ${o.customerName}`,
            sub: `${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} د.أ`,
            value: o.id
          })), () => filterAllOrdersDashTable());
        }
      }, 10);
      break;
    }
    case "refunds": {
      const rq = (document.getElementById("refund-ord-q")?.value || "").toLowerCase();
      const eligible = (ACTIVE_STORE.orders || []).filter(o =>
        o.status !== "cancelled" && o.status !== "refunded" &&
        (!rq || o.id.toLowerCase().includes(rq) || (o.trackingNumber || "").toLowerCase().includes(rq) || (o.customerName || "").toLowerCase().includes(rq) || (o.customerPhone || "").includes(rq))
      );
      const reqs = ACTIVE_STORE.refundRequests || [];
      box.innerHTML = `
        <h3 style="margin-top:0;color:#c084fc;">↩️ إدارة الإرجاع (Refund)</h3>
        <div class="glass3d" style="margin-bottom:16px;">
          <h4 style="margin-top:0;color:var(--accent);">1️⃣ عمل طلب إرجاع من الإدارة (غير محتسب بالتقارير)</h4>
          <input id="refund-ord-q" placeholder="🔍 ابحث برقم الطلب أو التتبع أو اسم العميل أو الهاتف..." value="${rq}" oninput="renderDashTabContent()" style="max-width:420px;" />
          <label>سبب الإرجاع *</label>
          <input id="refund-reason-inp" placeholder="مثال: استبدال / عيب مصنعي / رغبة العميل..." />
          <table style="margin-top:10px;">
            <thead><tr><th>تحديد</th><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
            <tbody>${eligible.map(o => `<tr>
              <td><input type="checkbox" class="refund-chk" value="${o.id}" style="width:auto;" /></td>
              <td>${o.id}</td><td>${o.customerName} (${o.customerPhone || "-"})</td>
              <td>${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} د.أ</td>
              <td>${o.paymentConfirmed ? "مدفوع ✅" : "معلق ⏳"}</td>
            </tr>`).join("") || '<tr><td colspan="5">لا توجد طلبات مطابقة</td></tr>'}</tbody>
          </table>
          <button class="btn3d btn-purple" style="margin-top:10px;" onclick="processAdminRefund()">↩️ تأكيد إرجاع الطلبات المحددة</button>
        </div>

        <div class="glass3d">
          <h4 style="margin-top:0;color:var(--gold);">2️⃣ طلبات الإرجاع المقدمة من الزبائن (قرار المدير العام)</h4>
          <table>
            <thead><tr><th>رقم الطلب</th><th>العميل</th><th>السبب</th><th>المبلغ</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>${reqs.map(r => `<tr>
              <td>${r.orderId}</td>
              <td>${r.customerName} (${r.customerPhone || "-"})</td>
              <td>${r.reason}</td>
              <td>${Number(r.total || 0).toFixed(2)} د.أ</td>
              <td>${r.status === "approved" ? "مؤكد ↩️" : r.status === "rejected" ? "مرفوض ❌" : "بانتظار القرار ⏳"}</td>
              <td style="display:flex;gap:4px;flex-wrap:wrap;">
                <button class="btn3d btn-slate" style="padding:4px 8px;font-size:11px;" onclick="previewRefundRequestModal('${r.requestId}')">👁️ معاينة</button>
                ${!isEmp && r.status === "pending" ? `
                  <button class="btn3d btn-green" style="padding:4px 8px;font-size:11px;" onclick="decideRefundRequest('${r.requestId}', 'approved')">✅ تأكيد</button>
                  <button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="decideRefundRequest('${r.requestId}', 'rejected')">❌ إلغاء</button>
                ` : ""}
              </td>
            </tr>`).join("") || '<tr><td colspan="6">لا توجد طلبات إرجاع من الزبائن حالياً</td></tr>'}</tbody>
          </table>
        </div>

        <div class="glass3d" style="margin-top:16px;">
          <h4 style="margin-top:0;color:var(--red);">3️⃣ الطلبات الملغية (${(ACTIVE_STORE.orders || []).filter(o => o.status === "cancelled").length})</h4>
          <table>
            <thead><tr><th>رقم الطلب</th><th>وقت الطلب</th><th>اسم العميل</th><th>المنتجات</th><th>القيمة</th><th>سبب الإلغاء</th><th>تفاصيل</th></tr></thead>
            <tbody>${(ACTIVE_STORE.orders || []).filter(o => o.status === "cancelled").map(o => `<tr>
              <td><strong>${o.id}</strong>${o.wasPaidBeforeCancel ? '<br><small style="color:var(--gold);">(كان مدفوعاً)</small>' : ''}</td>
              <td><small>${new Date(o.createdAt).toLocaleString("ar-JO")}</small></td>
              <td>${o.customerName}</td>
              <td><small>${(o.items || []).map(i => `${i.nameAr} × ${i.qty || 1}`).join("<br>")}</small></td>
              <td><strong>${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} د.أ</strong></td>
              <td>${o.cancelReason || "إلغاء إداري"}</td>
              <td><button class="btn3d btn-blue" style="padding:4px 9px;font-size:11px;" onclick="openCancelledOrderDetailsModal('${o.id}')">👁️ تفاصيل</button></td>
            </tr>`).join("") || '<tr><td colspan="7">لا توجد طلبات ملغية حالياً</td></tr>'}</tbody>
          </table>
        </div>`;
      break;
    }
    case "customers": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">👥 معلومات العملاء</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="cust-search-q" placeholder="ابحث باسم الزبون أو رقم ID أو الهاتف..." oninput="filterCustomersDashTable()" onkeydown="if(event.key==='Enter')filterCustomersDashTable()" style="max-width:300px;margin:0;" />
          <button class="btn3d btn-blue" onclick="filterCustomersDashTable()">🔍 بحث</button>
          <button class="btn3d btn-green" onclick="openRegisterModal()">➕ إضافة عميل جديد</button>
        </div>
        <table><thead><tr><th>ID</th><th>الاسم</th><th>الهاتف</th><th>المدينة</th><th>إجراءات</th></tr></thead>
        <tbody id="cust-dash-tbody"></tbody></table>`;
      setTimeout(() => {
        filterCustomersDashTable();
        const el = document.getElementById("cust-search-q");
        if (el && typeof setupSmartSearchDropdown === "function") {
          setupSmartSearchDropdown(el, () => (ACTIVE_STORE.users || []).filter(u => u.role === "customer").map(c => ({
            label: c.name || c.username,
            sub: `${c.id} | ${c.phone || ""}`,
            value: c.name || c.id
          })), () => filterCustomersDashTable());
        }
      }, 10);
      break;
    }
    case "cat_countries": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🌍 التصنيفات والدول المتاحة</h3>
        <div class="grid2">
          <div>
            <h4>التصنيفات</h4>
            <input id="new-cat-ar" placeholder="اسم التصنيف عربي" /><input id="new-cat-en" placeholder="اسم التصنيف إنجليزي" />
            <button class="btn3d btn-green" style="margin-top:8px;" onclick="addCategory()">➕ إضافة تصنيف</button>
            <ul style="list-style:none;padding:0;">${ACTIVE_STORE.categories.map((c, idx) => `<li style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border-col);"><span>${c.nameAr} / ${c.nameEn}</span><button class="btn3d btn-gold" style="padding:3px 10px;font-size:11px;" onclick="editCategoryModal(${idx})">✏️ تعديل</button></li>`).join("")}</ul>
          </div>
          <div>
            <h4>الدول المتاحة بالتسجيل (العربية مفعّلة افتراضياً)</h4>
            <div style="max-height:280px;overflow-y:auto;">
              ${ACTIVE_STORE.countries.map((c, i) => `<label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" style="width:auto;" ${c.enabled?"checked":""} onchange="ACTIVE_STORE.countries[${i}].enabled=this.checked;saveState(ACTIVE_STORE);" /> ${c.nameAr} (${c.region})</label>`).join("")}
            </div>
          </div>
        </div>`;
      break;
    }
    case "users": {
      const staff = ACTIVE_STORE.users.filter(u => u.role !== "customer");
      const cats = getStoreUserCategories(ACTIVE_STORE);
      const isGmUser = CURRENT_USER.role === "gm";
      const availCats = isGmUser ? cats : cats.filter(c => c.baseRole !== "gm");
      const firstCat = availCats[0] || cats[0];
      const grantable = Array.isArray(ACTIVE_STORE.grantablePermissions) ? ACTIVE_STORE.grantablePermissions : ALL_PERMISSIONS.map(p => p.id);
      const visiblePerms = isGmUser ? ALL_PERMISSIONS : ALL_PERMISSIONS.filter(p => grantable.includes(p.id));
      const defPerms = firstCat?.defaultPermissions || [];
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🛡️ المستخدمون والصلاحيات (المدير والموظفون)</h3>
        <div class="grid2">
          <input id="nu-user" placeholder="اسم المستخدم" /><input id="nu-pass" placeholder="كلمة المرور" />
          <input id="nu-name" placeholder="الاسم الكامل" />
          <select id="nu-cat" onchange="onNewUserCategoryChange()">
            ${availCats.map(c => `<option value="${c.id}">${c.nameEn} (${c.nameAr})</option>`).join("")}
          </select>
        </div>
        <div style="margin-top:10px;padding:10px;border:1px solid var(--border-col);border-radius:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <strong>تحديد صلاحيات أزرار لوحة التحكم للمستخدم الجديد ${!isGmUser ? '<small style="color:var(--gold);">(حسب الصلاحيات الممنوحة من المدير العام)</small>' : ''}:</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn3d btn-blue" style="padding:4px 10px;font-size:11px;" onclick="document.querySelectorAll('.nu-perm-chk').forEach(c=>c.checked=true)">✅ تفعيل الكل</button>
              <button type="button" class="btn3d btn-red" style="padding:4px 10px;font-size:11px;" onclick="document.querySelectorAll('.nu-perm-chk').forEach(c=>c.checked=false)">🚫 إيقاف الكل</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin-top:10px;">
            ${visiblePerms.map(p=>{
              const chk = defPerms.includes("all") || defPerms.includes(p.id);
              return `<label style="display:flex;align-items:center;gap:6px;margin:0;padding:6px;border:1px solid var(--border-col);border-radius:8px;cursor:pointer;"><input type="checkbox" class="nu-perm-chk" value="${p.id}" style="width:auto;margin:0;" ${chk?"checked":""} /> <span>${p.labelAr}</span></label>`;
            }).join("") || '<p style="color:var(--muted);">لم يحدد المدير العام صلاحيات قابلة للمنح بعد.</p>'}
          </div>
        </div>
        <button class="btn3d btn-green" style="margin-top:10px;" onclick="addStaffUser()">➕ إضافة مستخدم</button>
        <table><thead><tr><th>الاسم</th><th>المستخدم</th><th>الفئة / المستوى</th><th>إجراءات</th></tr></thead>
        <tbody>${staff.map(u => `<tr><td><div style="display:flex;align-items:center;gap:8px;"><img src="${getUserAvatarUrl(u, ACTIVE_STORE)}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;" /><span style="cursor:pointer;" onclick="openPublicUserProfile('${escUserHtml(u.id)}')">${renderStyledUserName(u, ACTIVE_STORE)}</span></div></td><td>${u.username}</td><td><span class="badge badge-ok">${escUserHtml(getUserLevelLabel(u, ACTIVE_STORE))}</span></td><td style="display:flex;gap:5px;"><button class="btn3d btn-gold" style="padding:5px 9px;" onclick="editStaffUserModal('${u.id}')">✏️ تعديل والصلاحيات</button> <button class="btn3d btn-red" style="padding:5px 9px;" onclick="deleteUser('${u.id}')">🗑️ حذف</button></td></tr>`).join("")}</tbody></table>`;
      break;
    }
    case "user_categories": {
      const cats = getStoreUserCategories(ACTIVE_STORE);
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🏷️ فئات-صلاحيات للمستخدمين</h3>

        <div class="glass3d" style="margin-bottom:16px;">
          <h4 style="margin-top:0;color:var(--gold);">القسم الأول: قائمة إضافة أو تعديل فئة</h4>
          <div class="grid2">
            <input id="uc-new-en" placeholder="اسم الفئة بالإنجليزي (مثال: Accountant)" />
            <input id="uc-new-ar" placeholder="اسم الفئة بالعربي (مثال: محاسب)" />
            <select id="uc-new-role">
              <option value="employee">موظف / إداري (Employee)</option>
              <option value="gm">مدير عام (General Manager)</option>
            </select>
          </div>
          <button class="btn3d btn-green" style="margin-top:8px;" onclick="addUserCategory()">➕ إضافة فئة</button>
          <table style="margin-top:12px;">
            <thead><tr><th>الاسم بالإنجليزي</th><th>الاسم بالعربي</th><th>النوع</th><th>إجراءات</th></tr></thead>
            <tbody>${cats.map(c => `<tr>
              <td><strong>${escUserHtml(c.nameEn)}</strong></td>
              <td>${escUserHtml(c.nameAr)}</td>
              <td>${c.baseRole === "gm" ? "👑 مدير عام" : "🛡️ موظف"}</td>
              <td style="display:flex;gap:5px;">
                <button class="btn3d btn-gold" style="padding:4px 9px;font-size:11px;" onclick="editUserCategoryModal('${escUserHtml(c.id)}')">✏️ تعديل</button>
                ${c.id !== "gm" ? `<button class="btn3d btn-red" style="padding:4px 9px;font-size:11px;" onclick="deleteUserCategory('${escUserHtml(c.id)}')">🗑️ حذف</button>` : ""}
              </td>
            </tr>`).join("")}</tbody>
          </table>
        </div>

        <div class="glass3d">
          <h4 style="margin-top:0;color:var(--green);">القسم الثاني: صلاحيات الفئات</h4>
          <p style="font-size:12px;color:var(--muted);margin-top:0;">خصّص صلاحيات كل فئة؛ وعند تطبيق الصلاحيات تصبح هي الصلاحيات الافتراضية لجميع أعضاء الفئة ما لم يقم المدير العام بتعديل صلاحيات مستخدم معين بشكل خاص.</p>
          <div style="display:grid;gap:12px;">
            ${cats.map(c => {
              const def = c.defaultPermissions || [];
              const isGmCat = c.baseRole === "gm" || def.includes("all");
              return `
                <div style="padding:12px;background:var(--card);border:1.5px solid var(--accent);border-radius:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                    <strong style="color:var(--accent);">${escUserHtml(c.nameEn)} (${escUserHtml(c.nameAr)})</strong>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${c.id !== "gm" ? `
                        <button type="button" class="btn3d btn-blue" style="padding:4px 9px;font-size:11px;" onclick="document.querySelectorAll('.uc-cat-chk-${escUserHtml(c.id)}').forEach(x=>x.checked=true)">✅ الكل</button>
                        <button type="button" class="btn3d btn-red" style="padding:4px 9px;font-size:11px;" onclick="document.querySelectorAll('.uc-cat-chk-${escUserHtml(c.id)}').forEach(x=>x.checked=false)">🚫 إلغاء الكل</button>
                      ` : '<span class="badge badge-ok">كافة الصلاحيات</span>'}
                      <button type="button" class="btn3d btn-green" style="padding:4px 10px;font-size:11px;" onclick="applyCategoryPermissions('${escUserHtml(c.id)}')">💾 تطبيق الصلاحيات</button>
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;">
                    ${ALL_PERMISSIONS.map(p => `
                      <label style="display:flex;align-items:center;gap:6px;margin:0;padding:5px 7px;border:1px solid var(--border-col);border-radius:8px;cursor:pointer;font-size:12px;">
                        <input type="checkbox" class="uc-cat-chk-${escUserHtml(c.id)}" value="${p.id}" style="width:auto;margin:0;" ${(isGmCat || def.includes(p.id))?"checked":""} ${c.id==="gm"?"disabled":""} />
                        <span>${p.labelAr}</span>
                      </label>
                    `).join("")}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>`;
      break;
    }
    case "ticker": {
      const tk = ACTIVE_STORE.ticker;
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📰 إعدادات الشريط الإخباري</h3>
        <div class="grid2">
          <div>
            <label>حالة الشريط</label><select id="tk-en"><option value="1" ${tk.enabled?"selected":""}>مفعّل</option><option value="0" ${!tk.enabled?"selected":""}>متوقف</option></select>
            <label>التصميم (8 تصاميم عصرية)</label><select id="tk-des">${TICKER_DESIGNS.map(d => `<option value="${d.id}" ${tk.designId==d.id?"selected":""}>${d.nameAr}</option>`).join("")}</select>
            <label>نوع الخط (22+ خط)</label>
            <div style="display:flex;gap:8px;align-items:center;">
              <select id="tk-font" style="flex:1;">${[...DEFAULT_FONTS, ...(tk.customFonts||[])].map(f => `<option value="${f}" ${tk.font===f?"selected":""}>${f}</option>`).join("")}</select>
              <label class="btn3d btn-purple" style="margin:0;cursor:pointer;">➕ إضافة خط<input type="file" accept=".ttf,.otf,.woff,.woff2" class="hidden" onchange="uploadCustomFont(this)" /></label>
            </div>
          </div>
          <div>
            <label>لون الخط</label><input type="color" id="tk-col" value="${tk.color}" />
            <label>حجم الخط (px)</label><input type="number" id="tk-size" value="${tk.fontSize}" />
            <label>النص (عربي)</label><input id="tk-ar" value="${tk.textAr}" />
            <label>النص (إنجليزي)</label><input id="tk-txt-en" value="${tk.textEn}" />
          </div>
        </div>
        <button class="btn3d btn-green" style="margin-top:12px;" onclick="saveTickerSettings()">💾 حفظ إعدادات الشريط</button>`;
      break;
    }
    case "store_info": {
      const cl = ACTIVE_STORE.contactLinks || {};
      const cRow = (key, label, defVal, ph) => {
        const cur = cl[key] || {};
        const val = cur.url !== undefined ? cur.url : (defVal || "");
        const en = cur.url !== undefined ? (cur.enabled !== false) : !!defVal;
        return `<div style="padding:10px;background:var(--card);color:var(--text);border:1.5px solid var(--accent);border-radius:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;color:var(--text);">
            <strong style="font-size:12px;color:var(--accent);">${label}</strong>
            <label style="display:inline-flex;align-items:center;gap:4px;margin:0;font-size:11px;cursor:pointer;color:var(--text);">
              <input type="checkbox" id="cl-en-${key}" style="width:auto;margin:0;" ${en?"checked":""} /> تفعيل
            </label>
          </div>
          <input id="cl-url-${key}" value="${escUserHtml(val)}" placeholder="${ph}" style="margin:0;" />
        </div>`;
      };
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🏪 معلومات المتجر وروابط التواصل</h3>
        <p><strong>ID Store (غير قابل للتعديل):</strong> <span style="color:var(--gold);">${ACTIVE_STORE.storeId}</span></p>
        <div class="grid2">
          <div>
            <label>اسم المتجر عربي</label><input id="si-nar" value="${escUserHtml(ACTIVE_STORE.nameAr)}" />
            <label>اسم المتجر إنجليزي</label><input id="si-nen" value="${escUserHtml(ACTIVE_STORE.nameEn)}" />
            <label>العنوان النصي</label><input id="si-ad" value="${escUserHtml(ACTIVE_STORE.address)}" />
          </div>
          <div>
            <label>ساعات العمل</label><input id="si-hr" value="${escUserHtml(ACTIVE_STORE.hours)}" />
            <label>شعار المتجر (القياس المناسب: 200x200px)</label><input type="file" id="si-logo" accept="image/*" />
            <label>ملاحظات الفاتورة</label><textarea id="si-notes" rows="2">${escUserHtml(ACTIVE_STORE.invoiceNotes || "")}</textarea>
          </div>
        </div>
        <h4 style="margin:16px 0 8px;color:var(--gold);">📱 أزرار التواصل والسوشال ميديا (أسفل المتجر — تفعيل / تعطيل)</h4>
        <div class="grid2">
          ${cRow("phone", "📞 الهاتف", ACTIVE_STORE.phone, "962787774183")}
          ${cRow("whatsapp", "💬 واتساب", ACTIVE_STORE.whatsapp, "962787774183")}
          ${cRow("email", "✉️ البريد الإلكتروني", ACTIVE_STORE.email, "info@store.com")}
          ${cRow("location", "📍 رابط الموقع على الخريطة (Google Maps)", ACTIVE_STORE.address ? ("https://maps.google.com/?q=" + encodeURIComponent(ACTIVE_STORE.address)) : "", "https://maps.google.com/...")}
          ${cRow("tiktok", "🎵 تيك توك (TikTok)", "", "https://tiktok.com/@...")}
          ${cRow("twitter", "𝕏 تويتر سابقاً (X)", "", "https://x.com/...")}
          ${cRow("linkedin", "💼 لينكد إن (LinkedIn)", "", "https://linkedin.com/in/...")}
          ${cRow("instagram", "📸 إنستقرام (Instagram)", "", "https://instagram.com/...")}
          ${cRow("snapchat", "👻 سناب شات (Snapchat)", "", "https://snapchat.com/add/...")}
          ${cRow("facebook", "📘 فيس بوك (Facebook)", "", "https://facebook.com/...")}
          ${cRow("youtube", "▶️ يوتيوب (YouTube)", "", "https://youtube.com/@...")}
          ${cRow("telegram", "✈️ تلجرام (Telegram)", "", "https://t.me/...")}
        </div>
        <button class="btn3d btn-green" style="margin-top:14px;" onclick="saveStoreInfo()">💾 حفظ معلومات المتجر والتواصل</button>`;
      break;
    }
    case "app_links": {
      const links = ACTIVE_STORE.appLinks || {};
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📲 روابط التطبيقات (تظهر في المتصفح فقط)</h3>
        <p style="font-size:13px;color:var(--muted);">أدخل الروابط المباشرة لتحميل تطبيق المتجر لكل منصة. تظهر الأزرار كأيقونات في واجهة المتجر عند فتحه من المتصفح، وتختفي تلقائياً داخل التطبيقات.</p>
        <div style="display:grid;gap:12px;max-width:640px;">
          <div style="padding:12px;background:var(--card);border:1.5px solid var(--accent);border-radius:12px;">
            <label style="margin-top:0;color:var(--accent);">🪟 رابط تطبيق ويندوز (Windows EXE / Setup)</label>
            <input id="al-win" value="${escUserHtml(links.windows || "")}" placeholder="https://..." style="direction:ltr;text-align:left;" />
          </div>
          <div style="padding:12px;background:var(--card);border:1.5px solid var(--green);border-radius:12px;">
            <label style="margin-top:0;color:var(--green);">🤖 رابط تطبيق أندرويد (Android APK)</label>
            <input id="al-and" value="${escUserHtml(links.android || "")}" placeholder="https://..." style="direction:ltr;text-align:left;" />
          </div>
          <div style="padding:12px;background:var(--card);border:1.5px solid var(--purple);border-radius:12px;">
            <label style="margin-top:0;color:var(--purple);">🍎 رابط تطبيق آيفون (iPhone IPA / App Store)</label>
            <input id="al-ios" value="${escUserHtml(links.ios || "")}" placeholder="https://..." style="direction:ltr;text-align:left;" />
          </div>
        </div>
        <button class="btn3d btn-green" style="margin-top:14px;" onclick="saveAppLinksFromDash()">💾 حفظ روابط التطبيقات</button>`;
      break;
    }
    case "reports": {
      const delivered = ACTIVE_STORE.orders.filter(o => o.paymentConfirmed && o.status !== "cancelled" && o.status !== "refunded");
      const allCancelled = ACTIVE_STORE.orders.filter(o => o.status === "cancelled");
      const allRefunded = ACTIVE_STORE.orders.filter(o => o.status === "refunded");
      const cancQ = (document.getElementById("rep-canc-q")?.value || "").trim().toLowerCase();
      const refQ = (document.getElementById("rep-ref-q")?.value || "").trim().toLowerCase();
      const matchOrd = (o, q) => !q || String(o.id || "").toLowerCase().includes(q) || String(o.customerName || "").toLowerCase().includes(q) || String(o.customerPhone || "").toLowerCase().includes(q) || String(o.createdAt || "").slice(0,10).includes(q);
      const cancelledList = allCancelled.filter(o => matchOrd(o, cancQ));
      const refundedList = allRefunded.filter(o => matchOrd(o, refQ));

      const metrics = typeof computeOrdersNetProfit === "function"
        ? computeOrdersNetProfit(delivered, ACTIVE_STORE)
        : { totalSales: delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0), totalCost: 0, netProfit: delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0), margin: "100.0", totalUnits: 0 };
      const { totalSales, totalCost, netProfit, margin, totalUnits } = metrics;

      const prodPerf = {};
      delivered.forEach(o => (o.items || []).forEach(it => {
        const key = CURRENT_LANG === "en" ? (it.nameEn || it.nameAr) : it.nameAr;
        if (!prodPerf[key]) prodPerf[key] = { qty: 0, rev: 0, cost: 0 };
        const qty = Number(it.qty || 1);
        const matched = (ACTIVE_STORE.products || []).find(p => p.id === it.productId || p.nameAr === it.nameAr);
        const uCost = matched && matched.costPrice !== undefined && matched.costPrice !== null && matched.costPrice !== "" ? Number(matched.costPrice) : 0;
        prodPerf[key].qty += qty;
        prodPerf[key].rev += Number(it.price || 0) * qty;
        prodPerf[key].cost += (isNaN(uCost) ? 0 : uCost) * qty;
      }));

      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📊 التقارير التفصيلية ونهاية اليوم</h3>
        <div class="grid2" style="margin-bottom:12px;">
          <div><label>نوع التقرير</label><select id="rep-type"><option value="all">الكل (مبيعات + تكلفة + أرباح + منتجات)</option><option value="sales">المبيعات</option><option value="purchases">التكلفة والمشتريات</option><option value="profits">صافي الأرباح</option><option value="products">المنتجات</option></select></div>
          <div><label>الفترة</label><select id="rep-period"><option value="daily">يومي</option><option value="weekly">أسبوعي</option><option value="monthly">شهري</option><option value="yearly">سنوي</option><option value="custom">اختياري (من - إلى)</option></select></div>
          <div><label>من تاريخ</label><input type="date" id="rep-from" /></div>
          <div><label>إلى تاريخ</label><input type="date" id="rep-to" /></div>
        </div>
        <div class="grid2" style="margin-bottom:14px;">
          <div class="glass3d"><strong>إجمالي المبيعات:</strong><br><span style="font-size:22px;color:var(--green);">${totalSales.toFixed(2)} د.أ</span></div>
          <div class="glass3d"><strong>إجمالي تكلفة المنتجات:</strong><br><span style="font-size:22px;color:#fca5a5;">${totalCost.toFixed(2)} د.أ</span></div>
          <div class="glass3d"><strong>صافي الربح (بعد خصم التكلفة):</strong><br><span style="font-size:22px;color:var(--gold);">${netProfit.toFixed(2)} د.أ</span></div>
          <div class="glass3d"><strong>هامش الربح / الوحدات المباعة:</strong><br><span style="font-size:20px;color:var(--purple);">${margin}% (${totalUnits})</span></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
          <button class="btn3d btn-blue" onclick="openPeriodReport('weekly')">📅 تقرير أسبوعي</button>
          <button class="btn3d btn-purple" onclick="openPeriodReport('monthly')">🗓️ تقرير شهري</button>
          <button class="btn3d btn-green" onclick="openPeriodReport('yearly')">📆 تقرير سنوي</button>
          <button class="btn3d btn-slate" onclick="openPeriodReport('custom')">🛠️ تقرير حسب الطلب (من - إلى)</button>
          <button class="btn3d btn-gold" onclick="openPeriodReport('eod')">🌙 طباعة تقرير نهاية اليوم</button>
        </div>

        <div class="glass3d" style="border-color:rgba(239,68,68,0.45);margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <strong style="color:#fca5a5;">❌ الطلبات الملغية (دون تأثير على الأرباح/المخزون) (${allCancelled.length})</strong>
            <button class="btn3d btn-blue" style="padding:5px 12px;" onclick="printReportStatusSection('cancelled')">🖨️ معاينة / طباعة القسم</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <input id="rep-canc-q" value="${cancQ}" placeholder="ابحث برقم الطلب أو اسم العميل أو الهاتف..." style="flex:1;min-width:200px;margin:0;" />
            <button class="btn3d btn-blue" onclick="renderDashTabContent()">🔍 بحث</button>
          </div>
          <table>
            <thead><tr><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>القيمة</th><th>سبب الإلغاء</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${cancelledList.map(o => `
                <tr>
                  <td>${o.id}</td>
                  <td>${o.customerName || "-"}</td>
                  <td>${(o.createdAt || "").slice(0, 10)}</td>
                  <td>${(Number(o.subtotal || 0) + Number(o.deliveryFee || 0)).toFixed(2)} د.أ</td>
                  <td>${o.cancelReason || o.rejectReason || "-"}</td>
                  <td style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button class="btn3d btn-purple" style="padding:4px 9px;" onclick="previewCancelledOrder('${o.id}')">👁️ معاينة</button>
                    <button class="btn3d btn-blue" style="padding:4px 9px;" onclick="printHTMLWindow(buildInvoiceHTML(ACTIVE_STORE, ACTIVE_STORE.orders.find(x=>x.id==='${o.id}'), 'A4'))">🖨️ طباعة / PDF</button>
                  </td>
                </tr>`).join("") || '<tr><td colspan="6">لا توجد طلبات ملغية مطابقة</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="glass3d" style="border-color:rgba(192,132,252,0.45);margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <strong style="color:#d8b4fe;">↩️ الطلبات المرجعة (Refunded — غير محتسبة) (${allRefunded.length})</strong>
            <button class="btn3d btn-blue" style="padding:5px 12px;" onclick="printReportStatusSection('refunded')">🖨️ معاينة / طباعة القسم</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <input id="rep-ref-q" value="${refQ}" placeholder="ابحث برقم الطلب أو اسم العميل أو الهاتف..." style="flex:1;min-width:200px;margin:0;" />
            <button class="btn3d btn-blue" onclick="renderDashTabContent()">🔍 بحث</button>
          </div>
          <table>
            <thead><tr><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>القيمة</th><th>سبب الإرجاع</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${refundedList.map(o => `
                <tr>
                  <td>${o.id}</td>
                  <td>${o.customerName || "-"}</td>
                  <td>${(o.createdAt || "").slice(0, 10)}</td>
                  <td>${(Number(o.subtotal || 0) + Number(o.deliveryFee || 0)).toFixed(2)} د.أ</td>
                  <td>${o.refundReason || "-"}</td>
                  <td style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button class="btn3d btn-purple" style="padding:4px 9px;" onclick="previewCancelledOrder('${o.id}')">👁️ معاينة</button>
                    <button class="btn3d btn-blue" style="padding:4px 9px;" onclick="printHTMLWindow(buildInvoiceHTML(ACTIVE_STORE, ACTIVE_STORE.orders.find(x=>x.id==='${o.id}'), 'A4'))">🖨️ طباعة / PDF</button>
                  </td>
                </tr>`).join("") || '<tr><td colspan="6">لا توجد طلبات مرجعة مطابقة</td></tr>'}
            </tbody>
          </table>
        </div>

        <h4>📈 أداء المنتجات التفصيلي</h4>
        <table><thead><tr><th>المنتج</th><th>الوحدات المباعة</th><th>الإيرادات</th><th>التكلفة</th><th>صافي الربح</th></tr></thead>
        <tbody>${Object.entries(prodPerf).map(([n,v])=>`<tr><td>${n}</td><td>${v.qty}</td><td>${v.rev.toFixed(2)} د.أ</td><td>${v.cost.toFixed(2)} د.أ</td><td style="color:var(--gold);font-weight:800;">${(v.rev - v.cost).toFixed(2)} د.أ</td></tr>`).join("") || '<tr><td colspan="5">لا توجد مبيعات بعد</td></tr>'}</tbody></table>
        <h4 style="margin-top:16px;">📁 عرض التقارير اليومية المحفوظة تلقائياً</h4>
        <table><thead><tr><th>تحديد</th><th>التاريخ</th><th>الطلبات</th><th>المبيعات</th><th>طباعة</th></tr></thead>
        <tbody>${(ACTIVE_STORE.dailyReportsArchive||[]).map((r,i) => `<tr><td><input type="checkbox" class="rep-arch-chk" value="${i}" style="width:auto;" /></td><td>${r.date}</td><td>${r.ordersCount}</td><td>${r.totalSales.toFixed(2)} د.أ</td><td><button class="btn3d btn-blue" style="padding:4px 10px;" onclick="printReportWindow('أرشيف ${r.date}')">🖨️ معاينة/طباعة</button></td></tr>`).join("")}</tbody></table>`;
      break;
    }
    case "product_costs": {
      const cq = (document.getElementById("cost-search-q")?.value || "").trim().toLowerCase();
      const prods = (ACTIVE_STORE.products || []).map((p, idx) => ({ p, idx })).filter(({ p }) =>
        !cq || String(p.nameAr || "").toLowerCase().includes(cq) || String(p.nameEn || "").toLowerCase().includes(cq) || String(p.id || "").toLowerCase().includes(cq)
      );
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">💲 التكلفة — إدارة تكلفة المنتجات</h3>
        <p style="color:var(--muted);font-size:12px;">إدارة تكلفة المنتجات (للتقارير فقط — لا يظهر للعملاء أو في الفواتير). يتم خصم سعر التكلفة من سعر البيع تلقائياً في زر التقارير ونهاية اليوم لحساب صافي الربح.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <input id="cost-search-q" value="${cq}" placeholder="ابحث باسم المنتج أو الرقم..." style="flex:1;min-width:200px;margin:0;" />
          <button class="btn3d btn-blue" onclick="renderDashTabContent()">🔍 بحث</button>
        </div>
        <table>
          <thead><tr><th>رقم المنتج</th><th>اسم المنتج</th><th>سعر البيع</th><th>سعر التكلفة (د.أ)</th><th>ربح الوحدة</th><th>إجراءات</th></tr></thead>
          <tbody>
            ${prods.map(({ p, idx }) => {
              const sell = Number(p.discountPrice || p.price || 0);
              const hasCost = p.costPrice !== undefined && p.costPrice !== null && p.costPrice !== "";
              const costVal = hasCost ? Number(p.costPrice) : "";
              const unitProfit = hasCost ? (sell - Number(p.costPrice)).toFixed(2) + " د.أ" : "غير محدد";
              return `
                <tr>
                  <td>${p.id}</td>
                  <td>${CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr}</td>
                  <td>${sell.toFixed(2)} د.أ</td>
                  <td><input type="number" step="0.01" min="0" id="cost-inp-${idx}" value="${costVal}" placeholder="0.00" style="width:95px;margin:0;" /></td>
                  <td style="color:${hasCost ? ((sell - Number(p.costPrice)) >= 0 ? "var(--green)" : "var(--red)") : "var(--muted)"};font-weight:800;">${unitProfit}</td>
                  <td style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button class="btn3d btn-green" style="padding:4px 10px;" onclick="saveProductCost(${idx})">💾 حفظ</button>
                    ${hasCost ? `<button class="btn3d btn-red" style="padding:4px 10px;" onclick="deleteProductCost(${idx})">🗑️ حذف</button>` : ""}
                  </td>
                </tr>`;
            }).join("") || '<tr><td colspan="6">لا توجد منتجات مطابقة</td></tr>'}
          </tbody>
        </table>`;
      break;
    }
    case "purchases_inv": {
      const pq = (document.getElementById("pur-search-q")?.value || "").toLowerCase();
      const purs = (ACTIVE_STORE.purchases || []).filter(p => !pq || p.item.toLowerCase().includes(pq) || p.supplier.toLowerCase().includes(pq));
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📥 المشتريات والمخزون</h3>
        <div class="grid2">
          <div>
            <h4>إضافة فاتورة مشتريات</h4>
            <input id="pur-item" placeholder="الصنف" /><input id="pur-amt" type="number" placeholder="السعر الإجمالي (د.أ)" />
            <input id="pur-sup" placeholder="اسم المورد ومعلومات الاتصال" />
            <label>أو رفع صورة الفاتورة</label><input type="file" id="pur-img" accept="image/*" />
            <button class="btn3d btn-green" style="margin-top:10px;" onclick="addPurchaseRecord()">💾 حفظ المشتريات</button>
            <h4 style="margin-top:14px;">فواتير المشتريات المحفوظة</h4>
            <input id="pur-search-q" placeholder="ابحث بالصنف أو المورد..." value="${pq}" oninput="renderDashTabContent()" />
            <table><thead><tr><th>الصنف</th><th>المورد</th><th>القيمة</th><th>صورة</th></tr></thead>
            <tbody>${purs.map(p=>`<tr><td>${p.item}</td><td>${p.supplier}</td><td>${p.amount} د.أ</td><td>${p.image?`<a href="${p.image}" download="invoice_${p.id}.png" class="btn3d btn-blue" style="padding:3px 8px;text-decoration:none;">📥 حفظ</a>`:"-"}</td></tr>`).join("")}</tbody></table>
          </div>
          <div>
            <h4>المخزون المتوفر (إضافة كميات فقط)</h4>
            <table><thead><tr><th>المنتج</th><th>المتوفر</th><th>إضافة كمية</th></tr></thead>
            <tbody>${ACTIVE_STORE.products.map((p, i) => `<tr><td>${p.nameAr}</td><td>${p.stock}</td><td><input type="number" min="1" value="5" id="add-stk-${i}" style="width:70px;margin:0;" /> <button class="btn3d btn-blue" style="padding:4px 8px;" onclick="addStockQty(${i})">➕</button></td></tr>`).join("")}</tbody></table>
          </div>
        </div>`;
      break;
    }
    case "database": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">💾 تصدير واستيراد قاعدة البيانات المشفرة (.ssdb)</h3>
        <div class="grid2">
          <div class="glass3d">
            <h4>تصدير قاعدة البيانات</h4>
            <input id="db-exp-pass" type="password" placeholder="أدخل كلمة سر التصدير" />
            <button class="btn3d btn-green" style="margin-top:10px;" onclick="handleExportDb()">📤 تصدير (.ssdb)</button>
          </div>
          <div class="glass3d">
            <h4>استيراد قاعدة البيانات</h4>
            <input type="file" id="db-imp-file" accept=".ssdb,.json" />
            <input id="db-imp-pass" type="password" placeholder="كلمة سر قاعدة البيانات" />
            <button class="btn3d btn-blue" style="margin-top:10px;" onclick="handleImportDb()">📥 استيراد (.ssdb)</button>
          </div>
        </div>`;
      break;
    }
    case "buy_plan": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--gold);">💎 خطط الاشتراك وتجديد الترخيص</h3>
        <p>للتواصل المباشر: <strong>هاتف وواتساب: 962787774183</strong> | الإيميلات المعتمدة: <code>moshaxana@gmail.com</code> , <code>ps4.amercan@gmail.com</code></p>
        <div class="grid2">
          <div class="glass3d"><h4>🥈 النسخة الفضية (30 يوم)</h4><p style="margin:4px 0;color:var(--muted);">حتى <strong>40 منتج فقط</strong></p><strong style="font-size:22px;color:var(--accent);">10 دينار</strong><br><button class="btn3d btn-blue" style="margin-top:10px;" onclick="openSubForm('silver','النسخة الفضية',10,30)">اختيار الفضية</button></div>
          <div class="glass3d"><h4>🥇 النسخة الذهبية (90 يوم)</h4><p style="margin:4px 0;color:var(--muted);">حتى <strong>120 منتج فقط</strong></p><strong style="font-size:22px;color:var(--gold);">25 دينار</strong><br><button class="btn3d btn-gold" style="margin-top:10px;" onclick="openSubForm('gold','النسخة الذهبية',25,90)">اختيار الذهبية</button></div>
          <div class="glass3d" style="border-color:var(--green);"><h4>👑 النسخة البرو (395 يوم)</h4><p style="margin:4px 0;color:var(--muted);">حتى <strong>240 منتج فقط</strong></p><strong style="font-size:22px;color:var(--green);">75 دينار (فترة محدودة)</strong><br><small style="color:var(--green);">🎁 تحصل على شهر مجاناً بالإضافة للخصم!</small><br><button class="btn3d btn-green" style="margin-top:10px;" onclick="openSubForm('pro','النسخة البرو',75,395)">اختيار البرو</button></div>
        </div>
        <div id="sub-order-form" class="hidden" style="margin-top:16px;"></div>`;
      break;
    }
    case "sys_update": {
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--purple);">🔄 تحديث النظام اليدوي (.ssupd)</h3>
        <p style="color:var(--muted);">يقبل النظام فقط حزم التحديث الصادرة من بوابة التحديثات بامتداد <code>.ssupd</code>.</p>
        <input type="file" id="upd-pkg-file" accept=".ssupd" />
        <button class="btn3d btn-purple" style="margin-top:12px;" onclick="applyManualSsupd()">🚀 بدء التحديث الآمن</button>`;
      break;
    }
    case "payment_methods": {
      const pm = ACTIVE_STORE.paymentMethods;
      if (!pm.list) pm.list = [
        { id: "cod", nameAr: "الدفع عند الاستلام", nameEn: "Cash on Delivery", enabled: pm.cod !== false, requireProof: false, defaultPaid: "unpaid" },
        { id: "visa", nameAr: "بطاقة Visa", nameEn: "Visa Card", enabled: pm.visa !== false, requireProof: false, defaultPaid: "paid" },
        { id: "cliq", nameAr: "كليك | Cliq", nameEn: "Cliq", enabled: pm.cliq !== false, requireProof: true, defaultPaid: "unpaid" }
      ];
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">💳 إدارة طرق الدفع (إضافة / تعديل / حذف / تفعيل)</h3>
        <div class="grid2">
          <input id="pm-new-ar" placeholder="اسم طريقة الدفع (عربي)" />
          <input id="pm-new-en" placeholder="اسم طريقة الدفع (إنجليزي)" />
          <select id="pm-new-status">
            <option value="unpaid">💵 الحالة على الفاتورة: غير مدفوع</option>
            <option value="paid">✅ الحالة على الفاتورة: مدفوع</option>
          </select>
        </div>
        <label style="display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" id="pm-new-proof" style="width:auto;margin:0;" /> يتطلب رفع صورة إثبات دفع</label><br>
        <button class="btn3d btn-green" style="margin-top:8px;" onclick="addPaymentMethod()">➕ إضافة طريقة دفع</button>
        <table><thead><tr><th>الطريقة</th><th>تفعيل</th><th>إثبات دفع</th><th>حالة الفاتورة</th><th>إجراءات</th></tr></thead>
        <tbody>${pm.list.map((m,i)=>`<tr>
          <td>${m.nameAr} (${m.nameEn})</td>
          <td><input type="checkbox" style="width:auto;" ${m.enabled?"checked":""} onchange="ACTIVE_STORE.paymentMethods.list[${i}].enabled=this.checked;syncLegacyPm();saveState(ACTIVE_STORE);" /></td>
          <td>${m.requireProof?"نعم":"لا"}</td>
          <td>${m.defaultPaid==="paid" ? '<span class="badge badge-ok">✅ مدفوع</span>' : '<span class="badge badge-warn">💵 غير مدفوع</span>'}</td>
          <td style="display:flex;gap:5px;">
            <button class="btn3d btn-gold" style="padding:4px 9px;" onclick="editPaymentMethodModal(${i})">✏️ تعديل</button>
            <button class="btn3d btn-red" style="padding:4px 9px;" onclick="deletePaymentMethod(${i})">🗑️ حذف</button>
          </td>
        </tr>`).join("")}</tbody></table>`;
      break;
    }
    case "review_approvals": {
      const pendingRevs = [];
      const negativeRevs = [];
      const allRevs = [];
      ACTIVE_STORE.products.forEach((p, pIdx) => {
        (p.reviews || []).forEach((r, rIdx) => {
          const item = { pIdx, rIdx, prodName: p.nameAr, ...r };
          allRevs.push(item);
          if (!r.approved) pendingRevs.push(item);
          if (r.rating <= 3) negativeRevs.push(item);
        });
      });
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--gold);">⭐ التقييمات</h3>
        <h4>القسم الأول: التقييمات التي بحاجة للموافقة للنشر</h4>
        <table><thead><tr><th>المنتج</th><th>العميل</th><th>التقييم</th><th>إجراءات</th></tr></thead>
        <tbody>${pendingRevs.map(r=>`<tr>
          <td>${r.prodName}</td><td>${r.userName}</td><td>${"⭐".repeat(r.rating)}</td>
          <td style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn3d btn-slate" style="padding:4px 9px;" onclick="previewReviewModal(${r.pIdx},${r.rIdx})">👁️ معاينة</button>
            <button class="btn3d btn-green" style="padding:4px 9px;" onclick="decideReview(${r.pIdx},${r.rIdx},'approve')">✅ قبول</button>
            <button class="btn3d btn-red" style="padding:4px 9px;" onclick="decideReview(${r.pIdx},${r.rIdx},'reject')">❌ رفض</button>
          </td>
        </tr>`).join("") || '<tr><td colspan="4">لا توجد تقييمات معلقة</td></tr>'}</tbody></table>

        <h4 style="margin-top:20px;color:var(--red);">القسم الثاني: التقييمات السلبية ومتابعة العملاء</h4>
        <table><thead><tr><th>المنتج</th><th>العميل</th><th>التقييم</th><th>التعليق</th><th>حل المشكلة</th></tr></thead>
        <tbody>${negativeRevs.map(r=>`<tr>
          <td>${r.prodName}</td><td>${r.userName}</td><td>${"⭐".repeat(r.rating)}</td><td>${r.comment}</td>
          <td><button class="btn3d btn-green" style="padding:4px 10px;" onclick="contactReviewCustomer('${r.userId}','${r.prodName}')">${WA_ICON_SVG} تواصل مع العميل لحل المشكلة</button></td>
        </tr>`).join("") || '<tr><td colspan="5">لا توجد تقييمات سلبية</td></tr>'}</tbody></table>

        <h4 style="margin-top:20px;color:var(--accent);">القسم الثالث: كل التقييمات (${allRevs.length})</h4>
        <table><thead><tr><th>المنتج</th><th>العميل</th><th>التقييم</th><th>التعليق</th><th>الحالة</th><th>إجراءات</th></tr></thead>
        <tbody>${allRevs.map(r=>`<tr>
          <td>${r.prodName}</td><td>${r.userName}</td><td>${"⭐".repeat(r.rating)}</td><td>${r.comment}</td>
          <td>${r.approved ? "✅ منشور" : "⏳ معلق"}</td>
          <td style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn3d btn-gold" style="padding:4px 9px;" onclick="openEditReviewModal(${r.pIdx},${r.rIdx})">✏️ تعديل</button>
            <button class="btn3d btn-red" style="padding:4px 9px;" onclick="deleteReview(${r.pIdx},${r.rIdx})">🗑️ حذف</button>
          </td>
        </tr>`).join("") || '<tr><td colspan="6">لا توجد تقييمات</td></tr>'}</tbody></table>

        <h4 style="margin-top:20px;color:#c084fc;">القسم الرابع: تقييمات المحادثات مع المساعد الذكي (${(ACTIVE_STORE.aiAssistantRatings || []).length})</h4>
        <table><thead><tr><th>مقدم التقييم</th><th>التقييم</th><th>التعليق</th><th>التاريخ</th></tr></thead>
        <tbody>${(ACTIVE_STORE.aiAssistantRatings || []).map(r=>`<tr>
          <td>${r.isGuest ? '<span class="badge">زائر</span>' : `<strong>${r.userName || "-"}</strong><br><small>${r.phone || ""}</small>`}</td>
          <td>${"⭐".repeat(r.rating || 5)} (${r.rating || 5}/5)</td>
          <td>${r.comment || "-"}</td>
          <td><small>${new Date(r.createdAt).toLocaleString("ar-JO")}</small></td>
        </tr>`).join("") || '<tr><td colspan="4">لا توجد تقييمات لمحادثات المساعد الذكي بعد</td></tr>'}</tbody></table>`;
      break;
    }
    case "whatsapp_orders": {
      const nums = ACTIVE_STORE.whatsappOrderNumbers || ["962787774183"];
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--green);display:flex;align-items:center;gap:8px;">${WA_ICON_SVG} إدارة أرقام الطلب السريع عبر WhatsApp</h3>
        <p style="color:var(--muted);font-size:13px;">أضف رقماً أو أكثر لاستقبال طلبات الزبائن السريعة مباشرة بدون تسجيل في المتجر.</p>
        <div style="display:flex;gap:8px;max-width:420px;">
          <input id="wa-new-num" placeholder="مثال: 962787774183" style="margin:0;" />
          <button class="btn3d btn-green" onclick="addWhatsappOrderNum()">${WA_ICON_SVG} ➕ إضافة رقم</button>
        </div>
        <table style="margin-top:12px;"><thead><tr><th>رقم الواتساب</th><th>حذف</th></tr></thead>
        <tbody>${nums.map((n,i)=>`<tr><td>${n}</td><td><button class="btn3d btn-red" style="padding:4px 10px;" onclick="ACTIVE_STORE.whatsappOrderNumbers.splice(${i},1);saveState(ACTIVE_STORE);renderDashTabContent();">🗑️ حذف</button></td></tr>`).join("")}</tbody></table>`;
      break;
    }
    case "whatsapp_order_mgmt": {
      const waList = ACTIVE_STORE.whatsappOrders || [];
      const pendingWa = waList.filter(o => o.status === "pending");
      const confirmedWa = waList.filter(o => o.status === "confirmed");
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><h3 style="margin-top:0;color:var(--green);display:flex;align-items:center;gap:8px;">${WA_ICON_SVG} WhatsApp Order — إدارة طلبات الواتساب</h3><button class="btn3d btn-blue" style="padding:6px 14px;" onclick="refreshActiveStoreFromCloud()">🔄 تحديث الطلبات</button></div>
        <h4>القسم الأول: الطلبات التي تم طلبها عن طريق WhatsApp (${pendingWa.length})</h4>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>المدينة</th><th>المنتجات</th><th>التوصيل</th><th>الإجمالي</th><th>إجراءات</th></tr></thead>
        <tbody>${pendingWa.map(o=>`<tr data-order-id="${o.id}">
          <td><strong>${o.id}</strong><br><small>${new Date(o.createdAt).toLocaleDateString("ar-JO")}</small></td>
          <td>${o.customerName}${o.customerPhone ? "<br><small>"+o.customerPhone+"</small>" : ""}</td>
          <td>${o.city}</td>
          <td>${o.items.map(i=>`${i.nameAr} × ${i.qty}`).join("<br>")}</td>
          <td>${Number(o.deliveryFee||0).toFixed(2)} د.أ</td>
          <td><strong>${Number(o.total||0).toFixed(2)} د.أ</strong></td>
          <td style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn3d btn-slate" style="padding:4px 8px;font-size:11px;" onclick="previewWaOrder('${o.id}')">👁️ معاينة</button>
            <button class="btn3d btn-blue" style="padding:4px 8px;font-size:11px;" onclick="printWaOrder('${o.id}')">🖨️ طباعة</button>
            <button class="btn3d btn-green" style="padding:4px 8px;font-size:11px;" onclick="confirmWaOrder('${o.id}')">✅ تأكيد</button>
            <button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="cancelWaOrder('${o.id}')">❌ إلغاء</button>
          </td>
        </tr>`).join("") || '<tr><td colspan="7">لا توجد طلبات واتساب جديدة</td></tr>'}</tbody></table>

        <h4 style="margin-top:22px;color:var(--gold);">القسم الثاني: الطلبات المؤكدة (${confirmedWa.length})</h4>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>المدينة</th><th>المنتجات</th><th>الإجمالي</th><th>إجراءات</th></tr></thead>
        <tbody>${confirmedWa.map(o=>`<tr>
          <td><strong>${o.id}</strong></td>
          <td>${o.customerName}${o.customerPhone ? "<br><small>"+o.customerPhone+"</small>" : ""}</td>
          <td>${o.city}</td>
          <td>${o.items.map(i=>`${i.nameAr} × ${i.qty}`).join("<br>")}</td>
          <td><strong>${Number(o.total||0).toFixed(2)} د.أ</strong></td>
          <td style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn3d btn-green" style="padding:4px 10px;" onclick="deliverWaOrder('${o.id}')">💰 تأكيد الاستلام</button>
            <button class="btn3d btn-blue" style="padding:4px 10px;" onclick="printWaOrder('${o.id}')">🖨️ طباعة</button>
          </td>
        </tr>`).join("") || '<tr><td colspan="6">لا توجد طلبات مؤكدة حالياً</td></tr>'}</tbody></table>`;
      break;
    }
    case "delivery": {
      const fees = ACTIVE_STORE.deliveryFees || {};
      const delOrders = ACTIVE_STORE.orders.filter(o => o.status === "approved_delivery" || o.status === "delivered");
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🗺️ إدارة التوصيل</h3>
        <h4>القسم الأول: تقرير قيمة وحالات التوصيل</h4>
        <table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>المدينة</th><th>قيمة التوصيل</th><th>الحالة</th></tr></thead>
        <tbody>${delOrders.map(o=>`<tr><td>${o.id}</td><td>${o.customerName}</td><td>${o.city}</td><td>${o.deliveryFee} د.أ</td><td>${o.status==="delivered"?"✅ تم التسليم":"🚚 جاري التوصيل"}</td></tr>`).join("") || '<tr><td colspan="5">لا توجد طلبات توصيل</td></tr>'}</tbody></table>
        <h4 style="margin-top:18px;">القسم الثاني: قيمة التوصيل الافتراضية لكل مدينة</h4>
        <div class="grid2"><input id="del-city" placeholder="اسم المدينة" /><input id="del-fee" type="number" placeholder="قيمة التوصيل (د.أ)" /></div>
        <button class="btn3d btn-green" style="margin-top:8px;" onclick="saveCityDeliveryFee()">💾 حفظ قيمة المدينة</button>
        <table><thead><tr><th>المدينة</th><th>قيمة التوصيل</th><th>تعديل</th></tr></thead><tbody>${Object.entries(fees).map(([c,f])=>`<tr><td>${c}</td><td>${f} د.أ</td><td><button class="btn3d btn-gold" style="padding:4px 10px;" onclick="editCityFeeModal('${c}')">✏️ تعديل</button></td></tr>`).join("")}</tbody></table>`;
      break;
    }
    case "invoices": {
      const iq = (document.getElementById("inv-search-q")?.value || "").toLowerCase();
      const matched = ACTIVE_STORE.orders.filter(o => !iq || o.id.toLowerCase().includes(iq) || o.customerName.toLowerCase().includes(iq) || o.createdAt.slice(0,10).includes(iq));
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🖨️ الفواتير والنماذج (26 نموذج + Excel)</h3>
        <h4>القسم الأول: بحث عن فاتورة (بالتاريخ / رقم الفاتورة / اسم الزبون)</h4>
        <input id="inv-search-q" placeholder="مثال: ORD- أو 2026-12 أو اسم العميل" value="${iq}" oninput="renderDashTabContent()" style="max-width:340px;" />
        <table><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>إجراءات</th></tr></thead>
        <tbody>${matched.slice(0,10).map(o=>`<tr><td>${o.id}</td><td>${o.createdAt.slice(0,10)}</td><td>${o.customerName}</td><td><button class="btn3d btn-slate" style="padding:4px 9px;" onclick="previewOrderInvoice('${o.id}')">👁️ معاينة</button> <button class="btn3d btn-blue" style="padding:4px 9px;" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة A4</button> <button class="btn3d btn-purple" style="padding:4px 9px;" onclick="printOrderInvoice('${o.id}','80mm')">🧾 حرارية</button> <button class="btn3d btn-green" style="padding:4px 9px;" onclick="printOrderInvoice('${o.id}','A4')">📄 حفظ PDF</button></td></tr>`).join("") || '<tr><td colspan="4">لا توجد فواتير</td></tr>'}</tbody></table>
        <h4 style="margin-top:18px;">القسم الثاني: اختيار نموذج الفاتورة أو رفع قالب Excel</h4>
        <div class="grid2">
          <div>
            <label>اختيار نموذج الفاتورة الافتراضي</label>
            <select onchange="ACTIVE_STORE.invoiceTemplateId=Number(this.value);saveState(ACTIVE_STORE);">${INVOICE_TEMPLATES.map(t=>`<option value="${t.id}" ${ACTIVE_STORE.invoiceTemplateId===t.id?"selected":""}>${t.nameAr}</option>`).join("")}</select>
          </div>
          <div>
            <label>أو رفع تصميم فاتورة Excel (.xlsx)</label>
            <input type="file" accept=".xlsx,.xls" onchange="handleExcelInvoiceUpload(this)" />
          </div>
        </div>`;
      break;
    }
    case "barcode_gen": {
      const defCode = (ACTIVE_STORE.orders && ACTIVE_STORE.orders[0]?.id) || ACTIVE_STORE.storeId || "ORD-100001";
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🏁 إنشاء باركود (QR Code & Barcode)</h3>
        <div class="glass3d">
          <div class="grid2">
            <div>
              <label>النص / رقم الفاتورة / رابط المنتج *</label>
              <input id="bc-input-val" value="${defCode}" placeholder="أدخل رقم الفاتورة أو الكود أو الرابط..." oninput="updateBarcodePreview()" />
            </div>
            <div>
              <label>تسمية توضيحية أسفل الباركود (اختياري)</label>
              <input id="bc-input-label" value="${ACTIVE_STORE.nameAr}" placeholder="مثال: فاتورة رقم / اسم المنتج" oninput="updateBarcodePreview()" />
            </div>
          </div>
          <div id="bc-preview-box" style="margin-top:16px;padding:18px;background:#ffffff;color:#0f172a;border-radius:14px;text-align:center;display:inline-block;min-width:240px;"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
            <button class="btn3d btn-blue" onclick="printGeneratedBarcode()">🖨️ طباعة الباركود</button>
            <button class="btn3d btn-green" onclick="printGeneratedBarcode()">📄 حفظ PDF</button>
          </div>
        </div>`;
      setTimeout(() => { if (typeof updateBarcodePreview === "function") updateBarcodePreview(); }, 20);
      break;
    }
    case "ai_assistant": {
      const ai = ACTIVE_STORE.aiAssistant;
      const storeRats = ACTIVE_STORE.aiStoreRatings || [];
      const aiRats = ACTIVE_STORE.aiAssistantRatings || [];
      const logs = ACTIVE_STORE.aiChatLogs || [];

      // Customer Intelligence Aggregation (Grouped Topics -> 0..100% Importance)
      const topicMap = {};
      const intentCounts = {};
      const gapTopics = [];
      let posCount = 0;
      logs.forEach(l => {
        const tp = l.topic || "استفسارات عامة";
        topicMap[tp] = (topicMap[tp] || 0) + 1;
        const it = l.intent || "استفسار عام";
        intentCounts[it] = (intentCounts[it] || 0) + 1;
        if (l.gapDetected) gapTopics.push(l.query);
        if (l.sentiment === "إيجابي") posCount++;
      });
      // Also incorporate low store/AI ratings into requirements
      storeRats.filter(r => r.rating <= 3 && r.comment).forEach(r => {
        const tp = "ملاحظات واقتراحات المتجر";
        topicMap[tp] = (topicMap[tp] || 0) + 2;
      });
      const totalWeight = Object.values(topicMap).reduce((s, v) => s + v, 0) || 1;
      const rankedTopics = Object.entries(topicMap)
        .map(([topic, count]) => ({ topic, count, pct: Math.min(100, Math.round((count / totalWeight) * 100)) }))
        .sort((a, b) => b.pct - a.pct);

      const satisfactionPct = logs.length ? Math.round((posCount / logs.length) * 100) : 100;

      const renderUserMeta = (r) => r.isGuest
        ? `<span class="badge">زائر</span>`
        : `<strong>${r.userName}</strong><br><small>📞 ${r.phone} | 📧 ${r.email}<br>📍 ${r.country} - ${r.city}</small>`;

      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🤖 المساعد الذكي ومحرك تحليل الزبائن</h3>

        <!-- Section 1: Settings & Q&A -->
        <div class="glass3d" style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <h4 style="margin:0;color:var(--gold);">1️⃣ إعدادات المساعد الذكي والواتساب</h4>
            <label style="display:inline-flex;align-items:center;gap:8px;margin:0;padding:6px 12px;background:#020617;border:1px solid ${ai.enabled!==false?"var(--green)":"var(--red)"};border-radius:10px;cursor:pointer;">
              <input type="checkbox" style="width:auto;margin:0;" ${ai.enabled!==false?"checked":""} onchange="ACTIVE_STORE.aiAssistant.enabled=this.checked;saveState(ACTIVE_STORE);if(typeof applyAiAssistantVisibility==='function')applyAiAssistantVisibility();renderDashTabContent();" />
              <strong>${ai.enabled!==false ? "✅ المساعد الذكي مفعّل بالمتجر" : "🚫 المساعد الذكي معطّل"}</strong>
            </label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input id="ai-wa" value="${ai.whatsapp}" style="max-width:260px;margin:0;" />
            <button class="btn3d btn-blue" onclick="ACTIVE_STORE.aiAssistant.whatsapp=document.getElementById('ai-wa').value;saveState(ACTIVE_STORE);show3DAlert('تم الحفظ','تم تحديث رقم الواتساب','success');">حفظ الرقم</button>
          </div>
          <div class="grid2" style="margin-top:12px;">
            <input id="ai-qa-q" placeholder="السؤال المتوقع (عربي)" />
            <input id="ai-qa-a" placeholder="الإجابة المعتمدة (عربي)" />
          </div>
          <button class="btn3d btn-green" style="margin-top:8px;" onclick="addAiQa()">➕ إضافة سؤال وجواب</button>
          <ul>${(ai.qaList||[]).map((x,i)=>`<li><strong>${x.qAr}</strong>: ${x.aAr} <button class="btn3d btn-red" style="padding:2px 8px;" onclick="ACTIVE_STORE.aiAssistant.qaList.splice(${i},1);saveState(ACTIVE_STORE);renderDashTabContent();">✖</button></li>`).join("")}</ul>
        </div>

        <!-- Section 2: General Store Ratings & Suggestions -->
        <div class="glass3d" style="margin-bottom:16px;">
          <h4 style="margin-top:0;color:var(--green);">2️⃣ تقييمات الزبائن للمتجر بشكل عام والاقتراحات (${storeRats.length})</h4>
          <table><thead><tr><th>مقدم التقييم ومعلوماته</th><th>التقييم</th><th>التعليق / الاقتراح</th><th>التاريخ والوقت</th></tr></thead>
          <tbody>${storeRats.map(r=>`<tr>
            <td>${renderUserMeta(r)}</td>
            <td>${"⭐".repeat(r.rating)} (${r.rating}/5)</td>
            <td>${r.comment}</td>
            <td><small>${new Date(r.createdAt).toLocaleString("ar-JO")}</small></td>
          </tr>`).join("") || '<tr><td colspan="4">لا توجد تقييمات للمتجر بعد</td></tr>'}</tbody></table>
        </div>

        <!-- Section 3: AI Assistant Ratings -->
        <div class="glass3d" style="margin-bottom:16px;">
          <h4 style="margin-top:0;color:#c084fc;">3️⃣ تقييمات المساعد الذكي (${aiRats.length})</h4>
          <table><thead><tr><th>مقدم التقييم ومعلوماته</th><th>التقييم</th><th>التعليق</th><th>التاريخ والوقت</th></tr></thead>
          <tbody>${aiRats.map(r=>`<tr>
            <td>${renderUserMeta(r)}</td>
            <td>${"⭐".repeat(r.rating)} (${r.rating}/5)</td>
            <td>${r.comment}</td>
            <td><small>${new Date(r.createdAt).toLocaleString("ar-JO")}</small></td>
          </tr>`).join("") || '<tr><td colspan="4">لا توجد تقييمات للمساعد الذكي بعد</td></tr>'}</tbody></table>
        </div>

        <!-- Section 4: Customer Intelligence & 0-100% Importance Chart -->
        <div class="glass3d">
          <h4 style="margin-top:0;color:var(--accent);">4️⃣ استنتاج وتحليل الذكاء الاصطناعي لمتطلبات الزبائن (Customer Intelligence)</h4>
          <div class="grid2" style="margin-bottom:14px;">
            <div style="padding:12px;background:#020617;border-radius:12px;border:1px solid #334155;">
              <strong>📊 مؤشر رضا المحادثات:</strong> <span style="color:var(--green);font-size:20px;font-weight:900;">${satisfactionPct}%</span><br>
              <small>إجمالي المحادثات المحللة: ${logs.length} | فجوات مكتشفة: ${gapTopics.length}</small>
            </div>
            <div style="padding:12px;background:#020617;border-radius:12px;border:1px solid #334155;">
              <strong>🎯 توزيع نوايا الزبائن:</strong><br>
              <small>${Object.entries(intentCounts).map(([k,v])=>`${k}: <strong>${v}</strong>`).join(" | ") || "بانتظار محادثات جديدة"}</small>
            </div>
          </div>

          <h5 style="margin:10px 0;color:var(--gold);">📈 خط بياني لمتطلبات الزبائن والزوار ونسبة أهمية المتابعة (0% إلى 100%)</h5>
          ${rankedTopics.length ? rankedTopics.map(item => `
            <div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                <span>• <strong>${item.topic}</strong> <small style="color:var(--muted);">(${item.count} إشارات)</small></span>
                <strong style="color:var(--accent);">${item.pct}% أهمية</strong>
              </div>
              <div style="height:14px;background:#020617;border-radius:999px;overflow:hidden;border:1px solid #334155;">
                <div style="height:100%;width:${item.pct}%;background:linear-gradient(90deg,#10b981,#38bdf8,#f59e0b);border-radius:999px;"></div>
              </div>
            </div>
          `).join("") : '<p style="color:var(--muted);">لم تُسجّل استفسارات بعد؛ سيقوم الوكيل بتحليل المحادثات وتجميع المواضيع تلقائياً هنا.</p>'}
        </div>`;
      break;
    }
    case "themes_mgr": {
      const cfg = ACTIVE_STORE.customThemeConfig || {};
      const curTheme = ACTIVE_STORE.theme || "cyber3d";
      const curName = cfg.themeName || ("ثيم المتجر (" + curTheme + ")");
      const customBtnsCount = (cfg.customButtons || ACTIVE_STORE.customStoreButtons || []).length;
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">🎨 الثيمات والقوالب (استيراد وتصدير متوافق مع بوابة التحديثات)</h3>
        <div class="grid2">
          <div class="glass3d" style="border:1px solid rgba(56,189,248,0.4);">
            <h4 style="margin-top:0;color:#38bdf8;">📤 القسم الأول: تصدير قالب / ثيم موجود</h4>
            <p style="font-size:13px;color:#cbd5e1;">القالب النشط حالياً: <strong>${curName}</strong><br>
            الثيم الأساسي: <code>${curTheme}</code> | الأزرار المخصصة: <strong>${customBtnsCount}</strong></p>
            <button class="btn3d btn-blue" onclick="exportCurrentStoreTheme()">💾 تصدير القالب الحالي (.sstheme)</button>
            <button class="btn3d btn-red" style="margin-top:8px;" onclick="resetStoreThemeToDefault()">🔄 استعادة الثيم الافتراضي</button>
          </div>
          <div class="glass3d" style="border:1px solid rgba(16,185,129,0.4);">
            <h4 style="margin-top:0;color:#34d399;">📥 القسم الثاني: استيراد وتطبيق قالب جاهز</h4>
            <p style="font-size:13px;color:#cbd5e1;">اختر ملف قالب بامتداد <code>.sstheme</code> تم إنشاؤه من بوابة التحديثات أو متجر آخر:</p>
            <input type="file" id="imp-theme-file" accept=".sstheme,.json" onchange="previewImportedStoreTheme(this)" />
            <div id="imp-theme-preview" class="hidden" style="margin-top:10px;padding:10px;background:#020617;border-radius:10px;font-size:12px;"></div>
            <button class="btn3d btn-green" style="margin-top:10px;" onclick="applyImportedStoreTheme()">✅ استيراد وتطبيق القالب على المتجر</button>
          </div>
        </div>
      `;
      break;
    }

    case "my_profile": {
      const u = CURRENT_USER;
      const isGm = u.role === "gm";
      const isVip = typeof isUserVip === "function" ? isUserVip(u, ACTIVE_STORE) : false;
      const canEditId = isGm || isVip;
      const avUrl = typeof getUserAvatarUrl === "function" ? getUserAvatarUrl(u, ACTIVE_STORE) : (u.avatar || "");
      const regDate = typeof getUserRegistrationDate === "function" ? getUserRegistrationDate(u, ACTIVE_STORE) : null;
      const regStr = regDate ? regDate.toLocaleDateString(CURRENT_LANG === "en" ? "en-US" : "ar-JO") : "غير محدد";
      const catLabel = typeof getUserCategoryLabel === "function" ? getUserCategoryLabel(u, ACTIVE_STORE, CURRENT_LANG) : (isGm ? "المدير العام" : "موظف");
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">👤 ملفي الشخصي ومعلومات الحساب</h3>
        <div class="glass3d" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:16px;">
          <img id="myprof-avatar-preview" src="${avUrl}" style="width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid var(--accent);background:#0f172a;" />
          <div style="flex:1;min-width:200px;">
            <div style="font-size:17px;font-weight:900;">${typeof renderStyledUserName === "function" ? renderStyledUserName(u, ACTIVE_STORE) : u.name}</div>
            <div style="margin:6px 0;display:flex;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-ok">${catLabel}</span>
              <span class="badge" style="background:rgba(56,189,248,0.18);color:#38bdf8;">📅 تاريخ التسجيل: ${regStr}</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <label class="btn3d btn-blue" style="margin:0;padding:6px 12px;cursor:pointer;">📷 تغيير الصورة<input type="file" accept="image/*" style="display:none;" onchange="previewDashMyAvatar(this)" /></label>
              <button class="btn3d btn-slate" style="padding:6px 12px;" onclick="resetDashMyAvatar()">🔄 استعادة الصورة التلقائية</button>
            </div>
          </div>
        </div>
        <div class="grid2">
          <div>
            <label>رقم المعرّف (ID) <small style="color:var(--muted);">(${canEditId ? "متاح للتعديل للمدير العام و VIP" : "للقراءة فقط — يتاح لـ VIP والمدير العام"})</small></label>
            <input id="myprof-id" value="${u.id || ""}" ${canEditId ? "" : "readonly style='opacity:0.7;cursor:not-allowed;'"} />
            <label>الاسم الكامل</label>
            <input id="myprof-name" value="${u.name || ""}" />
            <label>اسم المستخدم للدخول</label>
            <input id="myprof-user" value="${u.username || ""}" />
            <label>كلمة المرور الجديدة (اتركها فارغة للإبقاء على الحالية)</label>
            <input id="myprof-pass" type="password" placeholder="••••••••" />
          </div>
          <div>
            <label>البريد الإلكتروني</label>
            <input id="myprof-email" value="${u.email || ""}" />
            <label>رقم الهاتف</label>
            <input id="myprof-phone" value="${u.phone || ""}" />
            <label>العمر</label>
            <input id="myprof-age" type="number" value="${u.age || ""}" placeholder="العمر (اختياري)" />
            <label>الجنس</label>
            <select id="myprof-gender">
              <option value="ذكر" ${(u.gender || "ذكر") === "ذكر" ? "selected" : ""}>ذكر</option>
              <option value="أنثى" ${u.gender === "أنثى" ? "selected" : ""}>أنثى</option>
            </select>
          </div>
        </div>
        <button class="btn3d btn-green" style="margin-top:14px;" onclick="saveDashMyProfile()">💾 حفظ التعديلات</button>`;
      break;
    }
    case "my_ads": {
      const aq = (document.getElementById("ad-search-q")?.value || "").toLowerCase();
      const ads = (ACTIVE_STORE.ads || []).filter(a => !aq || a.id.toLowerCase().includes(aq) || a.clientName.toLowerCase().includes(aq) || a.title.toLowerCase().includes(aq));
      const pCfg = typeof getDefaultPromoAdConfig === "function" ? getDefaultPromoAdConfig() : (ACTIVE_STORE.defaultPromoAd || { enabled: true, showTop: true, showBottom: true, whatsapp: "962787774183", email: "moshaxana@gmail.com" });
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--accent);">📢 إعلاناتي وتقارير الأرباح</h3>
        <div class="glass3d" style="margin-bottom:16px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.55);">
          <h4 style="margin-top:0;color:var(--gold);">🎬 الإعلان الترويجي الافتراضي (عرض تقديمي متحرك أعلى وأسفل المتجر)</h4>
          <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:10px;">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="promo-en" ${pCfg.enabled?"checked":""} style="width:auto;" /> تفعيل الإعلان الافتراضي</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="promo-top" ${pCfg.showTop?"checked":""} style="width:auto;" /> عرض أعلى المتجر</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="promo-bot" ${pCfg.showBottom?"checked":""} style="width:auto;" /> عرض أسفل المتجر</label>
          </div>
          <div class="grid2">
            <div>
              <label>الشريحة 1 (العنوان)</label><input id="promo-s1t" value="${pCfg.slide1Title||""}" />
              <label>الشريحة 1 (الوصف)</label><input id="promo-s1s" value="${pCfg.slide1Sub||""}" />
              <label>الشريحة 2 (العنوان)</label><input id="promo-s2t" value="${pCfg.slide2Title||""}" />
              <label>الشريحة 2 (الوصف)</label><input id="promo-s2s" value="${pCfg.slide2Sub||""}" />
            </div>
            <div>
              <label>الشريحة 3 (العنوان)</label><input id="promo-s3t" value="${pCfg.slide3Title||""}" />
              <label>الشريحة 3 (الوصف)</label><input id="promo-s3s" value="${pCfg.slide3Sub||""}" />
              <label>واتس اب التواصل</label><input id="promo-wa" value="${pCfg.whatsapp||"962787774183"}" />
              <label>البريد الإلكتروني</label><input id="promo-email" value="${pCfg.email||"moshaxana@gmail.com"}" />
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button class="btn3d btn-blue" onclick="saveDefaultPromoAdSettings()">💾 حفظ إعدادات الإعلان الافتراضي</button>
            <button class="btn3d btn-slate" onclick="resetDefaultPromoAdSettings()">🔄 استعادة النص الافتراضي</button>
          </div>
        </div>
        <h4 style="margin-top:0;color:var(--accent);">➕ إضافة إعلان مخصص (يحل محل الافتراضي في الموضع المختار)</h4>
        <div class="grid2">
          <div><input id="ad-client" placeholder="اسم العميل" /><input id="ad-title" placeholder="عنوان الإعلان" /><input id="ad-url" placeholder="رابط التوجيه https://..." /><input id="ad-price" type="number" placeholder="قيمة الإعلان (د.أ)" /></div>
          <div><select id="ad-pos"><option value="top">أعلى المتجر</option><option value="bottom">أسفل المتجر</option></select><select id="ad-paid"><option value="1">مدفوع</option><option value="0">غير مدفوع</option></select><input id="ad-w" type="number" value="120" placeholder="العرض px" /><input id="ad-h" type="number" value="70" placeholder="الارتفاع px" /><label>صورة الإعلان</label><input type="file" id="ad-img" accept="image/*" /></div>
        </div>
        <button class="btn3d btn-green" style="margin-top:10px;" onclick="addNewAd()">➕ نشر الإعلان</button>
        <h4 style="margin-top:16px;">أرباح وفواتير الإعلانات</h4>
        <input id="ad-search-q" placeholder="ابحث برقم الإعلان أو اسم العميل أو العنوان..." value="${aq}" oninput="renderDashTabContent()" style="max-width:340px;" />
        <table><thead><tr><th>العميل</th><th>الإعلان</th><th>القيمة</th><th>الحالة</th><th>إجراءات</th></tr></thead>
        <tbody>${ads.map(a=>`<tr><td>${a.clientName}</td><td>${a.title}</td><td>${a.price} د.أ</td><td>${a.paid?"✅ مدفوع":"❌ غير مدفوع"}</td><td style="display:flex;gap:5px;flex-wrap:wrap;">${!a.paid?`<button class="btn3d btn-green" style="padding:4px 9px;" onclick="markAdPaid('${a.id}')">✅ تم الدفع</button>`:""}<button class="btn3d btn-blue" style="padding:4px 9px;" onclick="printAdInvoice('${a.id}')">🖨️ طباعة / PDF</button><button class="btn3d btn-red" style="padding:4px 9px;" onclick="deleteCustomAd('${a.id}')">🗑️ حذف</button></td></tr>`).join("")}</tbody></table>`;
      break;
    }
    case "coupons_loyalty": {
      const coupons = ACTIVE_STORE.coupons || [];
      const vipThreshold = Number(ACTIVE_STORE.vipOrderThreshold || 4);
      box.innerHTML = `
        <h3 style="margin-top:0;color:var(--gold);">🎟️ إدارة كوبونات الخصم ونظام الولاء (VIP)</h3>
        <div class="glass3d" style="margin-bottom:14px;padding:12px;">
          <h4 style="margin-top:0;color:var(--accent);">👑 إعدادات الولاء (VIP)</h4>
          <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">
            <div style="flex:1;min-width:200px;">
              <label>عدد الطلبات المدفوعة والمسلّمة للترقية التلقائية إلى VIP:</label>
              <input id="vip-threshold-inp" type="number" min="1" max="100" value="${vipThreshold}" />
            </div>
            <button class="btn3d btn-gold" onclick="saveVipThreshold()">💾 حفظ حد الولاء</button>
          </div>
        </div>
        <div class="glass3d" style="margin-bottom:14px;padding:12px;">
          <h4 style="margin-top:0;color:var(--green);">➕ إنشاء كوبون خصم جديد</h4>
          <div class="grid2">
            <div>
              <label>كود الخصم (مثال: SAVE20):</label>
              <input id="coup-code" placeholder="SAVE20" style="text-transform:uppercase;" />
              <label>نوع الخصم:</label>
              <select id="coup-type"><option value="percent">نسبة مئوية (%)</option><option value="fixed">مبلغ ثابت (د.أ)</option></select>
            </div>
            <div>
              <label>قيمة الخصم:</label>
              <input id="coup-val" type="number" min="0.1" step="0.1" placeholder="10" />
              <label>الحد الأدنى للطلب (د.أ) / الحد الأقصى للاستخدام:</label>
              <div style="display:flex;gap:8px;">
                <input id="coup-min" type="number" min="0" value="0" placeholder="الحد الأدنى" />
                <input id="coup-max" type="number" min="0" value="100" placeholder="أقصى استخدام" />
              </div>
            </div>
          </div>
          <label>تاريخ الانتهاء (اختياري):</label>
          <input id="coup-exp" type="date" style="max-width:240px;" />
          <div style="margin-top:10px;"><button class="btn3d btn-green" onclick="addNewCoupon()">➕ إضافة الكوبون</button></div>
        </div>
        <table>
          <thead><tr><th>الكود</th><th>الخصم</th><th>الحد الأدنى</th><th>الاستخدام</th><th>الانتهاء</th><th>الحالة</th><th>إجراءات</th></tr></thead>
          <tbody>${coupons.length ? coupons.map((c, idx) => `
            <tr>
              <td><strong style="color:var(--accent);font-family:monospace;">${escUserHtml(c.code)}</strong></td>
              <td>${c.type === "percent" ? `${c.value}%` : formatPrice(c.value, CURRENT_LANG)}</td>
              <td>${formatPrice(c.minOrder || 0, CURRENT_LANG)}</td>
              <td>${c.usedCount || 0} / ${c.maxUses || "∞"}</td>
              <td>${c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("ar-JO") : "مفتوح"}</td>
              <td><span class="badge ${c.active !== false ? "badge-ok" : "badge-bad"}">${c.active !== false ? "مفعّل" : "معطّل"}</span></td>
              <td style="display:flex;gap:6px;">
                <button class="btn3d btn-slate" style="padding:4px 8px;" onclick="toggleCouponActive(${idx})">${c.active !== false ? "إيقاف" : "تفعيل"}</button>
                <button class="btn3d btn-red" style="padding:4px 8px;" onclick="deleteCoupon(${idx})">🗑️</button>
              </td>
            </tr>`).join("") : `<tr><td colspan="7" style="text-align:center;color:var(--muted);">لا توجد كوبونات مضافة بعد.</td></tr>`}
          </tbody>
        </table>`;
      break;
    }
  }
}

// ============================================================================
// HELPER ACTIONS & 3D MODALS (Zero native alert/confirm/prompt)
// ============================================================================
async function toggleReviewApprove(pIdx, rIdx, approve) {
  ACTIVE_STORE.products[pIdx].reviews[rIdx].approved = approve;
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  renderStoreProducts();
}

function openRejectOrderModal(oid) {
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:460px;">
      <h3 style="color:var(--red);margin-top:0;">❌ رفض الطلب (${oid})</h3>
      <label>اختر سبب الرفض:</label>
      <select id="rej-reason-sel" onchange="document.getElementById('rej-reason-custom').classList.toggle('hidden', this.value!=='أخرى')">
        <option value="طلب مكرر">طلب مكرر</option>
        <option value="تم إنشاؤه بالغلط">تم إنشاؤه بالغلط</option>
        <option value="الزبون غير صادق له سجل سابق بعدم الاستلام">الزبون غير صادق له سجل سابق بعدم الاستلام</option>
        <option value="أخرى">أخرى (كتابة السبب يدوياً)</option>
      </select>
      <input id="rej-reason-custom" class="hidden" placeholder="اكتب السبب يدوياً..." style="margin-top:8px;" />
      <div style="display:flex;gap:10px;margin-top:16px;">
        <button class="btn3d btn-red" onclick="submitRejectOrder('${oid}')">تأكيد الرفض</button>
        <button class="btn3d btn-slate" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function submitRejectOrder(oid) {
  let reason = document.getElementById("rej-reason-sel").value;
  if (reason === "أخرى") reason = document.getElementById("rej-reason-custom").value.trim() || "سبب آخر";
  closeAppModal();
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (CURRENT_USER.role === "employee") {
    ACTIVE_STORE.employeeRequests.unshift({ type: "reject_order", orderId: oid, staffName: CURRENT_USER.name, summary: `طلب رفض الطلب ${oid}`, reason, status: "pending" });
    await saveState(ACTIVE_STORE);
    return show3DAlert("بانتظار المدير", "تم إرسال طلب الرفض للمدير العام للموافقة.", "info");
  }
  if (o) { o.status = "rejected"; o.rejectedBy = CURRENT_USER.name; o.rejectReason = reason; await saveState(ACTIVE_STORE); renderDashTabContent(); }
}

function showWhoActionModal(oid) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (!o) return;
  show3DAlert("تفاصيل إجراء الرفض (Who Action)", `رقم الطلب: ${o.id}\nتم الرفض بواسطة: ${o.rejectedBy || "المدير العام"}\nسبب الرفض: ${o.rejectReason || "-"}`, "info");
}

function computeCustomerStats(cid, fromDateStr, toDateStr) {
  const orders = (ACTIVE_STORE.orders || []).filter(o => {
    if (o.customerId !== cid) return false;
    const d = (o.createdAt || "").slice(0, 10);
    if (fromDateStr && d < fromDateStr) return false;
    if (toDateStr && d > toDateStr) return false;
    return true;
  });
  const totalOrders = orders.length;
  const deliveredOrders = orders.filter(o => o.status === "delivered").length;
  const cancelledOrders = orders.filter(o => o.status === "cancelled").length;
  const totalValue = orders
    .filter(o => o.status !== "cancelled" && o.status !== "refunded" && (o.paymentConfirmed || o.status === "delivered"))
    .reduce((s, o) => s + Number(o.subtotal || 0) + Number(o.deliveryFee || 0), 0);
  return { totalOrders, deliveredOrders, cancelledOrders, totalValue };
}

function updateCustomerStatsView(cid) {
  const fromD = document.getElementById("cust-rep-from")?.value || "";
  const toD = document.getElementById("cust-rep-to")?.value || "";
  const st = computeCustomerStats(cid, fromD, toD);
  const box = document.getElementById("cust-stats-box");
  if (!box) return;
  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:13px;">
      <div style="padding:8px;background:#0f172a;border-radius:10px;border:1px solid #334155;">📦 إجمالي الطلبات: <strong>${st.totalOrders}</strong></div>
      <div style="padding:8px;background:#0f172a;border-radius:10px;border:1px solid #334155;">✅ الطلبات المستلمة: <strong style="color:var(--green);">${st.deliveredOrders}</strong></div>
      <div style="padding:8px;background:#0f172a;border-radius:10px;border:1px solid #334155;">❌ الطلبات الملغية: <strong style="color:var(--red);">${st.cancelledOrders}</strong></div>
      <div style="padding:8px;background:#0f172a;border-radius:10px;border:1px solid #334155;">💰 قيمة المشتريات: <strong style="color:var(--gold);">${st.totalValue.toFixed(2)} د.أ</strong></div>
    </div>`;
}

function viewCustomerDetailsModal(cid) {
  const c = ACTIVE_STORE.users.find(u => u.id === cid);
  if (!c) return;
  const avUrl = typeof getUserAvatarUrl === "function" ? getUserAvatarUrl(c, ACTIVE_STORE) : (c.avatar || "");
  const regDate = c.createdAt ? new Date(c.createdAt).toLocaleString("ar-JO") : "-";
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:580px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="color:var(--accent);margin:0;">👤 تفاصيل العميل الكاملة (${escUserHtml(c.id)})</h3>
        <button class="btn3d btn-red" style="padding:5px 10px;" onclick="closeAppModal()">✖</button>
      </div>
      <div style="margin-top:12px;padding:12px;background:#020617;border:1px solid #334155;border-radius:14px;">
        <strong style="color:var(--accent);display:block;margin-bottom:8px;">1️⃣ القسم الأول: تفاصيل العميل الكاملة</strong>
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">
          <img src="${avUrl}" style="width:74px;height:74px;border-radius:50%;object-fit:cover;border:2px solid var(--accent);" />
          <div style="font-size:13px;line-height:1.7;flex:1;">
            <div style="font-size:16px;">${typeof renderStyledUserName === "function" ? renderStyledUserName(c, ACTIVE_STORE) : escUserHtml(c.name)}</div>
            <div><strong>اسم المستخدم:</strong> ${escUserHtml(c.username)} | <strong>كلمة المرور:</strong> <code style="color:var(--gold);">${escUserHtml(c.password || "-")}</code></div>
            <div><strong>الإيميل:</strong> ${escUserHtml(c.email || "-")} | <strong>الهاتف:</strong> ${escUserHtml(c.phone || "-")}</div>
            <div><strong>الدولة والمدينة:</strong> ${escUserHtml(c.country || "-")} - ${escUserHtml(c.city || "-")}</div>
            <div><strong>الجنس:</strong> ${escUserHtml(c.gender || "-")} | <strong>العمر:</strong> ${escUserHtml(c.age || "-")} | <strong>تاريخ التسجيل:</strong> ${regDate}</div>
          </div>
        </div>
      </div>
      <div style="margin-top:12px;padding:12px;background:#020617;border:1px solid #334155;border-radius:14px;">
        <strong style="color:var(--gold);display:block;margin-bottom:8px;">2️⃣ القسم الثاني: إحصائيات المشتريات والطلبات (تحديد الفترة)</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <label style="margin:0;font-size:12px;">من:</label><input type="date" id="cust-rep-from" style="width:auto;margin:0;" />
          <label style="margin:0;font-size:12px;">إلى:</label><input type="date" id="cust-rep-to" style="width:auto;margin:0;" />
          <button type="button" class="btn3d btn-blue" style="padding:6px 12px;font-size:12px;" onclick="updateCustomerStatsView('${escUserHtml(c.id)}')">🔍 بحث</button>
        </div>
        <div id="cust-stats-box"></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
        <button class="btn3d btn-blue" onclick="printCustomerCard('${escUserHtml(c.id)}')">🖨️ طباعة</button>
        <button class="btn3d btn-purple" onclick="printCustomerCard('${escUserHtml(c.id)}')">📄 حفظ PDF</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إغلاق</button>
      </div>
    </div></div>`;
  updateCustomerStatsView(c.id);
}

function printCustomerCard(cid) {
  const c = ACTIVE_STORE.users.find(u => u.id === cid);
  if (!c) return;
  const fromD = document.getElementById("cust-rep-from")?.value || "";
  const toD = document.getElementById("cust-rep-to")?.value || "";
  const st = computeCustomerStats(cid, fromD, toD);
  const avUrl = typeof getUserAvatarUrl === "function" ? getUserAvatarUrl(c, ACTIVE_STORE) : (c.avatar || "");
  const periodLbl = (fromD || toD) ? `${fromD || "البداية"} إلى ${toD || "الآن"}` : "كامل الفترة";
  const summary = `
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:10px;">
      ${avUrl ? `<img src="${avUrl}" style="width:68px;height:68px;border-radius:50%;object-fit:cover;border:2px solid #0284c7;" />` : ""}
      <div>
        <strong>الاسم:</strong> ${c.name} (${c.id})<br>
        <strong>اسم المستخدم:</strong> ${c.username} | <strong>كلمة المرور:</strong> ${c.password || "-"}<br>
        <strong>الهاتف:</strong> ${c.phone || "-"} | <strong>الإيميل:</strong> ${c.email || "-"}<br>
        <strong>العنوان:</strong> ${c.country || "-"} - ${c.city || "-"} | <strong>الجنس:</strong> ${c.gender || "-"} | <strong>العمر:</strong> ${c.age || "-"}
      </div>
    </div>
    <hr>
    <p><strong>الفترة المحددة:</strong> ${periodLbl}</p>
    <p><strong>إجمالي الطلبات:</strong> ${st.totalOrders} | <strong>المستلمة:</strong> ${st.deliveredOrders} | <strong>الملغية:</strong> ${st.cancelledOrders} | <strong>قيمة المشتريات:</strong> ${st.totalValue.toFixed(2)} د.أ</p>
  `;
  printHTMLWindow(buildReportHTML(ACTIVE_STORE, `بطاقة العميل: ${c.name}`, summary, "", "A4"));
}

function editCustomerModal(cid) {
  const c = ACTIVE_STORE.users.find(u => u.id === cid);
  if (!c) return;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:460px;">
      <h3 style="color:var(--gold);margin-top:0;">✏️ تعديل بيانات العميل</h3>
      <label>الاسم</label><input id="ec-name" value="${escUserHtml(c.name || "")}" />
      <label>كلمة المرور</label><input id="ec-pass" value="${escUserHtml(c.password || "")}" />
      <label>الهاتف</label><input id="ec-phone" value="${escUserHtml(c.phone || "")}" />
      <label>المدينة</label><input id="ec-city" value="${escUserHtml(c.city || "")}" />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" onclick="saveEditedCustomer('${escUserHtml(c.id)}')">💾 حفظ</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function saveEditedCustomer(cid) {
  const c = ACTIVE_STORE.users.find(u => u.id === cid);
  if (c) {
    c.name = document.getElementById("ec-name").value.trim();
    const newPass = document.getElementById("ec-pass").value;
    if (newPass) c.password = newPass;
    c.phone = document.getElementById("ec-phone").value.trim();
    c.city = document.getElementById("ec-city").value.trim();
    await saveState(ACTIVE_STORE);
  }
  closeAppModal();
  renderDashTabContent();
  if (window.__DASH_SCROLL_PENDING) {
    window.__DASH_SCROLL_PENDING = false;
    if (typeof smartAutoScrollTo === "function") smartAutoScrollTo("dash-tab-content");
  }
}

function editStaffUserModal(uid) {
  const u = ACTIVE_STORE.users.find(x => x.id === uid);
  if (!u) return;
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const curCatId = u.categoryId || (u.role === "gm" ? "gm" : "order_taker");
  const effPerms = getEffectiveUserPermissions(u, ACTIVE_STORE);
  const permsHtml = ALL_PERMISSIONS.map(p => `<label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" class="eu-perm-chk" value="${p.id}" style="width:auto;" ${effPerms.includes(p.id)||effPerms.includes("all")?"checked":""} /> ${p.labelAr}</label>`).join("");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:520px;">
      <h3 style="color:var(--gold);margin-top:0;">✏️ تعديل المستخدم والصلاحيات</h3>
      <label>الاسم الكامل</label><input id="esu-name" value="${escUserHtml(u.name)}" />
      <label>اسم المستخدم</label><input id="esu-user" value="${escUserHtml(u.username)}" />
      <label>كلمة المرور</label><input id="esu-pass" value="${escUserHtml(u.password)}" />
      <label>الفئة / المستوى</label>
      <select id="esu-cat" onchange="onEditStaffCategoryChange()">
        ${cats.map(c => `<option value="${escUserHtml(c.id)}" ${curCatId===c.id?"selected":""}>${escUserHtml(c.nameEn)} (${escUserHtml(c.nameAr)})</option>`).join("")}
      </select>
      <label style="display:flex;align-items:center;gap:8px;margin-top:8px;">
        <input type="checkbox" id="esu-custom-perms" style="width:auto;" ${u.customPermissions?"checked":""} />
        <span>تخصيص الصلاحيات يدوياً لهذا المستخدم (تجاوز الصلاحيات الافتراضية للفئة)</span>
      </label>
      <h4 style="margin-bottom:4px;color:var(--accent);">الصلاحيات:</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;max-height:220px;overflow-y:auto;">${permsHtml}</div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" onclick="saveEditedStaffUser('${escUserHtml(u.id)}')">💾 حفظ التعديلات</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

function onEditStaffCategoryChange() {
  const catId = document.getElementById("esu-cat")?.value;
  const cat = getStoreUserCategories(ACTIVE_STORE).find(c => c.id === catId);
  if (!cat) return;
  const isCust = document.getElementById("esu-custom-perms")?.checked;
  if (!isCust) {
    const def = cat.defaultPermissions || [];
    document.querySelectorAll(".eu-perm-chk").forEach(chk => {
      chk.checked = def.includes("all") || def.includes(chk.value);
    });
  }
}

async function saveEditedStaffUser(uid) {
  const u = ACTIVE_STORE.users.find(x => x.id === uid);
  if (u) {
    const catId = document.getElementById("esu-cat").value;
    const cat = getStoreUserCategories(ACTIVE_STORE).find(c => c.id === catId);
    u.name = document.getElementById("esu-name").value.trim();
    u.username = document.getElementById("esu-user").value.trim();
    u.password = document.getElementById("esu-pass").value;
    u.categoryId = catId;
    u.role = cat?.baseRole || "employee";
    u.customPermissions = !!document.getElementById("esu-custom-perms")?.checked;
    u.permissions = u.role === "gm" ? ["all"] : (u.customPermissions ? Array.from(document.querySelectorAll(".eu-perm-chk:checked")).map(c => c.value) : (cat?.defaultPermissions || []));
    await saveState(ACTIVE_STORE);
  }
  closeAppModal();
  renderDashTabContent();
}

async function uploadCustomFont(inp) {
  const f = inp.files[0];
  if (!f) return;
  const fontName = f.name.replace(/\.[^/.]+$/, "");
  const dataUrl = await readFileAsDataURL(f);
  const face = new FontFace(fontName, `url(${dataUrl})`);
  await face.load();
  document.fonts.add(face);
  ACTIVE_STORE.ticker.customFonts = ACTIVE_STORE.ticker.customFonts || [];
  if (!ACTIVE_STORE.ticker.customFonts.includes(fontName)) ACTIVE_STORE.ticker.customFonts.push(fontName);
  ACTIVE_STORE.ticker.font = fontName;
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  renderTicker();
  show3DAlert("تم التحميل", `تم تحميل الخط "${fontName}" وإضافته لقائمة الخطوط!`, "success");
}

function previewReportModal() {
  const delivered = ACTIVE_STORE.orders.filter(o => o.paymentConfirmed && o.status !== "cancelled" && o.status !== "refunded");
  const total = delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0);
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `<div class="modal-overlay"><div class="modal-box"><h3 style="color:var(--accent);margin-top:0;">👁️ معاينة التقرير</h3><p>المتجر: ${ACTIVE_STORE.nameAr} (${ACTIVE_STORE.storeId})<br>عدد الطلبات المسلمة: ${delivered.length}<br>إجمالي المبيعات: ${total.toFixed(2)} د.أ</p><button class="btn3d btn-blue" onclick="printReportWindow('تقرير المتجر')">🖨️ طباعة / PDF</button> <button class="btn3d btn-red" onclick="closeAppModal()">إغلاق</button></div></div>`;
}

function printAdInvoice(adId) {
  const a = (ACTIVE_STORE.ads || []).find(x => x.id === adId);
  if (!a) return;
  printHTMLWindow(`<html dir="rtl"><body style="font-family:Cairo,sans-serif;padding:24px;"><h2>فاتورة إعلان: ${a.title}</h2><p>رقم الإعلان: ${a.id}<br>العميل: ${a.clientName}<br>القيمة: ${a.price} د.أ<br>الحالة: ${a.paid ? "مدفوع" : "غير مدفوع"}</p><hr><p>حقوق الطباعة والنشر محفوظة للمهندس مصطفى الفحماوي | 962787774183</p></body></html>`);
}

async function saveProductAction() {
  const prod = {
    id: document.getElementById("p-id").value.trim(),
    barcode: document.getElementById("p-bar").value.trim(),
    nameAr: document.getElementById("p-ar").value.trim(),
    nameEn: document.getElementById("p-en").value.trim() || document.getElementById("p-ar").value.trim(),
    categoryId: document.getElementById("p-cat").value,
    price: Number(document.getElementById("p-price").value || 0),
    discountPrice: Number(document.getElementById("p-dprice").value || 0),
    discountOccasion: document.getElementById("p-docc").value.trim(),
    discountEnd: document.getElementById("p-dend").value,
    type: document.getElementById("p-type").value,
    stock: Number(document.getElementById("p-stock").value || 0),
    coverImage: "",
    extraImages: [],
    variants: document.getElementById("p-variants").value.split(",").filter(Boolean).map(v => { const [s,c] = v.split("-"); return { size:(s||"").trim(), color:(c||"").trim(), stock: 10 }; }),
    reviews: []
  };
  const cf = document.getElementById("p-cover").files[0];
  if (cf) {
    prod.coverImage = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(cf, `stores/${ACTIVE_STORE.storeId}/products/${prod.id}_cover_${Date.now()}.jpg`, 900, 0.8)
      : await readFileAsDataURL(cf);
  }
  const ef = document.getElementById("p-extra").files;
  for (let i = 0; i < Math.min(5, ef.length); i++) {
    const u = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(ef[i], `stores/${ACTIVE_STORE.storeId}/products/${prod.id}_ex${i}_${Date.now()}.jpg`, 900, 0.78)
      : await readFileAsDataURL(ef[i]);
    prod.extraImages.push(u);
  }

  if (CURRENT_USER.role === "employee") {
    ACTIVE_STORE.employeeRequests.unshift({ type: "product", staffName: CURRENT_USER.name, summary: `طلب نشر: ${prod.nameAr}`, payload: prod, status: "pending", gmReply: "" });
    await saveState(ACTIVE_STORE);
    return show3DAlert("تم الإرسال", "تم إرسال طلب نشر المنتج للمدير العام للموافقة!", "success");
  }
  const idx = Number(document.getElementById("p-edit-idx").value);
  if (idx >= 0) ACTIVE_STORE.products[idx] = { ...ACTIVE_STORE.products[idx], ...prod, coverImage: prod.coverImage || ACTIVE_STORE.products[idx].coverImage };
  else ACTIVE_STORE.products.unshift(prod);
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الحفظ", "تم حفظ المنتج بنجاح!", "success");
}

function editProductForm(idx) {
  const p = ACTIVE_STORE.products[idx];
  document.getElementById("p-edit-idx").value = idx;
  document.getElementById("p-id").value = p.id;
  document.getElementById("p-bar").value = p.barcode || "";
  document.getElementById("p-ar").value = p.nameAr;
  document.getElementById("p-en").value = p.nameEn;
  document.getElementById("p-price").value = p.price;
  document.getElementById("p-dprice").value = p.discountPrice || "";
  document.getElementById("p-stock").value = p.stock;
}

async function deleteProduct(idx) {
  if (!(await show3DConfirm("تأكيد الحذف", "هل أنت متأكد من حذف هذا المنتج؟"))) return;
  ACTIVE_STORE.products.splice(idx, 1);
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
}

async function decideEmpReq(idx, status) {
  const r = ACTIVE_STORE.employeeRequests[idx];
  r.status = status;
  r.gmReply = status === "approved" ? "موافق من المدير العام" : "مرفوض من المدير العام";
  if (status === "approved" && r.type === "product" && r.payload) ACTIVE_STORE.products.unshift(r.payload);
  if (status === "approved" && r.type === "reject_order") {
    const o = ACTIVE_STORE.orders.find(x => x.id === r.orderId);
    if (o) { o.status = "rejected"; o.rejectedBy = r.staffName; o.rejectReason = r.reason; }
  }
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

async function confirmOrderPayment(oid) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (o) { o.paymentConfirmed = true; await saveState(ACTIVE_STORE); renderDashTabContent(); }
}

async function acceptPendingOrder(oid) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (!o) return;
  o.status = "approved_delivery";
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("جاهز للتوصيل", "تم تجهيز الطلب ونقله إلى قسم تأكيد استلام الطلب.", "success");
}

async function blockCustomer(cid) {
  const u = ACTIVE_STORE.users.find(x => x.id === cid);
  if (u) { u.blocked = true; await saveState(ACTIVE_STORE); show3DAlert("تم الحظر", "تم حظر الزبون من إنشاء طلبات جديدة.", "success"); }
}

async function updateOrderDeliveryFee(oid, fee) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (o) { o.deliveryFee = Number(fee || 0); await saveState(ACTIVE_STORE); }
}

function checkAndUpgradeVip(customerId) {
  if (!customerId) return false;
  const u = (ACTIVE_STORE.users || []).find(x => x.id === customerId);
  if (!u || u.role !== "customer") return false;
  const count = (ACTIVE_STORE.orders || []).filter(o => o.customerId === customerId && o.paymentConfirmed === true && o.status === "delivered").length;
  if (count >= 4 && !u.isVip) {
    u.isVip = true;
    u.vipSince = new Date().toISOString();
    return true;
  }
  return false;
}

async function confirmOrderDelivered(oid) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (o) {
    o.status = "delivered";
    const upgraded = checkAndUpgradeVip(o.customerId);
    await saveState(ACTIVE_STORE);
    renderDashTabContent();
    show3DAlert("تم التسليم", upgraded ? "تم تسليم الطلب وترقية العميل تلقائياً إلى VIP لإتمامه 4 طلبات مدفوعة ومستلمة! 🔥" : "تم نقل الطلب لقائمة كل الطلبات واحتسابه في تقارير المبيعات!", "success");
  }
}

function previewOrderInvoice(oid) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (!o) return;
  const html = buildInvoiceHTML(ACTIVE_STORE, o, "A4");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `<div class="modal-overlay"><div class="modal-box"><button class="btn3d btn-red" onclick="closeAppModal()">✖ إغلاق</button><div style="background:#fff;color:#000;padding:12px;border-radius:12px;margin-top:10px;">${html}</div></div></div>`;
}

function printOrderInvoice(oid, size) {
  const o = ACTIVE_STORE.orders.find(x => x.id === oid);
  if (o) printHTMLWindow(buildInvoiceHTML(ACTIVE_STORE, o, size));
}

async function deleteUser(uid) {
  ACTIVE_STORE.users = ACTIVE_STORE.users.filter(u => u.id !== uid);
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

async function addCategory() {
  const ar = document.getElementById("new-cat-ar").value.trim();
  const en = document.getElementById("new-cat-en").value.trim() || ar;
  if (!ar) return;
  ACTIVE_STORE.categories.push({ id: "CAT-" + Date.now(), nameAr: ar, nameEn: en });
  await saveState(ACTIVE_STORE);
  renderCategoriesFilter();
  renderDashTabContent();
}



async function saveTickerSettings() {
  ACTIVE_STORE.ticker.enabled = document.getElementById("tk-en").value === "1";
  ACTIVE_STORE.ticker.designId = Number(document.getElementById("tk-des").value);
  ACTIVE_STORE.ticker.font = document.getElementById("tk-font").value;
  ACTIVE_STORE.ticker.color = document.getElementById("tk-col").value;
  ACTIVE_STORE.ticker.fontSize = Number(document.getElementById("tk-size").value || 15);
  ACTIVE_STORE.ticker.textAr = document.getElementById("tk-ar").value;
  ACTIVE_STORE.ticker.textEn = document.getElementById("tk-txt-en").value;
  await saveState(ACTIVE_STORE);
  renderTicker();
  show3DAlert("تم الحفظ", "تم تحديث الشريط الإخباري!", "success");
}

async function saveStoreInfo() {
  ACTIVE_STORE.nameAr = document.getElementById("si-nar").value;
  ACTIVE_STORE.nameEn = document.getElementById("si-nen").value;
  ACTIVE_STORE.address = document.getElementById("si-ad").value;
  ACTIVE_STORE.hours = document.getElementById("si-hr").value;
  ACTIVE_STORE.invoiceNotes = document.getElementById("si-notes").value;
  const keys = ["phone","whatsapp","email","location","tiktok","twitter","linkedin","instagram","snapchat","facebook","youtube","telegram"];
  ACTIVE_STORE.contactLinks = ACTIVE_STORE.contactLinks || {};
  keys.forEach(k => {
    ACTIVE_STORE.contactLinks[k] = {
      enabled: !!document.getElementById("cl-en-" + k)?.checked,
      url: (document.getElementById("cl-url-" + k)?.value || "").trim()
    };
  });
  ACTIVE_STORE.phone = ACTIVE_STORE.contactLinks.phone.url || ACTIVE_STORE.phone;
  ACTIVE_STORE.whatsapp = ACTIVE_STORE.contactLinks.whatsapp.url || ACTIVE_STORE.whatsapp;
  ACTIVE_STORE.email = ACTIVE_STORE.contactLinks.email.url || ACTIVE_STORE.email;
  const lf = document.getElementById("si-logo").files[0];
  if (lf) ACTIVE_STORE.logo = typeof compressImageFile === "function" ? await compressImageFile(lf, 256, 0.85) : await readFileAsDataURL(lf);
  await saveState(ACTIVE_STORE);
  renderHeader();
  if (typeof renderFooterContacts === "function") renderFooterContacts();
  show3DAlert("تم الحفظ", "تم حفظ معلومات المتجر وأزرار التواصل بنجاح!", "success");
}

function printReportWindow(title) {
  const delivered = ACTIVE_STORE.orders.filter(o => o.paymentConfirmed && o.status !== "cancelled" && o.status !== "refunded");
  const total = delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0);
  const purch = (ACTIVE_STORE.purchases || []).reduce((s, p) => s + Number(p.amount || 0), 0);
  const net = total - purch;
  const summaryHtml = `
    <div>عدد الطلبات المسلمة: <strong>${delivered.length}</strong></div>
    <div>إجمالي المبيعات: <strong>${total.toFixed(2)} JOD</strong></div>
    <div>إجمالي المشتريات: <strong>${purch.toFixed(2)} JOD</strong></div>
    <div style="font-size:15px;margin-top:4px;">صافي الربح التقديري: <strong>${net.toFixed(2)} JOD</strong></div>
  `;
  const rows = delivered.slice(0, 50).map((o, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${o.id}</td>
      <td>${o.customerName} (${o.city || "-"})</td>
      <td>${new Date(o.createdAt).toLocaleDateString("ar-JO")}</td>
      <td>${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} JOD</td>
    </tr>
  `).join("") || '<tr><td colspan="5">لا توجد طلبات مسلمة</td></tr>';
  const tableHtml = `<table><thead><tr><th>#</th><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>`;
  printHTMLWindow(buildReportHTML(ACTIVE_STORE, title, summaryHtml, tableHtml, "A4"));
}

async function addPurchaseRecord() {
  let img = "";
  const f = document.getElementById("pur-img").files[0];
  if (f) img = await readFileAsDataURL(f);
  ACTIVE_STORE.purchases.push({ id: "PUR-" + Date.now(), item: document.getElementById("pur-item").value, amount: Number(document.getElementById("pur-amt").value || 0), supplier: document.getElementById("pur-sup").value, image: img, createdAt: new Date().toISOString() });
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم الحفظ", "تم تسجيل فاتورة المشتريات في قاعدة البيانات.", "success");
}

async function addStockQty(idx) {
  const add = Number(document.getElementById("add-stk-" + idx).value || 0);
  if (add > 0) { ACTIVE_STORE.products[idx].stock += add; await saveState(ACTIVE_STORE); renderDashTabContent(); }
}

async function handleExportDb() {
  const pass = document.getElementById("db-exp-pass").value;
  if (!pass) return show3DAlert("تنبيه", "يجب وضع كلمة سر لتصدير قاعدة البيانات.", "warning");
  try {
    const encText = await exportEncryptedDatabase(ACTIVE_STORE, pass);
    const blob = new Blob([encText], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ACTIVE_STORE.storeId}_Backup.ssdb`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    show3DAlert("تم التصدير", "تم تصدير قاعدة البيانات المشفرة بصيغة (.ssdb) بنجاح!", "success");
  } catch (err) {
    show3DAlert("خطأ في التصدير", "تعذر تصدير قاعدة البيانات: " + (err?.message || err), "error");
  }
}

async function handleImportDb() {
  const f = document.getElementById("db-imp-file").files[0];
  const pass = document.getElementById("db-imp-pass").value;
  if (!f || !pass) return show3DAlert("تنبيه", "اختر ملف .ssdb وأدخل كلمة السر.", "warning");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:520px;border:2px solid #38bdf8;">
      <h3 style="margin-top:0;color:#38bdf8;">💾 جاري تحميل واستيراد قاعدة البيانات...</h3>
      <div style="background:#020617;border-radius:10px;height:14px;overflow:hidden;border:1px solid #334155;margin:10px 0;">
        <div id="db-imp-bar" style="width:15%;height:100%;background:linear-gradient(90deg,#0284c7,#10b981);transition:width .3s;"></div>
      </div>
      <div id="db-imp-log" style="font-family:monospace;font-size:12px;color:#34d399;background:#020617;padding:10px;border-radius:10px;min-height:80px;">⏳ جاري قراءة ملف قاعدة البيانات...</div>
    </div></div>`;
  try {
    const bar = document.getElementById("db-imp-bar");
    const log = document.getElementById("db-imp-log");
    const text = await f.text();
    if (bar) bar.style.width = "45%";
    if (log) log.innerHTML += "<br>🔓 جاري فك التشفير والتحقق من سلامة الجداول...";
    await new Promise(r => setTimeout(r, 450));
    const storeData = await importEncryptedDatabase(text, pass);
    if (bar) bar.style.width = "80%";
    if (log) log.innerHTML += "<br>☁️ جاري تحميل السجلات والمنتجات والطلبات إلى المتجر...";
    ACTIVE_STORE = storeData;
    await saveState(ACTIVE_STORE);
    if (bar) bar.style.width = "100%";
    await new Promise(r => setTimeout(r, 350));
    closeAppModal();
    show3DAlert("تم تحميل قاعدة البيانات", "تم استيراد وتحميل قاعدة البيانات بنجاح!", "success");
    location.reload();
  } catch (e) {
    closeAppModal();
    show3DAlert("فشل التحميل", "كلمة المرور خاطئة أو الملف تالف!", "error");
  }
}

function openSubForm(planId, planTitle, priceJOD, durationDays) {
  const f = document.getElementById("sub-order-form");
  f.classList.remove("hidden");
  f.innerHTML = `
    <div class="glass3d">
      <h4>طلب اشتراك: ${planTitle} (${priceJOD} د.أ / ${durationDays} يوم)</h4>
      <div class="grid2">
        <input id="sf-name" placeholder="الاسم الكامل *" />
        <input id="sf-email" placeholder="البريد الإلكتروني *" />
        <input id="sf-phone" placeholder="رقم الهاتف *" />
        <select id="sf-pay" onchange="document.getElementById('sf-proof-wrap').classList.toggle('hidden',this.value!=='cliq')">
          <option value="cash">كاش</option><option value="cliq">كليك (Cliq)</option>
        </select>
      </div>
      <div id="sf-proof-wrap" class="hidden"><label>صورة إثبات الدفع (Cliq):</label><input type="file" id="sf-proof" accept="image/*" /></div>
      <button class="btn3d btn-green" style="margin-top:12px;" onclick="submitSubOrder('${planId}','${planTitle}',${priceJOD},${durationDays})">📨 إرسال الطلب للإدارة والإيميلات</button>
    </div>`;
}

async function submitSubOrder(planId, planTitle, priceJOD, durationDays) {
  const name = document.getElementById("sf-name").value.trim();
  const email = document.getElementById("sf-email").value.trim();
  const phone = document.getElementById("sf-phone").value.trim();
  const pay = document.getElementById("sf-pay").value;
  if (!name || !email || !phone) return show3DAlert("بيانات ناقصة", "أدخل الاسم والإيميل والهاتف.", "warning");
  let proof = "";
  if (pay === "cliq") {
    const pf = document.getElementById("sf-proof").files[0];
    if (!pf) return show3DAlert("تنبيه", "يرجى رفع صورة إثبات الدفع لـ Cliq.", "warning");
    proof = await readFileAsDataURL(pf);
  }
  const reqs = getSubRequests();
  reqs.unshift({
    requestId: "SUB-" + Date.now(), storeId: ACTIVE_STORE.storeId, storeName: ACTIVE_STORE.nameAr,
    planId, planTitle, priceJOD, durationDays, customerName: name, customerEmail: email, customerPhone: phone,
    paymentMethod: pay, proofImage: proof, status: "pending", createdAt: new Date().toISOString()
  });
  await saveSubRequests(reqs);
  const mailBody = encodeURIComponent(`طلب اشتراك جديد:\nالمتجر: ${ACTIVE_STORE.storeId} (${ACTIVE_STORE.nameAr})\nالخطة: ${planTitle} (${priceJOD} د.أ)\nالاسم: ${name}\nالإيميل: ${email}\nالهاتف: ${phone}\nالدفع: ${pay}`);
  window.open(`mailto:moshaxana@gmail.com,ps4.amercan@gmail.com?subject=Subscription Request ${ACTIVE_STORE.storeId}&body=${mailBody}`, "_blank");
  show3DAlert("تم الإرسال", "تم إرسال طلب الاشتراك لبوابة التراخيص وتجهيز رسالة الإيميل إلى moshaxana@gmail.com و ps4.amercan@gmail.com!", "success");
}

async function applyManualSsupd() {
  const f = document.getElementById("upd-pkg-file").files[0];
  if (!f || !f.name.endsWith(".ssupd")) return show3DAlert("صيغة مرفوضة", "يجب اختيار ملف تحديث بامتداد (.ssupd) فقط!", "error");
  try {
    const upd = JSON.parse(await f.text());
    if (upd.packageFormat !== "SMARTSTORE_3D_SSUPD_V1") throw new Error("Invalid");
    trigger3DUpdateModal(upd);
  } catch (e) {
    show3DAlert("ملف غير صالح", "ملف التحديث غير متوافق.", "error");
  }
}

async function saveCityDeliveryFee() {
  const c = document.getElementById("del-city").value.trim();
  const f = Number(document.getElementById("del-fee").value || 0);
  if (!c) return;
  ACTIVE_STORE.deliveryFees[c] = f;
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

function handleExcelInvoiceUpload(inp) {
  const f = inp.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = async (e) => {
    const wb = XLSX.read(e.target.result, { type: "array" });
    ACTIVE_STORE.customExcelInvoice = wb.SheetNames[0];
    await saveState(ACTIVE_STORE);
    show3DAlert("تم الرفع", `تم اعتماد قالب Excel (${f.name}) للفواتير بنجاح!`, "success");
  };
  r.readAsArrayBuffer(f);
}

async function addAiQa() {
  const q = document.getElementById("ai-qa-q").value.trim();
  const a = document.getElementById("ai-qa-a").value.trim();
  if (!q || !a) return;
  ACTIVE_STORE.aiAssistant.qaList.push({ id: "QA-" + Date.now(), qAr: q, aAr: a, qEn: q, aEn: a });
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

async function addNewAd() {
  let img = "";
  const f = document.getElementById("ad-img").files[0];
  if (f) img = await readFileAsDataURL(f);
  ACTIVE_STORE.ads.push({
    id: "AD-" + Date.now(),
    clientName: document.getElementById("ad-client").value.trim(),
    title: document.getElementById("ad-title").value.trim(),
    redirectUrl: document.getElementById("ad-url").value.trim(),
    price: Number(document.getElementById("ad-price").value || 0),
    position: document.getElementById("ad-pos").value,
    paid: document.getElementById("ad-paid").value === "1",
    width: Number(document.getElementById("ad-w").value || 120),
    height: Number(document.getElementById("ad-h").value || 70),
    image: img
  });
  await saveState(ACTIVE_STORE);
  renderAds();
  renderDashTabContent();
}


function toggleProductTypePanels() {
  const t = document.getElementById("p-type")?.value;
  document.getElementById("p-multi-panel")?.classList.toggle("hidden", t !== "multi");
  document.getElementById("p-custom-hint")?.classList.toggle("hidden", t !== "customize");
  if (t === "multi" && !document.querySelectorAll(".var-row").length) addVariantRow();
}

function addVariantRow(size = "", color = "", stock = 10) {
  const list = document.getElementById("p-variants-list");
  if (!list) return;
  const row = document.createElement("div");
  row.className = "var-row";
  row.style.cssText = "display:grid;grid-template-columns:1fr 1fr 90px 40px;gap:6px;align-items:center;";
  row.innerHTML = `
    <input class="var-size" placeholder="القياس (مثل XL)" value="${size}" style="margin:0;" />
    <input class="var-color" placeholder="اللون (مثل أحمر)" value="${color}" style="margin:0;" />
    <input class="var-stock" type="number" placeholder="الكمية" value="${stock}" style="margin:0;" />
    <button type="button" class="btn3d btn-red" style="padding:6px;" onclick="this.parentElement.remove()">✖</button>
  `;
  list.appendChild(row);
}

async function saveProductAction() {
  const vars = Array.from(document.querySelectorAll(".var-row")).map(r => ({
    size: r.querySelector(".var-size").value.trim(),
    color: r.querySelector(".var-color").value.trim(),
    stock: Number(r.querySelector(".var-stock").value || 10)
  })).filter(v => v.size || v.color);

  const prod = {
    id: document.getElementById("p-id").value.trim(),
    barcode: document.getElementById("p-bar").value.trim(),
    nameAr: document.getElementById("p-ar").value.trim(),
    nameEn: document.getElementById("p-en").value.trim() || document.getElementById("p-ar").value.trim(),
    categoryId: document.getElementById("p-cat").value,
    price: Number(document.getElementById("p-price").value || 0),
    discountPrice: Number(document.getElementById("p-dprice").value || 0),
    discountOccasion: document.getElementById("p-docc").value.trim(),
    discountEnd: document.getElementById("p-dend").value,
    type: document.getElementById("p-type").value,
    stock: Number(document.getElementById("p-stock").value || 0),
    coverImage: "",
    extraImages: [],
    variants: vars,
    reviews: []
  };
  const cf = document.getElementById("p-cover").files[0];
  if (cf) {
    prod.coverImage = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(cf, `stores/${ACTIVE_STORE.storeId}/products/${prod.id}_cover_${Date.now()}.jpg`, 900, 0.8)
      : await readFileAsDataURL(cf);
  }
  const ef = document.getElementById("p-extra").files;
  for (let i = 0; i < Math.min(5, ef.length); i++) {
    const u = typeof uploadImageToStorage === "function"
      ? await uploadImageToStorage(ef[i], `stores/${ACTIVE_STORE.storeId}/products/${prod.id}_ex${i}_${Date.now()}.jpg`, 900, 0.78)
      : await readFileAsDataURL(ef[i]);
    prod.extraImages.push(u);
  }

  if (CURRENT_USER.role === "employee") {
    ACTIVE_STORE.employeeRequests.unshift({ type: "product", staffName: CURRENT_USER.name, summary: `طلب نشر: ${prod.nameAr}`, payload: prod, status: "pending", gmReply: "" });
    await saveState(ACTIVE_STORE);
    return show3DAlert("تم الإرسال", "تم إرسال طلب نشر المنتج للمدير العام للموافقة!", "success");
  }
  const idx = Number(document.getElementById("p-edit-idx").value);
  if (idx >= 0) {
    const prev = ACTIVE_STORE.products[idx];
    ACTIVE_STORE.products[idx] = {
      ...prev,
      ...prod,
      coverImage: prod.coverImage || prev.coverImage,
      extraImages: prod.extraImages.length ? prod.extraImages : (prev.extraImages || []),
      reviews: prev.reviews || []
    };
  } else {
    ACTIVE_STORE.products.unshift(prod);
  }
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الحفظ", "تم حفظ المنتج بنجاح!", "success");
}

function editProductForm(idx) {
  const p = ACTIVE_STORE.products[idx];
  if (!p) return;
  document.getElementById("p-edit-idx").value = idx;
  document.getElementById("p-id").value = p.id;
  document.getElementById("p-bar").value = p.barcode || "";
  document.getElementById("p-ar").value = p.nameAr;
  document.getElementById("p-en").value = p.nameEn;
  document.getElementById("p-cat").value = p.categoryId || "";
  document.getElementById("p-price").value = p.price;
  document.getElementById("p-dprice").value = p.discountPrice || "";
  document.getElementById("p-docc").value = p.discountOccasion || "";
  document.getElementById("p-dend").value = p.discountEnd ? p.discountEnd.slice(0,16) : "";
  document.getElementById("p-type").value = p.type || "standard";
  document.getElementById("p-stock").value = p.stock;
  const list = document.getElementById("p-variants-list");
  if (list) list.innerHTML = "";
  toggleProductTypePanels();
  if (p.type === "multi" && (p.variants || []).length) {
    if (list) list.innerHTML = "";
    p.variants.forEach(v => addVariantRow(v.size, v.color, v.stock));
  }
  const btn = document.getElementById("p-save-btn");
  if (btn) btn.textContent = "💾 حفظ التعديلات على المنتج";
  document.getElementById("dash-content-area").scrollIntoView({ behavior: "smooth" });
}

function onNewUserCategoryChange() {
  const catId = document.getElementById("nu-cat")?.value;
  const cat = getStoreUserCategories(ACTIVE_STORE).find(c => c.id === catId);
  if (!cat) return;
  const def = cat.defaultPermissions || [];
  document.querySelectorAll(".nu-perm-chk").forEach(chk => {
    chk.checked = def.includes("all") || def.includes(chk.value);
  });
}

async function addStaffUser() {
  const catId = document.getElementById("nu-cat")?.value || "order_taker";
  const cat = getStoreUserCategories(ACTIVE_STORE).find(c => c.id === catId);
  const role = (CURRENT_USER.role === "gm" && cat?.baseRole === "gm") ? "gm" : "employee";
  const checkedPerms = Array.from(document.querySelectorAll(".nu-perm-chk:checked")).map(c => c.value);
  const defPerms = cat?.defaultPermissions || [];
  const isCustom = role !== "gm" && (checkedPerms.length !== defPerms.length || checkedPerms.some(p => !defPerms.includes(p)));
  const perms = role === "gm" ? ["all"] : checkedPerms;
  const username = document.getElementById("nu-user").value.trim();
  const name = document.getElementById("nu-name").value.trim();
  const password = document.getElementById("nu-pass").value;
  if (!username || !password || !name) return show3DAlert("تنبيه", "يرجى إدخال الاسم واسم المستخدم وكلمة المرور.", "warning");
  if ((ACTIVE_STORE.users || []).some(u => u.username === username)) return show3DAlert("تنبيه", "اسم المستخدم مسجل مسبقاً.", "warning");
  ACTIVE_STORE.users.push({
    id: "U-" + Date.now(),
    username,
    password,
    name,
    role,
    categoryId: catId,
    customPermissions: isCustom,
    email: "", phone: "", country: "الأردن", city: "عمان", gender: "ذكر",
    createdAt: new Date().toISOString(),
    blocked: false,
    permissions: perms
  });
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تمت الإضافة", "تم إنشاء حساب الموظف بنجاح!", "success");
}

function editCityFeeModal(cityName) {
  const currentFee = ACTIVE_STORE.deliveryFees[cityName] || 0;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:420px;">
      <h3 style="color:var(--gold);margin-top:0;">✏️ تعديل المدينة وقيمة التوصيل</h3>
      <label>اسم المدينة</label><input id="ecf-name" value="${cityName}" />
      <label>قيمة التوصيل (د.أ)</label><input id="ecf-fee" type="number" step="0.5" value="${currentFee}" />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" onclick="saveEditedCityFee('${cityName}')">💾 حفظ التعديل</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function saveEditedCityFee(oldCity) {
  const newCity = document.getElementById("ecf-name").value.trim();
  const newFee = Number(document.getElementById("ecf-fee").value || 0);
  if (!newCity) return;
  if (oldCity !== newCity) delete ACTIVE_STORE.deliveryFees[oldCity];
  ACTIVE_STORE.deliveryFees[newCity] = newFee;
  await saveState(ACTIVE_STORE);
  closeAppModal();
  renderDashTabContent();
}

async function markAdPaid(adId) {
  const ad = (ACTIVE_STORE.ads || []).find(a => a.id === adId);
  if (ad) { ad.paid = true; await saveState(ACTIVE_STORE); renderDashTabContent(); }
}

function openPeriodReport(period) {
  const now = new Date();
  let start = new Date(0);
  let title = "تقرير تفصيلي";
  if (period === "weekly") { start = new Date(now - 7 * 86400000); title = "التقرير الأسبوعي"; }
  else if (period === "monthly") { start = new Date(now - 30 * 86400000); title = "التقرير الشهري"; }
  else if (period === "yearly") { start = new Date(now - 365 * 86400000); title = "التقرير السنوي"; }
  else if (period === "eod") { start = new Date(now.toISOString().slice(0,10) + "T00:00:00"); title = "تقرير نهاية اليوم (12:00AM - الآن)"; }
  else if (period === "custom") {
    const f = document.getElementById("rep-from")?.value;
    const t = document.getElementById("rep-to")?.value;
    start = f ? new Date(f) : new Date(0);
    title = `تقرير مخصص (${f||"..."} إلى ${t||"..."})`;
  }
  const delivered = ACTIVE_STORE.orders.filter(o => o.status === "delivered" && new Date(o.createdAt) >= start);
  const totalSales = delivered.reduce((s, o) => s + Number(o.subtotal || 0), 0);
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <h3 style="color:var(--accent);margin-top:0;">👁️ معاينة: ${title}</h3>
      <p><strong>المتجر:</strong> ${ACTIVE_STORE.nameAr} (${ACTIVE_STORE.storeId})<br><strong>عدد الطلبات المسلمة:</strong> ${delivered.length}<br><strong>إجمالي المبيعات:</strong> ${totalSales.toFixed(2)} د.أ</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
        <button class="btn3d btn-blue" onclick="printFormattedReport('${title}', ${delivered.length}, ${totalSales}, 'A4')">🖨️ طباعة A4</button>
        <button class="btn3d btn-purple" onclick="printFormattedReport('${title}', ${delivered.length}, ${totalSales}, '80mm')">🧾 طباعة حرارية 80mm</button>
        <button class="btn3d btn-green" onclick="printFormattedReport('${title}', ${delivered.length}, ${totalSales}, 'A4')">📄 حفظ PDF</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖ إغلاق</button>
      </div>
    </div></div>`;
}

function printFormattedReport(title, count, total, paper) {
  const delivered = ACTIVE_STORE.orders.filter(o => o.paymentConfirmed && o.status !== "cancelled" && o.status !== "refunded");
  const metrics = typeof computeOrdersNetProfit === "function" ? computeOrdersNetProfit(delivered, ACTIVE_STORE) : { totalCost: 0 };
  const cost = Number(metrics.totalCost || 0);
  const net = Number(total || 0) - cost;
  const summaryHtml = `
    <div>عدد الطلبات المسلمة: <strong>${count}</strong></div>
    <div>إجمالي المبيعات: <strong>${Number(total || 0).toFixed(2)} JOD</strong></div>
    <div>إجمالي تكلفة المنتجات: <strong>${cost.toFixed(2)} JOD</strong></div>
    <div style="font-size:15px;margin-top:4px;">صافي الربح (بعد خصم التكلفة): <strong>${net.toFixed(2)} JOD</strong></div>
  `;
  const rows = delivered.slice(0, 50).map((o, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${o.id}</td>
      <td>${o.customerName}</td>
      <td>${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} JOD</td>
    </tr>
  `).join("") || '<tr><td colspan="4">لا توجد طلبات في هذه الفترة</td></tr>';
  const tableHtml = `<table><thead><tr><th>#</th><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>`;
  printHTMLWindow(buildReportHTML(ACTIVE_STORE, title, summaryHtml, tableHtml, paper || "A4"));
}


async function saveProductAction() {
  const idx = Number(document.getElementById("p-edit-idx").value);
  const maxP = Number(ACTIVE_STORE.maxProducts ?? 240);
  if (idx < 0 && maxP >= 0 && ACTIVE_STORE.products.length >= maxP) {
    return show3DAlert("تم بلوغ الحد الأقصى", `باقة متجرك الحالية تسمح بحد أقصى (${maxP}) منتجاً فقط. يرجى ترقية الباقة لإضافة المزيد.`, "warning");
  }
  const vars = Array.from(document.querySelectorAll(".var-row")).map(r => ({
    size: r.querySelector(".var-size").value.trim(),
    color: r.querySelector(".var-color").value.trim(),
    stock: Number(r.querySelector(".var-stock").value || 10)
  })).filter(v => v.size || v.color);

  const prod = {
    id: document.getElementById("p-id").value.trim() || ("PRD-" + Math.floor(1000 + Math.random() * 9000)),
    barcode: document.getElementById("p-bar").value.trim(),
    nameAr: document.getElementById("p-ar").value.trim(),
    nameEn: document.getElementById("p-en").value.trim() || document.getElementById("p-ar").value.trim(),
    descAr: document.getElementById("p-desc-ar")?.value.trim() || "",
    descEn: document.getElementById("p-desc-en")?.value.trim() || "",
    categoryId: document.getElementById("p-cat").value,
    price: Number(document.getElementById("p-price").value || 0),
    discountPrice: Number(document.getElementById("p-dprice").value || 0),
    discountOccasion: document.getElementById("p-docc").value.trim(),
    discountEnd: document.getElementById("p-dend").value,
    type: document.getElementById("p-type").value,
    stock: Number(document.getElementById("p-stock").value || 0),
    coverImage: "",
    extraImages: [],
    variants: vars,
    reviews: []
  };
  if (!prod.nameAr) return show3DAlert("بيانات ناقصة", "يرجى إدخال اسم المنتج على الأقل.", "warning");
  const cf = document.getElementById("p-cover").files[0];
  if (cf) prod.coverImage = await compressImageFile(cf, 640, 0.72);
  const ef = document.getElementById("p-extra").files;
  for (let i = 0; i < Math.min(5, ef.length); i++) prod.extraImages.push(await compressImageFile(ef[i], 640, 0.70));

  if (CURRENT_USER.role === "employee") {
    ACTIVE_STORE.employeeRequests.unshift({ type: "product", staffName: CURRENT_USER.name, summary: `طلب نشر: ${prod.nameAr}`, payload: prod, status: "pending", gmReply: "" });
    await saveState(ACTIVE_STORE);
    return show3DAlert("تم الإرسال", "تم إرسال طلب نشر المنتج للمدير العام للموافقة!", "success");
  }
  if (idx >= 0) {
    const prev = ACTIVE_STORE.products[idx];
    ACTIVE_STORE.products[idx] = {
      ...prev,
      ...prod,
      coverImage: prod.coverImage || prev.coverImage,
      extraImages: prod.extraImages.length ? prod.extraImages : (prev.extraImages || []),
      reviews: prev.reviews || []
    };
  } else {
    ACTIVE_STORE.products.unshift(prod);
  }
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الحفظ", idx >= 0 ? "تم تعديل المنتج وتطبيق التعديلات بنجاح!" : "تم نشر المنتج الجديد بنجاح!", "success");
}

function editProductForm(idx) {
  const p = ACTIVE_STORE.products[idx];
  if (!p) return;
  document.getElementById("p-edit-idx").value = idx;
  document.getElementById("p-id").value = p.id;
  document.getElementById("p-bar").value = p.barcode || "";
  document.getElementById("p-ar").value = p.nameAr;
  document.getElementById("p-en").value = p.nameEn;
  if (document.getElementById("p-desc-ar")) document.getElementById("p-desc-ar").value = p.descAr || "";
  if (document.getElementById("p-desc-en")) document.getElementById("p-desc-en").value = p.descEn || "";
  document.getElementById("p-cat").value = p.categoryId || "";
  document.getElementById("p-price").value = p.price;
  document.getElementById("p-dprice").value = p.discountPrice || "";
  document.getElementById("p-docc").value = p.discountOccasion || "";
  document.getElementById("p-dend").value = p.discountEnd ? p.discountEnd.slice(0,16) : "";
  document.getElementById("p-type").value = p.type || "standard";
  document.getElementById("p-stock").value = p.stock;
  const list = document.getElementById("p-variants-list");
  if (list) list.innerHTML = "";
  toggleProductTypePanels();
  if (p.type === "multi" && (p.variants || []).length) {
    if (list) list.innerHTML = "";
    p.variants.forEach(v => addVariantRow(v.size, v.color, v.stock));
  }
  const btn = document.getElementById("p-save-btn");
  if (btn) btn.textContent = "💾 حفظ التعديلات على المنتج";
  document.getElementById("dash-content-area").scrollIntoView({ behavior: "smooth" });
}

function editCategoryModal(idx) {
  const c = ACTIVE_STORE.categories[idx];
  if (!c) return;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `<div class="modal-overlay"><div class="modal-box" style="max-width:420px;">
    <h3 style="color:var(--gold);margin-top:0;">✏️ تعديل التصنيف</h3>
    <label>الاسم بالعربي</label><input id="ecat-ar" value="${c.nameAr}" />
    <label>الاسم بالإنجليزي</label><input id="ecat-en" value="${c.nameEn}" />
    <div style="display:flex;gap:10px;margin-top:14px;">
      <button class="btn3d btn-green" onclick="ACTIVE_STORE.categories[${idx}].nameAr=document.getElementById('ecat-ar').value.trim();ACTIVE_STORE.categories[${idx}].nameEn=document.getElementById('ecat-en').value.trim();saveState(ACTIVE_STORE);renderCategoriesFilter();closeAppModal();renderDashTabContent();">💾 حفظ</button>
      <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
    </div>
  </div></div>`;
}

async function addCategory() {
  const maxC = Number(ACTIVE_STORE.maxCategories ?? -1);
  if (maxC >= 0 && ACTIVE_STORE.categories.length >= maxC) {
    return show3DAlert("تم بلوغ الحد الأقصى", `الحد الأقصى للتصنيفات في باقتك هو (${maxC}).`, "warning");
  }
  const ar = document.getElementById("new-cat-ar").value.trim();
  const en = document.getElementById("new-cat-en").value.trim() || ar;
  if (!ar) return;
  ACTIVE_STORE.categories.push({ id: "CAT-" + Date.now(), nameAr: ar, nameEn: en });
  await saveState(ACTIVE_STORE);
  renderCategoriesFilter();
  renderDashTabContent();
}

function syncLegacyPm() {
  const list = ACTIVE_STORE.paymentMethods.list || [];
  ACTIVE_STORE.paymentMethods.cod = list.some(m => m.id === "cod" && m.enabled);
  ACTIVE_STORE.paymentMethods.visa = list.some(m => m.id === "visa" && m.enabled);
  ACTIVE_STORE.paymentMethods.cliq = list.some(m => m.id === "cliq" && m.enabled);
}

async function addPaymentMethod() {
  const ar = document.getElementById("pm-new-ar").value.trim();
  const en = document.getElementById("pm-new-en").value.trim() || ar;
  const reqP = document.getElementById("pm-new-proof").checked;
  const defPaid = document.getElementById("pm-new-status")?.value || "unpaid";
  if (!ar) return;
  ACTIVE_STORE.paymentMethods.list.push({ id: "pm_" + Date.now(), nameAr: ar, nameEn: en, enabled: true, requireProof: reqP, defaultPaid: defPaid });
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

function editPaymentMethodModal(idx) {
  const m = ACTIVE_STORE.paymentMethods.list[idx];
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `<div class="modal-overlay"><div class="modal-box" style="max-width:420px;">
    <h3 style="color:var(--gold);margin-top:0;">✏️ تعديل طريقة الدفع</h3>
    <label>الاسم بالعربي</label><input id="epm-ar" value="${m.nameAr}" />
    <label>الاسم بالإنجليزي</label><input id="epm-en" value="${m.nameEn}" />
    <label>الحالة على الفاتورة</label>
    <select id="epm-status">
      <option value="unpaid" ${m.defaultPaid!=="paid"?"selected":""}>💵 غير مدفوع</option>
      <option value="paid" ${m.defaultPaid==="paid"?"selected":""}>✅ مدفوع</option>
    </select>
    <label><input type="checkbox" id="epm-proof" style="width:auto;" ${m.requireProof?"checked":""} /> يتطلب صورة إثبات دفع</label>
    <div style="display:flex;gap:10px;margin-top:14px;">
      <button class="btn3d btn-green" onclick="ACTIVE_STORE.paymentMethods.list[${idx}].nameAr=document.getElementById('epm-ar').value.trim();ACTIVE_STORE.paymentMethods.list[${idx}].nameEn=document.getElementById('epm-en').value.trim();ACTIVE_STORE.paymentMethods.list[${idx}].defaultPaid=document.getElementById('epm-status').value;ACTIVE_STORE.paymentMethods.list[${idx}].requireProof=document.getElementById('epm-proof').checked;saveState(ACTIVE_STORE);closeAppModal();renderDashTabContent();">💾 حفظ</button>
      <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
    </div>
  </div></div>`;
}

async function deletePaymentMethod(idx) {
  ACTIVE_STORE.paymentMethods.list.splice(idx, 1);
  syncLegacyPm();
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

function previewReviewModal(pIdx, rIdx) {
  const p = ACTIVE_STORE.products[pIdx];
  const r = p.reviews[rIdx];
  show3DAlert("معاينة التقييم", `المنتج: ${p.nameAr}
العميل: ${r.userName}
التقييم: ${"⭐".repeat(r.rating)}
التعليق:
${r.comment}`, "info");
}

async function decideReview(pIdx, rIdx, action) {
  if (action === "approve") ACTIVE_STORE.products[pIdx].reviews[rIdx].approved = true;
  else ACTIVE_STORE.products[pIdx].reviews.splice(rIdx, 1);
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
}

function contactReviewCustomer(userId, prodName) {
  const u = ACTIVE_STORE.users.find(x => x.id === userId);
  const ph = (u?.phone || ACTIVE_STORE.whatsapp || "962787774183").replace(/[^0-9]/g, "");
  window.location.href = `https://wa.me/${ph}?text=${encodeURIComponent("مرحباً " + (u?.name||"") + "، نتواصل معك بخصوص تقييمك على المنتج: " + prodName + " لحل أي مشكلة واجهتك.")}`;
}

async function addWhatsappOrderNum() {
  const num = document.getElementById("wa-new-num").value.trim().replace(/[^0-9]/g, "");
  if (!num) return;
  ACTIVE_STORE.whatsappOrderNumbers = ACTIVE_STORE.whatsappOrderNumbers || [];
  ACTIVE_STORE.whatsappOrderNumbers.push(num);
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

function openEditReviewModal(pIdx, rIdx) {
  const p = ACTIVE_STORE.products[pIdx];
  const r = p.reviews[rIdx];
  document.getElementById("app-modal-root").innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="margin-top:0;color:var(--gold);">✏️ تعديل التقييم (${p.nameAr})</h3>
      <label>اسم العميل</label>
      <input id="er-name" value="${r.userName}" />
      <label>التقييم (1 إلى 5)</label>
      <input type="number" id="er-rating" min="1" max="5" value="${r.rating}" />
      <label>التعليق</label>
      <textarea id="er-comment" rows="3">${r.comment}</textarea>
      <label>حالة النشر</label>
      <select id="er-approved">
        <option value="true" ${r.approved?"selected":""}>منشور</option>
        <option value="false" ${!r.approved?"selected":""}>معلق</option>
      </select>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" onclick="saveEditedReview(${pIdx}, ${rIdx})">💾 حفظ</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function saveEditedReview(pIdx, rIdx) {
  const r = ACTIVE_STORE.products[pIdx].reviews[rIdx];
  r.userName = document.getElementById("er-name").value.trim() || r.userName;
  r.rating = Math.min(5, Math.max(1, Number(document.getElementById("er-rating").value || 5)));
  r.comment = document.getElementById("er-comment").value.trim();
  r.approved = document.getElementById("er-approved").value === "true";
  await saveState(ACTIVE_STORE);
  closeAppModal();
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم التعديل", "تم حفظ تعديل التقييم بنجاح.", "success");
}

async function deleteReview(pIdx, rIdx) {
  ACTIVE_STORE.products[pIdx].reviews.splice(rIdx, 1);
  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الحذف", "تم حذف التقييم بنجاح.", "info");
}

async function confirmWaOrder(id) {
  const o = (ACTIVE_STORE.whatsappOrders || []).find(x => x.id === id);
  if (!o) return;
  o.status = "confirmed";
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم التأكيد", "تم تأكيد طلب الواتساب ونقله إلى قسم الطلبات المؤكدة.", "success");
}

async function cancelWaOrder(id) {
  const o = (ACTIVE_STORE.whatsappOrders || []).find(x => x.id === id);
  if (!o) return;
  o.status = "cancelled";
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم الإلغاء", "تم إلغاء طلب الواتساب.", "info");
}

async function deliverWaOrder(id) {
  const o = (ACTIVE_STORE.whatsappOrders || []).find(x => x.id === id);
  if (!o) return;
  o.status = "delivered";
  o.deliveredAt = new Date().toISOString();

  // Deduct stock from inventory
  (o.items || []).forEach(ci => {
    const p = ACTIVE_STORE.products.find(x => x.id === ci.productId);
    if (p) p.stock = Math.max(0, Number(p.stock || 0) - Number(ci.qty || 1));
  });

  // Transfer to Sales Orders & Reports
  ACTIVE_STORE.orders = ACTIVE_STORE.orders || [];
  ACTIVE_STORE.orders.unshift({
    id: o.id,
    trackingNumber: "TRK-WA-" + Math.floor(100000 + Math.random() * 900000),
    customerId: "WA-GUEST",
    customerName: o.customerName,
    customerPhone: o.customerPhone || "-",
    country: "الأردن",
    city: o.city,
    items: JSON.parse(JSON.stringify(o.items)),
    subtotal: Number(o.subtotal || 0),
    deliveryFee: Number(o.deliveryFee || 0),
    paymentMethod: "whatsapp_cod",
    paymentProof: "",
    paymentConfirmed: true,
    status: "delivered",
    source: "whatsapp",
    createdAt: o.createdAt,
    deliveredAt: o.deliveredAt
  });

  await saveState(ACTIVE_STORE);
  renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم تأكيد الاستلام والتحصيل", "تم تأكيد استلام الطلب وتحصيل ثمنه وترحيله تلقائياً إلى تقارير المبيعات والجرد!", "success");
}

function buildWaTempOrder(o) {
  return {
    id: o.id,
    trackingNumber: o.trackingNumber || o.id,
    createdAt: o.createdAt || new Date().toISOString(),
    customerName: o.customerName || "عميل واتساب",
    customerPhone: o.customerPhone || "-",
    country: o.country || "",
    city: o.city || "-",
    items: o.items || [],
    subtotal: Number(o.subtotal || 0),
    deliveryFee: Number(o.deliveryFee || 0),
    paymentMethod: "whatsapp",
    paymentMethodName: "WhatsApp Order",
    paymentConfirmed: o.status === "delivered",
    status: o.status || "pending"
  };
}

function previewWaOrder(id) {
  const o = (ACTIVE_STORE.whatsappOrders || []).find(x => x.id === id);
  if (!o) return;
  const html = buildInvoiceHTML(ACTIVE_STORE, buildWaTempOrder(o), "A4");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `<div class="modal-overlay"><div class="modal-box"><div style="display:flex;gap:8px;"><button class="btn3d btn-blue" onclick="printWaOrder('${o.id}')">🖨️ طباعة</button><button class="btn3d btn-red" onclick="closeAppModal()">✖ إغلاق</button></div><div style="background:#fff;color:#000;padding:12px;border-radius:12px;margin-top:10px;">${html}</div></div></div>`;
}

function printWaOrder(id) {
  const o = (ACTIVE_STORE.whatsappOrders || []).find(x => x.id === id);
  if (!o) return;
  printHTMLWindow(buildInvoiceHTML(ACTIVE_STORE, buildWaTempOrder(o), "A4"));
}


async function saveDefaultPromoAdSettings() {
  ACTIVE_STORE.defaultPromoAd = {
    enabled: document.getElementById("promo-en")?.checked !== false,
    showTop: document.getElementById("promo-top")?.checked !== false,
    showBottom: document.getElementById("promo-bot")?.checked !== false,
    slide1Title: (document.getElementById("promo-s1t")?.value || "").trim(),
    slide1Sub: (document.getElementById("promo-s1s")?.value || "").trim(),
    slide2Title: (document.getElementById("promo-s2t")?.value || "").trim(),
    slide2Sub: (document.getElementById("promo-s2s")?.value || "").trim(),
    slide3Title: (document.getElementById("promo-s3t")?.value || "").trim(),
    slide3Sub: (document.getElementById("promo-s3s")?.value || "").trim(),
    whatsapp: (document.getElementById("promo-wa")?.value || "").trim(),
    email: (document.getElementById("promo-email")?.value || "").trim()
  };
  if (ACTIVE_STORE.customUi && Array.isArray(ACTIVE_STORE.customUi.hiddenElements)) {
    if (ACTIVE_STORE.defaultPromoAd.enabled && ACTIVE_STORE.defaultPromoAd.showTop) {
      ACTIVE_STORE.customUi.hiddenElements = ACTIVE_STORE.customUi.hiddenElements.filter(x => x !== "ads-top-slot");
    }
    if (ACTIVE_STORE.defaultPromoAd.enabled && ACTIVE_STORE.defaultPromoAd.showBottom) {
      ACTIVE_STORE.customUi.hiddenElements = ACTIVE_STORE.customUi.hiddenElements.filter(x => x !== "ads-bottom-slot");
    }
  }
  await saveState(ACTIVE_STORE);
  if (typeof applyCustomUiPatch === "function") applyCustomUiPatch();
  if (typeof renderAds === "function") renderAds();
  show3DAlert("تم الحفظ", "تم حفظ إعدادات الإعلان الترويجي الافتراضي بنجاح!", "success");
}

async function resetDefaultPromoAdSettings() {
  delete ACTIVE_STORE.defaultPromoAd;
  await saveState(ACTIVE_STORE);
  if (typeof renderAds === "function") renderAds();
  renderDashTabContent();
  show3DAlert("تمت الاستعادة", "تمت استعادة الإعلان الترويجي الافتراضي بنجاح!", "success");
}

async function deleteCustomAd(adId) {
  ACTIVE_STORE.ads = (ACTIVE_STORE.ads || []).filter(a => a.id !== adId);
  await saveState(ACTIVE_STORE);
  if (typeof renderAds === "function") renderAds();
  renderDashTabContent();
  show3DAlert("تم الحذف", "تم حذف الإعلان المخصص بنجاح!", "success");
}

async function refreshActiveStoreFromCloud() {
  try {
    const fresh = await loadState(ACTIVE_STORE.storeId);
    if (fresh) {
      ACTIVE_STORE = fresh;
      if (typeof CURRENT_USER !== "undefined" && CURRENT_USER) {
        const matched = (ACTIVE_STORE.users || []).find(u => u.id === CURRENT_USER.id || (CURRENT_USER.username && u.username === CURRENT_USER.username));
        if (matched) CURRENT_USER = matched;
      }
      renderDashTabContent();
      if (typeof renderStoreAppDownloadStrip === 'function') renderStoreAppDownloadStrip();
      if (typeof renderAds === 'function') renderAds();
    }
  } catch (e) { console.warn("Cloud refresh error:", e); }
}

async function saveAiGeminiKey() {
  if (!ACTIVE_STORE.aiAssistant) ACTIVE_STORE.aiAssistant = {};
  ACTIVE_STORE.aiAssistant.geminiApiKey = (document.getElementById("ai-gemini-key")?.value || "").trim();
  await saveState(ACTIVE_STORE);
  show3DAlert("تم الحفظ", ACTIVE_STORE.aiAssistant.geminiApiKey ? "تم تفعيل مفتاح Gemini API للمساعد الذكي وروبوت الإدارة!" : "تم مسح المفتاح والاعتماد على المحرك الذكي المدمج.", "success");
}


function deductOrderStock(o) {
  if (!o || o.stockDeducted) return;
  (o.items || []).forEach(ci => {
    const pr = (ACTIVE_STORE.products || []).find(x => x.id === ci.productId);
    if (pr) pr.stock = Math.max(0, Number(pr.stock || 0) - Number(ci.qty || 1));
  });
  o.stockDeducted = true;
}

function restoreOrderStock(o) {
  if (!o || !o.stockDeducted) return;
  (o.items || []).forEach(ci => {
    const pr = (ACTIVE_STORE.products || []).find(x => x.id === ci.productId);
    if (pr) pr.stock = Number(pr.stock || 0) + Number(ci.qty || 1);
  });
  o.stockDeducted = false;
}

async function markOrderPaid(oid, keepDeliveryStatus = false) {
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  o.paymentConfirmed = true;
  o.paidAt = new Date().toISOString();
  if (!keepDeliveryStatus && (o.status === "pending" || o.status === "approved_delivery")) {
    o.status = "delivered";
  }
  deductOrderStock(o);
  const upgraded = checkAndUpgradeVip(o.customerId);
  await saveState(ACTIVE_STORE);
  if (typeof renderStoreProducts === "function") renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الدفع", upgraded ? "تم تأكيد الدفع وطرح المخزون، وترقية العميل تلقائياً إلى VIP لإتمامه 4 طلبات مدفوعة ومستلمة! 🔥" : "تم تأكيد الدفع لتصبح الحالة مدفوع واحتساب الطلب ضمن المبيعات.", "success");
}

function cancelOrderAction(oid) {
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="margin-top:0;color:var(--red);">❌ تأكيد إلغاء الطلب (${o.id})</h3>
      <p style="font-size:13px;color:var(--muted);">${o.paymentConfirmed ? "هذا الطلب مدفوع؛ عند إلغائه سيتم نقله إلى قسم الطلبات الملغية في الإرجاع (Refund) وإرجاع الكمية للمخزون." : "سيظهر في التقارير كملغي وقسم الطلبات الملغية دون أي تأثير على الكميات أو الأرباح."}</p>
      <label>سبب الإلغاء (اختياري)</label>
      <input id="cancel-reason-inp" placeholder="مثال: بناءً على طلب العميل / عدم الرد..." />
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-red" onclick="confirmCancelOrderWithReason('${o.id}')">❌ تأكيد الإلغاء</button>
        <button class="btn3d btn-slate" onclick="closeAppModal()">تراجع</button>
      </div>
    </div></div>`;
}

async function confirmCancelOrderWithReason(oid) {
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  const wasPaid = !!o.paymentConfirmed;
  const reason = (document.getElementById("cancel-reason-inp")?.value || "").trim() || "إلغاء إداري";
  closeAppModal();
  o.wasPaidBeforeCancel = wasPaid;
  o.cancelReason = reason;
  o.status = "cancelled";
  o.paymentConfirmed = false;
  o.cancelledAt = new Date().toISOString();
  restoreOrderStock(o);
  await saveState(ACTIVE_STORE);
  if (typeof renderStoreProducts === "function") renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الإلغاء", wasPaid ? "تم إلغاء الطلب المدفوع ونقله إلى زر الإرجاع (Refund) -> قسم الطلبات الملغية." : "تم إلغاء الطلب وإظهاره في قسم الطلبات الملغية والتقارير.", "info");
}

function openCancelledOrderDetailsModal(oid) {
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
  if (!o) return;
  const total = Number(o.subtotal || 0) + Number(o.deliveryFee || 0);
  const itemsHtml = (o.items || []).map((i, idx) => `<tr><td>${idx+1}</td><td>${i.nameAr} ${i.variant ? `(${i.variant})` : ""}</td><td>${i.qty || 1}</td><td>${(Number(i.price||0)*Number(i.qty||1)).toFixed(2)} د.أ</td></tr>`).join("");
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:600px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:var(--red);">❌ تفاصيل الطلب الملغي (${o.id})</h3>
        <button class="btn3d btn-red" style="padding:5px 10px;" onclick="closeAppModal()">✖</button>
      </div>
      <div style="margin-top:12px;padding:12px;background:#020617;border:1px solid #334155;border-radius:12px;font-size:13px;line-height:1.8;">
        <div><strong>العميل:</strong> ${o.customerName} (${o.customerPhone || "-"}) | <strong>العنوان:</strong> ${o.country || ""} - ${o.city || ""}</div>
        <div><strong>وقت الطلب:</strong> ${new Date(o.createdAt).toLocaleString("ar-JO")} | <strong>وقت الإلغاء:</strong> ${o.cancelledAt ? new Date(o.cancelledAt).toLocaleString("ar-JO") : "-"}</div>
        <div><strong>سبب الإلغاء:</strong> <span style="color:var(--gold);">${o.cancelReason || "إلغاء إداري"}</span></div>
        <div><strong>القيمة الإجمالية:</strong> <strong style="color:var(--red);">${total.toFixed(2)} د.أ</strong> ${o.wasPaidBeforeCancel ? '<span class="badge badge-warn">كان مدفوعاً قبل الإلغاء</span>' : ''}</div>
      </div>
      <table style="margin-top:10px;">
        <thead><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>الإجمالي</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
        <button class="btn3d btn-blue" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة</button>
        <button class="btn3d btn-purple" onclick="printOrderInvoice('${o.id}','A4')">📄 حفظ PDF</button>
        <button class="btn3d btn-slate" onclick="closeAppModal()">إغلاق</button>
      </div>
    </div></div>`;
}

function updateBarcodePreview() {
  const val = (document.getElementById("bc-input-val")?.value || "").trim() || "SMARTSTORE";
  const lbl = (document.getElementById("bc-input-label")?.value || "").trim();
  const box = document.getElementById("bc-preview-box");
  if (!box) return;
  const qrUrl = typeof getQrCodeUrl === "function" ? getQrCodeUrl(val, 150) : "";
  const barSvg = typeof buildBarcode1DSvg === "function" ? buildBarcode1DSvg(val) : "";
  box.innerHTML = `
    <img src="${qrUrl}" width="150" height="150" alt="QR" style="display:block;margin:0 auto 8px;" />
    <div style="margin:4px auto;">${barSvg}</div>
    ${lbl ? `<div style="font-size:12px;font-weight:700;margin-top:4px;">${lbl}</div>` : ""}
  `;
}

function printGeneratedBarcode() {
  const val = (document.getElementById("bc-input-val")?.value || "").trim() || "SMARTSTORE";
  const lbl = (document.getElementById("bc-input-label")?.value || "").trim();
  const qrUrl = typeof getQrCodeUrl === "function" ? getQrCodeUrl(val, 180) : "";
  const barSvg = typeof buildBarcode1DSvg === "function" ? buildBarcode1DSvg(val) : "";
  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>باركود - ${val}</title></head><body style="font-family:Cairo,Arial,sans-serif;text-align:center;padding:30px;">
    <div style="display:inline-block;border:2px solid #0f172a;border-radius:12px;padding:20px;">
      <img src="${qrUrl}" width="180" height="180" /><br><br>
      ${barSvg}
      ${lbl ? `<p style="font-weight:bold;margin-top:8px;">${lbl}</p>` : ""}
    </div>
  </body></html>`;
  printHTMLWindow(html);
}

async function processAdminRefund() {
  const chks = Array.from(document.querySelectorAll(".refund-chk:checked")).map(c => c.value);
  const reason = (document.getElementById("refund-reason-inp")?.value || "").trim() || "إرجاع إداري";
  if (!chks.length) return show3DAlert("تنبيه", "يرجى تحديد طلب واحد على الأقل.", "warning");
  chks.forEach(oid => {
    const o = (ACTIVE_STORE.orders || []).find(x => x.id === oid);
    if (!o) return;
    o.status = "refunded";
    o.paymentConfirmed = false;
    o.refundReason = reason;
    o.refundedAt = new Date().toISOString();
    restoreOrderStock(o);
  });
  await saveState(ACTIVE_STORE);
  if (typeof renderStoreProducts === "function") renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم الإرجاع", `تم تسجيل (${chks.length}) طلب كمرجع ولن يتم احتسابه في الأرباح.`, "success");
}

function previewRefundRequestModal(reqId) {
  const r = (ACTIVE_STORE.refundRequests || []).find(x => x.requestId === reqId);
  if (!r) return;
  const o = (ACTIVE_STORE.orders || []).find(x => x.id === r.orderId);
  const itemsHtml = o ? (o.items || []).map(i => `<li>${i.nameAr} × ${i.qty} — ${(i.price * i.qty).toFixed(2)} د.أ</li>`).join("") : "";
  openAppModal(`
    <h3 style="margin-top:0;color:#c084fc;">👁️ معاينة تفاصيل طلب الإرجاع (${r.orderId})</h3>
    <p><strong>العميل:</strong> ${r.customerName} | <strong>الهاتف:</strong> ${r.customerPhone || "-"}</p>
    <p><strong>سبب الإرجاع:</strong> ${r.reason}</p>
    <p><strong>الإجمالي:</strong> ${Number(r.total || 0).toFixed(2)} د.أ</p>
    ${itemsHtml ? `<ul>${itemsHtml}</ul>` : ""}
    <button class="btn3d btn-slate" onclick="closeAppModal()">إغلاق</button>
  `);
}

async function decideRefundRequest(reqId, decision) {
  const r = (ACTIVE_STORE.refundRequests || []).find(x => x.requestId === reqId);
  if (!r) return;
  r.status = decision;
  r.decidedAt = new Date().toISOString();
  if (decision === "approved") {
    const o = (ACTIVE_STORE.orders || []).find(x => x.id === r.orderId);
    if (o) {
      o.status = "refunded";
      o.paymentConfirmed = false;
      o.refundReason = r.reason;
      o.refundedAt = new Date().toISOString();
      restoreOrderStock(o);
    }
  }
  await saveState(ACTIVE_STORE);
  if (typeof renderStoreProducts === "function") renderStoreProducts();
  renderDashTabContent();
  show3DAlert("تم التنفيذ", decision === "approved" ? "تم تأكيد الإرجاع وإعادة المخزون." : "تم رفض وإلغاء طلب التعويض/الإرجاع.", "info");
}


async function previewDashMyAvatar(inp) {
  const f = inp.files && inp.files[0];
  if (!f) return;
  const dataUrl = typeof compressImageFile === "function" ? await compressImageFile(f, 320, 0.8) : await readFileAsDataURL(f);
  const imgEl = document.getElementById("myprof-avatar-preview");
  if (imgEl) { imgEl.src = dataUrl; imgEl.dataset.pendingAvatar = dataUrl; }
}

async function resetDashMyAvatar() {
  if (!CURRENT_USER) return;
  CURRENT_USER.avatar = "";
  await saveState(ACTIVE_STORE);
  if (typeof renderHeader === "function") renderHeader();
  renderDashTabContent();
}

async function saveDashMyProfile() {
  if (!CURRENT_USER) return;
  const isGm = CURRENT_USER.role === "gm";
  const oldId = CURRENT_USER.id;
  const newIdEl = document.getElementById("myprof-id");
  const newId = newIdEl ? newIdEl.value.trim() : oldId;
  if (isGm && newId && newId !== oldId) {
    if ((ACTIVE_STORE.users || []).some(u => u.id !== oldId && u.id === newId)) {
      return show3DAlert("تنبيه", "رقم المعرّف (ID) مستخدم بالفعل!", "error");
    }
    CURRENT_USER.id = newId;
  }
  const newUsername = document.getElementById("myprof-user").value.trim();
  if (newUsername && (ACTIVE_STORE.users || []).some(u => u.id !== oldId && u.id !== CURRENT_USER.id && u.username === newUsername)) {
    return show3DAlert("تنبيه", "اسم المستخدم مستخدم لحساب آخر!", "error");
  }
  const prevEl = document.getElementById("myprof-avatar-preview");
  if (prevEl && prevEl.dataset.pendingAvatar) {
    CURRENT_USER.avatar = prevEl.dataset.pendingAvatar;
  }
  CURRENT_USER.name = document.getElementById("myprof-name").value.trim() || CURRENT_USER.name;
  CURRENT_USER.username = newUsername || CURRENT_USER.username;
  const passVal = document.getElementById("myprof-pass").value;
  if (passVal) CURRENT_USER.password = passVal;
  CURRENT_USER.email = document.getElementById("myprof-email").value.trim();
  CURRENT_USER.phone = document.getElementById("myprof-phone").value.trim();
  CURRENT_USER.age = document.getElementById("myprof-age").value.trim();
  CURRENT_USER.gender = document.getElementById("myprof-gender").value;
  if (!CURRENT_USER.createdAt) {
    const d = typeof getUserRegistrationDate === "function" ? getUserRegistrationDate(CURRENT_USER, ACTIVE_STORE) : null;
    CURRENT_USER.createdAt = (d || new Date()).toISOString();
  }
  if (typeof syncCurrentUserSession === "function") syncCurrentUserSession(oldId);
  await saveState(ACTIVE_STORE);
  if (typeof renderHeader === "function") renderHeader();
  renderDashTabContent();
  show3DAlert("تم الحفظ", "تم تحديث بيانات ملفك الشخصي بنجاح!", "success");
}


async function addUserCategory() {
  const nameEn = document.getElementById("uc-new-en")?.value?.trim();
  const nameAr = document.getElementById("uc-new-ar")?.value?.trim() || nameEn;
  const baseRole = document.getElementById("uc-new-role")?.value || "employee";
  if (!nameEn) return show3DAlert("تنبيه", "يرجى إدخال اسم الفئة.", "warning");
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const id = "cat_" + Date.now();
  cats.push({
    id,
    nameEn,
    nameAr,
    baseRole,
    defaultPermissions: baseRole === "gm" ? ["all"] : ["my_profile"]
  });
  ACTIVE_STORE.userCategories = cats;
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تمت الإضافة", "تم إضافة الفئة الجديدة بنجاح.", "success");
}

function editUserCategoryModal(catId) {
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const c = cats.find(x => x.id === catId);
  if (!c) return;
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box" style="max-width:440px;">
      <h3 style="margin-top:0;color:var(--gold);">✏️ تعديل الفئة</h3>
      <label>الاسم بالإنجليزي</label><input id="euc-en" value="${escUserHtml(c.nameEn)}" />
      <label>الاسم بالعربي</label><input id="euc-ar" value="${escUserHtml(c.nameAr)}" />
      <label>النوع</label>
      <select id="euc-role" ${c.id==="gm"?"disabled":""}>
        <option value="employee" ${c.baseRole!=="gm"?"selected":""}>موظف / إداري</option>
        <option value="gm" ${c.baseRole==="gm"?"selected":""}>مدير عام</option>
      </select>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn3d btn-green" onclick="saveEditedUserCategory('${escUserHtml(c.id)}')">💾 حفظ</button>
        <button class="btn3d btn-red" onclick="closeAppModal()">إلغاء</button>
      </div>
    </div></div>`;
}

async function saveEditedUserCategory(catId) {
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const c = cats.find(x => x.id === catId);
  if (c) {
    c.nameEn = document.getElementById("euc-en").value.trim() || c.nameEn;
    c.nameAr = document.getElementById("euc-ar").value.trim() || c.nameAr;
    if (c.id !== "gm") c.baseRole = document.getElementById("euc-role").value;
    await saveState(ACTIVE_STORE);
  }
  closeAppModal();
  renderDashTabContent();
}

async function deleteUserCategory(catId) {
  if (catId === "gm") return;
  ACTIVE_STORE.userCategories = getStoreUserCategories(ACTIVE_STORE).filter(c => c.id !== catId);
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

function renderCategoryDefaultPermsBox() {
  const sel = document.getElementById("uc-perm-cat-sel");
  const box = document.getElementById("uc-default-perms-box");
  if (!sel || !box) return;
  const cat = getStoreUserCategories(ACTIVE_STORE).find(c => c.id === sel.value);
  if (!cat) return;
  const def = cat.defaultPermissions || [];
  const isGmCat = cat.baseRole === "gm" || def.includes("all");
  box.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;">
    ${ALL_PERMISSIONS.map(p => `<label style="display:flex;align-items:center;gap:6px;margin:0;padding:6px;border:1px solid var(--border-col);border-radius:8px;cursor:pointer;"><input type="checkbox" class="uc-def-perm-chk" value="${p.id}" style="width:auto;margin:0;" ${(isGmCat || def.includes(p.id))?"checked":""} ${cat.id==="gm"?"disabled":""} /> <span>${p.labelAr}</span></label>`).join("")}
  </div>`;
}

async function saveCategoryDefaultPerms() {
  const sel = document.getElementById("uc-perm-cat-sel");
  if (!sel) return;
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const cat = cats.find(c => c.id === sel.value);
  if (!cat) return;
  if (cat.id === "gm") {
    cat.defaultPermissions = ["all"];
  } else {
    cat.defaultPermissions = Array.from(document.querySelectorAll(".uc-def-perm-chk:checked")).map(c => c.value);
  }
  (ACTIVE_STORE.users || []).forEach(u => {
    if (u.categoryId === cat.id && !u.customPermissions) {
      u.permissions = cat.defaultPermissions.slice();
    }
  });
  await saveState(ACTIVE_STORE);
  show3DAlert("تم الحفظ", "تم تحديث الصلاحيات الافتراضية للفئة وتطبيقها على المستخدمين غير المخصصين!", "success");
}

async function saveGrantablePermissions() {
  ACTIVE_STORE.grantablePermissions = Array.from(document.querySelectorAll(".uc-grant-chk:checked")).map(c => c.value);
  await saveState(ACTIVE_STORE);
  show3DAlert("تم الحفظ", "تم حفظ قائمة الصلاحيات المسموح بمنحها عند إضافة مستخدمين جدد.", "success");
}


function filterCustomersDashTable() {
  const nFn = typeof normalizeSearchText === "function" ? normalizeSearchText : (s => String(s||"").toLowerCase());
  const cq = nFn(document.getElementById("cust-search-q")?.value || "");
  const tbody = document.getElementById("cust-dash-tbody");
  if (!tbody) return;
  const custs = (ACTIVE_STORE.users || []).filter(u =>
    u.role === "customer" && (!cq || nFn(u.name).includes(cq) || nFn(u.id).includes(cq) || nFn(u.phone).includes(cq) || nFn(u.username).includes(cq))
  );
  tbody.innerHTML = custs.map(c => `<tr>
    <td>${escUserHtml(c.id)}</td>
    <td>${typeof renderStyledUserName === "function" ? renderStyledUserName(c, ACTIVE_STORE) : escUserHtml(c.name)}</td>
    <td>${escUserHtml(c.phone || "-")}</td>
    <td>${escUserHtml(c.city || "-")}</td>
    <td style="display:flex;gap:5px;flex-wrap:wrap;">
      <button class="btn3d btn-blue" style="padding:5px 9px;" onclick="viewCustomerDetailsModal('${escUserHtml(c.id)}')">👁️ عرض وطباعة</button>
      <button class="btn3d btn-gold" style="padding:5px 9px;" onclick="editCustomerModal('${escUserHtml(c.id)}')">✏️ تعديل</button>
      <button class="btn3d btn-red" style="padding:5px 9px;" onclick="deleteUser('${escUserHtml(c.id)}')">🗑️ حذف</button>
    </td>
  </tr>`).join("") || '<tr><td colspan="5">لا يوجد عملاء مطابقون</td></tr>';
}

function filterAllOrdersDashTable() {
  const nFn = typeof normalizeSearchText === "function" ? normalizeSearchText : (s => String(s||"").toLowerCase());
  const q = nFn(document.getElementById("all-ord-q")?.value || "");
  const tbody = document.getElementById("all-ord-tbody");
  if (!tbody) return;
  const list = (ACTIVE_STORE.orders || []).filter(o =>
    !q || nFn(o.id).includes(q) || nFn(o.customerName).includes(q) || nFn(o.customerPhone).includes(q) || nFn(o.trackingNumber).includes(q)
  );
  tbody.innerHTML = list.map(o => {
    const stLbl = o.status === "cancelled" ? "ملغي ❌" : o.status === "refunded" ? "مرجع ↩️" : o.paymentConfirmed ? "مدفوع ✅" : o.status === "pending" ? "معلق ⏳" : o.status;
    return `<tr><td>${o.id}</td><td>${o.customerName}</td><td>${(Number(o.subtotal||0)+Number(o.deliveryFee||0)).toFixed(2)} د.أ</td><td>${stLbl}</td><td style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="btn3d btn-slate" style="padding:4px 8px;font-size:11px;" onclick="previewOrderInvoice('${o.id}')">👁️ معاينة</button>
      <button class="btn3d btn-blue" style="padding:4px 8px;font-size:11px;" onclick="printOrderInvoice('${o.id}','A4')">🖨️ طباعة</button>
      ${(!o.paymentConfirmed && o.status !== "cancelled" && o.status !== "refunded") ? `<button class="btn3d btn-green" style="padding:4px 8px;font-size:11px;" onclick="markOrderPaid('${o.id}')">✅ تم الدفع</button>` : ""}
      ${(o.status !== "cancelled" && o.status !== "refunded") ? `<button class="btn3d btn-red" style="padding:4px 8px;font-size:11px;" onclick="cancelOrderAction('${o.id}')">❌ ملغي</button>` : ""}
    </td></tr>`;
  }).join("") || '<tr><td colspan="5">لا توجد طلبات مطابقة</td></tr>';
}


async function saveAppLinksFromDash() {
  ACTIVE_STORE.appLinks = {
    windows: (document.getElementById("al-win")?.value || "").trim(),
    android: (document.getElementById("al-and")?.value || "").trim(),
    ios: (document.getElementById("al-ios")?.value || "").trim()
  };
  await saveState(ACTIVE_STORE);
  if (typeof renderStoreAppDownloadStrip === "function") renderStoreAppDownloadStrip();
  show3DAlert("تم الحفظ", "تم حفظ روابط التطبيقات وتحديث أيقونات التحميل في المتصفح!", "success");
}

async function applyCategoryPermissions(catId) {
  const cats = getStoreUserCategories(ACTIVE_STORE);
  const cat = cats.find(c => c.id === catId);
  if (!cat) return;
  if (cat.id === "gm" || cat.baseRole === "gm") {
    cat.defaultPermissions = ["all"];
  } else {
    cat.defaultPermissions = Array.from(document.querySelectorAll(`.uc-cat-chk-${catId}:checked`)).map(x => x.value);
  }
  (ACTIVE_STORE.users || []).forEach(u => {
    if (u.categoryId === cat.id && !u.customPermissions) {
      u.permissions = cat.defaultPermissions.slice();
    }
  });
  await saveState(ACTIVE_STORE);
  show3DAlert("تم التطبيق", `تم تطبيق الصلاحيات الافتراضية لفئة (${cat.nameEn} - ${cat.nameAr}) بنجاح!`, "success");
}


async function saveProductCost(idx) {
  const inp = document.getElementById("cost-inp-" + idx);
  if (!inp || !ACTIVE_STORE.products[idx]) return;
  const raw = inp.value.trim();
  if (raw === "" || isNaN(Number(raw)) || Number(raw) < 0) {
    return show3DAlert("تنبيه", "يرجى إدخال قيمة تكلفة صحيحة.", "warning");
  }
  ACTIVE_STORE.products[idx].costPrice = Number(Number(raw).toFixed(2));
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم الحفظ", "تم حفظ تكلفة المنتج بنجاح.", "success");
}

async function deleteProductCost(idx) {
  if (!ACTIVE_STORE.products[idx]) return;
  delete ACTIVE_STORE.products[idx].costPrice;
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم الحذف", "تم حذف تكلفة المنتج بنجاح.", "info");
}

function printReportStatusSection(statusType) {
  const isCanc = statusType === "cancelled";
  const q = (document.getElementById(isCanc ? "rep-canc-q" : "rep-ref-q")?.value || "").trim().toLowerCase();
  const list = (ACTIVE_STORE.orders || []).filter(o => o.status === statusType).filter(o =>
    !q || String(o.id || "").toLowerCase().includes(q) || String(o.customerName || "").toLowerCase().includes(q) || String(o.customerPhone || "").toLowerCase().includes(q) || String(o.createdAt || "").slice(0,10).includes(q)
  );
  const title = isCanc ? "تقرير الطلبات الملغية (دون تأثير على الأرباح/المخزون)" : "تقرير الطلبات المرجعة (Refunded — غير محتسبة)";
  const summaryHtml = `<div>عدد الطلبات: <strong>${list.length}</strong></div><div>ملاحظة: <strong>غير محتسبة في الأرباح والمخزون</strong></div>`;
  const rows = list.map((o, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${o.id}</td>
      <td>${o.customerName || "-"}</td>
      <td>${(o.createdAt || "").slice(0, 10)}</td>
      <td>${(Number(o.subtotal || 0) + Number(o.deliveryFee || 0)).toFixed(2)} JOD</td>
      <td>${(isCanc ? (o.cancelReason || o.rejectReason) : o.refundReason) || "-"}</td>
    </tr>`).join("");
  const tableHtml = `<table><thead><tr><th>#</th><th>رقم الطلب</th><th>العميل</th><th>التاريخ</th><th>القيمة</th><th>السبب</th></tr></thead><tbody>${rows}</tbody></table>`;
  printHTMLWindow(buildReportHTML(ACTIVE_STORE, title, summaryHtml, tableHtml, "A4"));
}


async function saveVipThreshold() {
  const val = Math.max(1, Number(document.getElementById("vip-threshold-inp")?.value || 4));
  ACTIVE_STORE.vipOrderThreshold = val;
  await saveState(ACTIVE_STORE);
  show3DAlert("تم الحفظ", `تم تحديث حد الترقية إلى VIP ليصبح (${val}) طلبات مكتملة.`, "success");
}

async function addNewCoupon() {
  const code = String(document.getElementById("coup-code")?.value || "").trim().toUpperCase();
  const type = document.getElementById("coup-type")?.value || "percent";
  const value = Number(document.getElementById("coup-val")?.value || 0);
  const minOrder = Number(document.getElementById("coup-min")?.value || 0);
  const maxUses = Number(document.getElementById("coup-max")?.value || 0);
  const expRaw = document.getElementById("coup-exp")?.value || "";
  if (!code || value <= 0) return show3DAlert("بيانات ناقصة", "يرجى إدخال كود الخصم وقيمة صالحة.", "warning");
  ACTIVE_STORE.coupons = ACTIVE_STORE.coupons || [];
  if (ACTIVE_STORE.coupons.some(c => c.code === code)) {
    return show3DAlert("كود مكرر", "هذا الكود موجود مسبقاً.", "warning");
  }
  ACTIVE_STORE.coupons.unshift({
    code,
    type,
    value,
    minOrder,
    maxUses,
    usedCount: 0,
    expiresAt: expRaw ? new Date(expRaw + "T23:59:59").toISOString() : "",
    active: true
  });
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
  show3DAlert("تم الإضافة", `تم إنشاء الكوبون (${code}) بنجاح.`, "success");
}

async function toggleCouponActive(idx) {
  const c = (ACTIVE_STORE.coupons || [])[idx];
  if (!c) return;
  c.active = !(c.active !== false);
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}

async function deleteCoupon(idx) {
  ACTIVE_STORE.coupons.splice(idx, 1);
  await saveState(ACTIVE_STORE);
  renderDashTabContent();
}
