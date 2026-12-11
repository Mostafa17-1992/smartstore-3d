/**
 * SmartStore 3D - Shared Core Engine (Cloud Sync, Encryption, i18n, Currency, Licensing, 3D Modals)
 * Copyright (c) 2026 Eng. Mustafa Al-Fahmawi (المهندس مصطفى الفحماوي) | +962787774183
 */

// ============================================================================
// 1. FIREBASE FIRESTORE CLOUD SYNC CONFIGURATION (Paste your keys here)
// ============================================================================
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC06M-SBR3q-iMzJKJq0zCCUHgn8o3CXls",
  authDomain: "smartstore-3d.firebaseapp.com",
  projectId: "smartstore-3d",
  storageBucket: "smartstore-3d.firebasestorage.app",
  messagingSenderId: "121299243377",
  appId: "1:121299243377:web:42e730e8ad16736d9466d0",
  measurementId: "G-16P1XCVYD1"
};

let firestoreDb = null;
let firebaseStorage = null;
let isFirebaseReady = false;

function initFirebase() {
  try {
    if (typeof firebase !== "undefined" && FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.includes("PASTE_YOUR")) {
      if (!firebase.apps.length) {
        firebase.initializeApp(FIREBASE_CONFIG);
      }
      firestoreDb = firebase.firestore();
      firebaseStorage = (typeof firebase.storage === 'function') ? firebase.storage() : null;
      isFirebaseReady = true;
      console.log("[SmartStore Cloud] Firebase Firestore connected.");
    } else {
      console.log("[SmartStore Cloud] Running in Local-First + Cloud-Ready mode (paste firebaseConfig keys to enable live Firestore).");
    }
  } catch (e) {
    console.warn("[SmartStore Cloud] Firebase init skipped:", e.message);
  }
}

// ============================================================================
// 2. GLOBAL REGISTRY & DEFAULT SEED DATA
// ============================================================================

