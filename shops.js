const SHOP_CONFIG = {
  lineCardUrl: "https://lin.ee/OuiR6gV",
  defaultLogo: "pics/logo/tzm0000.webp",
  fallbackLogoPng: "pics/logo/tzm0000.png",
  canonicalOrigin: "https://tzm.buyhappygo.com"
};

const SHOPS_JS_VERSION = "20261129-mwg-optimized";
const SHOPS_API_URL = "https://script.google.com/macros/s/AKfycbzTQNG4GSWTSSLOI5hw37B-CnsYUjJObX2CxXEz_nrT541VjPgUune4_ywxnCb91jyn/exec?action=shops";
const SHOPS_FALLBACK_URL = "shops.json";

const CATEGORY_ORDER = [
  "美食飲品",
  "美容美體",
  "生活服務",
  "零售購物",
  "親子教育",
  "通訊3C",
  "休閒娛樂",
  "居家修繕",
  "醫療保健",
  "交通機車",
  "住宿旅遊",
  "企業服務",
  "其他"
];
const AREA_ORDER = ["竹南", "頭份", "苗栗市", "後龍", "公館", "南庄", "造橋", "三灣", "西湖", "頭屋", "銅鑼", "三義", "通霄", "苑裡", "卓蘭", "大湖", "獅潭", "泰安", "外縣市", "其他地區"];
const FEATURED_SHOP_MATCHERS = [
  { label: "丘森茶室", tests: ["丘森茶室"] },
  { label: "買樂購", tests: ["買樂購"] },
  { label: "親蜜家優床館", tests: ["親蜜家優床館", "親密家優床館"] },
  { label: "十畝園味", tests: ["十畝園味"] }
];

const LEGACY_CATEGORY_MAP = new Map([
  ["食", "美食飲品"],
  ["美食餐飲", "美食飲品"],
  ["衣", "零售購物"],
  ["零售業", "零售購物"],
  ["住", "生活服務"],
  ["行", "交通機車"],
  ["服務業", "生活服務"],
  ["育", "親子教育"],
  ["樂", "休閒娛樂"],
  ["通訊業", "通訊3C"]
]);

const AREA_MAP = new Map([
  ["竹南鎮", "竹南"],
  ["竹南", "竹南"],
  ["頭份市", "頭份"],
  ["頭份", "頭份"],
  ["苗栗市", "苗栗市"],
  ["南庄鄉", "南庄"],
  ["南庄", "南庄"],
  ["後龍鎮", "後龍"],
  ["後龍", "後龍"],
  ["公館鄉", "公館"],
  ["公館", "公館"],
  ["造橋鄉", "造橋"],
  ["造橋", "造橋"],
  ["三灣鄉", "三灣"],
  ["三灣", "三灣"],
  ["西湖鄉", "西湖"],
  ["西湖", "西湖"],
  ["頭屋鄉", "頭屋"],
  ["頭屋", "頭屋"],
  ["銅鑼鄉", "銅鑼"],
  ["銅鑼", "銅鑼"],
  ["三義鄉", "三義"],
  ["三義", "三義"],
  ["通霄鎮", "通霄"],
  ["通霄", "通霄"],
  ["苑裡鎮", "苑裡"],
  ["苑裡", "苑裡"],
  ["卓蘭鎮", "卓蘭"],
  ["卓蘭", "卓蘭"],
  ["大湖鄉", "大湖"],
  ["大湖", "大湖"],
  ["獅潭鄉", "獅潭"],
  ["獅潭", "獅潭"],
  ["泰安鄉", "泰安"],
  ["泰安", "泰安"]
]);

const EXTERNAL_AREA_PATTERN = /(新竹|桃園|台中|臺中|台北|臺北|新北|基隆|宜蘭|彰化|南投|雲林|嘉義|台南|臺南|高雄|屏東|花蓮|台東|臺東|澎湖|金門|連江)/;
const KNOWN_MISSING_LOGOS = new Set([
  "pics/logo/tzm0006.webp",
  "pics/logo/tzm0067.webp",
  "pics/logo/tzm0074.webp",
  "pics/logo/tzm0075.webp"
]);

let shops = [];
let categoryOptions = [];
let areaOptions = [];
let shopDirectoryInitialized = false;
let delegatedActionsBound = false;
let shopsSearchTrackTimer = null;

