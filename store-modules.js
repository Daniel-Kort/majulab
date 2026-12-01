/**
 * MAJÚ LAB 3D - MÓDULOS DINÂMICOS DA LOJA E ADMIN
 * Gerenciamento persistente (localStorage) de:
 *  - Categorias personalizadas
 *  - Temas ilustrados personalizados (SVG vetorial limpo, sem emojis)
 *  - Campanhas promocionais
 *  - Descontos (Pix, Cupons, Porcentagem Geral ou por Categoria)
 */
(function (global) {
  'use strict';

  const KEYS = {
    CATEGORIES: 'maju_custom_categories',
    THEMES: 'maju_custom_themes',
    CAMPAIGNS: 'maju_campaigns',
    DISCOUNTS: 'maju_discounts',
    INIT_FLAG: 'maju_modules_v3_ready'
  };

  const DEFAULT_CATEGORIES = [
    {
      id: 'cat_sensorial',
      slug: 'sensorial',
      name: 'Sensoriais & Fidgets',
      description: 'Peças com movimento tátil, espirais e texturas para relaxamento, foco e regulação.',
      color: '#0B5364',
      createdAt: 1
    },
    {
      id: 'cat_educativo',
      slug: 'educativo',
      name: 'Jogos Pedagógicos',
      description: 'Desafios lógicos, blocos, quebra-cabeças e atividades didáticas em 3D.',
      color: '#1D8EA6',
      createdAt: 2
    },
    {
      id: 'cat_terapeutico',
      slug: 'terapeutico',
      name: 'Recursos Terapêuticos',
      description: 'Recursos para treino motor fino, coordenação motora, alfabetização e autonomia.',
      color: '#F25F33',
      createdAt: 3
    },
    {
      id: 'cat_natal',
      slug: 'natal',
      name: 'Campanha de Natal',
      description: 'Presépios afetivos, cenários decorativos, árvores e enfeites especiais de Natal.',
      color: '#D94A20',
      createdAt: 4
    }
  ];

  const DEFAULT_CAMPAIGNS = [
    {
      id: 'cmp_natal',
      slug: 'natal',
      title: 'Campanha de Natal Majú Lab 3D',
      subtitle: 'Presépios artesanais, árvores da família e cenários festivos iluminados em impressão 3D',
      categorySlug: 'natal',
      badgeText: 'Edição Especial de Natal',
      bannerColor: '#0B5364',
      status: 'ativa',
      startDate: '',
      endDate: '',
      createdAt: 1
    }
  ];

  const DEFAULT_THEMES = [
    {
      id: 'thm_cubo',
      slug: 'cubo',
      name: 'Cubo / Peça Tátil',
      primaryColor: '#0B5364',
      accentColor: '#F25F33',
      shape: 'cube',
      description: 'Ilustração geométrica modular 3D'
    },
    {
      id: 'thm_estrela',
      slug: 'estrela',
      name: 'Estrela Geométrica',
      primaryColor: '#1D8EA6',
      accentColor: '#F25F33',
      shape: 'star',
      description: 'Forma estrelada em relevo 3D'
    },
    {
      id: 'thm_circulo',
      slug: 'circulo',
      name: 'Discos & Engrenagens',
      primaryColor: '#0B5364',
      accentColor: '#F5B027',
      shape: 'rings',
      description: 'Anéis concêntricos em camadas'
    },
    {
      id: 'thm_prisma',
      slug: 'prisma',
      name: 'Prisma Criativo',
      primaryColor: '#5B4B8A',
      accentColor: '#F25F33',
      shape: 'prism',
      description: 'Sólido facetado em impressão 3D'
    }
  ];

  function slugify(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || ('item_' + Date.now().toString(36));
  }

  function readList(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      // ignora falha de leitura
    }
    return fallback.map(item => Object.assign({}, item));
  }

  function writeList(key, list) {
    global.localStorage.setItem(key, JSON.stringify(list));
  }

  function ensureInitialized() {
    const isV3 = global.localStorage.getItem(KEYS.INIT_FLAG) === 'maju_modules_v3_ready';
    if (!isV3) {
      let currentCategories = readList(KEYS.CATEGORIES, []);
      // Filtrar a categoria temporária 'geral' se ela era a única
      currentCategories = currentCategories.filter(c => c.slug !== 'geral');

      // Garantir que as 4 categorias oficiais estejam presentes
      const catMap = new Map();
      DEFAULT_CATEGORIES.forEach(c => catMap.set(c.slug, c));
      currentCategories.forEach(c => {
        if (!catMap.has(c.slug)) {
          catMap.set(c.slug, c);
        }
      });
      writeList(KEYS.CATEGORIES, Array.from(catMap.values()));

      // Garantir que a Campanha de Natal esteja presente e ativa
      let currentCampaigns = readList(KEYS.CAMPAIGNS, []);
      const natalIdx = currentCampaigns.findIndex(c => c.slug === 'natal' || c.categorySlug === 'natal');
      if (natalIdx >= 0) {
        currentCampaigns[natalIdx].status = 'ativa';
        currentCampaigns[natalIdx].categorySlug = 'natal';
      } else {
        currentCampaigns.unshift(DEFAULT_CAMPAIGNS[0]);
      }
      writeList(KEYS.CAMPAIGNS, currentCampaigns);

      if (!global.localStorage.getItem(KEYS.THEMES)) {
        writeList(KEYS.THEMES, DEFAULT_THEMES);
      }
      if (!global.localStorage.getItem(KEYS.DISCOUNTS)) {
        writeList(KEYS.DISCOUNTS, []);
      }
      global.localStorage.setItem(KEYS.INIT_FLAG, 'maju_modules_v3_ready');
    }
  }

  // ==================== CATEGORIAS ====================
  function getCategories() {
    ensureInitialized();
    return readList(KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  }

  function saveCategory({ id, name, description, color }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return { ok: false, message: 'Informe o nome da categoria.' };

    const list = getCategories();
    const slug = slugify(cleanName);

    if (id) {
      const idx = list.findIndex(c => c.id === id);
      if (idx === -1) return { ok: false, message: 'Categoria não encontrada.' };
      list[idx] = {
        ...list[idx],
        name: cleanName,
        description: String(description || '').trim(),
        color: color || list[idx].color || '#0B5364'
      };
      writeList(KEYS.CATEGORIES, list);
      return { ok: true, category: list[idx] };
    }

    if (list.some(c => c.slug === slug || c.name.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, message: 'Já existe uma categoria com este nome.' };
    }

    const newCat = {
      id: 'cat_' + Date.now().toString(36),
      slug,
      name: cleanName,
      description: String(description || '').trim(),
      color: color || '#0B5364',
      createdAt: Date.now()
    };
    list.push(newCat);
    writeList(KEYS.CATEGORIES, list);
    return { ok: true, category: newCat };
  }

  function deleteCategory(id) {
    const list = getCategories();
    if (list.length <= 1) {
      return { ok: false, message: 'Mantenha ao menos uma categoria cadastrada.' };
    }
    const filtered = list.filter(c => c.id !== id);
    writeList(KEYS.CATEGORIES, filtered);
    return { ok: true };
  }

  function getCategoryName(slug) {
    const found = getCategories().find(c => c.slug === slug);
    return found ? found.name : (slug || 'Geral');
  }

  // ==================== TEMAS ====================
  function getThemes() {
    ensureInitialized();
    return readList(KEYS.THEMES, DEFAULT_THEMES);
  }

  function saveTheme({ id, name, primaryColor, accentColor, shape, description }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return { ok: false, message: 'Informe o nome do tema.' };

    const list = getThemes();
    const slug = slugify(cleanName);

    if (id) {
      const idx = list.findIndex(t => t.id === id);
      if (idx === -1) return { ok: false, message: 'Tema não encontrado.' };
      list[idx] = {
        ...list[idx],
        name: cleanName,
        primaryColor: primaryColor || '#0B5364',
        accentColor: accentColor || '#F25F33',
        shape: shape || 'cube',
        description: String(description || '').trim()
      };
      writeList(KEYS.THEMES, list);
      return { ok: true, theme: list[idx] };
    }

    if (list.some(t => t.slug === slug || t.name.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, message: 'Já existe um tema com este nome.' };
    }

    const newTheme = {
      id: 'thm_' + Date.now().toString(36),
      slug,
      name: cleanName,
      primaryColor: primaryColor || '#0B5364',
      accentColor: accentColor || '#F25F33',
      shape: shape || 'cube',
      description: String(description || '').trim(),
      createdAt: Date.now()
    };
    list.push(newTheme);
    writeList(KEYS.THEMES, list);
    return { ok: true, theme: newTheme };
  }

  function deleteTheme(id) {
    const list = getThemes();
    if (list.length <= 1) {
      return { ok: false, message: 'Mantenha ao menos um tema cadastrado.' };
    }
    writeList(KEYS.THEMES, list.filter(t => t.id !== id));
    return { ok: true };
  }

  function renderThemeSvg(themeSlug, size = '100%') {
    const theme = getThemes().find(t => t.slug === themeSlug) || DEFAULT_THEMES[0];
    const sec = global.MAJU_SECURITY;
    const p = sec ? sec.sanitizeHexColor(theme.primaryColor, '#0B5364') : '#0B5364';
    const a = sec ? sec.sanitizeHexColor(theme.accentColor, '#F25F33') : '#F25F33';
    const safeSize = size === '100%' ? '100%' : Math.max(16, Math.min(400, Number(size) || 36));
    const wAttr = safeSize === '100%' ? 'class="product-vector"' : `width="${safeSize}" height="${safeSize}"`;

    switch (theme.shape) {
      case 'star':
        return `<svg viewBox="0 0 200 200" ${wAttr} aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="#EEF5F7"/>
          <polygon points="100,38 117,75 157,79 127,106 136,146 100,125 64,146 73,106 43,79 83,75" fill="${p}"/>
          <circle cx="100" cy="100" r="14" fill="${a}"/>
        </svg>`;
      case 'rings':
        return `<svg viewBox="0 0 200 200" ${wAttr} aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="#EEF5F7"/>
          <circle cx="100" cy="100" r="58" fill="${p}"/>
          <circle cx="100" cy="100" r="34" fill="#FFFFFF"/>
          <circle cx="100" cy="100" r="16" fill="${a}"/>
        </svg>`;
      case 'prism':
        return `<svg viewBox="0 0 200 200" ${wAttr} aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="#F2EFF9"/>
          <polygon points="100,42 152,140 48,140" fill="${p}"/>
          <polygon points="100,42 152,140 100,122" fill="${a}" opacity="0.88"/>
        </svg>`;
      case 'cube':
      default:
        return `<svg viewBox="0 0 200 200" ${wAttr} aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="#EEF5F7"/>
          <rect x="58" y="58" width="38" height="38" rx="8" fill="${p}"/>
          <rect x="104" y="58" width="38" height="38" rx="8" fill="${p}" opacity="0.72"/>
          <rect x="58" y="104" width="38" height="38" rx="8" fill="${a}"/>
          <rect x="104" y="104" width="38" height="38" rx="8" fill="#F5B027"/>
          <circle cx="100" cy="100" r="9" fill="#FFFFFF"/>
        </svg>`;
    }
  }

  // ==================== CAMPANHAS ====================
  function getCampaigns() {
    ensureInitialized();
    return readList(KEYS.CAMPAIGNS, []);
  }

  function getLocalIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getActiveCampaigns() {
    const today = getLocalIsoDate();
    return getCampaigns().filter(c => {
      if (c.status !== 'ativa') return false;
      if (c.startDate && c.startDate > today) return false;
      if (c.endDate && c.endDate < today) return false;
      return true;
    });
  }

  function saveCampaign({ id, title, subtitle, badgeText, bannerColor, categorySlug, startDate, endDate, status }) {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return { ok: false, message: 'Informe o título da campanha.' };

    const list = getCampaigns();
    const record = {
      id: id || ('cmp_' + Date.now().toString(36)),
      title: cleanTitle,
      subtitle: String(subtitle || '').trim(),
      badgeText: String(badgeText || 'CAMPANHA').trim().toUpperCase(),
      bannerColor: bannerColor || '#0B5364',
      categorySlug: categorySlug || 'all',
      startDate: startDate || '',
      endDate: endDate || '',
      status: status || 'ativa',
      updatedAt: Date.now()
    };

    if (id) {
      const idx = list.findIndex(c => c.id === id);
      if (idx === -1) return { ok: false, message: 'Campanha não encontrada.' };
      list[idx] = { ...list[idx], ...record };
    } else {
      record.createdAt = Date.now();
      list.unshift(record);
    }

    writeList(KEYS.CAMPAIGNS, list);
    return { ok: true, campaign: record };
  }

  function deleteCampaign(id) {
    writeList(KEYS.CAMPAIGNS, getCampaigns().filter(c => c.id !== id));
    return { ok: true };
  }

  // ==================== DESCONTOS ====================
  function getDiscounts() {
    ensureInitialized();
    return readList(KEYS.DISCOUNTS, []);
  }

  function getActiveDiscounts() {
    return getDiscounts().filter(d => d.status === 'ativo');
  }

  function parseDecimal(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    const normalized = String(val ?? '').trim().replace(',', '.');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function saveDiscount({ id, name, type, code, mode, value, minOrder, categorySlug, status }) {
    const cleanName = String(name || '').trim();
    const numValue = Math.round(parseDecimal(value) * 100) / 100;
    const numMinOrder = Math.max(0, Math.round(parseDecimal(minOrder) * 100) / 100);
    const cleanCode = String(code || '').trim().toUpperCase();

    if (!cleanName) return { ok: false, message: 'Informe o nome do desconto.' };
    if (numValue <= 0) return { ok: false, message: 'Informe um valor de desconto maior que zero.' };
    if (mode === 'percentual' && numValue > 90) {
      return { ok: false, message: 'O desconto percentual não pode ultrapassar 90%.' };
    }
    if (type === 'cupom' && !cleanCode) {
      return { ok: false, message: 'Informe o código do cupom (ex: MAJU10).' };
    }

    const list = getDiscounts();
    if (type === 'cupom' && list.some(d => d.id !== id && d.type === 'cupom' && d.code === cleanCode)) {
      return { ok: false, message: 'Já existe um cupom com este código.' };
    }

    const record = {
      id: id || ('dsc_' + Date.now().toString(36)),
      name: cleanName,
      type: type || 'cupom', // 'pix' | 'cupom' | 'geral' | 'categoria'
      code: type === 'cupom' ? cleanCode : '',
      mode: mode || 'percentual', // 'percentual' | 'valor_fixo'
      value: numValue,
      minOrder: numMinOrder,
      categorySlug: type === 'categoria' ? (categorySlug || 'all') : 'all',
      status: status || 'ativo',
      updatedAt: Date.now()
    };

    if (id) {
      const idx = list.findIndex(d => d.id === id);
      if (idx === -1) return { ok: false, message: 'Desconto não encontrado.' };
      list[idx] = { ...list[idx], ...record };
    } else {
      record.createdAt = Date.now();
      list.unshift(record);
    }

    writeList(KEYS.DISCOUNTS, list);
    return { ok: true, discount: record };
  }

  function deleteDiscount(id) {
    writeList(KEYS.DISCOUNTS, getDiscounts().filter(d => d.id !== id));
    return { ok: true };
  }

  function getActivePixDiscount() {
    return getActiveDiscounts().find(d => d.type === 'pix') || null;
  }

  function validateCoupon(code, subtotal) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { ok: false, message: 'Digite um código de cupom.' };
    const coupon = getActiveDiscounts().find(d => d.type === 'cupom' && d.code === clean);
    if (!coupon) {
      return { ok: false, message: 'Cupom inválido ou inativo.' };
    }
    if (coupon.minOrder > 0 && subtotal < coupon.minOrder) {
      return {
        ok: false,
        message: `Este cupom exige pedido mínimo de ${coupon.minOrder.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`
      };
    }
    return { ok: true, discount: coupon };
  }

  function calculateDiscountAmount(discount, baseAmount) {
    if (!discount || baseAmount <= 0) return 0;
    if (discount.minOrder > 0 && baseAmount < discount.minOrder) return 0;
    if (discount.mode === 'valor_fixo') {
      return Math.min(baseAmount, Number(discount.value) || 0);
    }
    return Math.min(baseAmount, baseAmount * ((Number(discount.value) || 0) / 100));
  }

  function getProductAutomaticDiscount(product) {
    const active = getActiveDiscounts().filter(d => d.type === 'geral' || d.type === 'categoria');
    if (active.length === 0) return 0;

    let best = 0;
    const price = Number(product.price || 0);
    active.forEach(rule => {
      if (rule.type === 'geral' || (rule.type === 'categoria' && rule.categorySlug === product.category)) {
        const amt = calculateDiscountAmount(rule, price);
        if (amt > best) best = amt;
      }
    });
    return best;
  }

  function getSupabaseApi() {
    return global.MAJU_SUPABASE && global.MAJU_SUPABASE.isEnabled() ? global.MAJU_SUPABASE : null;
  }

  async function syncFromSupabase() {
    const sb = getSupabaseApi();
    if (!sb) {
      return {
        categories: getCategories(),
        themes: getThemes(),
        campaigns: getCampaigns(),
        discounts: getDiscounts()
      };
    }

    ensureInitialized();
    const [categories, themes, campaigns, discounts] = await Promise.all([
      sb.fetchCategories(),
      sb.fetchThemes(),
      sb.fetchCampaigns(),
      sb.fetchDiscounts()
    ]);

    if (Array.isArray(categories) && categories.length > 0) {
      writeList(KEYS.CATEGORIES, categories);
    }
    if (Array.isArray(themes) && themes.length > 0) {
      writeList(KEYS.THEMES, themes);
    }
    if (Array.isArray(campaigns)) {
      writeList(KEYS.CAMPAIGNS, campaigns);
    }
    if (Array.isArray(discounts)) {
      writeList(KEYS.DISCOUNTS, discounts);
    }

    return {
      categories: getCategories(),
      themes: getThemes(),
      campaigns: getCampaigns(),
      discounts: getDiscounts()
    };
  }

  async function runRemoteSave(key, localSaveFn, remoteUpsertFn, resultKey, payload) {
    const previousSnapshot = readList(key, []);
    const res = localSaveFn(payload);
    if (!res.ok) return res;
    const sb = getSupabaseApi();
    if (!sb) return res;
    const remoteRes = await remoteUpsertFn(sb, res[resultKey]);
    if (!remoteRes || !remoteRes.ok) {
      writeList(key, previousSnapshot);
      return remoteRes || { ok: false, message: 'Não foi possível salvar no Supabase.' };
    }
    await syncFromSupabase();
    return { ok: true, [resultKey]: remoteRes[resultKey] };
  }

  async function saveCategoryRemote(payload) {
    return runRemoteSave(KEYS.CATEGORIES, saveCategory, (sb, cat) => sb.upsertCategory(cat), 'category', payload);
  }

  async function deleteCategoryRemote(id) {
    const list = getCategories();
    if (list.length <= 1) {
      return { ok: false, message: 'Mantenha ao menos uma categoria cadastrada.' };
    }
    const sb = getSupabaseApi();
    if (sb) {
      const remoteRes = await sb.deleteCategory(id);
      if (!remoteRes.ok) return remoteRes;
    }
    return deleteCategory(id);
  }

  async function saveThemeRemote(payload) {
    const res = saveTheme(payload);
    if (!res.ok) return res;
    const sb = getSupabaseApi();
    if (!sb) return res;
    const remoteRes = await sb.upsertTheme(res.theme);
    if (!remoteRes.ok) return remoteRes;
    await syncFromSupabase();
    return { ok: true, theme: remoteRes.theme };
  }

  async function deleteThemeRemote(id) {
    const list = getThemes();
    if (list.length <= 1) {
      return { ok: false, message: 'Mantenha ao menos um tema cadastrado.' };
    }
    const sb = getSupabaseApi();
    if (sb) {
      const remoteRes = await sb.deleteTheme(id);
      if (!remoteRes.ok) return remoteRes;
    }
    return deleteTheme(id);
  }

  async function saveCampaignRemote(payload) {
    return runRemoteSave(KEYS.CAMPAIGNS, saveCampaign, (sb, cmp) => sb.upsertCampaign(cmp), 'campaign', payload);
  }

  async function deleteCampaignRemote(id) {
    const sb = getSupabaseApi();
    if (sb) {
      const remoteRes = await sb.deleteCampaign(id);
      if (!remoteRes.ok) return remoteRes;
    }
    return deleteCampaign(id);
  }

  async function saveDiscountRemote(payload) {
    return runRemoteSave(KEYS.DISCOUNTS, saveDiscount, (sb, dsc) => sb.upsertDiscount(dsc), 'discount', payload);
  }

  async function deleteDiscountRemote(id) {
    const sb = getSupabaseApi();
    if (sb) {
      const remoteRes = await sb.deleteDiscount(id);
      if (!remoteRes.ok) return remoteRes;
    }
    return deleteDiscount(id);
  }

  global.MAJU_MODULES = {
    KEYS,
    slugify,
    syncFromSupabase,
    getCategories,
    saveCategory,
    saveCategoryRemote,
    deleteCategory,
    deleteCategoryRemote,
    getCategoryName,
    getThemes,
    saveTheme,
    saveThemeRemote,
    deleteTheme,
    deleteThemeRemote,
    renderThemeSvg,
    getCampaigns,
    getActiveCampaigns,
    saveCampaign,
    saveCampaignRemote,
    deleteCampaign,
    deleteCampaignRemote,
    getDiscounts,
    getActiveDiscounts,
    saveDiscount,
    saveDiscountRemote,
    deleteDiscount,
    deleteDiscountRemote,
    getActivePixDiscount,
    validateCoupon,
    calculateDiscountAmount,
    getProductAutomaticDiscount
  };
})(window);