// ============================================================================
// 1B. INDEXEDDB HIGH-CAPACITY STORAGE & IMAGE COMPRESSION ENGINE
// ============================================================================
function openSmartStoreIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("SmartStore3D_DB", 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key, val) {
  try {
    const db = await openSmartStoreIDB();
    return new Promise((res, rej) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) { console.warn("IDB set fallback:", e); }
}

async function idbGet(key) {
  try {
    const db = await openSmartStoreIDB();
    return new Promise((res, rej) => {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").get(key);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  } catch (e) { return null; }
}

function compressImageFile(file, maxDim = 640, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}


// ============================================================================
// 1C. PASSWORD HASHING (SHA-256 + SALT) & FIREBASE STORAGE IMAGE UPLOAD
// ============================================================================
async function hashPasswordSHA256(password, existingSalt = null) {
  const enc = new TextEncoder();
  const saltBytes = existingSalt
    ? Uint8Array.from(existingSalt.match(/.{1,2}/g).map(b => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = Array.from(saltBytes).map(b => b.toString(16).padStart(2, "0")).join("");
  const data = enc.encode(saltHex + ":" + String(password || ""));
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  const hashHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("");
  return `sha256$${saltHex}$${hashHex}`;
}

async function verifyPasswordHash(password, storedValue) {
  if (!storedValue) return false;
  if (typeof storedValue === "string" && storedValue.startsWith("sha256$")) {
    const parts = storedValue.split("$");
    if (parts.length !== 3) return false;
    const expected = await hashPasswordSHA256(password, parts[1]);
    return expected === storedValue;
  }
  // Legacy plaintext comparison (triggers migration on login)
  return String(password || "") === String(storedValue);
}

async function uploadImageToStorage(fileOrDataUrl, storagePath, maxDim = 900, quality = 0.78) {
  let dataUrl = "";
  if (typeof fileOrDataUrl === "string") {
    dataUrl = fileOrDataUrl;
  } else if (fileOrDataUrl instanceof File || fileOrDataUrl instanceof Blob) {
    dataUrl = await compressImageFile(fileOrDataUrl, maxDim, quality);
  } else {
    return "";
  }
  if (isFirebaseReady && firebaseStorage && dataUrl.startsWith("data:")) {
    try {
      const ref = firebaseStorage.ref().child(storagePath);
      await ref.putString(dataUrl, "data_url");
      return await ref.getDownloadURL();
    } catch (e) {
      console.warn("[SmartStore Storage] Fallback to compressed local data URL:", e.message);
    }
  }
  return dataUrl;
}

const STORAGE_KEYS = {
  REGISTRY: "smartstore_3d_registry_v1",
  ACTIVE_STORE: "smartstore_3d_active_store_id",
  SUB_REQUESTS: "smartstore_3d_sub_requests_v1",
  API_UPDATES: "smartstore_3d_api_updates_v1",
  PORTAL_AUTH: "smartstore_3d_portal_auth_v1",
  CURRENT_USER: "smartstore_3d_current_user_v1",
  LANG: "smartstore_3d_lang",
  CURRENCY: "smartstore_3d_currency"
};

const DEFAULT_COUNTRIES = [
  { code: "JO", nameAr: "الأردن", nameEn: "Jordan", region: "Middle East", enabled: true, cities: ["عمان", "إربد", "الزرقاء", "العقبة", "السلط", "مادبا", "جرش", "عجلون", "الكرك", "معان", "الطفيلة", "المفرق"] },
  { code: "SA", nameAr: "السعودية", nameEn: "Saudi Arabia", region: "Gulf", enabled: true, cities: ["الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "الدمام", "الخبر", "أبها", "تبوك"] },
  { code: "AE", nameAr: "الإمارات", nameEn: "UAE", region: "Gulf", enabled: true, cities: ["دبي", "أبوظبي", "الشارقة", "عجمان", "رأس الخيمة", "الفجيرة", "العين"] },
  { code: "KW", nameAr: "الكويت", nameEn: "Kuwait", region: "Gulf", enabled: true, cities: ["مدينة الكويت", "حولي", "السالمية", "الأحمدي", "الجهراء"] },
  { code: "QA", nameAr: "قطر", nameEn: "Qatar", region: "Gulf", enabled: true, cities: ["الدوحة", "الريان", "الوكرة", "الخور"] },
  { code: "BH", nameAr: "البحرين", nameEn: "Bahrain", region: "Gulf", enabled: true, cities: ["المنامة", "المحرق", "الرفاع"] },
  { code: "OM", nameAr: "عُمان", nameEn: "Oman", region: "Gulf", enabled: true, cities: ["مسقط", "صلالة", "صحار", "نزوى"] },
  { code: "EG", nameAr: "مصر", nameEn: "Egypt", region: "Africa / Middle East", enabled: true, cities: ["القاهرة", "الإسكندرية", "الجيزة", "المنصورة", "أسوان", "شرم الشيخ"] },
  { code: "SY", nameAr: "سوريا", nameEn: "Syria", region: "Middle East", enabled: true, cities: ["دمشق", "حلب", "حمص", "اللاذقية", "حماة", "طرطوس"] },
  { code: "IQ", nameAr: "العراق", nameEn: "Iraq", region: "Middle East", enabled: true, cities: ["بغداد", "أربيل", "البصرة", "الموصل", "النجف"] },
  { code: "LB", nameAr: "لبنان", nameEn: "Lebanon", region: "Middle East", enabled: true, cities: ["بيروت", "طرابلس", "صيدا", "جبيل"] },
  { code: "PS", nameAr: "فلسطين", nameEn: "Palestine", region: "Middle East", enabled: true, cities: ["القدس", "رام الله", "نابلس", "الخليل", "غزة"] },
  { code: "YE", nameAr: "اليمن", nameEn: "Yemen", region: "Middle East", enabled: true, cities: ["صنعاء", "عدن", "تعز", "حضرموت"] },
  { code: "MA", nameAr: "المغرب", nameEn: "Morocco", region: "Africa", enabled: true, cities: ["الرباط", "الدار البيضاء", "مراكش", "طنجة", "فاس"] },
  { code: "DZ", nameAr: "الجزائر", nameEn: "Algeria", region: "Africa", enabled: true, cities: ["الجزائر", "وهران", "قسنطينة"] },
  { code: "TN", nameAr: "تونس", nameEn: "Tunisia", region: "Africa", enabled: true, cities: ["تونس", "صفاقس", "سوسة"] },
  { code: "LY", nameAr: "ليبيا", nameEn: "Libya", region: "Africa", enabled: true, cities: ["طرابلس", "بنغازي", "مصراتة"] },
  { code: "SD", nameAr: "السودان", nameEn: "Sudan", region: "Africa", enabled: true, cities: ["الخرطوم", "أم درمان", "بورتسودان"] },
  { code: "TR", nameAr: "تركيا", nameEn: "Turkey", region: "West Asia", enabled: false, cities: ["إسطنبول", "أنقرة", "إزمير", "أنطاليا"] },
  { code: "CN", nameAr: "الصين", nameEn: "China", region: "East Asia", enabled: false, cities: ["بكين", "شنغهاي", "قوانغتشو", "شينزين"] },
  { code: "JP", nameAr: "اليابان", nameEn: "Japan", region: "East Asia", enabled: false, cities: ["طوكيو", "أوساكا", "كيوتو"] },
  { code: "KR", nameAr: "كوريا الجنوبية", nameEn: "South Korea", region: "East Asia", enabled: false, cities: ["سيول", "بوسان"] },
  { code: "IN", nameAr: "الهند", nameEn: "India", region: "Asia", enabled: false, cities: ["نيودلهي", "مومباي", "بنغالور"] },
  { code: "MY", nameAr: "ماليزيا", nameEn: "Malaysia", region: "East Asia", enabled: false, cities: ["كوالالمبور", "بينانغ"] },
  { code: "US", nameAr: "الولايات المتحدة", nameEn: "United States", region: "America", enabled: false, cities: ["New York", "Los Angeles", "Chicago", "Houston"] },
  { code: "ZA", nameAr: "جنوب أفريقيا", nameEn: "South Africa", region: "Africa", enabled: false, cities: ["Johannesburg", "Cape Town"] },
  { code: "NG", nameAr: "نيجيريا", nameEn: "Nigeria", region: "Africa", enabled: false, cities: ["Lagos", "Abuja"] }
];

const DEFAULT_FONTS = [
  "Cairo", "Tajawal", "Almarai", "IBM Plex Sans Arabic", "Readex Pro",
  "Noto Kufi Arabic", "Changa", "Amiri", "El Messiri", "Lalezar",
  "Mada", "Lateef", "Scheherazade New", "Rubik", "Poppins",
  "Montserrat", "Roboto", "Outfit", "Space Grotesk", "Playfair Display",
  "Inter", "Orbitron"
];

const TICKER_DESIGNS = [
  { id: 1, nameAr: "نيون سايبر 3D", nameEn: "Cyber Neon 3D", bg: "linear-gradient(90deg,#0f172a,#1e1b4b,#312e81)", border: "2px solid #38bdf8", shadow: "0 4px 20px rgba(56,189,248,0.4)" },
  { id: 2, nameAr: "ذهبي ملكي", nameEn: "Royal Gold", bg: "linear-gradient(90deg,#1c1917,#422006,#78350f)", border: "2px solid #f59e0b", shadow: "0 4px 20px rgba(245,158,11,0.35)" },
  { id: 3, nameAr: "زمردي زجاجي", nameEn: "Emerald Glass", bg: "linear-gradient(90deg,#022c22,#064e3b,#065f46)", border: "2px solid #10b981", shadow: "0 4px 20px rgba(16,185,129,0.35)" },
  { id: 4, nameAr: "غروب ثلاثي الأبعاد", nameEn: "Sunset 3D", bg: "linear-gradient(90deg,#4c0519,#881337,#9f1239)", border: "2px solid #fb7185", shadow: "0 4px 20px rgba(251,113,133,0.4)" },
  { id: 5, nameAr: "أورورا بنفسجي", nameEn: "Aurora Purple", bg: "linear-gradient(90deg,#2e1065,#4c1d95,#6d28d9)", border: "2px solid #c084fc", shadow: "0 4px 20px rgba(192,132,252,0.4)" },
  { id: 6, nameAr: "محيط أزرق", nameEn: "Deep Ocean", bg: "linear-gradient(90deg,#082f49,#0c4a6e,#0369a1)", border: "2px solid #22d3ee", shadow: "0 4px 20px rgba(34,211,238,0.4)" },
  { id: 7, nameAr: "فولاذ عصري", nameEn: "Modern Slate", bg: "linear-gradient(90deg,#18181b,#27272a,#3f3f46)", border: "2px solid #a1a1aa", shadow: "0 4px 16px rgba(0,0,0,0.5)" },
  { id: 8, nameAr: "برتقالي متوهج", nameEn: "Blaze Orange", bg: "linear-gradient(90deg,#431407,#7c2d12,#9a3412)", border: "2px solid #fb923c", shadow: "0 4px 20px rgba(251,146,60,0.4)" }
];

// ============================================================================
// 3. WINDOWS-STYLE LICENSE KEY GENERATOR & VALIDATOR
// ============================================================================
function generateLicenseKey(storeId, days) {
  const cleanId = storeId.replace(/[^A-Z0-9]/gi, "").toUpperCase().padEnd(4, "X").slice(0, 4);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const randBlock = (len) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  const daysHex = Number(days || 30).toString(36).toUpperCase().padStart(3, "0").slice(-3);
  const seg1 = cleanId + chars[Math.floor(Math.random() * chars.length)];
  const seg2 = daysHex + randBlock(2);
  const seg3 = randBlock(5);
  const seg4 = randBlock(5);
  const raw = seg1 + seg2 + seg3 + seg4;
  let sum = 0;
  for (let i = 0; i < raw.length; i++) sum += raw.charCodeAt(i) * (i + 1);
  const seg5 = (sum % 99999).toString(36).toUpperCase().padStart(5, "M").slice(0, 5);
  return `${seg1}-${seg2}-${seg3}-${seg4}-${seg5}`;
}

function validateLicenseKey(key, storeId) {
  if (!key || typeof key !== "string") return false;
  const parts = key.trim().toUpperCase().split("-");
  if (parts.length !== 5 || parts.some(p => p.length !== 5)) return false;
  const cleanId = storeId.replace(/[^A-Z0-9]/gi, "").toUpperCase().padEnd(4, "X").slice(0, 4);
  if (!parts[0].startsWith(cleanId)) return false;
  const raw = parts[0] + parts[1] + parts[2] + parts[3];
  let sum = 0;
  for (let i = 0; i < raw.length; i++) sum += raw.charCodeAt(i) * (i + 1);
  const expected = (sum % 99999).toString(36).toUpperCase().padStart(5, "M").slice(0, 5);
  return parts[4] === expected;
}

// ============================================================================
// 4. ENCRYPTED DATABASE ENGINE (.ssdb) - PBKDF2 + AES-GCM
// ============================================================================
async function exportEncryptedDatabase(storeObj, password) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const aesKey = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
  const payload = JSON.stringify({ store: storeObj, exportedAt: new Date().toISOString(), signature: "SMARTSTORE_3D_SSDB_V1" });
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, enc.encode(payload));
  const toB64 = (arr) => {
    const bytes = new Uint8Array(arr);
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  };
  const packageObj = {
    format: "SSDB-AES256-GCM",
    storeId: storeObj.storeId,
    storeName: storeObj.nameAr,
    salt: toB64(salt),
    iv: toB64(iv),
    ciphertext: toB64(cipherBuffer)
  };
  return JSON.stringify(packageObj, null, 2);
}

async function importEncryptedDatabase(fileText, password) {
  const pkg = JSON.parse(fileText);
  if (pkg.format !== "SSDB-AES256-GCM") throw new Error("Invalid .ssdb file format");
  const fromB64 = (b64) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const aesKey = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: fromB64(pkg.salt), iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(pkg.iv) }, aesKey, fromB64(pkg.ciphertext));
  const parsed = JSON.parse(dec.decode(plainBuffer));
  if (parsed.signature !== "SMARTSTORE_3D_SSDB_V1") throw new Error("Signature mismatch");
  return parsed.store;
}

// Security audit plaintext recovery removed for encryption integrity.

// WhatsApp Official Logo SVG Helper
const WA_ICON_SVG = '<svg viewBox="0 0 32 32" width="18" height="18" style="vertical-align:middle;fill:currentColor;flex-shrink:0;" aria-hidden="true"><path d="M16.01 2.67C8.65 2.67 2.67 8.65 2.67 16.01c0 2.35.61 4.64 1.78 6.66L2.56 29.5l7.01-1.84a13.28 13.28 0 0 0 6.44 1.66h.01c7.36 0 13.34-5.98 13.34-13.34 0-3.56-1.39-6.91-3.91-9.43a13.24 13.24 0 0 0-9.44-3.88zm0 24.4h-.01a11.06 11.06 0 0 1-5.64-1.54l-.4-.24-4.16 1.09 1.11-4.05-.26-.42a11.04 11.04 0 0 1-1.69-5.9c0-6.11 4.97-11.08 11.09-11.08 2.96 0 5.74 1.15 7.83 3.25a11.01 11.01 0 0 1 3.25 7.83c0 6.11-4.97 11.06-11.08 11.06zm6.08-8.29c-.33-.17-1.97-.97-2.27-1.08-.31-.11-.53-.17-.75.17-.22.33-.86 1.08-1.05 1.3-.19.22-.39.25-.72.08-.33-.17-1.4-.52-2.67-1.65-.99-.88-1.65-1.97-1.85-2.3-.19-.33-.02-.51.15-.68.15-.15.33-.39.5-.58.17-.19.22-.33.33-.55.11-.22.06-.42-.03-.58-.08-.17-.75-1.81-1.03-2.48-.27-.65-.55-.56-.75-.57h-.64c-.22 0-.58.08-.89.42-.31.33-1.17 1.14-1.17 2.78 0 1.64 1.19 3.22 1.36 3.44.17.22 2.35 3.59 5.69 5.03.8.34 1.42.55 1.9.7.8.25 1.52.22 2.1.13.64-.1 1.97-.81 2.25-1.59.28-.78.28-1.45.19-1.59-.08-.14-.3-.22-.64-.39z"/></svg>';

// ============================================================================
// 5. DEFAULT STORE FACTORY & REGISTRY PERSISTENCE
// ============================================================================
function createDefaultStore(storeId = "ST-1001", nameAr = "المتجر الذكي", nameEn = "Smart Store", gmUser = "gm_admin", gmPass = "GM@2026!", staffUser = "staff_1", staffPass = "Staff@2026", days = 365, maxProducts = 240, maxCategories = -1, logo = "") {
  const expires = new Date(Date.now() + days * 86400000).toISOString();
  return {
    storeId,
    nameAr,
    nameEn,
    descAr: "متجر تسوق ثلاثي الأبعاد متكامل بأحدث التقنيات العالمية",
    descEn: "Complete 3D Smart Shopping Store with Next-Gen Experience",
    logo: logo || "",
    maxProducts: Number(maxProducts),
    maxCategories: Number(maxCategories),
    whatsappOrderNumbers: ["962787774183"],
    whatsappOrders: [],
    aiStoreRatings: [],
    aiAssistantRatings: [],
    aiChatLogs: [],
    storeNotifications: [],
    customThemeConfig: null,
    customStoreButtons: [],
    customCssPatch: "",
    customLayoutConfig: {},
    coupons: [],
    vipOrderThreshold: 4,
    phone: "962787774183",
    whatsapp: "962787774183",
    email: "moshaxana@gmail.com",
    address: "الأردن - إربد / عمان",
    hours: "9:00 AM - 11:00 PM",
    invoiceNotes: "شكراً لتسوقكم معنا! جميع الحقوق محفوظة للمهندس مصطفى الفحماوي.",
    active: true,
    licenseKey: storeId === "ST-1001" ? "ST10-01PRO-2026X-MF962-ELITE" : generateLicenseKey(storeId, days),
    planName: days >= 365 ? "Pro" : days >= 90 ? "Gold" : "Silver",
    expiresAt: expires,
    theme: "cyber3d",
    dbPasswordSet: false,
    dbPassword: "DB#" + storeId + "!2026",
    users: [
      {
        id: "U-1", username: gmUser, password: gmPass, role: "gm",
        name: "المدير العام", email: "moshaxana@gmail.com", phone: "962787774183",
        country: "الأردن", city: "إربد", gender: "ذكر", avatar: "", blocked: false,
        permissions: ["all"]
      },
      {
        id: "U-2", username: staffUser, password: staffPass, role: "employee",
        name: "موظف المبيعات", email: "staff@smartstore3d.com", phone: "962780000000",
        country: "الأردن", city: "عمان", gender: "ذكر", avatar: "", blocked: false,
        permissions: ["products", "pending_orders", "confirm_delivery", "all_orders"]
      },
      {
        id: "U-3", username: "customer_1", password: "Cust@2026", role: "customer",
        name: "أحمد محمد", email: "customer@example.com", phone: "962791112233",
        country: "الأردن", city: "عمان", gender: "ذكر", avatar: "", blocked: false,
        facebook: "", instagram: "", tiktok: "", mapLocation: { lat: 32.5568, lng: 35.8469, label: "إربد" },
        permissions: []
      }
    ],
    categories: [
      { id: "CAT-1", nameAr: "إلكترونيات ذكية", nameEn: "Smart Electronics" },
      { id: "CAT-2", nameAr: "أزياء وإكسسوارات", nameEn: "Fashion & Accessories" },
      { id: "CAT-3", nameAr: "تصاميم خاصة", nameEn: "Custom Designs" }
    ],
    countries: JSON.parse(JSON.stringify(DEFAULT_COUNTRIES)),
    products: [
      {
        id: "PRD-1001", barcode: "6251001001", categoryId: "CAT-1", type: "multi",
        nameAr: "سماعة رأس 3D برو اللاسلكية", nameEn: "3D Pro Wireless Headphones",
        price: 65, discountPrice: 49, discountOccasion: "عروض الشتاء",
        discountEnd: new Date(Date.now() + 5 * 86400000).toISOString(),
        coverImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
        extraImages: [],
        variants: [
          { size: "Standard", color: "أسود / Black", stock: 15, image: "" },
          { size: "Pro", color: "أزرق نيون / Neon Blue", stock: 10, image: "" }
        ],
        stock: 25,
        reviews: [
          { id: "REV-1", userId: "U-3", userName: "أحمد محمد", rating: 5, comment: "صوت نقي جداً وتصميم رائع!", approved: true, editCount: 0, createdAt: new Date().toISOString() }
        ]
      },
      {
        id: "PRD-1002", barcode: "6251001002", categoryId: "CAT-2", type: "standard",
        nameAr: "ساعة ذكية تيتانيوم الترا", nameEn: "Titanium Ultra Smart Watch",
        price: 120, discountPrice: 95, discountOccasion: "خصم حصري",
        discountEnd: "",
        coverImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
        extraImages: [],
        variants: [],
        stock: 18,
        reviews: []
      },
      {
        id: "PRD-1003", barcode: "6251001003", categoryId: "CAT-3", type: "customize",
        nameAr: "تيشيرت مطبوع بتصميمك الخاص", nameEn: "Custom Printed 3D T-Shirt",
        price: 25, discountPrice: 20, discountOccasion: "صمّم بنفسك",
        discountEnd: "",
        coverImage: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80",
        extraImages: [],
        variants: [],
        stock: 50,
        reviews: []
      }
    ],
    orders: [],
    purchases: [],
    employeeRequests: [],
    ads: [],
    ticker: {
      enabled: true, designId: 1, font: "Cairo", fontSize: 15, color: "#ffffff",
      customFonts: [],
      textAr: "🔥 أهلاً بكم في المتجر الذكي — شحن سريع لجميع المحافظات والدول العربية — خصومات تصل إلى 30%!",
      textEn: "🔥 Welcome to Smart Store — Fast Shipping & Up to 30% Off!"
    },
    paymentMethods: { visa: true, cod: true, cliq: true, list: [{ id: "cod", nameAr: "الدفع عند الاستلام", nameEn: "Cash on Delivery", enabled: true, requireProof: false }, { id: "visa", nameAr: "بطاقة Visa", nameEn: "Visa Card", enabled: true, requireProof: false }, { id: "cliq", nameAr: "كليك | Cliq", nameEn: "Cliq", enabled: true, requireProof: true }] },
    deliveryFees: { "عمان": 3, "إربد": 2, "الزرقاء": 3, "العقبة": 5, "الرياض": 10, "دبي": 12 },
    invoiceTemplateId: 1,
    customExcelInvoice: null,
    aiAssistant: {
      whatsapp: "962787774183",
      qaList: [
        { id: "QA-1", qAr: "ما هي طرق الدفع المتاحة؟", aAr: "نوفر الدفع عند الاستلام، بطاقة Visa، وخدمة كليك (Cliq).", qEn: "What payment methods are available?", aEn: "We support Cash on Delivery, Visa, and Cliq." },
        { id: "QA-2", qAr: "كم تستغرق مدة التوصيل؟", aAr: "التوصيل داخل الأردن خلال 24-48 ساعة، وللدول العربية خلال 3-5 أيام عمل.", qEn: "How long does delivery take?", aEn: "Delivery takes 24-48 hours locally and 3-5 business days regionally." }
      ]
    },
    dailyReportsArchive: [],
    lastAutoArchiveDate: "",
    apiVersion: "1.0.0"
  };
}

function getRegistry() {
  let raw = localStorage.getItem(STORAGE_KEYS.REGISTRY);
  if (!raw) {
    const def = { nextSeq: 1002, stores: { "ST-1001": createDefaultStore() } };
    localStorage.setItem(STORAGE_KEYS.REGISTRY, JSON.stringify(def));
    return def;
  }
  return JSON.parse(raw);
}

async function syncSubcollectionDocs(storeRef, subName, items, idField = "id") {
  if (!Array.isArray(items)) return;
  const batchSize = 400;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = firestoreDb.batch();
    const slice = items.slice(i, i + batchSize);
    slice.forEach((item, idx) => {
      const docId = String(item[idField] || `${subName}_${i + idx}`).replace(/[/]/g, "_");
      const cleanItem = Object.assign({}, item);
      if (subName === "users" && cleanItem.password && cleanItem.passwordHash) {
        delete cleanItem.password; // Never sync plaintext password
      }
      batch.set(storeRef.collection(subName).doc(docId), cleanItem, { merge: true });
    });
    await batch.commit();
  }
}

async function saveRegistry(reg) {
  await idbSet(STORAGE_KEYS.REGISTRY, reg);
  try { localStorage.setItem(STORAGE_KEYS.REGISTRY, JSON.stringify(reg)); } catch (e) { console.warn("localStorage quota reached, using IndexedDB + Cloud:", e); }
  if (isFirebaseReady && firestoreDb) {
    try {
      for (const sid of Object.keys(reg.stores)) {
        const store = reg.stores[sid];
        const storeRef = firestoreDb.collection("stores").doc(sid);
        // Strip heavy/private arrays from root doc to stay well under Firestore 1MB limit
        const rootPayload = Object.assign({}, store);
        delete rootPayload.products;
        delete rootPayload.orders;
        delete rootPayload.users;
        delete rootPayload.coupons;
        delete rootPayload.dbPassword;
        rootPayload.updatedAt = new Date().toISOString();
        await storeRef.set(rootPayload, { merge: true });
        await syncSubcollectionDocs(storeRef, "products", store.products || [], "id");
        await syncSubcollectionDocs(storeRef, "orders", store.orders || [], "id");
        await syncSubcollectionDocs(storeRef, "users", store.users || [], "id");
        await syncSubcollectionDocs(storeRef, "coupons", store.coupons || [], "code");
      }
    } catch (e) { console.warn("Firestore sync error:", e); }
  }
}

async function saveState(storeObj) {
  setTimeout(() => { if (typeof updateNotificationBellUI === "function") updateNotificationBellUI(); }, 50);
  const reg = getRegistry();
  reg.stores[storeObj.storeId] = storeObj;
  await saveRegistry(reg);
}

async function loadState(storeId) {
  if (isFirebaseReady && firestoreDb) {
    try {
      const storeRef = firestoreDb.collection("stores").doc(storeId);
      const doc = await storeRef.get();
      if (doc.exists) {
        const data = doc.data();
        const [prodSnap, ordSnap, usrSnap, coupSnap] = await Promise.all([
          storeRef.collection("products").get().catch(() => null),
          storeRef.collection("orders").get().catch(() => null),
          storeRef.collection("users").get().catch(() => null),
          storeRef.collection("coupons").get().catch(() => null)
        ]);
        if (prodSnap && !prodSnap.empty) data.products = prodSnap.docs.map(d => d.data());
        if (ordSnap && !ordSnap.empty) data.orders = ordSnap.docs.map(d => d.data());
        if (usrSnap && !usrSnap.empty) data.users = usrSnap.docs.map(d => d.data());
        if (coupSnap && !coupSnap.empty) data.coupons = coupSnap.docs.map(d => d.data());
        data.products = data.products || [];
        data.orders = data.orders || [];
        data.users = data.users || [];
        data.coupons = data.coupons || [];
        const reg = getRegistry();
        reg.stores[storeId] = data;
        try { localStorage.setItem(STORAGE_KEYS.REGISTRY, JSON.stringify(reg)); } catch (e) {}
        return data;
      }
    } catch (e) { console.warn("Firestore load error:", e); }
  }
  const idbReg = await idbGet(STORAGE_KEYS.REGISTRY);
  if (idbReg && idbReg.stores && idbReg.stores[storeId]) return idbReg.stores[storeId];
  const reg = getRegistry();
  return reg.stores[storeId] || reg.stores["ST-1001"];
}

function getSubRequests() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.SUB_REQUESTS) || "[]");
}