const $ = id => document.getElementById(id);

function normalizeCategory(category) {
  const value = String(category || "").trim();
  if (!value) return "其他";
  if (CATEGORY_ORDER.includes(value)) return value;
  return LEGACY_CATEGORY_MAP.get(value) || "其他";
}

function normalizeArea(area, address = "") {
  const text = [area, address].map(value => String(value || "").trim()).filter(Boolean).join(" ");
  if (!text || /^https?:\/\//i.test(text)) return "其他地區";
  for (const [needle, label] of AREA_MAP.entries()) {
    if (text.includes(needle)) return label;
  }
  if (EXTERNAL_AREA_PATTERN.test(text)) return "外縣市";
  return "其他地區";
}

function resolveCategoryParam(category) {
  const value = String(category || "").trim();
  if (!value) return "";
  if (CATEGORY_ORDER.includes(value) || LEGACY_CATEGORY_MAP.has(value)) return normalizeCategory(value);
  return "";
}

function resolveAreaParam(area) {
  const value = String(area || "").trim();
  if (!value) return "";
  if (AREA_ORDER.includes(value) || AREA_MAP.has(value)) return normalizeArea(value);
  return "";
}

function normalizeImages(images) {
  if (Array.isArray(images)) return images.map(value => String(value).trim()).filter(Boolean);
  if (typeof images === "string") return images.split(/[,，、\n\r]+/).map(value => value.trim()).filter(Boolean);
  return [];
}

function normalizeBoolean(value, defaultValue = true) {
  if (value === true) return true;
  if (value === false) return false;
  const text = String(value ?? "").trim().toUpperCase();
  if (["TRUE", "是", "YES", "Y", "1"].includes(text)) return true;
  if (["FALSE", "否", "NO", "N", "0"].includes(text)) return false;
  return defaultValue;
}

function parseContactFields(rawPhone, rawLineUrl, rawLineId, rawWebsiteUrl) {
  let phone = "";
  let lineUrl = String(rawLineUrl || "").trim();
  let lineId = String(rawLineId || "").trim();
  let websiteUrl = String(rawWebsiteUrl || "").trim();

  const val = String(rawPhone || "").trim();
  if (!val) return { phone, lineUrl, lineId, websiteUrl };

  if (/^https?:\/\//i.test(val)) {
    if (/lin\.ee|line\.me/i.test(val)) {
      if (!lineUrl) lineUrl = val;
    } else if (!websiteUrl) {
      websiteUrl = val;
    }
    return { phone, lineUrl, lineId, websiteUrl };
  }

  const parts = val.split(/[\/／]+/).map(item => item.trim()).filter(Boolean);
  for (const part of parts) {
    if (/^@[a-z0-9._-]+$/i.test(part)) {
      lineId = part;
      if (!lineUrl) lineUrl = `https://line.me/R/ti/p/${encodeURIComponent(part)}`;
      continue;
    }
    const linePrefixMatch = part.match(/^(?:line\s*id|id)\s*[:：]?\s*(.+)$/i);
    if (linePrefixMatch) {
      lineId = linePrefixMatch[1].trim();
      continue;
    }
    if (/[a-z]/i.test(part)) {
      lineId = part;
      continue;
    }
    const digits = part.replace(/\D/g, "");
    if (/^9\d{8}$/.test(digits)) {
      const full = "0" + digits;
      phone = `${full.slice(0, 4)}-${full.slice(4, 7)}-${full.slice(7)}`;
    } else if (/^09\d{8}$/.test(digits)) {
      phone = `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
    } else if (/^37\d{6}$/.test(digits)) {
      phone = `037-${digits.slice(2)}`;
    } else if (/^037\d{6}$/.test(digits)) {
      phone = `037-${digits.slice(3)}`;
    } else if (/^0\d{8,9}$/.test(digits)) {
      phone = part;
    } else if (!phone) {
      phone = part;
    }
  }

  return { phone, lineUrl, lineId, websiteUrl };
}

function normalizeShop(row, index = 0) {
  const sort = Number(row.sort_order);
  const contact = parseContactFields(
    row.phone,
    row.line_url || row.lineUrl,
    row.line_id || row.lineId,
    row.website_url || row.websiteUrl
  );

  return {
    id: String(row.id || row.shop_id || row.name || `shop-${index + 1}`),
    name: row.name || row.shop_name || "未命名店家",
    category: normalizeCategory(row.category),
    area: normalizeArea(row.area, row.address),
    offer: row.offer || row.discount || "詳細優惠以本平台公告為主要依據。",
    description: row.description || row.desc || "",
    address: row.address || "",
    phone: contact.phone,
    line_id: contact.lineId,
    business_hours: row.business_hours || row.hours || "",
    map_url: row.map_url || row.mapUrl || "",
    website_url: contact.websiteUrl,
    facebook_url: row.facebook_url || row.facebookUrl || "",
    instagram_url: row.instagram_url || row.instagramUrl || "",
    line_url: contact.lineUrl,
    logo: row.logo || row.logo_url || row.logoUrl || SHOP_CONFIG.defaultLogo,
    images: normalizeImages(row.images),
    is_featured: normalizeBoolean(row.is_featured ?? row.featured, false),
    is_active: normalizeBoolean(row.is_active ?? row.active, true),
    sort_order: Number.isFinite(sort) ? sort : index + 1,
    updated_at: row.updated_at || ""
  };
}

function withCacheBuster(url) {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}_t=${Date.now()}`;
}

async function fetchWithTimeout(url, timeoutMs = 8000) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-cache",
    redirect: "follow"
  });

  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }

  return await response.json();
}

