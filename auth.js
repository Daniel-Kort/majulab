/**
 * MAJÚ LAB 3D - SISTEMA DE AUTENTICAÇÃO E CONTROLE DE ACESSO (RBAC)
 * Perfis suportados:
 *  - 'admin': Acesso ao Painel Administrativo (admin.html) e à navegação completa da loja (index.html)
 *  - 'customer': Acesso apenas à experiência da loja e área do cliente (sem acesso administrativo)
 */
(function (global) {
  'use strict';

  const SESSION_KEY = 'maju_auth_session';
  const USERS_KEY = 'maju_auth_customers';
  const LOGIN_RL_KEY = 'maju_login_rl';
  const DRAFT_ORDER_KEY = 'maju_order_draft';
  const CONFIRMED_ORDERS_KEY = 'maju_confirmed_orders';
  const VALID_ORDER_STATUSES = ['confirmado', 'em_producao', 'enviado', 'concluido', 'cancelado'];
  const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 horas
  const MAX_LOGIN_ATTEMPTS = 5;
  const RL_WINDOW_MS = 15 * 60 * 1000;
  const RL_LOCK_MS = 2 * 60 * 1000;
  const INTEGRITY_SALT = 'ML3D::70136621000182::RBAC';

  let supabaseSessionCache = null;
  let authListenerBound = false;

  function getSupabaseApi() {
    return global.MAJU_SUPABASE && global.MAJU_SUPABASE.isEnabled() ? global.MAJU_SUPABASE : null;
  }

  function isSupabaseMode() {
    return Boolean(getSupabaseApi());
  }

  function readRateLimitState() {
    try {
      const raw = global.localStorage.getItem(LOGIN_RL_KEY);
      if (!raw) return { attempts: 0, firstAt: 0, lockedUntil: 0 };
      const parsed = JSON.parse(raw);
      return {
        attempts: Number(parsed?.attempts || 0),
        firstAt: Number(parsed?.firstAt || 0),
        lockedUntil: Number(parsed?.lockedUntil || 0)
      };
    } catch (e) {
      return { attempts: 0, firstAt: 0, lockedUntil: 0 };
    }
  }

  function writeRateLimitState(state) {
    try {
      global.localStorage.setItem(LOGIN_RL_KEY, JSON.stringify(state));
    } catch (e) {
      // ignora erro de armazenamento
    }
  }

  function checkLoginRateLimit() {
    const now = Date.now();
    const st = readRateLimitState();
    if (st.lockedUntil > now) {
      const waitSec = Math.max(1, Math.ceil((st.lockedUntil - now) / 1000));
      return {
        allowed: false,
        waitSec,
        message: `Muitas tentativas inválidas. Aguarde ${waitSec}s antes de tentar novamente.`
      };
    }
    if (st.firstAt && (now - st.firstAt) > RL_WINDOW_MS) {
      resetLoginRateLimit();
    }
    return { allowed: true, waitSec: 0 };
  }

  function recordFailedLogin() {
    const now = Date.now();
    const st = readRateLimitState();
    const withinWindow = st.firstAt && (now - st.firstAt) <= RL_WINDOW_MS;
    const attempts = withinWindow ? st.attempts + 1 : 1;
    const firstAt = withinWindow ? st.firstAt : now;
    const lockedUntil = attempts >= MAX_LOGIN_ATTEMPTS ? now + RL_LOCK_MS : 0;
    writeRateLimitState({ attempts, firstAt, lockedUntil });
    return { attempts, lockedUntil };
  }

  function resetLoginRateLimit() {
    try {
      global.localStorage.removeItem(LOGIN_RL_KEY);
    } catch (e) {
      // ignora
    }
  }

  // Hash determinístico leve (apenas para fallback offline sem servidor)
  function computeHash(input) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    const str = String(input) + '|' + INTEGRITY_SALT;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + (i << 1);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function signSession(payload) {
    return computeHash(`${payload.token}:${payload.userId}:${payload.email}:${payload.role}:${payload.expiresAt}`);
  }

  function getRegisteredCustomers() {
    try {
      const raw = global.localStorage.getItem(USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveRegisteredCustomers(list) {
    global.localStorage.setItem(USERS_KEY, JSON.stringify(list));
  }

  function findAccountByIdentifier(identifier) {
    const clean = String(identifier || '').trim().toLowerCase();
    if (!clean) return null;

    const customers = getRegisteredCustomers();
    return customers.find(acc => acc.email.toLowerCase() === clean) || null;
  }

  function createSession(user) {
    const now = Date.now();
    const token = 'tk_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    const payload = {
      token,
      userId: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role === 'admin' ? 'admin' : 'customer',
      loginAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    payload.sig = signSession(payload);
    global.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    return payload;
  }

  function getSession() {
    if (isSupabaseMode()) {
      return supabaseSessionCache;
    }
    try {
      const raw = global.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.token || !session.role || !session.expiresAt || !session.sig) {
        clearSession();
        return null;
      }
      if (Date.now() > Number(session.expiresAt)) {
        clearSession();
        return null;
      }
      if (signSession(session) !== session.sig) {
        clearSession();
        return null;
      }
      if (session.role !== 'admin' && session.role !== 'customer') {
        clearSession();
        return null;
      }
      return session;
    } catch (e) {
      clearSession();
      return null;
    }
  }

  function clearSession() {
    supabaseSessionCache = null;
    global.localStorage.removeItem(SESSION_KEY);
  }

  async function initSession(onChange) {
    const sb = getSupabaseApi();
    if (!sb) return getSession();

    supabaseSessionCache = await sb.restoreSession();
    if (!authListenerBound) {
      authListenerBound = true;
      sb.onAuthStateChange((_event, session) => {
        supabaseSessionCache = session;
        if (typeof onChange === 'function') onChange(session);
      });
    }
    return supabaseSessionCache;
  }

  function isAuthenticated() {
    return Boolean(getSession());
  }

  function isAdmin() {
    const session = getSession();
    return Boolean(session && session.role === 'admin');
  }

  function isCustomer() {
    const session = getSession();
    return Boolean(session && session.role === 'customer');
  }

  function login(identifier, password) {
    if (isSupabaseMode()) {
      return { ok: false, message: 'Autenticação offline desabilitada em produção.' };
    }
    const rl = checkLoginRateLimit();
    if (!rl.allowed) {
      return { ok: false, message: rl.message };
    }

    const cleanId = String(identifier || '').trim();
    const cleanPass = String(password || '');
    if (!cleanId || !cleanPass) {
      return { ok: false, message: 'Informe seu e-mail e senha.' };
    }

    const account = findAccountByIdentifier(cleanId);
    if (!account || computeHash(cleanPass) !== account.passwordHash) {
      const fail = recordFailedLogin();
      if (fail.lockedUntil > Date.now()) {
        return { ok: false, message: 'Muitas tentativas inválidas. Aguarde 2 minutos antes de tentar novamente.' };
      }
      return { ok: false, message: 'E-mail ou senha inválidos.' };
    }

    resetLoginRateLimit();
    const session = createSession(account);
    return {
      ok: true,
      session,
      redirectTo: session.role === 'admin' ? 'admin.html' : 'index.html'
    };
  }

  function registerCustomer({ name, email, phone, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanPass = String(password || '');

    if (!cleanName || cleanName.length < 2) {
      return { ok: false, message: 'Informe seu nome completo.' };
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, message: 'Informe um e-mail válido.' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, message: 'A senha deve ter pelo menos 6 caracteres.' };
    }
    if (findAccountByIdentifier(cleanEmail)) {
      return { ok: false, message: 'Já existe uma conta cadastrada com este e-mail.' };
    }

    const newCustomer = {
      id: 'usr_cust_' + Date.now().toString(36),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash: computeHash(cleanPass),
      role: 'customer', // Perfis cadastrados pela loja são sempre clientes
      createdAt: Date.now()
    };

    const customers = getRegisteredCustomers();
    customers.push(newCustomer);
    saveRegisteredCustomers(customers);

    const session = createSession(newCustomer);
    return { ok: true, session };
  }

  function logout() {
    clearSession();
  }

  async function loginAsync(identifier, password, captchaToken) {
    const rl = checkLoginRateLimit();
    if (!rl.allowed) {
      return { ok: false, message: rl.message };
    }

    const sb = getSupabaseApi();
    if (!sb) return login(identifier, password);

    const res = await sb.signIn(identifier, password, captchaToken);
    if (!res.ok) {
      const fail = recordFailedLogin();
      if (fail.lockedUntil > Date.now()) {
        return { ok: false, message: 'Muitas tentativas inválidas. Aguarde 2 minutos antes de tentar novamente.' };
      }
      return res;
    }

    resetLoginRateLimit();
    supabaseSessionCache = res.session;
    return {
      ok: true,
      session: res.session,
      redirectTo: res.session.role === 'admin' ? 'admin.html' : 'index.html'
    };
  }

  async function registerCustomerAsync({ name, email, phone, password, captchaToken }) {
    const sb = getSupabaseApi();
    if (!sb) return registerCustomer({ name, email, phone, password });

    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanPass = String(password || '');

    if (!cleanName || cleanName.length < 2) {
      return { ok: false, message: 'Informe seu nome completo.' };
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, message: 'Informe um e-mail válido.' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, message: 'A senha deve ter pelo menos 6 caracteres.' };
    }

    const res = await sb.signUp({ name: cleanName, email: cleanEmail, phone: cleanPhone, password: cleanPass, captchaToken });
    if (res.ok && res.session) {
      supabaseSessionCache = res.session;
    }
    return res;
  }

  async function logoutAsync() {
    const sb = getSupabaseApi();
    clearSession();
    if (sb) {
      await sb.signOut();
    }
  }

  function saveOrderDraft(draft) {
    if (!draft || !Array.isArray(draft.items) || draft.items.length === 0) {
      clearOrderDraft();
      return null;
    }
    const payload = {
      draftId: draft.draftId || ('dft_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)),
      items: draft.items.map(i => ({
        title: String(i.title || '').trim(),
        qty: Math.max(1, Number(i.qty) || 1),
        price: Number(i.price || 0)
      })),
      subtotal: Number(draft.subtotal || 0),
      discountAmount: Math.max(0, Number(draft.discountAmount || 0)),
      total: Number(draft.total || 0),
      pixTotal: Number(draft.pixTotal || 0),
      couponCode: draft.couponCode ? String(draft.couponCode).trim().toUpperCase() : '',
      updatedAt: Date.now()
    };
    try {
      global.localStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(payload));
    } catch (e) {
      // ignora erro de armazenamento
    }
    return payload;
  }

  function getOrderDraft() {
    try {
      const raw = global.localStorage.getItem(DRAFT_ORDER_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function clearOrderDraft() {
    try {
      global.localStorage.removeItem(DRAFT_ORDER_KEY);
    } catch (e) {
      // ignora erro de armazenamento
    }
  }

  function readRawConfirmedOrders() {
    try {
      const raw = global.localStorage.getItem(CONFIRMED_ORDERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(o =>
        o &&
        o.confirmed === true &&
        o.explicitConfirmation === true &&
        Boolean(o.confirmedAt) &&
        Array.isArray(o.items) &&
        o.items.length > 0 &&
        Number(o.total) > 0 &&
        Boolean(o.customerName) &&
        Boolean(o.customerPhone)
      );
    } catch (e) {
      return [];
    }
  }

  function writeConfirmedOrders(list) {
    global.localStorage.setItem(CONFIRMED_ORDERS_KEY, JSON.stringify(list.slice(0, 100)));
  }

  function confirmOrder(payload) {
    if (!payload || payload.explicitConfirmation !== true) {
      return { ok: false, message: 'Marque a confirmação explícita do pedido antes de concluir.' };
    }

    const rawItems = Array.isArray(payload.items) ? payload.items : [];
    const validItems = rawItems
      .map(i => ({
        title: String(i.title || '').trim(),
        qty: Math.floor(Number(i.qty) || 0),
        price: Number(i.price || 0)
      }))
      .filter(i => i.title.length > 0 && i.qty > 0 && i.price > 0);

    if (validItems.length === 0) {
      return { ok: false, message: 'Seu carrinho não possui itens válidos para confirmar o pedido.' };
    }

    const cleanName = String(payload.customerName || '').trim();
    if (cleanName.length < 2) {
      return { ok: false, message: 'Informe seu nome completo para confirmar o pedido.' };
    }

    const cleanPhone = String(payload.customerPhone || '').trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      return { ok: false, message: 'Informe um número de WhatsApp válido com DDD.' };
    }

    const paymentMethod = payload.paymentMethod === 'cartao' ? 'cartao' : 'pix';
    const totalNum = Number(payload.total || 0);
    if (totalNum <= 0) {
      return { ok: false, message: 'O valor total do pedido deve ser maior que zero.' };
    }

    const cleanDraftId = String(payload.draftId || '').trim();
    const currentList = readRawConfirmedOrders();
    if (cleanDraftId) {
      const existing = currentList.find(o => o.draftId === cleanDraftId);
      if (existing) {
        clearOrderDraft();
        return { ok: true, order: existing, alreadyConfirmed: true };
      }
    }

    const session = getSession();
    const order = {
      id: 'PED-' + Math.floor(100000 + Math.random() * 900000),
      draftId: cleanDraftId || ('dft_' + Date.now().toString(36)),
      userId: session ? session.userId : 'guest',
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: String(payload.customerEmail || (session ? session.email : '') || '').trim(),
      paymentMethod,
      notes: String(payload.notes || '').trim(),
      couponCode: payload.couponCode ? String(payload.couponCode).trim().toUpperCase() : '',
      items: validItems,
      subtotal: Number(payload.subtotal || totalNum),
      discountAmount: Math.max(0, Number(payload.discountAmount || 0)),
      total: totalNum,
      pixTotal: Number(payload.pixTotal || totalNum),
      confirmed: true,
      explicitConfirmation: true,
      status: 'confirmado',
      confirmedAt: new Date().toLocaleString('pt-BR'),
      confirmedTimestamp: Date.now()
    };

    currentList.unshift(order);
    try {
      writeConfirmedOrders(currentList);
    } catch (e) {
      return { ok: false, message: 'Não foi possível salvar a confirmação no navegador.' };
    }

    clearOrderDraft();
    return { ok: true, order };
  }

  function getConfirmedOrders() {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) return [];
    return readRawConfirmedOrders();
  }

  function updateConfirmedOrderStatus(orderId, newStatus) {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) {
      return { ok: false, message: 'Acesso restrito a administradores.' };
    }
    if (!VALID_ORDER_STATUSES.includes(newStatus)) {
      return { ok: false, message: 'Status de pedido inválido.' };
    }
    const list = readRawConfirmedOrders();
    const idx = list.findIndex(o => o.id === orderId);
    if (idx === -1) {
      return { ok: false, message: 'Pedido confirmado não encontrado.' };
    }
    list[idx] = {
      ...list[idx],
      status: newStatus,
      updatedAt: new Date().toLocaleString('pt-BR')
    };
    writeConfirmedOrders(list);
    return { ok: true, order: list[idx] };
  }

  function deleteConfirmedOrder(orderId) {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) {
      return { ok: false, message: 'Acesso restrito a administradores.' };
    }
    const list = readRawConfirmedOrders();
    const filtered = list.filter(o => o.id !== orderId);
    writeConfirmedOrders(filtered);
    return { ok: true };
  }

  async function confirmOrderAsync(payload) {
    const sb = getSupabaseApi();
    if (!sb) return confirmOrder(payload);

    if (!payload || payload.explicitConfirmation !== true) {
      return { ok: false, message: 'Marque a confirmação explícita do pedido antes de concluir.' };
    }

    const rawItems = Array.isArray(payload.items) ? payload.items : [];
    const validItems = rawItems
      .map(i => ({
        title: String(i.title || '').trim(),
        qty: Math.floor(Number(i.qty) || 0),
        price: Number(i.price || 0)
      }))
      .filter(i => i.title.length > 0 && i.qty > 0 && i.price > 0);

    if (validItems.length === 0) {
      return { ok: false, message: 'Seu carrinho não possui itens válidos para confirmar o pedido.' };
    }

    const cleanName = String(payload.customerName || '').trim();
    if (cleanName.length < 2) {
      return { ok: false, message: 'Informe seu nome completo para confirmar o pedido.' };
    }

    const cleanPhone = String(payload.customerPhone || '').trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      return { ok: false, message: 'Informe um número de WhatsApp válido com DDD.' };
    }

    const paymentMethod = payload.paymentMethod === 'cartao' ? 'cartao' : 'pix';
    const totalNum = Number(payload.total || 0);
    if (totalNum <= 0) {
      return { ok: false, message: 'O valor total do pedido deve ser maior que zero.' };
    }

    const cleanDraftId = String(payload.draftId || '').trim() || ('dft_' + Date.now().toString(36));
    const session = getSession();
    const order = {
      id: 'PED-' + Math.floor(100000 + Math.random() * 900000),
      draftId: cleanDraftId,
      userId: session ? session.userId : 'guest',
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerEmail: String(payload.customerEmail || (session ? session.email : '') || '').trim(),
      paymentMethod,
      notes: String(payload.notes || '').trim(),
      couponCode: payload.couponCode ? String(payload.couponCode).trim().toUpperCase() : '',
      items: validItems,
      subtotal: Number(payload.subtotal || totalNum),
      discountAmount: Math.max(0, Number(payload.discountAmount || 0)),
      total: totalNum,
      pixTotal: Number(payload.pixTotal || totalNum),
      confirmed: true,
      explicitConfirmation: true,
      status: 'confirmado',
      confirmedAt: new Date().toLocaleString('pt-BR'),
      confirmedTimestamp: Date.now()
    };

    const res = await sb.insertConfirmedOrder(order);
    if (!res.ok) return res;
    clearOrderDraft();
    return res;
  }

  async function getConfirmedOrdersAsync() {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) return [];
    const sb = getSupabaseApi();
    if (!sb) return readRawConfirmedOrders();

    const remote = await sb.fetchConfirmedOrders();
    if (Array.isArray(remote)) {
      writeConfirmedOrders(remote);
      return remote;
    }
    return readRawConfirmedOrders();
  }

  async function updateConfirmedOrderStatusAsync(orderId, newStatus) {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) {
      return { ok: false, message: 'Acesso restrito a administradores.' };
    }
    if (!VALID_ORDER_STATUSES.includes(newStatus)) {
      return { ok: false, message: 'Status de pedido inválido.' };
    }
    const sb = getSupabaseApi();
    if (!sb) return updateConfirmedOrderStatus(orderId, newStatus);

    const res = await sb.updateOrderStatus(orderId, newStatus);
    if (!res.ok) return res;
    updateConfirmedOrderStatus(orderId, newStatus);
    return res;
  }

  async function deleteConfirmedOrderAsync(orderId) {
    const guard = requireAdminOrBlock();
    if (!guard.allowed) {
      return { ok: false, message: 'Acesso restrito a administradores.' };
    }
    const sb = getSupabaseApi();
    if (!sb) return deleteConfirmedOrder(orderId);

    const res = await sb.deleteOrder(orderId);
    if (!res.ok) return res;
    deleteConfirmedOrder(orderId);
    return { ok: true };
  }

  function requireAdminOrBlock() {
    const session = getSession();
    if (!session) {
      return { allowed: false, reason: 'unauthenticated', session: null };
    }
    if (session.role !== 'admin') {
      return { allowed: false, reason: 'forbidden', session };
    }
    return { allowed: true, reason: 'ok', session };
  }

  global.MAJU_AUTH = {
    SESSION_KEY,
    DRAFT_ORDER_KEY,
    CONFIRMED_ORDERS_KEY,
    VALID_ORDER_STATUSES,
    isSupabaseMode,
    initSession,
    login,
    loginAsync,
    registerCustomer,
    registerCustomerAsync,
    logout,
    logoutAsync,
    getSession,
    isAuthenticated,
    isAdmin,
    isCustomer,
    requireAdminOrBlock,
    saveOrderDraft,
    getOrderDraft,
    clearOrderDraft,
    confirmOrder,
    confirmOrderAsync,
    getConfirmedOrders,
    getConfirmedOrdersAsync,
    updateConfirmedOrderStatus,
    updateConfirmedOrderStatusAsync,
    deleteConfirmedOrder,
    deleteConfirmedOrderAsync
  };
})(window);