async function saveSubRequests(list) {
  localStorage.setItem(STORAGE_KEYS.SUB_REQUESTS, JSON.stringify(list));
  if (isFirebaseReady && firestoreDb) {
    try {
      for (const r of list) await firestoreDb.collection("subscription_requests").doc(r.requestId).set(r, { merge: true });
    } catch (e) {}
  }
}

function getApiUpdates() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.API_UPDATES) || "[]");
}

async function saveApiUpdates(list) {
  localStorage.setItem(STORAGE_KEYS.API_UPDATES, JSON.stringify(list));
  if (isFirebaseReady && firestoreDb) {
    try {
      for (const u of list) await firestoreDb.collection("api_updates").doc(u.updateId).set(u, { merge: true });
    } catch (e) {}
  }
}

function getPortalAuth() {
  const raw = localStorage.getItem(STORAGE_KEYS.PORTAL_AUTH);
  if (!raw) return { licensingUser: "", licensingPass: "", updatesUser: "", updatesPass: "" };
  return JSON.parse(raw);
}

function savePortalAuth(auth) {
  localStorage.setItem(STORAGE_KEYS.PORTAL_AUTH, JSON.stringify(auth));
}

// ============================================================================
// 6. MULTI-CURRENCY LIVE EXCHANGE RATES (Base: JOD)
// ============================================================================
const CURRENCY_META = {
  JOD: { symbolAr: "د.أ", symbolEn: "JOD", rate: 1 },
  SAR: { symbolAr: "ر.س", symbolEn: "SAR", rate: 5.29 },
  AED: { symbolAr: "د.إ", symbolEn: "AED", rate: 5.18 },
  EGP: { symbolAr: "ج.م", symbolEn: "EGP", rate: 69.50 },
  SYP: { symbolAr: "ل.س", symbolEn: "SYP", rate: 18300 },
  USD: { symbolAr: "$", symbolEn: "USD", rate: 1.41 }
};