async function loadStaticShopsJson() {
  const data = await fetchWithTimeout(SHOPS_FALLBACK_URL, 5000);
  if (!data || !Array.isArray(data.shops)) {
    throw new Error("shops.json 回傳格式不正確");
  }
  return {
    shops: data.shops || [],
    categories: data.categories || [],
    areas: data.areas || [],
    updated_at: data.updated_at || "",
    source: "shops_json_static"
  };
}

async function loadGasApiData() {
  const data = await fetchWithTimeout(withCacheBuster(SHOPS_API_URL), 15000);
  if (!data || !Array.isArray(data.shops)) {
    throw new Error("GAS API 回傳格式不正確");
  }
  return {
    shops: data.shops || [],
    categories: data.categories || [],
    areas: data.areas || [],
    updated_at: data.updated_at || "",
    source: "gas_api_background"
  };
}

function updateShopDataStatus(data, message) {
  const el = $("shopDataStatus");
  if (!el) return;
  if (message) {
    el.textContent = message;
    return;
  }
  const sourceLabel =
    data?.source === "gas_api_background"
      ? "即時資料"
      : data?.source === "shops_json_static"
        ? "快速快取資料"
        : "資料";
  const updatedAt = data?.updated_at ? `｜更新時間：${data.updated_at}` : "";
  el.textContent = `資料來源：${sourceLabel}${updatedAt}`;
}

function setSyncButtonLoading(isLoading) {
  const btn = $("resyncShopsBtn");
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? "同步中..." : "重新同步";
}

async function refreshGasData(staticData = null) {
  setSyncButtonLoading(true);
  try {
    const apiData = await loadGasApiData();
    applyShopsData(apiData);
    updateShopDataStatus(apiData);
  } catch (apiError) {
    console.warn("GAS API 同步失敗，維持靜態 shops.json：", apiError);
    if (staticData) {
      updateShopDataStatus(staticData, "資料來源：快速快取資料｜即時同步稍後自動更新");
    } else {
      updateShopDataStatus(null, "即時同步失敗，請稍後再試");
    }
  } finally {
    setSyncButtonLoading(false);
  }
}

function applyShopsData(data) {
  shops = (data?.shops || [])
    .map(normalizeShop)
    .filter(shop => shop.is_active)
    .toSorted((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "zh-Hant"));

  categoryOptions = sortByPreferredOrder(
    [
      ...CATEGORY_ORDER,
      ...buildOptions(data?.categories, shops.map(shop => shop.category), normalizeCategory, CATEGORY_ORDER)
    ],
    CATEGORY_ORDER
  );
  areaOptions = collectAreasFromShops(shops, data?.areas);

  if ($("shopGrid")) {
    if (shopDirectoryInitialized) {
      populateDirectoryFilters({ preserveCurrent: true });
      updateDirectoryUrl();
      renderShops();
    } else {
      initShopDirectory();
    }
  }
  if ($("featuredShopGrid")) renderFeaturedShops();
}

