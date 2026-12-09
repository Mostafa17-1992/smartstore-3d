/**
 * SmartStore 3D - Storefront, Auth, Registration + Map, Cart, Checkout, Reviews & AI Assistant
 */
let ACTIVE_STORE = null;
let CURRENT_USER = null;
let CURRENT_LANG = localStorage.getItem(STORAGE_KEYS.LANG) || "ar";
let CART = [];

window.addEventListener("DOMContentLoaded", async () => {
  initFirebase();
  await fetchLiveExchangeRates();
  const params = new URLSearchParams(window.location.search);
  const requestedStoreId = params.get("store") || localStorage.getItem(STORAGE_KEYS.ACTIVE_STORE) || "ST-1001";
  localStorage.setItem(STORAGE_KEYS.ACTIVE_STORE, requestedStoreId);
  ACTIVE_STORE = await loadState(requestedStoreId);

  // Restore session user if belongs to this store
  const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (savedUser) {
    const parsed = JSON.parse(savedUser);
    if (parsed.storeId === ACTIVE_STORE.storeId) {
      CURRENT_USER = ACTIVE_STORE.users.find(u => u.id === parsed.userId) || null;
    }
  }

  applyTheme(ACTIVE_STORE.theme || "cyber3d");
  applyLanguage(CURRENT_LANG);
  document.getElementById("sel-currency").value = currentCurrency;
  renderHeader();
  renderTicker();
  renderAds();
  renderFooterContacts();
  renderCategoriesFilter();
  renderStoreProducts();
  checkApiUpdatesForStore();
  checkAutoDailyReportArchive();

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
  if (!document.getElementById("dashboard-view").classList.contains("hidden")) {
    renderDashboard();
  }
}

function applyLanguage(lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.getElementById("sel-lang").value = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang] && I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  const searchEl = document.getElementById("store-search");
  if (searchEl) searchEl.placeholder = I18N[lang].searchPlaceholder;
}

function changeCurrency(curr) {
  currentCurrency = curr;
  localStorage.setItem(STORAGE_KEYS.CURRENCY, curr);
  renderStoreProducts();
}

function renderHeader() {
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
    const defaultAv = "https://ui-avatars.com/api/?background=0284c7&color=fff&name=" + encodeURIComponent(CURRENT_USER.name || CURRENT_USER.username);
    document.getElementById("user-hdr-avatar").src = CURRENT_USER.avatar || defaultAv;
    document.getElementById("user-hdr-name").textContent = `${CURRENT_USER.name} (${CURRENT_USER.role === "gm" ? "المدير العام" : CURRENT_USER.role === "employee" ? "موظف" : "عميل"})`;
    document.getElementById("btn-open-dashboard").classList.toggle("hidden", CURRENT_USER.role === "customer");
    document.getElementById("btn-open-profile").classList.toggle("hidden", CURRENT_USER.role !== "customer");
  } else {
    guestBar.classList.remove("hidden");
    userBar.classList.add("hidden");
  }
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