let currentCurrency = localStorage.getItem(STORAGE_KEYS.CURRENCY) || "JOD";

async function fetchLiveExchangeRates() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/JOD");
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.rates) {
      ["SAR", "AED", "EGP", "SYP", "USD"].forEach(c => {
        if (data.rates[c]) CURRENCY_META[c].rate = data.rates[c];
      });
    }
  } catch (e) {
    console.log("[Currency] Using reliable fallback rates.");
  }
}

function formatPrice(amountJOD, lang = "ar") {
  const meta = CURRENCY_META[currentCurrency] || CURRENCY_META.JOD;
  const val = (Number(amountJOD || 0) * meta.rate);
  const formatted = currentCurrency === "SYP" ? Math.round(val).toLocaleString() : val.toFixed(2);
  return `${formatted} ${lang === "ar" ? meta.symbolAr : meta.symbolEn}`;
}

// ============================================================================
// 7. PROFANITY & VIOLENCE FILTER
// ============================================================================
const BAD_WORDS = ["كلب", "حمار", "غبي", "تفو", "لعنة", "قتل", "ذبح", "حقير", "سافل", "fuck", "shit", "bitch", "asshole", "kill", "murder", "idiot", "stupid"];
function filterBadWords(text) {
  let out = String(text || "");
  BAD_WORDS.forEach(w => {
    const rx = new RegExp(w, "gi");
    out = out.replace(rx, "***");
  });
  return out;
}

// ============================================================================
// 8. CUSTOM 3D MODALS (Replaces native "this page says" alert/confirm)
// ============================================================================
function ensureModalRoot() {
  let root = document.getElementById("smartstore-3d-modal-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "smartstore-3d-modal-root";
    document.body.appendChild(root);
  }
  return root;
}