async function initShopsPage() {
  try {
    const staticData = await loadStaticShopsJson();
    applyShopsData(staticData);
    updateShopDataStatus(staticData, "資料來源：快速快取資料｜正在同步即時資料...");
    refreshGasData(staticData);
  } catch (staticError) {
    console.warn("shops.json 載入失敗，改嘗試 GAS API：", staticError);
    try {
      const apiData = await loadGasApiData();
      applyShopsData(apiData);
      updateShopDataStatus(apiData);
    } catch (apiError) {
      showShopLoadError(apiError);
    }
  }
}

async function loadShops() {
  await initShopsPage();
}

function showShopLoadError(error) {
  console.error("店家資料載入失敗：", error);
  updateShopDataStatus(null, "目前無法載入店家資料，請稍後再試。");
  const grid = $("shopGrid");
  const empty = $("emptyState");
  if (grid) grid.replaceChildren();
  if (empty) {
    empty.textContent = "目前無法載入店家資料，請稍後再試。";
    empty.style.display = "block";
  }
}

function optionName(option) {
  if (typeof option === "string") return option;
  if (option && typeof option === "object") return option.name || option.title || option.id || "";
  return "";
}

function sortByPreferredOrder(values, preferred) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => {
    const ai = preferred.indexOf(a);
    const bi = preferred.indexOf(b);
    if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    return a.localeCompare(b, "zh-Hant");
  });
}

function buildOptions(sourceOptions, fallbackValues, normalizer, preferred) {
  const raw = Array.isArray(sourceOptions) && sourceOptions.length ? sourceOptions.map(optionName) : fallbackValues;
  const normalized = raw.map(normalizer).filter(Boolean);
  return sortByPreferredOrder(normalized, preferred);
}

function collectAreasFromShops(shopList, sourceAreas) {
  const source = Array.isArray(sourceAreas) ? sourceAreas.map(optionName) : [];
  const detected = shopList.flatMap(shop => [
    normalizeArea(shop.area, shop.address),
    normalizeArea("", shop.address)
  ]);
  const values = [...source.map(value => normalizeArea(value)), ...detected].filter(value => value && value !== "其他地區");
  return sortByPreferredOrder(values, AREA_ORDER);
}

function trackGaEvent(eventName, params = {}) {
  if (typeof window.gtag !== "function") return;
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
  window.gtag("event", eventName, {
    page_path: window.location.pathname,
    ...cleanParams
  });
}

function shopGaParams(shop, params = {}) {
  if (!shop) return params;
  return {
    shop_id: shop.id || "",
    shop_name: shop.name || "",
    category: shop.category || "",
    area: shop.area || "",
    ...params
  };
}

function syncChipsState(activeCategory) {
  document.querySelectorAll(".chip").forEach(chip => {
    const isSelected = (chip.dataset.category || "") === activeCategory;
    chip.classList.toggle("active", isSelected);
    chip.setAttribute("aria-pressed", String(isSelected));
  });
}

function populateDirectoryFilters({ preserveCurrent = true } = {}) {
  const categorySelect = $("categorySelect");
  const areaSelect = $("areaSelect");
  const categoryChips = $("categoryChips");
  const searchInput = $("searchInput");
  if (!categorySelect || !areaSelect || !categoryChips || !searchInput) return;

  const query = new URLSearchParams(window.location.search);
  const rawQueryCategory = preserveCurrent ? categorySelect.value : query.get("category") || "";
  const rawQueryArea = preserveCurrent ? areaSelect.value : query.get("area") || "";
  const queryCategory = resolveCategoryParam(rawQueryCategory);
  const queryArea = resolveAreaParam(rawQueryArea);
  const categories = categoryOptions.length ? categoryOptions : buildOptions(null, shops.map(shop => shop.category), normalizeCategory, CATEGORY_ORDER);
  const areas = areaOptions.length ? areaOptions : buildOptions(null, shops.map(shop => shop.area), normalizeArea, AREA_ORDER);

  categorySelect.innerHTML = '<option value="">全部分類</option>' + categories.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join("");
  areaSelect.innerHTML = '<option value="">全部地區</option>' + areas.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join("");
  categoryChips.innerHTML =
    '<button class="chip" type="button" data-category="" aria-pressed="true">全部</button>' +
    categories.map(value => `<button class="chip" type="button" data-category="${esc(value)}" aria-pressed="false">${esc(value)}</button>`).join("");

  if (categories.includes(queryCategory)) categorySelect.value = queryCategory;
  if (areas.includes(queryArea)) areaSelect.value = queryArea;
  if (!preserveCurrent) searchInput.value = query.get("q") || "";

  syncChipsState(categorySelect.value);

  categoryChips.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", () => {
      categorySelect.value = chip.dataset.category || "";
      syncChipsState(categorySelect.value);
      updateDirectoryUrl();
      trackGaEvent("category_filter_change", {
        category: categorySelect.value || "全部分類",
        filter_method: "chip",
        result_count: getFilteredShops().length,
        section: "shops_filter"
      });
      renderShops();
    });
  });
}

