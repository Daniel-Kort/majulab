/**
 * MAJÚ LAB 3D - CLIENTE E CAMADA DE INTEGRAÇÃO COM SUPABASE
 * Centraliza Auth, Banco PostgreSQL (Catálogo, Categorias, Temas, Campanhas,
 * Descontos, Pedidos Confirmados, Newsletter e Personalizados) e Storage.
 */
(function (global) {
  'use strict';

  const CONFIG = global.MAJU_CONFIG || {};
  let clientInstance = null;

  function getCredentials() {
    const url = String(CONFIG.supabaseUrl || '').trim().replace(/\/+$/, '');
    const anonKey = String(CONFIG.supabaseAnonKey || '').trim();
    const validUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || /^https?:\/\/.+/.test(url);
    const notPlaceholder = url && anonKey && !url.includes('SEU-PROJETO') && !anonKey.includes('SUA-CHAVE');
    return { url, anonKey, valid: Boolean(validUrl && notPlaceholder) };
  }

  function isEnabled() {
    const creds = getCredentials();
    return Boolean(creds.valid && global.supabase && typeof global.supabase.createClient === 'function');
  }

  function getClient() {
    if (!isEnabled()) return null;
    if (!clientInstance) {
      const creds = getCredentials();
      clientInstance = global.supabase.createClient(creds.url, creds.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
    return clientInstance;
  }

  function isUuid(val) {
    return typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
  }

  // ==================== MAPPERS ====================
  function mapProductFromDb(row) {
    return {
      id: Number(row.id),
      sku: row.sku || '',
      title: row.title || '',
      category: row.category || 'sensorial',
      oldPrice: Number(row.old_price || 0),
      price: Number(row.price || 0),
      badge: row.badge || '3D',
      status: row.status || 'pronta_entrega',
      filament: row.filament || 'PLA de fonte renovável',
      variants: row.variants || '',
      dimensions: row.dimensions || '',
      theme: row.theme || 'cubo',
      image: row.image || null,
      desc: row.description || ''
    };
  }

  function mapProductToDb(p) {
    return {
      id: Number(p.id),
      sku: String(p.sku || '').trim(),
      title: String(p.title || '').trim(),
      category: String(p.category || 'sensorial').trim(),
      old_price: Number(p.oldPrice || 0),
      price: Number(p.price || 0),
      badge: String(p.badge || '3D').trim(),
      status: p.status || 'pronta_entrega',
      filament: String(p.filament || 'PLA de fonte renovável').trim(),
      variants: String(p.variants || '').trim(),
      dimensions: String(p.dimensions || '').trim(),
      theme: String(p.theme || 'cubo').trim(),
      image: p.image || null,
      description: String(p.desc || '').trim()
    };
  }

  function mapCategoryFromDb(row) {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description || '',
      color: row.color || '#0B5364',
      createdAt: Number(row.created_at || 0)
    };
  }

  function mapCategoryToDb(c) {
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description || '',
      color: c.color || '#0B5364',
      created_at: Number(c.createdAt || Date.now())
    };
  }

  function mapThemeFromDb(row) {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      primaryColor: row.primary_color || '#0B5364',
      accentColor: row.accent_color || '#F25F33',
      shape: row.shape || 'cube',
      description: row.description || '',
      createdAt: Number(row.created_at || 0)
    };
  }

  function mapThemeToDb(t) {
    return {
      id: t.id,
      slug: t.slug,
      name: t.name,
      primary_color: t.primaryColor || '#0B5364',
      accent_color: t.accentColor || '#F25F33',
      shape: t.shape || 'cube',
      description: t.description || '',
      created_at: Number(t.createdAt || Date.now())
    };
  }

  function mapCampaignFromDb(row) {
    return {
      id: row.id,
      slug: row.slug || '',
      title: row.title || '',
      subtitle: row.subtitle || '',
      categorySlug: row.category_slug || 'all',
      badgeText: row.badge_text || 'CAMPANHA',
      bannerColor: row.banner_color || '#0B5364',
      status: row.status || 'ativa',
      startDate: row.start_date || '',
      endDate: row.end_date || '',
      createdAt: Number(row.created_at || 0),
      updatedAt: Number(row.updated_at || 0)
    };
  }

  function mapCampaignToDb(c) {
    return {
      id: c.id,
      slug: c.slug || '',
      title: c.title,
      subtitle: c.subtitle || '',
      category_slug: c.categorySlug || 'all',
      badge_text: c.badgeText || 'CAMPANHA',
      banner_color: c.bannerColor || '#0B5364',
      status: c.status || 'ativa',
      start_date: c.startDate || '',
      end_date: c.endDate || '',
      created_at: Number(c.createdAt || Date.now()),
      updated_at: Number(c.updatedAt || Date.now())
    };
  }

  function mapDiscountFromDb(row) {
    return {
      id: row.id,
      name: row.name,
      type: row.type || 'cupom',
      code: row.code || '',
      mode: row.mode || 'percentual',
      value: Number(row.value || 0),
      minOrder: Number(row.min_order || 0),
      categorySlug: row.category_slug || 'all',
      status: row.status || 'ativo',
      createdAt: Number(row.created_at || 0),
      updatedAt: Number(row.updated_at || 0)
    };
  }

  function mapDiscountToDb(d) {
    return {
      id: d.id,
      name: d.name,
      type: d.type || 'cupom',
      code: d.code || '',
      mode: d.mode || 'percentual',
      value: Number(d.value || 0),
      min_order: Number(d.minOrder || 0),
      category_slug: d.categorySlug || 'all',
      status: d.status || 'ativo',
      created_at: Number(d.createdAt || Date.now()),
      updated_at: Number(d.updatedAt || Date.now())
    };
  }

  function formatName(name) {
    const sec = global.MAJU_SECURITY;
    if (sec && typeof sec.formatPersonName === 'function') {
      return sec.formatPersonName(name);
    }
    return String(name || '').trim().replace(/\s+/g, ' ');
  }

  function checkEmail(email) {
    const sec = global.MAJU_SECURITY;
    if (sec && typeof sec.validateEmailAddress === 'function') {
      return sec.validateEmailAddress(email);
    }
    const clean = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return { ok: false, email: clean, message: 'Informe um e-mail válido.' };
    }
    return { ok: true, email: clean };
  }

  function mapOrderFromDb(row) {
    return {
      id: row.id,
      draftId: row.draft_id,
      userId: row.user_id || 'guest',
      customerName: formatName(row.customer_name) || row.customer_name,
      customerPhone: row.customer_phone,
      customerEmail: row.customer_email || '',
      paymentMethod: row.payment_method,
      notes: row.notes || '',
      couponCode: row.coupon_code || '',
      items: Array.isArray(row.items) ? row.items : [],
      subtotal: Number(row.subtotal || 0),
      discountAmount: Number(row.discount_amount || 0),
      total: Number(row.total || 0),
      pixTotal: Number(row.pix_total || 0),
      confirmed: Boolean(row.confirmed),
      explicitConfirmation: Boolean(row.explicit_confirmation),
      status: row.status || 'confirmado',
      confirmedAt: row.confirmed_at || '',
      confirmedTimestamp: Number(row.confirmed_timestamp || 0),
      updatedAt: row.updated_at || ''
    };
  }

  function mapOrderToDb(o) {
    return {
      id: o.id,
      draft_id: o.draftId,
      user_id: isUuid(o.userId) ? o.userId : null,
      customer_name: formatName(o.customerName) || o.customerName,
      customer_phone: o.customerPhone,
      customer_email: o.customerEmail || '',
      payment_method: o.paymentMethod,
      notes: o.notes || '',
      coupon_code: o.couponCode || '',
      items: o.items,
      subtotal: Number(o.subtotal || 0),
      discount_amount: Number(o.discountAmount || 0),
      total: Number(o.total || 0),
      pix_total: Number(o.pixTotal || 0),
      confirmed: true,
      explicit_confirmation: true,
      status: o.status || 'confirmado',
      confirmed_at: o.confirmedAt,
      confirmed_timestamp: Number(o.confirmedTimestamp || Date.now()),
      updated_at: o.updatedAt || ''
    };
  }

  // ==================== AUTHENTICATION ====================
  async function buildSessionFromUser(client, user) {
    if (!user) return null;
    const meta = user.user_metadata || {};
    let profile = null;

    const { data } = await client
      .from('profiles')
      .select('id, name, email, phone, role')
      .eq('id', user.id)
      .maybeSingle();

    if (data) profile = data;

    const role = profile?.role === 'admin' ? 'admin' : 'customer';
    const rawProfileName = (profile?.name || meta.name || '').trim();
    return {
      token: 'sb_auth',
      userId: user.id,
      name: rawProfileName ? formatName(rawProfileName) : (user.email || 'Cliente'),
      email: (profile?.email || user.email || '').trim(),
      phone: (profile?.phone || meta.phone || '').trim(),
      role,
      loginAt: Date.now(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 12,
      provider: 'supabase'
    };
  }

  async function restoreSession() {
    const client = getClient();
    if (!client) return null;
    try {
      const { data, error } = await client.auth.getUser();
      if (error || !data?.user) return null;
      return await buildSessionFromUser(client, data.user);
    } catch (e) {
      return null;
    }
  }

  function translateAuthError(error, fallback) {
    const raw = String(error?.message || '').toLowerCase();
    const code = String(error?.code || '').toLowerCase();

    if (
      code === 'over_email_send_rate_limit' ||
      raw.includes('email rate limit exceeded') ||
      raw.includes('email rate limit')
    ) {
      return 'Limite de envio de e-mails atingido no momento. Aguarde alguns minutos e tente novamente.';
    }
    if (
      code === 'over_request_rate_limit' ||
      error?.status === 429 ||
      raw.includes('too many requests') ||
      raw.includes('rate limit')
    ) {
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    }
    if (
      code === 'user_already_exists' ||
      raw.includes('user already registered') ||
      raw.includes('already been registered')
    ) {
      return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
    }
    if (code === 'email_not_confirmed' || raw.includes('email not confirmed')) {
      return 'Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada ou spam.';
    }
    if (raw.includes('invalid login credentials') || code === 'invalid_credentials') {
      return 'E-mail ou senha inválidos.';
    }
    if (raw.includes('unable to validate email') || raw.includes('invalid email')) {
      return 'Endereço de e-mail inválido. Confira o texto digitado.';
    }
    if (raw.includes('password should be at least') || code === 'weak_password') {
      return 'A senha deve ter pelo menos 6 caracteres.';
    }
    if (raw.includes('captcha') || code === 'captcha_failed') {
      return 'Falha na verificação de segurança. Complete o desafio novamente.';
    }
    return fallback;
  }

  async function signIn(email, password, captchaToken) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };

    const emailCheck = checkEmail(email);
    if (!emailCheck.ok) {
      return { ok: false, message: emailCheck.message };
    }
    const cleanEmail = emailCheck.email;

    const payload = {
      email: cleanEmail,
      password: String(password || '')
    };
    if (captchaToken) {
      payload.options = { captchaToken: String(captchaToken) };
    }

    const { data, error } = await client.auth.signInWithPassword(payload);

    if (error || !data?.user) {
      return { ok: false, message: translateAuthError(error, 'E-mail ou senha inválidos.') };
    }

    const session = await buildSessionFromUser(client, data.user);
    return { ok: true, session };
  }

  async function signUp({ name, email, phone, password, captchaToken }) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };

    const emailCheck = checkEmail(email);
    if (!emailCheck.ok) {
      return { ok: false, message: emailCheck.message };
    }
    const options = {
      data: {
        name: formatName(name).slice(0, 120),
        phone: String(phone || '').trim().slice(0, 30)
      }
    };
    if (captchaToken) {
      options.captchaToken = String(captchaToken);
    }

    const { data, error } = await client.auth.signUp({
      email: emailCheck.email.slice(0, 160),
      password: String(password || ''),
      options
    });

    if (error) {
      return { ok: false, message: translateAuthError(error, 'Não foi possível criar sua conta.') };
    }

    if (!data?.session && data?.user) {
      return {
        ok: true,
        needsEmailConfirmation: true,
        message: 'Cadastro criado! Confirme seu e-mail para entrar na sua conta.'
      };
    }

    const session = await buildSessionFromUser(client, data.user);
    return { ok: true, session };
  }

  async function signOut() {
    const client = getClient();
    if (!client) return;
    try {
      await client.auth.signOut();
    } catch (e) {
      // ignora erro de rede ao encerrar sessão
    }
  }

  function onAuthStateChange(callback) {
    const client = getClient();
    if (!client || typeof callback !== 'function') return null;
    return client.auth.onAuthStateChange(async (event, session) => {
      if (!session?.user) {
        callback(event, null);
        return;
      }
      const mapped = await buildSessionFromUser(client, session.user);
      callback(event, mapped);
    });
  }

  // ==================== CATÁLOGO & MÓDULOS ====================
  async function fetchProducts() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('products')
      .select('*')
      .order('id', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapProductFromDb);
  }

  async function upsertProduct(product) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { data, error } = await client
      .from('products')
      .upsert(mapProductToDb(product), { onConflict: 'id' })
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, product: mapProductFromDb(data) };
  }

  async function deleteProduct(id) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('products').delete().eq('id', Number(id));
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function replaceAllProducts(items) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const payload = (Array.isArray(items) ? items : []).map(mapProductToDb);
    const { error } = await client.from('products').upsert(payload, { onConflict: 'id' });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function fetchCategories() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapCategoryFromDb);
  }

  async function upsertCategory(category) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { data, error } = await client
      .from('categories')
      .upsert(mapCategoryToDb(category), { onConflict: 'id' })
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, category: mapCategoryFromDb(data) };
  }

  async function deleteCategory(id) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('categories').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function fetchThemes() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('themes')
      .select('*')
      .order('created_at', { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapThemeFromDb);
  }

  async function upsertTheme(theme) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { data, error } = await client
      .from('themes')
      .upsert(mapThemeToDb(theme), { onConflict: 'id' })
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, theme: mapThemeFromDb(data) };
  }

  async function deleteTheme(id) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('themes').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function fetchCampaigns() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapCampaignFromDb);
  }

  async function upsertCampaign(campaign) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { data, error } = await client
      .from('campaigns')
      .upsert(mapCampaignToDb(campaign), { onConflict: 'id' })
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, campaign: mapCampaignFromDb(data) };
  }

  async function deleteCampaign(id) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('campaigns').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function fetchDiscounts() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('discounts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapDiscountFromDb);
  }

  async function upsertDiscount(discount) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { data, error } = await client
      .from('discounts')
      .upsert(mapDiscountToDb(discount), { onConflict: 'id' })
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, discount: mapDiscountFromDb(data) };
  }

  async function deleteDiscount(id) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('discounts').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  // ==================== PEDIDOS CONFIRMADOS ====================
  async function insertConfirmedOrder(order) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client
      .from('confirmed_orders')
      .insert(mapOrderToDb(order));

    if (error) {
      if (error.code === '23505') {
        return { ok: true, order, alreadyConfirmed: true };
      }
      return { ok: false, message: error.message || 'Erro ao salvar pedido no Supabase.' };
    }
    return { ok: true, order };
  }

  async function fetchConfirmedOrders() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client
      .from('confirmed_orders')
      .select('*')
      .order('confirmed_timestamp', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return data.map(mapOrderFromDb);
  }

  async function updateOrderStatus(orderId, newStatus) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const updatedAt = new Date().toLocaleString('pt-BR');
    const { data, error } = await client
      .from('confirmed_orders')
      .update({ status: newStatus, updated_at: updatedAt })
      .eq('id', orderId)
      .select()
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, order: mapOrderFromDb(data) };
  }

  async function deleteOrder(orderId) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const { error } = await client.from('confirmed_orders').delete().eq('id', orderId);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  // ==================== NEWSLETTER & PERSONALIZADOS ====================
  async function subscribeNewsletter(email) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const emailCheck = checkEmail(email);
    if (!emailCheck.ok) {
      return { ok: false, message: emailCheck.message };
    }
    const clean = emailCheck.email.slice(0, 160);
    const { error } = await client.from('newsletter_subscribers').insert({ email: clean });
    if (error) {
      if (error.code === '23505') {
        return { ok: true, alreadySubscribed: true };
      }
      return { ok: false, message: error.message };
    }
    return { ok: true };
  }

  async function submitCustomOrderRequest(briefing) {
    const client = getClient();
    if (!client) return { ok: false, message: 'Supabase não configurado.' };
    const sec = global.MAJU_SECURITY;
    const clean = (val, maxLen) => sec ? sec.sanitizeText(val, maxLen) : String(val || '').trim().slice(0, maxLen);
    const theme = clean(briefing.theme, 160);
    if (theme.length < 2) {
      return { ok: false, message: 'Informe o tema ou ideia desejada.' };
    }
    const { error } = await client.from('custom_order_requests').insert({
      customer_name: clean(formatName(briefing.customerName), 80),
      theme,
      size: clean(briefing.size, 60),
      deadline: clean(briefing.deadline, 80),
      notes: clean(briefing.notes, 800),
      reference_filename: clean(briefing.referenceFilename, 120)
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  // ==================== STORAGE DE IMAGENS ====================
  async function uploadProductImage(file) {
    const client = getClient();
    if (!client || !file) return null;
    try {
      const sec = global.MAJU_SECURITY;
      if (sec && typeof sec.validateImageFile === 'function') {
        const check = await sec.validateImageFile(file);
        if (!check.ok) return null;
        const bucket = CONFIG.supabaseStorageBucket || 'product-images';
        const fileName = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${check.ext}`;
        const { error } = await client.storage.from(bucket).upload(fileName, file, {
          cacheControl: '3600',
          contentType: check.mime,
          upsert: false
        });
        if (error) return null;
        const { data } = client.storage.from(bucket).getPublicUrl(fileName);
        return data?.publicUrl || null;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  global.MAJU_SUPABASE = {
    isEnabled,
    getClient,
    restoreSession,
    signIn,
    signUp,
    signOut,
    onAuthStateChange,
    fetchProducts,
    upsertProduct,
    deleteProduct,
    replaceAllProducts,
    fetchCategories,
    upsertCategory,
    deleteCategory,
    fetchThemes,
    upsertTheme,
    deleteTheme,
    fetchCampaigns,
    upsertCampaign,
    deleteCampaign,
    fetchDiscounts,
    upsertDiscount,
    deleteDiscount,
    insertConfirmedOrder,
    fetchConfirmedOrders,
    updateOrderStatus,
    deleteOrder,
    subscribeNewsletter,
    submitCustomOrderRequest,
    uploadProductImage
  };
})(window);