function show3DAlert(title, message, type = "info") {
  return new Promise(resolve => {
    const root = ensureModalRoot();
    const colors = { info: "#38bdf8", success: "#10b981", warning: "#f59e0b", error: "#ef4444" };
    const icons = { info: "💡", success: "✅", warning: "⚠️", error: "⛔" };
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.75);backdrop-filter:blur(8px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;animation:fadeIn .2s ease;";
    overlay.innerHTML = `
      <div style="background:linear-gradient(145deg,#1e293b,#0f172a);border:2px solid ${colors[type]||colors.info};border-radius:20px;max-width:440px;width:100%;padding:24px;color:#f8fafc;box-shadow:0 25px 50px rgba(0,0,0,0.6),0 0 30px ${colors[type]}33;transform:perspective(800px) rotateX(0deg);text-align:center;">
        <div style="font-size:44px;margin-bottom:10px;">${icons[type]||icons.info}</div>
        <h3 style="margin:0 0 10px;font-size:20px;color:${colors[type]||colors.info};">${title}</h3>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#cbd5e1;white-space:pre-line;">${message}</p>
        <button id="m3d-ok" style="background:linear-gradient(135deg,${colors[type]||colors.info},#2563eb);color:#fff;border:none;padding:10px 28px;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,0.3);">حسناً / OK</button>
      </div>
    `;
    root.appendChild(overlay);
    overlay.querySelector("#m3d-ok").onclick = () => { overlay.remove(); resolve(true); };
  });
}

function show3DConfirm(title, message) {
  return new Promise(resolve => {
    const root = ensureModalRoot();
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.75);backdrop-filter:blur(8px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";
    overlay.innerHTML = `
      <div style="background:linear-gradient(145deg,#1e293b,#0f172a);border:2px solid #f59e0b;border-radius:20px;max-width:440px;width:100%;padding:24px;color:#f8fafc;box-shadow:0 25px 50px rgba(0,0,0,0.6);text-align:center;">
        <div style="font-size:42px;margin-bottom:10px;">❓</div>
        <h3 style="margin:0 0 10px;font-size:20px;color:#f59e0b;">${title}</h3>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#cbd5e1;">${message}</p>
        <div style="display:flex;gap:12px;justify-content:center;">
          <button id="m3d-yes" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;padding:10px 24px;border-radius:12px;font-weight:700;cursor:pointer;">نعم / Yes</button>
          <button id="m3d-no" style="background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;border:none;padding:10px 24px;border-radius:12px;font-weight:700;cursor:pointer;">إلغاء / Cancel</button>
        </div>
      </div>
    `;
    root.appendChild(overlay);
    overlay.querySelector("#m3d-yes").onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector("#m3d-no").onclick = () => { overlay.remove(); resolve(false); };
  });
}

// ============================================================================
// 9. 25+ INVOICE TEMPLATES & PRINT ENGINE (A4 & 80mm Thermal)
// ============================================================================
const INVOICE_TEMPLATES = Array.from({ length: 26 }, (_, i) => ({
  id: i + 1,
  nameAr: `نموذج فاتورة احترافي #${i + 1}`,
  nameEn: `Pro Invoice Template #${i + 1}`,
  accent: ["#0284c7","#7c3aed","#059669","#d97706","#dc2626","#0f172a","#be185d","#0d9488"][i % 8]
}));

function getQrCodeUrl(data, size = 110) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(String(data || ""))}`;
}

function buildBarcode1DSvg(text) {
  const s = String(text || "0000");
  let x = 4;
  let bars = "";
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    for (let b = 0; b < 6; b++) {
      const w = ((code >> b) & 1) ? 3 : 1.5;
      if (b % 2 === 0) bars += `<rect x="${x}" y="2" width="${w}" height="32" fill="#0f172a"/>`;
      x += w + 1.5;
    }
    x += 2;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(120, Math.ceil(x + 4))}" height="48" viewBox="0 0 ${Math.max(120, Math.ceil(x + 4))} 48" style="background:#fff;padding:2px;border-radius:4px;">${bars}<text x="50%" y="45" font-family="monospace" font-size="10" text-anchor="middle" fill="#0f172a">${s}</text></svg>`;
}

function buildInvoiceHTML(store, order, paperSize = "A4") {
  const isEn = (typeof CURRENT_LANG !== "undefined" && CURRENT_LANG === "en");
  const tpl = INVOICE_TEMPLATES[(store.invoiceTemplateId || 1) - 1] || INVOICE_TEMPLATES[0];
  const isThermal = paperSize === "80mm";
  const widthCss = isThermal ? "80mm" : "210mm";
  const delivery = Number(order.deliveryFee || 0);
  const subtotal = Number(order.subtotal || 0);
  const total = subtotal + delivery;
  const pmCode = String(order.paymentMethod || "cod").toUpperCase();
  const pmLabel = order.paymentMethodName || pmCode;
  const isCancelled = order.status === "cancelled";
  const isRefunded = order.status === "refunded";
  const isCodUnpaid = order.paymentMethod === "cod" && !order.paymentConfirmed;
  const paidNote = isCancelled
    ? `<div style="background:#fee2e2;color:#991b1b;padding:8px;border-radius:6px;font-weight:bold;margin:8px 0;text-align:center;">${isEn ? "❌ Cancelled Order (Unpaid)" : "❌ طلب ملغي (غير مدفوع)"}</div>`
    : isRefunded
    ? `<div style="background:#f3e8ff;color:#6b21a8;padding:8px;border-radius:6px;font-weight:bold;margin:8px 0;text-align:center;">${isEn ? "↩️ Refunded Order" : "↩️ طلب مرجع (Refunded)"}</div>`
    : order.paymentConfirmed
    ? `<div style="background:#dcfce7;color:#166534;padding:8px;border-radius:6px;font-weight:bold;margin:8px 0;text-align:center;">${isEn ? "✅ Paid — Payment Method:" : "✅ مدفوع — طريقة الدفع:"} ${pmLabel}</div>`
    : isCodUnpaid
    ? `<div style="background:#fef3c7;color:#92400e;padding:8px;border-radius:6px;font-weight:bold;margin:8px 0;text-align:center;">${isEn ? "💵 Unpaid — Cash on Delivery (COD)" : "💵 غير مدفوع — الدفع عند الاستلام (COD)"}</div>`
    : `<div style="background:#fef3c7;color:#92400e;padding:8px;border-radius:6px;font-weight:bold;margin:8px 0;text-align:center;">${isEn ? "💵 Unpaid — Payment Method:" : "💵 غير مدفوع — طريقة الدفع:"} ${pmLabel}</div>`;

  const qrSize = isThermal ? 76 : 96;
  const qrUrl = getQrCodeUrl(order.id, qrSize);
  const rows = (order.items || []).map((it, idx) => `
    <tr>
      <td style="padding:6px;border-bottom:1px solid #e2e8f0;">${idx + 1}</td>
      <td style="padding:6px;border-bottom:1px solid #e2e8f0;">${isEn ? (it.nameEn || it.nameAr) : it.nameAr} ${it.variant ? `(${it.variant})` : ""}</td>
      <td style="padding:6px;border-bottom:1px solid #e2e8f0;">${it.qty}</td>
      <td style="padding:6px;border-bottom:1px solid #e2e8f0;">${(Number(it.price || 0) * Number(it.qty || 1)).toFixed(2)} JOD</td>
    </tr>
  `).join("");

  const storeTitle = isEn ? (store.nameEn || store.nameAr) : store.nameAr;
  const dir = isEn ? "ltr" : "rtl";
  const thAlign = isEn ? "left" : "right";
  const rightAlign = isEn ? "right" : "left";

  return `<!DOCTYPE html><html dir="${dir}" lang="${isEn ? "en" : "ar"}"><head><meta charset="UTF-8"><title>${isEn ? "Invoice" : "فاتورة"} #${order.id}</title>
  <style>
    @page { size: ${isThermal ? "80mm auto" : "A4"}; margin: ${isThermal ? "4mm" : "12mm"}; }
    body { font-family: 'Cairo', Arial, sans-serif; width: ${widthCss}; margin: 0 auto; color: #0f172a; font-size: ${isThermal ? "11px" : "13px"}; }
    .hdr { border-bottom: 3px solid ${tpl.accent}; padding-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background: ${tpl.accent}; color: #fff; padding: 7px; text-align: ${thAlign}; }
    .tot { margin-top: 12px; border-top: 2px solid #cbd5e1; padding-top: 8px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  </style></head><body>
    <div class="hdr">
      <div>
        ${store.logo ? `<img src="${store.logo}" style="max-height:55px;margin-bottom:4px;"><br>` : ""}
        <strong style="font-size:16px;color:${tpl.accent};">${storeTitle}</strong><br>
        <small>Store ID: ${store.storeId} | ${store.phone || ""}</small>
      </div>
      <div style="text-align:${rightAlign};">
        <strong>${isEn ? "Invoice #:" : "فاتورة رقم:"} ${order.id}</strong><br>
        <small>${isEn ? "Tracking:" : "التتبع:"} ${order.trackingNumber || order.id}</small><br>
        <small>${new Date(order.createdAt || Date.now()).toLocaleString(isEn ? "en-US" : "ar-JO")}</small>
      </div>
    </div>
    <p><strong>${isEn ? "Customer:" : "العميل:"}</strong> ${order.customerName} | <strong>${isEn ? "Phone:" : "الهاتف:"}</strong> ${order.customerPhone || "-"}<br>
    <strong>${isEn ? "Address:" : "العنوان:"}</strong> ${order.country || ""} ${order.city ? "- " + order.city : ""}</p>
    ${paidNote}
    <table>
      <thead><tr><th>#</th><th>${isEn ? "Product" : "المنتج"}</th><th>${isEn ? "Qty" : "الكمية"}</th><th>${isEn ? "Total" : "الإجمالي"}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="tot">
      <div>
        <div>${isEn ? "Subtotal:" : "المجموع الفرعي:"} <strong>${subtotal.toFixed(2)} JOD</strong></div>
        <div>${isEn ? "Delivery Fee:" : "قيمة التوصيل:"} <strong>${delivery.toFixed(2)} JOD</strong></div>
        <div style="font-size:16px;color:${tpl.accent};margin-top:4px;">${isEn ? "Grand Total:" : "المجموع الكلي:"} <strong>${total.toFixed(2)} JOD</strong></div>
      </div>
      <div style="text-align:center;">
        <img src="${qrUrl}" alt="QR ${order.id}" width="${qrSize}" height="${qrSize}" style="border:1px solid #cbd5e1;border-radius:6px;padding:2px;background:#fff;" /><br>
        <small style="font-family:monospace;font-size:10px;">QR: ${order.id}</small>
      </div>
    </div>
    <p style="margin-top:14px;font-size:11px;color:#475569;border-top:1px dashed #cbd5e1;padding-top:6px;">${store.invoiceNotes || ""}<br>${isEn ? "All Rights Reserved to Eng. Mustafa Al-Fahmawi | 962787774183" : "حقوق الطباعة والنشر محفوظة للمهندس مصطفى الفحماوي | 962787774183"}</p>
  </body></html>`;
}