function initShopDirectory() {
  const categorySelect = $("categorySelect");
  const areaSelect = $("areaSelect");
  const categoryChips = $("categoryChips");
  const searchInput = $("searchInput");
  const resetBtn = $("resetBtn");
  const resyncBtn = $("resyncShopsBtn");
  if (!categorySelect || !areaSelect || !categoryChips || !searchInput || !resetBtn) return;

  populateDirectoryFilters({ preserveCurrent: false });

  searchInput.addEventListener("input", () => {
    updateDirectoryUrl();
    renderShops();

    window.clearTimeout(shopsSearchTrackTimer);
    shopsSearchTrackTimer = window.setTimeout(() => {
      const keyword = searchInput.value.trim();
      if (keyword.length >= 2) {
        const resultCount = getFilteredShops().length;
        trackGaEvent("site_search", {
          search_term: keyword,
          result_count: resultCount,
          section: "shops_directory"
        });
      }
    }, 1000);
  });

  categorySelect.addEventListener("change", () => {
    syncChipsState(categorySelect.value);
    updateDirectoryUrl();
    trackGaEvent("category_filter_change", {
      category: categorySelect.value || "全部分類",
      filter_method: "select",
      result_count: getFilteredShops().length,
      section: "shops_filter"
    });
    renderShops();
  });

  areaSelect.addEventListener("change", () => {
    updateDirectoryUrl();
    trackGaEvent("area_filter_change", {
      area: areaSelect.value || "全部地區",
      filter_method: "select",
      result_count: getFilteredShops().length,
      section: "shops_filter"
    });
    renderShops();
  });

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    categorySelect.value = "";
    areaSelect.value = "";
    syncChipsState("");
    updateDirectoryUrl();
    renderShops();
  });

  if (resyncBtn) {
    resyncBtn.addEventListener("click", () => {
      updateShopDataStatus(null, "正在重新同步即時資料...");
      refreshGasData();
    });
  }

  shopDirectoryInitialized = true;
  updateDirectoryUrl();
  renderShops();

  // Deep-link auto-open if ?shop_id=xxx is provided
  const initialShopId = new URLSearchParams(window.location.search).get("shop_id");
  if (initialShopId && shops.some(s => s.id === initialShopId)) {
    openShop(initialShopId);
  }
}

