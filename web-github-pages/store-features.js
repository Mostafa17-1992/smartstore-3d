/**
 * SmartStore 3D - Modular Features: Cart Persistence, Wishlist, Coupons, Share Links & Lazy Loader
 */
let WISHLIST = [];
let APPLIED_COUPON = null;

function getCartStorageKey() {
  const sid = (typeof ACTIVE_STORE !== "undefined" && ACTIVE_STORE && ACTIVE_STORE.storeId) ? ACTIVE_STORE.storeId : "ST-1001";
  return `smartstore_3d_cart_${sid}`;
}

function getWishlistStorageKey() {
  const sid = (typeof ACTIVE_STORE !== "undefined" && ACTIVE_STORE && ACTIVE_STORE.storeId) ? ACTIVE_STORE.storeId : "ST-1001";
  return `smartstore_3d_wishlist_${sid}`;
}

function saveCart() {
  try {
    localStorage.setItem(getCartStorageKey(), JSON.stringify(CART || []));
  } catch (e) { console.warn("Cart save error:", e); }
  updateCartBadge();
}

function loadCart() {
  try {
    const raw = localStorage.getItem(getCartStorageKey());
    CART = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(CART)) CART = [];
  } catch (e) { CART = []; }
  updateCartBadge();
}

function updateCartBadge() {
  const el = document.getElementById("cart-count");
  if (!el) return;
  const totalQty = (CART || []).reduce((sum, item) => sum + Number(item.qty || 1), 0);
  el.textContent = String(totalQty);
}

// ============================================================================
// WISHLIST (المفضلة)
// ============================================================================
function loadWishlist() {
  try {
    const raw = localStorage.getItem(getWishlistStorageKey());
    WISHLIST = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(WISHLIST)) WISHLIST = [];
  } catch (e) { WISHLIST = []; }
  updateWishlistBadge();
}

function saveWishlist() {
  try {
    localStorage.setItem(getWishlistStorageKey(), JSON.stringify(WISHLIST));
  } catch (e) {}
  updateWishlistBadge();
}

function updateWishlistBadge() {
  const el = document.getElementById("wishlist-count");
  if (el) el.textContent = String(WISHLIST.length);
}

function isWishlisted(pid) {
  return WISHLIST.includes(pid);
}

function toggleWishlist(pid) {
  const idx = WISHLIST.indexOf(pid);
  if (idx >= 0) {
    WISHLIST.splice(idx, 1);
  } else {
    WISHLIST.push(pid);
  }
  saveWishlist();
  if (typeof renderStoreProducts === "function") renderStoreProducts();
  const btn = document.getElementById(`pd-wish-btn-${pid}`);
  if (btn) {
    btn.innerHTML = isWishlisted(pid) ? "❤️ في المفضلة" : "🤍 أضف للمفضلة";
  }
}

function openWishlistModal() {
  const prods = (ACTIVE_STORE && ACTIVE_STORE.products) ? ACTIVE_STORE.products.filter(p => WISHLIST.includes(p.id)) : [];
  if (!prods.length) {
    return show3DAlert(
      CURRENT_LANG === "en" ? "Wishlist Empty" : "قائمة المفضلة فارغة",
      CURRENT_LANG === "en" ? "Tap the heart icon on any product to save it here." : "اضغط على أيقونة القلب ❤️ في أي منتج لحفظه هنا.",
      "info"
    );
  }
  const rows = prods.map(p => {
    const activePrice = (p.discountPrice && Number(p.discountPrice) < Number(p.price)) ? p.discountPrice : p.price;
    const safeTitle = escUserHtml(CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr);
    return `
      <div class="glass3d" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:10px;cursor:pointer;" onclick="openProductDetail('${escUserHtml(p.id)}')">
          <img src="${p.coverImage || 'https://via.placeholder.com/80'}" style="width:54px;height:54px;border-radius:10px;object-fit:cover;" />
          <div>
            <strong>${safeTitle}</strong><br>
            <small style="color:var(--green);">${formatPrice(activePrice, CURRENT_LANG)}</small>
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn3d btn-green" onclick="quickAddToCart('${escUserHtml(p.id)}')">🛒</button>
          <button class="btn3d btn-red" onclick="toggleWishlist('${escUserHtml(p.id)}');openWishlistModal();">🗑️</button>
        </div>
      </div>`;
  }).join("");
  openAppModal(`
    <h3 style="margin-top:0;color:var(--gold);">❤️ ${CURRENT_LANG === "en" ? "My Wishlist" : "قائمة المفضلة"} (${prods.length})</h3>
    <div style="max-height:65vh;overflow-y:auto;">${rows}</div>
  `, "560px");
}