function renderAds() {
  const topSlot = document.getElementById("ads-top-slot");
  const botSlot = document.getElementById("ads-bottom-slot");
  const now = new Date();
  const activeAds = (ACTIVE_STORE.ads || []).filter(a => !a.endDate || new Date(a.endDate) >= now);
  const makeCard = (a) => `
    <div onclick="openAdRedirect('${a.id}')" style="flex:1;min-width:240px;cursor:pointer;border-radius:16px;overflow:hidden;border:2px solid var(--accent);background:#0f172a;box-shadow:0 10px 25px rgba(0,0,0,0.4);display:flex;align-items:center;gap:12px;padding:8px;">
      ${a.image ? `<img src="${a.image}" style="width:${a.width||120}px;height:${a.height||70}px;object-fit:cover;border-radius:10px;">` : ""}
      <div><strong style="color:var(--gold);">${a.title}</strong><br><small style="color:var(--muted);">إعلان برعاية: ${a.clientName}</small></div>
    </div>`;
  const topList = activeAds.filter(a => a.position === "top");
  const botList = activeAds.filter(a => a.position === "bottom");
  topSlot.innerHTML = topList.length ? topList.map(makeCard).join("") : `<span style="color:var(--muted);font-size:13px;">📢 مساحة إعلانية متاحة (أعلى المتجر) — تواصل معنا لحجز إعلانك</span>`;
  botSlot.innerHTML = botList.length ? botList.map(makeCard).join("") : `<span style="color:var(--muted);font-size:13px;">📢 مساحة إعلانية متاحة (أسفل المتجر) — تواصل معنا لحجز إعلانك</span>`;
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
function handleLogin() {
  const u = document.getElementById("top-login-user").value.trim();
  const p = document.getElementById("top-login-pass").value;
  const user = ACTIVE_STORE.users.find(x => x.username === u && x.password === p);
  if (!user) return show3DAlert("فشل الدخول", "اسم المستخدم أو كلمة المرور غير صحيحة!", "error");
  if (user.blocked) return show3DAlert("حساب محظور", "تم حظر هذا الحساب من قبل إدارة المتجر.", "error");

  CURRENT_USER = user;
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ storeId: ACTIVE_STORE.storeId, userId: user.id }));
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

  let avatarData = "";
  const file = document.getElementById("reg-avatar").files[0];
  if (file) avatarData = await readFileAsDataURL(file);

  const countryObj = ACTIVE_STORE.countries.find(c => c.code === document.getElementById("reg-country").value);
  const newUser = {
    id: "U-" + Date.now(),
    username,
    password: p1,
    role: "customer",
    name: document.getElementById("reg-name").value.trim(),
    email: document.getElementById("reg-email").value.trim(),
    country: countryObj ? countryObj.nameAr : "الأردن",
    city: document.getElementById("reg-city").value,
    gender: document.getElementById("reg-gender").value,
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
  const q = (document.getElementById("store-search").value || "").toLowerCase();
  const cat = document.getElementById("store-cat-filter").value;
  const grid = document.getElementById("products-grid");

  const filtered = ACTIVE_STORE.products.filter(p => {
    const matchCat = cat === "ALL" || p.categoryId === cat;
    const matchQ = !q || p.nameAr.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q) || (p.barcode||"").includes(q);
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
        <img src="${p.coverImage || 'https://via.placeholder.com/400x300?text=3D+Product'}" class="product-img" onclick="openProductDetail('${p.id}')" style="cursor:pointer;" />
        <div style="padding:14px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <small style="color:var(--accent);">${p.id}</small>
              <small style="color:var(--gold);">⭐ ${avgStar} (${approvedRevs.length})</small>
            </div>
            <h3 style="margin:6px 0;font-size:16px;cursor:pointer;" onclick="openProductDetail('${p.id}')">${CURRENT_LANG==="ar"?p.nameAr:p.nameEn}</h3>
            <div>
              <strong style="font-size:18px;color:var(--green);">${formatPrice(activePrice, CURRENT_LANG)}</strong>
              ${hasDisc ? `<del style="color:var(--muted);margin-inline-start:8px;font-size:13px;">${formatPrice(p.price, CURRENT_LANG)}</del>` : ""}
            </div>
            ${hasDisc && p.discountEnd ? `<div class="countdown-orange" data-end="${p.discountEnd}">⏳ ...</div>` : (hasDisc && p.discountOccasion ? `<div class="countdown-orange">🔥 ${p.discountOccasion}</div>` : "")}
          </div>
          <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;">
            <button class="btn3d btn-blue" style="flex:1;justify-content:center;" onclick="openProductDetail('${p.id}')">👁️ عرض</button>
            <button class="btn3d btn-green" style="flex:1;justify-content:center;" onclick="quickAddToCart('${p.id}')">🛒 ${I18N[CURRENT_LANG].addToCart}</button>
            <button class="btn3d btn-gold" style="width:100%;justify-content:center;" onclick="openQuickWhatsAppModal('${p.id}')">${WA_ICON_SVG} طلب سريع WhatsApp</button>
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
  if (p.stock <= 0) return show3DAlert("نفذت الكمية", "هذا المنتج غير متوفر حالياً بالمخزون.", "warning");
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  CART.push({ productId: p.id, nameAr: p.nameAr, price, qty: 1, variant: "", customDesign: "" });
  document.getElementById("cart-count").textContent = CART.length;
  showCartAddedModal(p.nameAr);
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

function openProductDetail(pid) {
  const p = ACTIVE_STORE.products.find(x => x.id === pid);
  if (!p) return;
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  const extraImgs = (p.extraImages || []).map(src => `<img src="${src}" style="width:70px;height:70px;object-fit:cover;border-radius:10px;border:1px solid #334155;">`).join("");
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

  const approvedRevs = (p.reviews || []).filter(r => r.approved).map(r => `
    <div style="padding:8px;border-bottom:1px solid #1e293b;">
      <strong>${r.userName}</strong> — <span style="color:var(--gold);">${"⭐".repeat(r.rating)}</span>
      <p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">${r.comment}</p>
    </div>`).join("") || `<p style="color:var(--muted);font-size:13px;">لا توجد تقييمات معتمدة بعد.</p>`;

  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--accent);">${CURRENT_LANG==="ar"?p.nameAr:p.nameEn}</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <div class="grid2" style="margin-top:14px;">
        <div>
          <img src="${p.coverImage || 'https://via.placeholder.com/400x300'}" style="width:100%;border-radius:16px;max-height:280px;object-fit:cover;" />
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">${extraImgs}</div>
        </div>
        <div>
          <p><strong>السعر:</strong> <span style="font-size:20px;color:var(--green);">${formatPrice(price, CURRENT_LANG)}</span></p>
          ${(p.descAr || p.descEn) ? `<p style="background:rgba(56,189,248,0.08);padding:8px;border-radius:10px;font-size:13px;"><strong>تفاصيل المنتج:</strong><br>${CURRENT_LANG==="ar"?(p.descAr||p.descEn):(p.descEn||p.descAr)}</p>` : ""}
          <p><strong>التصنيف:</strong> ${p.type === "multi" ? "متعدد الخيارات" : p.type === "customize" ? "تصميم خاص (Customize)" : "منتج افتراضي"}</p>
          <p><strong>المخزون:</strong> ${p.stock} قطعة</p>
          ${variantSel}
          ${customUp}
          <button class="btn3d btn-green" style="width:100%;justify-content:center;margin-top:16px;" onclick="addDetailToCart('${p.id}')">🛒 أضف للسلة</button>
          <button class="btn3d btn-gold" style="width:100%;justify-content:center;margin-top:8px;" onclick="openQuickWhatsAppModal('${p.id}')">${WA_ICON_SVG} طلب سريع WhatsApp (بدون تسجيل)</button>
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
  const sz = document.getElementById("pd-size")?.value || "";
  const cl = document.getElementById("pd-color")?.value || "";
  const variant = (sz || cl) ? `${sz} - ${cl}` : "";
  let customDesign = "";
  const cf = document.getElementById("pd-custom-file");
  if (cf && cf.files[0]) customDesign = await readFileAsDataURL(cf.files[0]);
  const price = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? Number(p.discountPrice) : Number(p.price);
  CART.push({ productId: p.id, nameAr: p.nameAr, price, qty: 1, variant, customDesign });
  document.getElementById("cart-count").textContent = CART.length;
  showCartAddedModal(p.nameAr);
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
  openCartModal();
}

function updateCartQty(idx, delta) {
  const newQty = Number(CART[idx].qty || 1) + delta;
  if (newQty <= 0) {
    CART.splice(idx, 1);
  } else {
    CART[idx].qty = newQty;
  }
  document.getElementById("cart-count").textContent = CART.length;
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
            <td>${c.nameAr} ${c.variant?`(${c.variant})`:""}</td>
            <td>
              <div style="display:flex;align-items:center;gap:6px;">
                <button class="btn3d btn-slate" style="padding:3px 9px;" onclick="updateCartQty(${idx}, -1)">-</button>
                <strong>${c.qty || 1}</strong>
                <button class="btn3d btn-blue" style="padding:3px 9px;" onclick="updateCartQty(${idx}, 1)">+</button>
              </div>
            </td>
            <td>${formatPrice(Number(c.price) * Number(c.qty || 1), CURRENT_LANG)}</td>
            <td><button class="btn3d btn-red" style="padding:4px 10px;" onclick="CART.splice(${idx},1);document.getElementById('cart-count').textContent=CART.length;openCartModal();">🗑️</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
      <label>المحافظة / المدينة لحساب التوصيل:</label>
      <select id="chk-city" onchange="CART_SELECTED_CITY=this.value;openCartModal();">
        ${cities.map(ct => `<option value="${ct}" ${ct===CART_SELECTED_CITY?"selected":""}>${ct} (${formatPrice(ACTIVE_STORE.deliveryFees[ct], CURRENT_LANG)})</option>`).join("")}
      </select>
      <p style="margin-top:12px;">المجموع الفرعي (${selectedItems.length} منتجات محددة): <strong>${formatPrice(subtotal, CURRENT_LANG)}</strong> | التوصيل (${CART_SELECTED_CITY}): <strong>${formatPrice(deliveryFee, CURRENT_LANG)}</strong><br>
      <span style="font-size:18px;color:var(--green);">الإجمالي الكلي: <strong>${formatPrice(subtotal + deliveryFee, CURRENT_LANG)}</strong></span></p>
      <label>طريقة الدفع (للطلب عبر الموقع):</label>
      <select id="chk-pay" onchange="document.getElementById('chk-cliq-box').classList.toggle('hidden', this.value!=='cliq')">
        ${pm.cod ? `<option value="cod">💵 الدفع عند الاستلام</option>` : ""}
        ${pm.visa ? `<option value="visa">💳 بطاقة Visa</option>` : ""}
        ${pm.cliq ? `<option value="cliq">📱 كليك | Cliq</option>` : ""}
      </select>
      <div id="chk-cliq-box" class="hidden" style="margin-top:10px;padding:10px;background:#020617;border-radius:12px;">
        <label style="margin-top:0;">رفع صورة إثبات الدفع (إجباري لـ Cliq):</label>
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
  const payMethod = document.getElementById("chk-pay").value;
  let proofImg = "";
  if (payMethod === "cliq") {
    const f = document.getElementById("chk-cliq-proof").files[0];
    if (!f) return show3DAlert("إثبات الدفع مطلوب", "يرجى رفع صورة إثبات الدفع لطريقة كليك (Cliq).", "warning");
    proofImg = await readFileAsDataURL(f);
  }
  const city = document.getElementById("chk-city")?.value || CART_SELECTED_CITY || CURRENT_USER.city;
  const ord = {
    id: "ORD-" + Math.floor(100000 + Math.random() * 900000),
    trackingNumber: "TRK-" + Math.floor(1000000 + Math.random() * 9000000),
    customerId: CURRENT_USER.id,
    customerName: CURRENT_USER.name,
    customerPhone: CURRENT_USER.phone,
    country: CURRENT_USER.country,
    city,
    items: JSON.parse(JSON.stringify(selectedItems)),
    subtotal,
    deliveryFee,
    paymentMethod: payMethod,
    paymentProof: proofImg,
    paymentConfirmed: payMethod === "cod",
    status: "pending",
    rejectedBy: "",
    rejectReason: "",
    createdAt: new Date().toISOString()
  };
  // Deduct stock
  selectedItems.forEach(ci => {
    const pr = ACTIVE_STORE.products.find(x => x.id === ci.productId);
    if (pr && pr.stock > 0) pr.stock = Math.max(0, pr.stock - ci.qty);
  });
  ACTIVE_STORE.orders.unshift(ord);
  CART = CART.filter(c => c.selected === false);
  document.getElementById("cart-count").textContent = String(CART.length);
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
  const root = document.getElementById("app-modal-root");
  root.innerHTML = `
    <div class="modal-overlay"><div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:var(--accent);">👤 الملف التعريفي وطلباتي</h2>
        <button class="btn3d btn-red" onclick="closeAppModal()">✖</button>
      </div>
      <div class="grid2" style="margin-top:12px;">
        <div><label>الاسم</label><input id="prof-name" value="${CURRENT_USER.name}" /></div>
        <div><label>الإيميل</label><input id="prof-email" value="${CURRENT_USER.email}" /></div>
        <div><label>الهاتف</label><input id="prof-phone" value="${CURRENT_USER.phone}" /></div>
        <div><label>المدينة</label><input id="prof-city" value="${CURRENT_USER.city}" /></div>
      </div>
      <button class="btn3d btn-green" style="margin-top:12px;" onclick="saveCustomerProfile()">✏️ تعديل وحفظ البيانات</button>
      <hr style="border-color:#1e293b;margin:16px 0;">
      <h4 style="margin:0 0 8px;color:var(--gold);">📦 سجل طلباتي وتتبعها</h4>
      <table>
        <thead><tr><th>رقم الطلب</th><th>رقم التتبع</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
        <tbody>${myOrders.map(o => `<tr><td>${o.id}</td><td style="font-family:monospace;">${o.trackingNumber}</td><td>${formatPrice(o.subtotal+o.deliveryFee, CURRENT_LANG)}</td><td>${o.status}</td></tr>`).join("") || '<tr><td colspan="4">لا توجد طلبات</td></tr>'}</tbody>
      </table>
    </div></div>`;
}

async function saveCustomerProfile() {
  CURRENT_USER.name = document.getElementById("prof-name").value.trim();
  CURRENT_USER.email = document.getElementById("prof-email").value.trim();
  CURRENT_USER.phone = document.getElementById("prof-phone").value.trim();
  CURRENT_USER.city = document.getElementById("prof-city").value.trim();
  await saveState(ACTIVE_STORE);
  renderHeader();
  closeAppModal();
  show3DAlert("تم التحديث", "تم تعديل بيانات ملفك التعريفي بنجاح!", "success");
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
// AI CHAT ASSISTANT
// ============================================================================
function toggleAiChat() {
  const w = document.getElementById("ai-chat-win");
  w.classList.toggle("hidden");
  const msgs = document.getElementById("ai-chat-messages");
  if (!msgs.innerHTML) {
    msgs.innerHTML = `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">أهلاً بك! أنا المساعد الذكي لـ ${ACTIVE_STORE.nameAr}. اسألني عن أي منتج أو عن حالة طلبك!</div>`;
  }
}

function sendAiMessage() {
  const inp = document.getElementById("ai-chat-input");
  const q = inp.value.trim();
  if (!q) return;
  inp.value = "";
  const msgs = document.getElementById("ai-chat-messages");
  msgs.innerHTML += `<div style="background:#0284c7;padding:8px 12px;border-radius:12px;align-self:flex-end;">${q}</div>`;

  let reply = "شكراً لتواصلك! يمكنك تصفح منتجاتنا أو الضغط على زر واتساب أدناه للتحدث مع الموظف المختص مباشرة.";
  // Check GM custom Q&A
  const qa = (ACTIVE_STORE.aiAssistant?.qaList || []).find(item => q.includes(item.qAr) || item.qAr.includes(q));
  if (qa) reply = CURRENT_LANG === "ar" ? qa.aAr : qa.aEn;
  else {
    // Check products
    const prod = ACTIVE_STORE.products.find(p => q.includes(p.nameAr) || q.toLowerCase().includes(p.nameEn.toLowerCase()));
    if (prod) {
      const pr = prod.discountPrice || prod.price;
      reply = `المنتج "${prod.nameAr}" متوفر بسعر ${formatPrice(pr, CURRENT_LANG)} (المخزون: ${prod.stock} قطعة).`;
    } else if (q.includes("طلب") || q.includes("order")) {
      if (!CURRENT_USER) reply = "يرجى تسجيل الدخول أولاً لأتمكن من عرض حالة طلباتك.";
      else {
        const myOrds = ACTIVE_STORE.orders.filter(o => o.customerId === CURRENT_USER.id);
        reply = myOrds.length ? `لديك ${myOrds.length} طلب، آخرها برقم ${myOrds[0].id} وحالته: ${myOrds[0].status}.` : "لا توجد لديك طلبات مسجلة حالياً.";
      }
    }
  }
  msgs.innerHTML += `<div style="background:#1e293b;padding:8px 12px;border-radius:12px;">${reply}</div>`;
  msgs.scrollTop = msgs.scrollHeight;
}

function handoffToWhatsApp() {
  const wa = ACTIVE_STORE.aiAssistant?.whatsapp || ACTIVE_STORE.whatsapp || "962787774183";
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent("مرحباً، أحتاج مساعدة من متجر " + ACTIVE_STORE.nameAr)}`, "_blank");
}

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
  }, 3000);
}

async function finishSystemUpdate(ver, themeOv) {
  ACTIVE_STORE.apiVersion = ver;
  if (themeOv) ACTIVE_STORE.theme = themeOv;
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
  el.innerHTML = `
    <a href="tel:${ACTIVE_STORE.phone}" class="btn3d btn-blue" style="text-decoration:none;padding:7px 14px;">📞 هاتف: ${ACTIVE_STORE.phone}</a>
    <a href="https://wa.me/${ACTIVE_STORE.whatsapp}" target="_blank" class="btn3d btn-green" style="text-decoration:none;padding:7px 14px;">${WA_ICON_SVG} واتساب: ${ACTIVE_STORE.whatsapp}</a>
    <a href="mailto:${ACTIVE_STORE.email}" class="btn3d btn-purple" style="text-decoration:none;padding:7px 14px;">✉️ البريد: ${ACTIVE_STORE.email}</a>
    <span class="btn3d btn-slate" style="cursor:default;padding:7px 14px;">📍 ${ACTIVE_STORE.address}</span>
    <span class="btn3d btn-slate" style="cursor:default;padding:7px 14px;">⏰ ${ACTIVE_STORE.hours}</span>
  `;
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
      <p><strong>المنتج:</strong> ${p.nameAr} (${p.id})<br><strong>سعر الوحدة:</strong> ${formatPrice(price, CURRENT_LANG)}</p>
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
  document.getElementById("cart-count").textContent = String(CART.length);
  await saveState(ACTIVE_STORE);

  const itemsText = selectedItems.map(i => `• ${i.nameAr}${i.variant ? " ("+i.variant+")" : ""} × ${i.qty} = ${(Number(i.price)*Number(i.qty)).toFixed(2)} د.أ`).join("%0A");
  const msg = `مرحباً ${ACTIVE_STORE.nameAr}، طلب سلة سريع (${waOrd.id}):%0A• العميل: ${encodeURIComponent(cName)}${cPhone ? "%0A• الهاتف: " + encodeURIComponent(cPhone) : ""}%0A• المحافظة/المدينة: ${encodeURIComponent(city)}%0A${encodeURIComponent(itemsText).replace(/%250A/g, "%0A")}%0A• المجموع الفرعي: ${subtotal.toFixed(2)} د.أ%0A• التوصيل: ${deliveryFee.toFixed(2)} د.أ%0A• الإجمالي الكلي: ${total.toFixed(2)} د.أ${note ? "%0A• ملاحظات: " + encodeURIComponent(note) : ""}`;
  closeAppModal();
  const waUrl = `https://wa.me/${num}?text=${msg}`;
  const pop = window.open(waUrl, "_blank");
  if (!pop) window.location.href = waUrl;
}