function updateDirectoryUrl() {
  if (!window.history || typeof window.history.replaceState !== "function") return;
  const params = new URLSearchParams();
  const keyword = ($("searchInput")?.value || "").trim();
  const category = $("categorySelect")?.value || "";
  const area = $("areaSelect")?.value || "";

  if (keyword) params.set("q", keyword);
  if (category) params.set("category", category);
  if (area) params.set("area", area);

  const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash || ""}`;
  window.history.replaceState({}, "", nextUrl);
}

function getFilteredShops() {
  const keyword = ($("searchInput")?.value || "").trim().toLowerCase();
  const category = $("categorySelect")?.value || "";
  const area = $("areaSelect")?.value || "";

  return shops.filter(shop => {
    const text = [
      shop.name,
      shop.category,
      shop.area,
      shop.offer,
      shop.description,
      shop.address,
      shop.phone,
      shop.line_id,
      shop.business_hours
    ].join(" ").toLowerCase();
    return (!keyword || text.includes(keyword)) && (!category || shop.category === category) && (!area || shop.area === area);
  });
}

function renderFeaturedShops() {
  const grid = $("featuredShopGrid");
  if (!grid) return;

  const list = FEATURED_SHOP_MATCHERS.map(matcher =>
    shops.find(shop => matcher.tests.some(test => shop.name.includes(test)))
  ).filter(Boolean);
  grid.innerHTML = list.map(featuredCard).join("");
}

function featuredCard(shop) {
  const linkUrl = `shops.html?q=${encodeURIComponent(shop.name)}`;
  return `<a class="feature-card" href="${attr(linkUrl)}" data-ga-event="featured_shop_click" data-ga-section="featured_shops" data-ga-shop-name="${attr(shop.name)}" data-ga-shop-id="${attr(shop.id)}">
    <div class="feature-photo logo-frame">${logoImage(shop, "feature-logo", 240)}</div>
    <div class="feature-content">
      <h3 class="feature-title">${esc(shop.name)}</h3>
      <div class="feature-meta">${esc(shop.area)}</div>
      <div class="feature-tag-row">
        <span class="feature-tag">${esc(shop.category)}</span>
        <span class="feature-tag">${esc(shop.area)}</span>
      </div>
      <div class="feature-offer">${esc(shop.offer)}</div>
    </div>
  </a>`;
}

function renderShops() {
  const grid = $("shopGrid");
  const empty = $("emptyState");
  if (!grid || !empty) return;

  const list = getFilteredShops();
  if (!list.length) {
    grid.replaceChildren();
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  grid.innerHTML = list.map(shopCard).join("");
}

function shopCard(shop) {
  const navigationUrl = shop.map_url || mapUrl(shop);
  const useOfferUrl = redeemUrl(shop, "shop_card");
  return `<article class="shop-card">
    <div class="shop-logo-box">${logoImage(shop, "shop-logo", 120)}</div>
    <div class="shop-content">
      <div class="shop-head">
        <div><h3>${esc(shop.name)}</h3></div>
      </div>
      <div class="tags"><span class="tag">${esc(shop.category)}</span><span class="tag area">${esc(shop.area)}</span></div>
      <div class="offer">${esc(shop.offer)}</div>
    </div>
    <div class="shop-actions">
      <a class="mini-btn primary" href="${attr(useOfferUrl)}" aria-label="使用 ${attr(shop.name)} 優惠" data-shop-action="redeem" data-shop-id="${attr(shop.id)}" data-shop-section="shop_card">使用</a>
      <button class="mini-btn" type="button" aria-label="查看 ${attr(shop.name)} 詳情" data-shop-action="detail" data-shop-id="${attr(shop.id)}">詳情</button>
      <a class="mini-btn" href="${attr(navigationUrl)}" target="_blank" rel="noopener" aria-label="開啟 ${attr(shop.name)} Google 地圖導航" data-shop-action="map" data-shop-id="${attr(shop.id)}" data-shop-section="shop_card">導航</a>
      <button class="mini-btn" type="button" aria-label="分享 ${attr(shop.name)} 優惠資訊" data-shop-action="share" data-shop-id="${attr(shop.id)}">分享</button>
    </div>
  </article>`;
}

function trackShopNavigation(id, linkUrl, section = "shop_card") {
  const shop = shops.find(item => item.id === id);
  trackGaEvent("shop_navigation_click", shopGaParams(shop, {
    cta_text: section === "shop_modal" ? "Google 地圖" : "導航",
    link_url: linkUrl,
    section
  }));
}

function telHref(phone) {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits.length >= 8 ? `tel:${digits}` : "";
}

function openShop(id) {
  const shop = shops.find(item => item.id === id);
  const modal = $("shopModal");
  if (!shop || !modal) return;

  trackGaEvent("shop_detail_click", shopGaParams(shop, {
    cta_text: "詳情",
    section: "shop_card"
  }));

  $("modalTitle").textContent = shop.name;
  $("modalMeta").textContent = `${shop.area}｜${shop.category}`;
  const useOfferUrl = redeemUrl(shop, "shop_modal");

  const links = [
    `<a class="btn btn-redeem" href="${attr(useOfferUrl)}" aria-label="使用 ${attr(shop.name)} 優惠" data-shop-action="redeem" data-shop-id="${attr(shop.id)}" data-shop-section="shop_modal">使用優惠</a>`,
    shop.map_url || shop.name || shop.address
      ? `<a class="btn btn-primary" href="${attr(shop.map_url || mapUrl(shop))}" target="_blank" rel="noopener" aria-label="開啟 ${attr(shop.name)} Google 地圖導航" data-shop-action="map" data-shop-id="${attr(shop.id)}" data-shop-section="shop_modal">Google 地圖</a>`
      : "",
    shop.website_url
      ? `<a class="btn btn-outline" href="${attr(shop.website_url)}" target="_blank" rel="noopener" data-shop-action="external" data-shop-id="${attr(shop.id)}" data-link-label="官方網站">官方網站</a>`
      : "",
    shop.facebook_url
      ? `<a class="btn btn-outline" href="${attr(shop.facebook_url)}" target="_blank" rel="noopener" data-shop-action="external" data-shop-id="${attr(shop.id)}" data-link-label="Facebook">Facebook</a>`
      : "",
    shop.instagram_url
      ? `<a class="btn btn-outline" href="${attr(shop.instagram_url)}" target="_blank" rel="noopener" data-shop-action="external" data-shop-id="${attr(shop.id)}" data-link-label="Instagram">Instagram</a>`
      : "",
    shop.line_url
      ? `<a class="btn btn-line" href="${attr(shop.line_url)}" target="_blank" rel="noopener" data-shop-action="line" data-shop-id="${attr(shop.id)}">店家 LINE</a>`
      : ""
  ].join("");

  const phoneHtml = shop.phone
    ? telHref(shop.phone)
      ? `<p><b>電話：</b><a class="contact-tel" href="${attr(telHref(shop.phone))}" data-shop-action="phone" data-shop-id="${attr(shop.id)}">${esc(shop.phone)}</a></p>`
      : detailRow("電話", shop.phone)
    : "";

  const lineInfoHtml = shop.line_id
    ? shop.line_url
      ? `<p><b>LINE ID：</b><a class="contact-line" href="${attr(shop.line_url)}" target="_blank" rel="noopener" data-shop-action="line" data-shop-id="${attr(shop.id)}">${esc(shop.line_id)}</a></p>`
      : detailRow("LINE ID", shop.line_id)
    : "";

  $("modalBody").innerHTML = `<div class="modal-shop-summary">
      <div class="modal-logo-box">${logoImage(shop, "modal-logo", 144)}</div>
      <div>
        <div class="tags"><span class="tag">${esc(shop.category)}</span><span class="tag area">${esc(shop.area)}</span></div>
        <div class="offer">${esc(shop.offer)}</div>
      </div>
    </div>
    ${shop.description ? `<p>${esc(shop.description)}</p>` : ""}
    ${detailRow("地址", shop.address)}
    ${phoneHtml}
    ${lineInfoHtml}
    ${shop.business_hours ? detailRow("營業時間", shop.business_hours) : ""}
    <div class="shop-actions">${links}</div>
    <div class="notice">福利優惠以本平台公告為主要依據；如遇店家臨時公休、營運調整或資料尚未即時更新，建議消費前可先向店家確認。若店家需調整優惠內容，請提交修改資料，經審核後更新公告。</div>`;

  if (typeof modal.showModal === "function") {
    if (!modal.open) modal.showModal();
  } else {
    modal.setAttribute("open", "");
  }
}

async function shareShop(id) {
  const shop = shops.find(item => item.id === id);
  if (!shop) return;

  const shareUrl = `${SHOP_CONFIG.canonicalOrigin}/shops.html?q=${encodeURIComponent(shop.name)}`;
  trackGaEvent("shop_share_click", shopGaParams(shop, {
    cta_text: "分享",
    link_url: shareUrl,
    section: "shop_card"
  }));

  const text = `我在頭竹苗福利社看到「${shop.name}」的特約優惠：${shop.offer}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: `${shop.name}｜頭竹苗福利社`, text, url: shareUrl });
      return;
    } catch {
      return;
    }
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
    alert("已複製店家優惠連結，可直接貼上分享！");
  }
}