// ============================================================================
// COUPONS & LOYALTY (كوبونات الخصم والولاء)
// ============================================================================
function getCouponDiscountAmount(subtotal) {
  if (!APPLIED_COUPON || subtotal <= 0) return 0;
  if (APPLIED_COUPON.type === "percent") {
    return Math.min(subtotal, +(subtotal * (Number(APPLIED_COUPON.value || 0) / 100)).toFixed(3));
  }
  return Math.min(subtotal, Number(APPLIED_COUPON.value || 0));
}

function validateAndApplyCoupon(rawCode, subtotal) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return show3DAlert("تنبيه", "يرجى إدخال كود الخصم.", "warning");
  const list = (ACTIVE_STORE && ACTIVE_STORE.coupons) ? ACTIVE_STORE.coupons : [];
  const coupon = list.find(c => String(c.code || "").toUpperCase() === code && c.active !== false);
  if (!coupon) return show3DAlert("كود غير صالح", "كود الخصم غير موجود أو غير مفعّل.", "error");
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return show3DAlert("كود منتهي", "انتهت صلاحية هذا الكوبون.", "warning");
  }
  if (Number(coupon.maxUses || 0) > 0 && Number(coupon.usedCount || 0) >= Number(coupon.maxUses)) {
    return show3DAlert("اكتمل الاستخدام", "تم استهلاك الحد الأقصى لاستخدام هذا الكوبون.", "warning");
  }
  if (Number(coupon.minOrder || 0) > subtotal) {
    return show3DAlert("الحد الأدنى للطلب", `الحد الأدنى لتطبيق الكوبون هو ${formatPrice(coupon.minOrder, CURRENT_LANG)}.`, "warning");
  }
  APPLIED_COUPON = coupon;
  if (typeof openCartModal === "function") openCartModal();
}

function removeAppliedCoupon() {
  APPLIED_COUPON = null;
  if (typeof openCartModal === "function") openCartModal();
}

// ============================================================================
// DIRECT PRODUCT SHARE LINKS (روابط مشاركة مباشرة للمنتجات)
// ============================================================================
function getProductShareUrl(pid) {
  const url = new URL(window.location.href.split("?")[0]);
  url.searchParams.set("store", (ACTIVE_STORE && ACTIVE_STORE.storeId) ? ACTIVE_STORE.storeId : "ST-1001");
  url.searchParams.set("product", pid);
  return url.toString();
}

async function shareProductLink(pid) {
  const p = (ACTIVE_STORE && ACTIVE_STORE.products) ? ACTIVE_STORE.products.find(x => x.id === pid) : null;
  const shareUrl = getProductShareUrl(pid);
  const title = p ? (CURRENT_LANG === "en" ? (p.nameEn || p.nameAr) : p.nameAr) : "SmartStore 3D";
  if (navigator.share) {
    try {
      await navigator.share({ title, text: title, url: shareUrl });
      return;
    } catch (e) {}
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    show3DAlert("تم نسخ الرابط!", `تم نسخ رابط المنتج المباشر:\n${shareUrl}`, "success");
  } catch (e) {
    show3DAlert("رابط المنتج", shareUrl, "info");
  }
}

function checkUrlProductDeepLink() {
  try {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get("product");
    if (pid && typeof openProductDetail === "function") {
      setTimeout(() => openProductDetail(pid), 180);
    }
  } catch (e) {}
}

// ============================================================================
// LAZY LOADER FOR DASHBOARD MODULE
// ============================================================================
let __dashboardLoadingPromise = null;
function ensureDashboardLoaded() {
  if (typeof renderDashboard === "function") return Promise.resolve();
  if (__dashboardLoadingPromise) return __dashboardLoadingPromise;
  __dashboardLoadingPromise = new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "dashboard-app.js?v=20261212";
    sc.onload = () => resolve();
    sc.onerror = (err) => reject(err);
    document.body.appendChild(sc);
  });
  return __dashboardLoadingPromise;
}