function buildReportHTML(store, title, summaryRowsHtml, tableHtml, paperSize = "A4") {
  const isEn = (typeof CURRENT_LANG !== "undefined" && CURRENT_LANG === "en");
  const tpl = INVOICE_TEMPLATES[(store.invoiceTemplateId || 1) - 1] || INVOICE_TEMPLATES[0];
  const isThermal = paperSize === "80mm";
  const widthCss = isThermal ? "80mm" : "210mm";
  const dir = isEn ? "ltr" : "rtl";
  const thAlign = isEn ? "left" : "right";
  const rightAlign = isEn ? "right" : "left";
  const storeTitle = isEn ? (store.nameEn || store.nameAr) : store.nameAr;
  return `<!DOCTYPE html><html dir="${dir}" lang="${isEn ? "en" : "ar"}"><head><meta charset="UTF-8"><title>${title}</title>
  <style>
    @page { size: ${isThermal ? "80mm auto" : "A4"}; margin: ${isThermal ? "4mm" : "12mm"}; }
    body { font-family: 'Cairo', Arial, sans-serif; width: ${widthCss}; margin: 0 auto; color: #0f172a; font-size: ${isThermal ? "11px" : "13px"}; }
    .inv-frame { border: 2px solid ${tpl.accent}; border-radius: 10px; padding: ${isThermal ? "8px" : "16px"}; background: #fff; }
    .hdr { border-bottom: 3px solid ${tpl.accent}; padding-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background: ${tpl.accent}; color: #fff; padding: 7px; text-align: ${thAlign}; }
    td { padding: 6px; border-bottom: 1px solid #e2e8f0; }
    .tot { margin-top: 12px; border-top: 2px solid #cbd5e1; padding-top: 8px; }
  </style></head><body>
    <div class="inv-frame">
      <div class="hdr">
        <div>
          ${store.logo ? `<img src="${store.logo}" style="max-height:55px;margin-bottom:4px;border-radius:8px;"><br>` : ""}
          <strong style="font-size:16px;color:${tpl.accent};">${storeTitle}</strong><br>
          <small>Store ID: ${store.storeId} | ${store.phone || ""}</small>
        </div>
        <div style="text-align:${rightAlign};">
          <strong style="color:${tpl.accent};">${title}</strong><br>
          <small>${new Date().toLocaleString(isEn ? "en-US" : "ar-JO")}</small>
        </div>
      </div>
      <div class="tot">${summaryRowsHtml}</div>
      ${tableHtml || ""}
      <p style="margin-top:14px;font-size:11px;color:#475569;border-top:1px dashed #cbd5e1;padding-top:6px;">${store.invoiceNotes || ""}<br>${isEn ? "All Rights Reserved to Eng. Mustafa Al-Fahmawi | 962787774183" : "حقوق الطباعة والنشر محفوظة للمهندس مصطفى الفحماوي | 962787774183"}</p>
    </div>
  </body></html>`;
}

function closeSmartPrintOverlay() {
  const ov = document.getElementById("smart-print-overlay");
  if (ov) ov.remove();
}

function triggerSmartIframePrint() {
  const ifr = document.getElementById("smart-print-iframe");
  if (!ifr) return;
  try {
    ifr.contentWindow.focus();
    ifr.contentWindow.print();
  } catch (e) {
    try { window.print(); } catch (e2) { console.warn(e2); }
  }
}

function printHTMLWindow(htmlContent) {
  closeSmartPrintOverlay();
  if (!document.getElementById("smart-print-style")) {
    const st = document.createElement("style");
    st.id = "smart-print-style";
    st.textContent = `
      #smart-print-overlay { position:fixed; inset:0; background:rgba(2,6,23,0.92); backdrop-filter:blur(6px); z-index:99999; display:flex; flex-direction:column; padding:10px; }
      #smart-print-bar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 14px; background:#0f172a; border:1px solid #38bdf8; border-radius:14px; margin-bottom:10px; }
      #smart-print-frame-wrap { flex:1; background:#e2e8f0; border-radius:14px; overflow:auto; display:flex; justify-content:center; padding:12px; }
      #smart-print-iframe { width:100%; max-width:900px; height:100%; min-height:70vh; border:none; background:#fff; border-radius:10px; box-shadow:0 10px 30px rgba(0,0,0,0.35); }
      @media print {
        body > *:not(#smart-print-overlay) { display:none !important; }
        #smart-print-overlay { position:static; background:#fff; padding:0; }
        #smart-print-bar { display:none !important; }
        #smart-print-frame-wrap { padding:0; background:#fff; overflow:visible; }
        #smart-print-iframe { width:100%; max-width:none; box-shadow:none; }
      }
    `;
    document.head.appendChild(st);
  }
  const ov = document.createElement("div");
  ov.id = "smart-print-overlay";
  ov.innerHTML = `
    <div id="smart-print-bar">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn3d btn-blue" onclick="triggerSmartIframePrint()">🖨️ طباعة / حفظ PDF</button>
        <span style="color:#cbd5e1;font-size:12px;">معاينة جاهزة للطباعة والحفظ</span>
      </div>
      <button type="button" class="btn3d btn-red" onclick="closeSmartPrintOverlay()">↩️ رجوع / إغلاق</button>
    </div>
    <div id="smart-print-frame-wrap">
      <iframe id="smart-print-iframe"></iframe>
    </div>
  `;
  document.body.appendChild(ov);
  const ifr = document.getElementById("smart-print-iframe");
  try {
    const doc = ifr.contentDocument || ifr.contentWindow.document;
    doc.open();
    doc.write(htmlContent);
    doc.close();
  } catch (e) {
    ifr.srcdoc = htmlContent;
  }
}