function redeemUrl(shop, section = "shop_card") {
  const params = new URLSearchParams();
  params.set("shop_id", shop.id);
  params.set("source", currentPageSource());
  params.set("from", section);
  return `redeem.html?${params.toString()}`;
}

function currentPageSource() {
  const source = new URLSearchParams(window.location.search).get("source");
  return source || "shops";
}

function trackRedeemStart(id, linkUrl, section = "shop_card") {
  const shop = shops.find(item => item.id === id);
  trackGaEvent("redeem_start_click", shopGaParams(shop, {
    cta_text: "使用優惠",
    link_url: linkUrl,
    section
  }));
}

function closeModal() {
  const modal = $("shopModal");
  if (!modal) return;
  if (typeof modal.close === "function" && modal.open) {
    modal.close();
  } else {
    modal.removeAttribute("open");
  }
}

function mapUrl(shop) {
  const keyword = typeof shop === "string" ? shop : [shop.name, shop.address].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(keyword)}`;
}

function detailRow(label, value) {
  if (!value) return "";
  return `<p><b>${esc(label)}：</b>${esc(value)}</p>`;
}

function logoPath(shop) {
  const logo = String(shop?.logo || "").trim();
  if (!logo || logo === "pics/logo/default-logo.svg" || logo.endsWith("/default-logo.svg") || KNOWN_MISSING_LOGOS.has(logo)) {
    return SHOP_CONFIG.defaultLogo;
  }
  return logo;
}

function logoImage(shop, className, size = 120) {
  const src = logoPath(shop);
  return `<img class="${className}" src="${attr(src)}" alt="${attr(logoAlt(shop))}" width="${size}" height="${size}" loading="lazy" decoding="async">`;
}

function logoAlt(shop) {
  if (!shop?.name) return "頭竹苗福利社特約商店 LOGO";
  if (!shop.logo || logoPath(shop) === SHOP_CONFIG.defaultLogo) return defaultLogoAlt(shop);
  return `${shop.name} LOGO｜頭竹苗福利社特約商店`;
}

function defaultLogoAlt(shop) {
  return shop?.name
    ? `${shop.name} 尚未提供 LOGO｜頭竹苗福利社特約商店`
    : "店家尚未提供 LOGO｜頭竹苗福利社特約商店";
}

function esc(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function attr(value) {
  return esc(value).replaceAll("`", "&#096;");
}