// ============================================================================
// 10. BILINGUAL I18N DICTIONARY (Arabic Default & English)
// ============================================================================
const I18N = {
  ar: {
    storeTitle: "المتجر الذكي",
    login: "تسجيل دخول",
    register: "تسجيل جديد",
    logout: "تسجيل خروج",
    dashboard: "لوحة التحكم",
    profile: "الملف التعريفي",
    myOrdersBtn: "طلباتي",
    myProfile: "ملفي",
    membersBtn: "الأعضاء",
    cart: "السلة",
    searchPlaceholder: "ابحث عن منتج...",
    allCategories: "كل التصنيفات",
    addToCart: "أضف للسلة",
    checkout: "إتمام عملية الشراء",
    continueShopping: "متابعة التسوق",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    userOrEmailPlaceholder: "اسم المستخدم أو البريد",
    trackOrder: "تتبع الطلب",
    activateBtn: "تفعيل",
    downloadApp: "تحميل التطبيق",
    downloadAppTitle: "📲 تحميل تطبيق المتجر",
    downloadAppSub: "اختر منصتك لتحميل التطبيق الرسمي للمتجر مباشرة:",
    downloadAndroid: "تحميل للأندرويد (APK)",
    downloadIos: "تحميل للآيفون (iOS)",
    downloadWindows: "تحميل للكمبيوتر (Windows)",
    directDownload: "رابط تحميل مباشر",
    linkNotSetMsg: "لم يتم إضافة رابط التحميل المباشر لهذه المنصة بعد من بوابة التراخيص.",
    downloadApp: "تحميل التطبيق",
    downloadAppTitle: "📲 تحميل تطبيق المتجر",
    downloadAppSub: "اختر منصتك لتحميل التطبيق الرسمي للمتجر مباشرة:",
    downloadAndroid: "تحميل للأندرويد (APK)",
    downloadIos: "تحميل للآيفون (iOS)",
    downloadWindows: "تحميل للكمبيوتر (Windows)",
    directDownload: "رابط تحميل مباشر",
    linkNotSetMsg: "لم يتم إضافة رابط التحميل المباشر لهذه المنصة بعد من بوابة التراخيص.",
    rememberMe: "تذكرني",
    googleLogin: "دخول بجوجل / الإيميل",
    forgotPass: "نسيت كلمة المرور؟",
    storefrontBtn: "واجهة المتجر",
    viewBtn: "عرض",
    quickWa: "طلب سريع WhatsApp",
    aiTitle: "المساعد الذكي للمتجر",
    endAndRate: "إنهاء وتقييم",
    aiPlaceholder: "اكتب أو تحدث بالصوت...",
    waHandoff: "تحويل لموظف مختص عبر واتساب",
    robotTitle: "روبوت مساعد الإدارة 3D",
    robotPlaceholder: "اسألني عن أي زر أو خطوة باللوحة...",
    adTopText: "مساحة إعلانية متاحة (أعلى المتجر) — تواصل معنا لحجز إعلانك",
    adBotText: "مساحة إعلانية متاحة (أسفل المتجر) — تواصل معنا لحجز إعلانك",
    copyright: "© جميع الحقوق محفوظة للمهندس مصطفى الفحماوي | هاتف وواتساب: 962787774183"
  },
  en: {
    storeTitle: "Smart Store",
    login: "Login",
    register: "Register",
    logout: "Logout",
    dashboard: "Dashboard",
    profile: "My Profile",
    myOrdersBtn: "My Orders",
    myProfile: "My Profile",
    membersBtn: "Members",
    cart: "Cart",
    searchPlaceholder: "Search products...",
    allCategories: "All Categories",
    addToCart: "Add to Cart",
    checkout: "Checkout",
    continueShopping: "Continue Shopping",
    username: "Username",
    password: "Password",
    userOrEmailPlaceholder: "Username or Email",
    trackOrder: "Track Order",
    activateBtn: "Activate",
    downloadApp: "Download App",
    downloadAppTitle: "📲 Download Store App",
    downloadAppSub: "Choose your platform to download the official store app directly:",
    downloadAndroid: "Download for Android (APK)",
    downloadIos: "Download for iPhone (iOS)",
    downloadWindows: "Download for Windows (EXE)",
    directDownload: "Direct Download",
    linkNotSetMsg: "Direct download link for this platform has not been set yet in the Licensing Portal.",
    rememberMe: "Remember me",
    googleLogin: "Google / Email Login",
    forgotPass: "Forgot Password?",
    storefrontBtn: "Storefront",
    viewBtn: "View",
    quickWa: "Quick WhatsApp Order",
    aiTitle: "Store AI Assistant",
    endAndRate: "End & Rate",
    aiPlaceholder: "Type or speak by voice...",
    waHandoff: "Transfer to Staff via WhatsApp",
    robotTitle: "GM & Staff 3D Robot",
    robotPlaceholder: "Ask about any dashboard button or step...",
    adTopText: "Ad Space Available (Top) — Contact us to book your ad",
    adBotText: "Ad Space Available (Bottom) — Contact us to book your ad",
    copyright: "© All Rights Reserved to Eng. Mustafa Al-Fahmawi | Phone & WhatsApp: 962787774183"
  }
};

const THEME_OPT_EN = {
  cyber3d: "🌙 Dark: Cyber 3D",
  gold3d: "🌙 Dark: Royal Gold 3D",
  emerald3d: "🌙 Dark: Emerald 3D",
  obsidian3d: "🌙 Dark: Obsidian Neon 3D",
  minimal3d: "🌙 Dark: Minimal 3D",
  daylight3d: "☀️ Light: Daylight Sky 3D",
  pearl3d: "☀️ Light: Pearl Gold 3D",
  rose3d: "☀️ Light: Rose Crystal 3D"
};
const THEME_OPT_AR = {
  cyber3d: "🌙 ليلي: Cyber 3D",
  gold3d: "🌙 ليلي: Royal Gold 3D",
  emerald3d: "🌙 ليلي: Emerald 3D",
  obsidian3d: "🌙 ليلي: Obsidian Neon 3D",
  minimal3d: "🌙 ليلي: Minimal 3D",
  daylight3d: "☀️ نهاري: Daylight Sky 3D",
  pearl3d: "☀️ نهاري: Pearl Gold 3D",
  rose3d: "☀️ نهاري: Rose Crystal 3D"
};
const CURR_OPT_EN = {
  JOD: "🇯🇴 Jordanian Dinar (JOD)",
  SAR: "🇸🇦 Saudi Riyal (SAR)",
  AED: "🇦🇪 UAE Dirham (AED)",
  EGP: "🇪🇬 Egyptian Pound (EGP)",
  SYP: "🇸🇾 Syrian Pound (SYP)",
  USD: "🇺🇸 US Dollar (USD)"
};
const CURR_OPT_AR = {
  JOD: "🇯🇴 دينار أردني (JOD)",
  SAR: "🇸🇦 ريال سعودي (SAR)",
  AED: "🇦🇪 درهم إماراتي (AED)",
  EGP: "🇪🇬 جنيه مصري (EGP)",
  SYP: "🇸🇾 ليرة سورية (SYP)",
  USD: "🇺🇸 دولار أمريكي (USD)"
};
function translateSelectOptionsForLang(lang) {
  const thSel = document.getElementById("sel-theme");
  if (thSel) {
    const map = lang === "en" ? THEME_OPT_EN : THEME_OPT_AR;
    Array.from(thSel.options).forEach(o => { if (map[o.value]) o.textContent = map[o.value]; });
  }
  const curSel = document.getElementById("sel-currency");
  if (curSel) {
    const map = lang === "en" ? CURR_OPT_EN : CURR_OPT_AR;
    Array.from(curSel.options).forEach(o => { if (map[o.value]) o.textContent = map[o.value]; });
  }
}


// ============================================================================
// 11. VIP STATUS, DEFAULT ROLE/GENDER AVATARS & STYLED USER NAMES
// ============================================================================
function escUserHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCompletedPaidOrdersCount(userId, store) {
  if (!userId) return 0;
  const st = store || (typeof ACTIVE_STORE !== "undefined" ? ACTIVE_STORE : null);
  const orders = (st && st.orders) ? st.orders : [];
  return orders.filter(o => o.customerId === userId && o.paymentConfirmed === true && o.status === "delivered").length;
}

function isUserVip(user, store) {
  if (!user) return false;
  if (user.role === "gm" || user.role === "employee") return false;
  if (user.isVip === true) return true;
  const threshold = Number((store && store.vipOrderThreshold) || 4);
  return getCompletedPaidOrdersCount(user.id, store) >= threshold;
}

function isFemaleGender(gender) {
  const g = String(gender || "").trim().toLowerCase();
  return g.includes("أنثى") || g.includes("انثى") || g.includes("female") || g === "f";
}

function getUserAvatarUrl(user, store) {
  if (user && user.avatar) return user.avatar;
  const fem = isFemaleGender(user ? user.gender : "");
  const suffix = fem ? "female" : "male";
  let prefix = "user";
  if (user) {
    if (user.role === "gm") prefix = "admin";
    else if (user.role === "employee") prefix = "moderator";
    else if (isUserVip(user, store)) prefix = "vip";
  }
  return `assets/avatars/${prefix}_${suffix}.png?v=20261211`;
}

function renderStyledUserName(user, store) {
  if (!user) return "";
  const safeName = escUserHtml(user.name || user.username || "");
  if (user.role === "gm") {
    return `<span class="gm-grad-name">${safeName}</span>`;
  }
  if (user.role === "employee") {
    return `<span class="staff-grad-name">${safeName}</span>`;
  }
  if (isUserVip(user, store)) {
    return `<span class="vip-name-wrap"><span class="vip-fire-name">${safeName}</span><span class="vip-sub-tag">Vip</span></span>`;
  }
  return `<span>${safeName}</span>`;
}