function bindDelegatedShopActions() {
  if (delegatedActionsBound) return;
  delegatedActionsBound = true;

  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-shop-action]");
    if (!trigger) return;

    const action = trigger.dataset.shopAction;
    const shopId = trigger.dataset.shopId || "";
    const section = trigger.dataset.shopSection || "shop_card";
    const shop = shops.find(item => item.id === shopId);

    if (action === "detail") {
      openShop(shopId);
    } else if (action === "share") {
      shareShop(shopId);
    } else if (action === "redeem") {
      trackRedeemStart(shopId, trigger.href || trigger.getAttribute("href") || "", section);
    } else if (action === "map") {
      trackShopNavigation(shopId, trigger.href || trigger.getAttribute("href") || "", section);
    } else if (action === "phone") {
      trackGaEvent("shop_phone_click", shopGaParams(shop, {
        cta_text: shop?.phone || "電話撥打",
        link_url: trigger.getAttribute("href") || "",
        section: "shop_modal"
      }));
    } else if (action === "line") {
      trackGaEvent("shop_line_click", shopGaParams(shop, {
        cta_text: "店家 LINE",
        link_url: trigger.href || trigger.getAttribute("href") || "",
        section: "shop_modal"
      }));
    } else if (action === "external") {
      trackGaEvent("shop_external_click", shopGaParams(shop, {
        cta_text: trigger.dataset.linkLabel || "外部連結",
        link_url: trigger.href || trigger.getAttribute("href") || "",
        section: "shop_modal"
      }));
    }
  });

  // Fallback image error recovery via capture listener (avoids inline onerror)
  document.addEventListener(
    "error",
    event => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement)) return;
      if (!img.matches(".shop-logo, .feature-logo, .modal-logo")) return;
      if (img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.src = SHOP_CONFIG.fallbackLogoPng;
    },
    true
  );
}

document.addEventListener("DOMContentLoaded", () => {
  bindDelegatedShopActions();
  const closeButton = $("modalClose");
  if (closeButton && !closeButton.closest("form[method='dialog']")) {
    closeButton.addEventListener("click", closeModal);
  }
  loadShops();
});