// ============================================================================
// 12. USER LEVELS, CATEGORIES & DEFAULT / GRANTABLE PERMISSIONS
// ============================================================================
const DEFAULT_USER_CATEGORIES = [
  { id: "order_taker", nameEn: "Order Taker", nameAr: "موظف عادي", baseRole: "employee", defaultPermissions: ["products", "pending_orders", "confirm_delivery", "all_orders", "my_profile"] },
  { id: "supervisor", nameEn: "Supervisor", nameAr: "مشرف", baseRole: "employee", defaultPermissions: ["products", "emp_requests", "pending_orders", "rejected_orders", "confirm_delivery", "all_orders", "refunds", "customers", "reports", "review_approvals", "whatsapp_order_mgmt", "my_profile"] },
  { id: "gm", nameEn: "General Manager (GM)", nameAr: "المدير العام", baseRole: "gm", defaultPermissions: ["all"] },
  { id: "vib_coder", nameEn: "Vib Coder", nameAr: "مبرمج", baseRole: "employee", defaultPermissions: ["products", "themes_mgr", "sys_update", "database", "ai_assistant", "barcode_gen", "my_profile"] },
  { id: "designer", nameEn: "Disgner", nameAr: "مصمم", baseRole: "employee", defaultPermissions: ["products", "themes_mgr", "my_ads", "ticker", "invoices", "barcode_gen", "my_profile"] },
  { id: "data_entry", nameEn: "Data entery", nameAr: "مدخل بيانات", baseRole: "employee", defaultPermissions: ["products", "cat_countries", "purchases_inv", "product_costs", "delivery", "my_profile"] }
];

function getStoreUserCategories(store) {
  const st = store || (typeof ACTIVE_STORE !== "undefined" ? ACTIVE_STORE : null);
  if (st && Array.isArray(st.userCategories) && st.userCategories.length) {
    return st.userCategories;
  }
  const cloned = JSON.parse(JSON.stringify(DEFAULT_USER_CATEGORIES));
  if (st) st.userCategories = cloned;
  return cloned;
}

function getUserLevelLabel(user, store) {
  if (!user) return "";
  if (user.role === "customer") {
    return isUserVip(user, store) ? "Vip Member" : "Member";
  }
  const cats = getStoreUserCategories(store);
  const cat = cats.find(c => c.id === user.categoryId) || cats.find(c => c.id === (user.role === "gm" ? "gm" : "order_taker"));
  return cat ? `${cat.nameEn} (${cat.nameAr})` : (user.role === "gm" ? "General Manager (GM)" : "Order Taker");
}

function getEffectiveUserPermissions(user, store) {
  if (!user) return [];
  if (user.role === "gm") return ["all"];
  if (user.customPermissions === true) return user.permissions || [];
  const cats = getStoreUserCategories(store);
  if (user.categoryId) {
    const cat = cats.find(c => c.id === user.categoryId);
    if (cat && Array.isArray(cat.defaultPermissions)) return cat.defaultPermissions;
  }
  return user.permissions || [];
}

function getUserRegistrationDate(user, store) {
  if (!user) return null;
  if (user.createdAt) {
    const d = new Date(user.createdAt);
    if (!isNaN(d.getTime())) return d;
  }
  const m = String(user.id || "").match(/^U-(\d{12,14})$/);
  if (m) {
    const ts = Number(m[1]);
    if (ts > 1500000000000 && ts < 2500000000000) return new Date(ts);
  }
  const st = store || (typeof ACTIVE_STORE !== "undefined" ? ACTIVE_STORE : null);
  if (st && st.createdAt) {
    const sd = new Date(st.createdAt);
    if (!isNaN(sd.getTime())) return sd;
  }
  return null;
}

// ============================================================================
// 13. UNIVERSAL ARABIC/ENGLISH LIVE SEARCH AUTOCOMPLETE ENGINE
// ============================================================================
function normalizeSearchText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "")
    .trim();
}

function setupSmartSearchDropdown(inputEl, getItemsFn, onSelectFn) {
  if (!inputEl || inputEl.dataset.smartSearchBound === "1") return;
  inputEl.dataset.smartSearchBound = "1";
  if (!document.getElementById("smart-ac-style")) {
    const st = document.createElement("style");
    st.id = "smart-ac-style";
    st.textContent = `
      .smart-ac-menu { position:fixed; z-index:99990; background:#0f172a; border:1px solid #38bdf8; border-radius:12px; box-shadow:0 14px 35px rgba(0,0,0,0.65); max-height:240px; overflow-y:auto; display:none; }
      .smart-ac-item { padding:8px 12px; cursor:pointer; border-bottom:1px solid rgba(51,65,85,0.6); display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:13px; color:#f8fafc; }
      .smart-ac-item:last-child { border-bottom:none; }
      .smart-ac-item:hover { background:rgba(56,189,248,0.18); }
    `;
    document.head.appendChild(st);
  }
  const menu = document.createElement("div");
  menu.className = "smart-ac-menu";
  document.body.appendChild(menu);

  const positionMenu = () => {
    const r = inputEl.getBoundingClientRect();
    menu.style.left = r.left + "px";
    menu.style.top = (r.bottom + 4) + "px";
    menu.style.width = Math.max(r.width, 240) + "px";
  };

  const renderMenu = () => {
    if (!document.body.contains(inputEl)) { menu.remove(); return; }
    const raw = inputEl.value || "";
    const q = normalizeSearchText(raw);
    if (!q) { menu.style.display = "none"; return; }
    const items = (getItemsFn() || []).filter(it => {
      const hay = normalizeSearchText((it.label || "") + " " + (it.sub || "") + " " + (it.value || ""));
      return hay.includes(q);
    }).slice(0, 12);
    if (!items.length) { menu.style.display = "none"; return; }
    positionMenu();
    menu.innerHTML = items.map((it, idx) => `
      <div class="smart-ac-item" data-idx="${idx}">
        <span>${String(it.label || "").replace(/</g, "&lt;")}</span>
        ${it.sub ? `<small style="color:#94a3b8;font-size:11px;">${String(it.sub).replace(/</g, "&lt;")}</small>` : ""}
      </div>`).join("");
    menu.style.display = "block";
    menu.querySelectorAll(".smart-ac-item").forEach(el => {
      el.onmousedown = (ev) => {
        ev.preventDefault();
        const item = items[Number(el.dataset.idx)];
        if (!item) return;
        inputEl.value = item.value;
        menu.style.display = "none";
        if (onSelectFn) onSelectFn(item);
        else inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      };
    });
  };

  inputEl.addEventListener("input", renderMenu);
  inputEl.addEventListener("focus", renderMenu);
  inputEl.addEventListener("blur", () => setTimeout(() => { menu.style.display = "none"; }, 160));
  window.addEventListener("scroll", () => { if (menu.style.display === "block") positionMenu(); }, true);
}

function smartAutoScrollTo(target) {
  const el = typeof target === "string" ? document.getElementById(target) : target;
  if (!el) return;
  const doScroll = () => {
    try {
      const scroller = document.scrollingElement || document.documentElement || document.body;
      const rectTop = el.getBoundingClientRect().top;
      const curTop = window.pageYOffset || scroller.scrollTop || 0;
      const targetTop = Math.max(0, rectTop + curTop - 12);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.scrollTo({ top: targetTop, behavior: "smooth" });
      if (scroller && typeof scroller.scrollTo === "function") {
        scroller.scrollTo({ top: targetTop, behavior: "smooth" });
      }
    } catch (e) {}
  };
  requestAnimationFrame(() => {
    doScroll();
    setTimeout(doScroll, 100);
    setTimeout(doScroll, 260);
  });
}

function computeOrdersNetProfit(ordersList, store) {
  const prods = (store && store.products) || [];
  let totalSales = 0;
  let totalCost = 0;
  let totalUnits = 0;
  (ordersList || []).forEach(o => {
    totalSales += Number(o.subtotal || 0);
    (o.items || []).forEach(it => {
      const qty = Number(it.qty || 1);
      totalUnits += qty;
      const matched = prods.find(p => p.id === it.productId || p.nameAr === it.nameAr);
      const unitCost = matched && matched.costPrice !== undefined && matched.costPrice !== null && matched.costPrice !== "" ? Number(matched.costPrice) : 0;
      totalCost += (isNaN(unitCost) ? 0 : unitCost) * qty;
    });
  });
  const netProfit = totalSales - totalCost;
  const margin = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) : "0.0";
  return { totalSales, totalCost, netProfit, margin, totalUnits };
}
