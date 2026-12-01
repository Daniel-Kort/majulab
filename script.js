/**
 * MAJÚ LAB 3D - JÚLIA & MANUELLA
 * Vitrine dinâmica, categorias/temas/campanhas/descontos configuráveis,
 * carrinho com cupons, briefing de personalizados, acessibilidade (focus trap/ARIA) e WhatsApp.
 */

(function () {
  'use strict';

  const CONFIG = window.MAJU_CONFIG || {
    brandName: 'Majú Lab 3D',
    phonePrimary: '(22) 99901-0771',
    phoneSecondary: '(22) 99767-4063',
    whatsappPrimaryUrl: 'https://wa.me/5522999010771',
    whatsappSecondaryUrl: 'https://wa.me/5522997674063',
    newsletterEndpoint: ''
  };

  const CATALOG_API = window.MAJU_CATALOG_DATA;
  const MODULES_API = window.MAJU_MODULES;
  const AUTH_API = window.MAJU_AUTH;
  const SUPABASE_API = window.MAJU_SUPABASE;
  const SEC = window.MAJU_SECURITY || {
    escapeHtml: (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    sanitizeText: (t, n = 500) => String(t || '').trim().slice(0, n),
    sanitizeHexColor: (c, fb = '#0B5364') => (/^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : fb),
    sanitizeImageUrl: (u) => String(u || '').trim(),
    sanitizeId: (id) => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  };
  const CART_STORAGE_KEY = 'maju_shopping_cart';

  // Dimensões intrínsecas conhecidas para evitar CLS nas imagens de produtos
  const IMAGE_DIMENSIONS = {
    'assets/products/cubo-do-desafio.jpg': [360, 480],
    'assets/products/desafio-das-cores.jpg': [434, 581],
    'assets/products/feira-das-frutas.jpg': [700, 525],
    'assets/products/mini-jogo-da-velha.jpg': [700, 525],
    'assets/products/natal-arvore-da-familia.jpg': [409, 536],
    'assets/products/natal-de-fe-jesus.jpg': [400, 539],
    'assets/products/natal-de-fe-nossa-senhora.jpg': [410, 533],
    'assets/products/natal-feliz-natal.jpg': [405, 536],
    'assets/products/natal-presepio-de-natal.jpg': [404, 537],
    'assets/products/natal-presepio-jesus.jpg': [416, 541],
    'assets/products/natal-presepio-verdadeiro.jpg': [408, 537],
    'assets/products/natal-sobre-jesus.jpg': [413, 536],
    'assets/products/poco-do-castelo.jpg': [410, 615],
    'assets/products/soma-dos-numerais.jpg': [700, 525],
    'assets/products/torre-parafuso.jpg': [908, 1210]
  };

  const state = {
    products: [],
    cart: [],
    activeFilter: 'all',
    appliedCoupon: null,
    activeDialog: null,
    lastFocusedElement: null,
    loginTurnstile: null,
    registerTurnstile: null
  };

  const dom = {
    cartBadge: document.getElementById('cart-counter'),
    drawerCount: document.getElementById('drawer-count'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartOverlay: document.getElementById('cart-overlay'),
    openCartBtn: document.getElementById('open-cart-btn'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    btnStartShopping: document.getElementById('btn-start-shopping'),
    emptyCartMsg: document.getElementById('empty-cart-msg'),
    cartItemsList: document.getElementById('cart-items-list'),
    drawerFooter: document.getElementById('drawer-footer'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    cartDiscountLine: document.getElementById('cart-discount-line'),
    cartDiscountAmount: document.getElementById('cart-discount-amount'),
    cartFinalTotal: document.getElementById('cart-final-total'),
    cartPixRow: document.getElementById('cart-pix-row'),
    cartPixLabel: document.getElementById('cart-pix-label'),
    cartPixTotal: document.getElementById('cart-pix-total'),
    couponInput: document.getElementById('coupon-code-input'),
    couponApplyBtn: document.getElementById('coupon-apply-btn'),
    appliedCouponInfo: document.getElementById('applied-coupon-info'),
    checkoutBtn: document.getElementById('checkout-btn'),

    carouselLancamentos: document.getElementById('carousel-lancamentos'),
    prevLancamentos: document.getElementById('prev-lancamentos'),
    nextLancamentos: document.getElementById('next-lancamentos'),
    productsGrid: document.getElementById('main-products-grid'),
    catalogCountSubtitle: document.getElementById('catalog-count-subtitle'),
    categoryFilterTags: document.getElementById('category-filter-tags'),
    navCategoriesDropdown: document.getElementById('nav-categories-dropdown'),
    footerLinksList: document.getElementById('footer-links-list'),
    activeCampaignsSection: document.getElementById('active-campaigns-section'),
    activeCampaignsContainer: document.getElementById('active-campaigns-container'),
    aboutTotalItems: document.getElementById('about-total-items'),

    mobileToggle: document.getElementById('mobile-toggle'),
    mainNav: document.getElementById('main-nav'),
    searchForm: document.getElementById('search-form'),
    searchInput: document.getElementById('search-input'),
    customOrderForm: document.getElementById('custom-order-form'),
    customRefFile: document.getElementById('custom-ref-file'),
    customRefHint: document.getElementById('custom-ref-hint'),
    newsletterForm: document.getElementById('newsletter-form'),

    accountHeaderBtn: document.getElementById('account-header-btn'),
    accountHeaderLabel: document.getElementById('account-header-label'),
    adminTopbarSlot: document.getElementById('admin-session-topbar-slot'),
    adminHeaderSlot: document.getElementById('admin-header-action-slot'),
    accountModalOverlay: document.getElementById('account-modal-overlay'),
    closeAccountModalBtn: document.getElementById('close-account-modal-btn'),
    tabLoginBtn: document.getElementById('tab-login-btn'),
    tabRegisterBtn: document.getElementById('tab-register-btn'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    accountGuestView: document.getElementById('account-guest-view'),
    accountLoggedView: document.getElementById('account-logged-view'),
    accountProfileBanner: document.getElementById('account-profile-banner'),
    accountActionsStack: document.getElementById('account-actions-stack'),
    authErrorMsg: document.getElementById('auth-error-msg'),

    checkoutModalOverlay: document.getElementById('checkout-modal-overlay'),
    closeCheckoutModalBtn: document.getElementById('close-checkout-modal-btn'),
    cancelCheckoutBtn: document.getElementById('cancel-checkout-btn'),
    checkoutSummaryBox: document.getElementById('checkout-summary-box'),
    checkoutErrorMsg: document.getElementById('checkout-error-msg'),
    checkoutConfirmForm: document.getElementById('checkout-confirm-form'),

    infoModalOverlay: document.getElementById('info-modal-overlay'),
    closeInfoModalBtn: document.getElementById('close-info-modal-btn'),
    confirmInfoModalBtn: document.getElementById('confirm-info-modal-btn'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    toastContainer: document.getElementById('toast-container')
  };

  function escapeHtml(text) {
    return SEC.escapeHtml(text);
  }

  function formatMoney(amount) {
    return Number(amount || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function buildWhatsAppUrl(baseUrl, message) {
    const cleanBase = baseUrl || 'https://wa.me/5522999010771';
    return `${cleanBase}?text=${encodeURIComponent(message)}`;
  }

  function getImageDimensions(imagePath) {
    if (!imagePath) return [605, 807];
    if (IMAGE_DIMENSIONS[imagePath]) return IMAGE_DIMENSIONS[imagePath];
    const filename = String(imagePath).split('/').pop();
    for (const key in IMAGE_DIMENSIONS) {
      if (key.endsWith('/' + filename) || key === filename) {
        return IMAGE_DIMENSIONS[key];
      }
    }
    return [605, 807];
  }

  // --- ACESSIBILIDADE: FOCUS TRAP E RESTAURAÇÃO DE FOCO ---
  function getFocusableElements(container) {
    if (!container) return [];
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    return Array.from(container.querySelectorAll(selector)).filter(el => {
      return el.offsetParent !== null && !el.closest('.is-hidden');
    });
  }

  function openDialog(dialogEl, focusTarget) {
    if (!dialogEl) return;
    state.lastFocusedElement = document.activeElement;
    state.activeDialog = dialogEl;
    dialogEl.classList.add('active');
    dialogEl.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
      const target = focusTarget || getFocusableElements(dialogEl)[0];
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
    });
  }

  function closeDialog(dialogEl) {
    if (!dialogEl) return;
    dialogEl.classList.remove('active');
    dialogEl.setAttribute('aria-hidden', 'true');
    if (state.activeDialog === dialogEl) {
      state.activeDialog = null;
      const prev = state.lastFocusedElement;
      state.lastFocusedElement = null;
      if (prev && typeof prev.focus === 'function') {
        prev.focus();
      }
    }
  }

  function handleDialogFocusTrap(e) {
    if (e.key !== 'Tab' || !state.activeDialog) return;
    const focusables = getFocusableElements(state.activeDialog);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // --- CAMPANHAS & CATEGORIAS DINÂMICAS NA VITRINE ---
  function renderDynamicCampaigns() {
    if (!dom.activeCampaignsSection || !dom.activeCampaignsContainer || !MODULES_API) return;
    const campaigns = MODULES_API.getActiveCampaigns();

    if (campaigns.length === 0) {
      dom.activeCampaignsSection.classList.add('is-hidden');
      dom.activeCampaignsContainer.innerHTML = '';
      return;
    }

    dom.activeCampaignsSection.classList.remove('is-hidden');
    dom.activeCampaignsContainer.innerHTML = campaigns.map(c => `
      <div class="campaign-banner-card" style="background: linear-gradient(135deg, ${SEC.sanitizeHexColor(c.bannerColor, '#0B5364')}, #136F84);">
        <div class="campaign-banner-content">
          <span class="campaign-banner-badge">${escapeHtml(c.badgeText || 'CAMPANHA')}</span>
          <h2>${escapeHtml(c.title)}</h2>
          ${c.subtitle ? `<p>${escapeHtml(c.subtitle)}</p>` : ''}
        </div>
        <button type="button" class="campaign-banner-btn" data-action="filter-category" data-category="${escapeHtml(c.categorySlug || 'all')}">
          Ver Produtos
        </button>
      </div>
    `).join('');
  }

  function renderDynamicCategories() {
    if (!MODULES_API) return;
    const categories = MODULES_API.getCategories();

    if (dom.navCategoriesDropdown) {
      dom.navCategoriesDropdown.innerHTML =
        `<li><a href="#produtos" data-filter="all">Todos os Produtos</a></li>` +
        categories.map(c =>
          `<li><a href="#produtos" data-filter="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a></li>`
        ).join('');
    }

    if (dom.categoryFilterTags) {
      const showTags = categories.filter(c => c.slug !== 'geral');
      dom.categoryFilterTags.innerHTML =
        `<button type="button" class="filter-tag ${state.activeFilter === 'all' ? 'active' : ''}" role="tab" aria-selected="${state.activeFilter === 'all' ? 'true' : 'false'}" data-filter="all">Todos</button>` +
        showTags.map(c => {
          const isActive = state.activeFilter === c.slug;
          return `<button type="button" class="filter-tag ${isActive ? 'active' : ''}" role="tab" aria-selected="${isActive ? 'true' : 'false'}" data-filter="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</button>`;
        }).join('');
    }
  }

  // --- CARDS DE PRODUTO ---
  function createProductCardHTML(p) {
    const basePrice = Number(p.price || 0);
    const autoDiscount = MODULES_API ? MODULES_API.getProductAutomaticDiscount(p) : 0;
    const finalPrice = Math.max(0.5, basePrice - autoDiscount);
    const oldPriceNum = autoDiscount > 0 ? basePrice : Number(p.oldPrice || 0);

    const pixRule = MODULES_API ? MODULES_API.getActivePixDiscount() : null;
    const pixDiscountAmt = pixRule ? MODULES_API.calculateDiscountAmount(pixRule, finalPrice) : 0;
    const pixFinal = Math.max(0.5, finalPrice - pixDiscountAmt);

    const installmentsVal = finalPrice / 3;
    const badgeText = escapeHtml(p.badge || '3D').replace(' ', '<br>');
    const isOut = p.status === 'esgotado';
    const metaDetails = [p.dimensions, p.variants].filter(Boolean).join(' • ');
    const themeSvg = MODULES_API ? MODULES_API.renderThemeSvg(p.theme || 'cubo') : '';
    const safeImg = SEC.sanitizeImageUrl(p.image);
    const [imgW, imgH] = safeImg ? getImageDimensions(safeImg) : [605, 807];
    const altText = p.desc ? `${p.title} — ${p.desc}` : `${p.title} em impressão 3D`;
    const waProductMsg = `Olá! Tenho interesse na peça "${p.title}"${p.sku ? ` (${p.sku})` : ''} do Majú Lab 3D.`;
    const waProductUrl = buildWhatsAppUrl(CONFIG.whatsappPrimaryUrl, waProductMsg);

    return `
      <article class="product-card" data-category="${escapeHtml(p.category || 'geral')}" data-sku="${escapeHtml(p.sku || '')}" data-desc="${escapeHtml(p.desc || '')}">
        <div class="card-badge">${badgeText}</div>
        <div class="card-image-box">
          <div class="product-img-wrapper">
            ${safeImg
              ? `<img src="${escapeHtml(safeImg)}" class="product-real-img" alt="${escapeHtml(altText)}" width="${imgW}" height="${imgH}" loading="lazy">`
              : themeSvg}
          </div>
          <button
            type="button"
            class="quick-add-btn ${isOut ? 'is-out' : ''}"
            ${isOut ? 'disabled' : ''}
            data-action="add-to-cart"
            data-product-id="${Number(p.id)}">
            ${isOut ? 'Esgotado no Momento' : '+ Adicionar ao Carrinho'}
          </button>
        </div>
        <div class="card-content">
          ${p.sku ? `<span class="product-sku-tag">${escapeHtml(p.sku)}</span>` : ''}
          <h3 class="product-title">${escapeHtml(p.title)}</h3>
          ${metaDetails ? `<p class="product-meta-line">${escapeHtml(metaDetails)}</p>` : ''}
          <div class="price-box">
            ${oldPriceNum > finalPrice ? `<span class="old-price">${formatMoney(oldPriceNum)}</span>` : ''}
            <div class="current-price">${formatMoney(finalPrice)}</div>
            ${pixRule && pixDiscountAmt > 0 ? `<div class="pix-price"><strong>${formatMoney(pixFinal)}</strong> no Pix</div>` : ''}
            <div class="installments">3x de ${formatMoney(installmentsVal)} sem juros</div>
            <a href="${escapeHtml(waProductUrl)}" target="_blank" rel="noopener noreferrer" class="product-wa-link">
              Consultar no WhatsApp
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function loadAndRenderProducts() {
    renderDynamicCampaigns();
    renderDynamicCategories();

    state.products = (CATALOG_API && typeof CATALOG_API.getCatalog === 'function')
      ? CATALOG_API.getCatalog()
      : [];

    if (dom.aboutTotalItems) {
      dom.aboutTotalItems.textContent = String(state.products.length);
    }

    if (dom.carouselLancamentos) {
      const highlights = state.products.slice(0, 10);
      dom.carouselLancamentos.innerHTML = highlights.map(createProductCardHTML).join('');
    }

    if (dom.productsGrid) {
      dom.productsGrid.innerHTML = state.products.map(createProductCardHTML).join('');
      if (dom.catalogCountSubtitle) {
        dom.catalogCountSubtitle.textContent = `Explore ${state.products.length} criações do nosso catálogo digital`;
      }
      if (state.activeFilter !== 'all') {
        applyCategoryFilter(state.activeFilter, false);
      }
    }
  }

  // --- CARRINHO & DESCONTOS ---
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.cart = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      state.cart = [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch (e) {
      // ignora erro de armazenamento
    }
  }

  function calculateCartTotals() {
    const subtotal = state.cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    let discountAmount = 0;

    if (state.appliedCoupon && MODULES_API) {
      const check = MODULES_API.validateCoupon(state.appliedCoupon.code, subtotal);
      if (check.ok) {
        discountAmount = MODULES_API.calculateDiscountAmount(check.discount, subtotal);
      } else {
        state.appliedCoupon = null;
      }
    }

    const totalAfterCoupon = Math.max(0, subtotal - discountAmount);
    const pixRule = MODULES_API ? MODULES_API.getActivePixDiscount() : null;
    const pixDiscountAmt = pixRule ? MODULES_API.calculateDiscountAmount(pixRule, totalAfterCoupon) : 0;
    const pixTotal = Math.max(0, totalAfterCoupon - pixDiscountAmt);

    return { subtotal, discountAmount, totalAfterCoupon, pixRule, pixDiscountAmt, pixTotal };
  }

  function renderCart() {
    const totalItems = state.cart.reduce((acc, item) => acc + item.qty, 0);
    const totals = calculateCartTotals();

    if (dom.cartBadge) {
      dom.cartBadge.textContent = totalItems;
      dom.cartBadge.classList.add('bounce');
      setTimeout(() => dom.cartBadge.classList.remove('bounce'), 300);
    }
    if (dom.drawerCount) dom.drawerCount.textContent = totalItems;

    if (state.cart.length === 0) {
      if (dom.emptyCartMsg) dom.emptyCartMsg.classList.remove('is-hidden');
      if (dom.cartItemsList) dom.cartItemsList.innerHTML = '';
      if (dom.drawerFooter) dom.drawerFooter.classList.add('is-hidden');
      return;
    }

    if (dom.emptyCartMsg) dom.emptyCartMsg.classList.add('is-hidden');
    if (dom.drawerFooter) dom.drawerFooter.classList.remove('is-hidden');

    dom.cartItemsList.innerHTML = state.cart.map((item, index) => {
      const safeItemImg = SEC.sanitizeImageUrl(item.image);
      return `
      <div class="cart-item-row">
        <div class="cart-item-img">
          ${safeItemImg ? `<img src="${escapeHtml(safeItemImg)}" class="cart-item-photo" alt="${escapeHtml(item.title)}" width="52" height="52">` : `<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
            <polygon points="20,5 34,14 34,30 20,38 6,30 6,14" fill="#0B5364" opacity="0.25"/>
            <text x="20" y="24" font-size="12" font-family="Fredoka" text-anchor="middle" fill="#0B5364" font-weight="bold">3D</text>
          </svg>`}
        </div>
        <div class="cart-item-details">
          <h4 class="cart-item-title">${escapeHtml(item.title)}</h4>
          <div class="cart-item-price">${formatMoney(item.price)}</div>
          <div class="cart-item-qty">
            <button type="button" class="qty-btn" data-action="qty-dec" data-index="${index}" aria-label="Diminuir quantidade">-</button>
            <span>${item.qty}</span>
            <button type="button" class="qty-btn" data-action="qty-inc" data-index="${index}" aria-label="Aumentar quantidade">+</button>
            <button type="button" class="cart-item-remove" data-action="remove-item" data-index="${index}">Remover</button>
          </div>
        </div>
      </div>
    `;
    }).join('');

    if (dom.cartSubtotal) dom.cartSubtotal.textContent = formatMoney(totals.subtotal);
    if (dom.cartFinalTotal) dom.cartFinalTotal.textContent = formatMoney(totals.totalAfterCoupon);

    if (dom.cartDiscountLine && dom.cartDiscountAmount) {
      if (totals.discountAmount > 0) {
        dom.cartDiscountLine.classList.remove('is-hidden');
        dom.cartDiscountAmount.textContent = `- ${formatMoney(totals.discountAmount)}`;
      } else {
        dom.cartDiscountLine.classList.add('is-hidden');
      }
    }

    if (dom.appliedCouponInfo) {
      if (state.appliedCoupon) {
        dom.appliedCouponInfo.classList.remove('is-hidden');
        dom.appliedCouponInfo.innerHTML = `
          <span>Cupom <strong>${escapeHtml(state.appliedCoupon.code)}</strong> aplicado</span>
          <button type="button" data-action="remove-coupon">Remover</button>
        `;
      } else {
        dom.appliedCouponInfo.classList.add('is-hidden');
      }
    }

    if (dom.cartPixRow && dom.cartPixTotal && dom.cartPixLabel) {
      if (totals.pixRule && totals.pixDiscountAmt > 0) {
        dom.cartPixRow.classList.remove('is-hidden');
        dom.cartPixLabel.textContent = totals.pixRule.mode === 'percentual'
          ? `À vista no Pix (${totals.pixRule.value}% OFF):`
          : 'À vista no Pix:';
        dom.cartPixTotal.textContent = formatMoney(totals.pixTotal);
      } else {
        dom.cartPixRow.classList.add('is-hidden');
      }
    }
  }

  function applyCouponFromInput() {
    if (!MODULES_API || !dom.couponInput) return;
    const code = dom.couponInput.value.trim();
    const subtotal = state.cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    const res = MODULES_API.validateCoupon(code, subtotal);
    if (!res.ok) {
      showToast(res.message, 'info');
      return;
    }
    state.appliedCoupon = res.discount;
    dom.couponInput.value = '';
    renderCart();
    showToast(`Cupom ${res.discount.code} aplicado ao carrinho!`, 'success');
  }

  function removeCoupon() {
    state.appliedCoupon = null;
    renderCart();
    showToast('Cupom removido.', 'info');
  }

  function addToCartById(id) {
    const product = state.products.find(p => Number(p.id) === Number(id));
    if (!product) return;
    if (product.status === 'esgotado') {
      showToast(`"${product.title}" está esgotado no momento.`, 'info');
      return;
    }
    const autoDisc = MODULES_API ? MODULES_API.getProductAutomaticDiscount(product) : 0;
    const effectivePrice = Math.max(0.5, Number(product.price) - autoDisc);
    addToCart(product.title, effectivePrice, product.badge, product.image);
  }

  function addToCart(title, price, badge, image) {
    const existing = state.cart.find(item => item.title === title);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        id: Date.now(),
        title,
        price: Number(price),
        qty: 1,
        badge: badge || '',
        image: image || null
      });
    }

    saveCart();
    renderCart();
    openCart();
    showToast(`"${title}" adicionado ao carrinho!`, 'success');
  }

  function updateQty(index, change) {
    if (!state.cart[index]) return;
    state.cart[index].qty += change;
    if (state.cart[index].qty <= 0) {
      state.cart.splice(index, 1);
      showToast('Item removido do carrinho.', 'info');
    }
    saveCart();
    renderCart();
  }

  function removeFromCart(index) {
    if (!state.cart[index]) return;
    const removed = state.cart.splice(index, 1)[0];
    saveCart();
    renderCart();
    showToast(`"${removed.title}" removido.`, 'info');
  }

  function openCart() {
    if (dom.cartOverlay) dom.cartOverlay.classList.add('active');
    openDialog(dom.cartDrawer, dom.closeCartBtn);
  }

  function closeCart() {
    if (dom.cartOverlay) dom.cartOverlay.classList.remove('active');
    closeDialog(dom.cartDrawer);
  }

  function buildWhatsAppButtonsHtml(messageText) {
    const wa1 = buildWhatsAppUrl(CONFIG.whatsappPrimaryUrl, messageText);
    const wa2 = buildWhatsAppUrl(CONFIG.whatsappSecondaryUrl, messageText);
    const waIcon = `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 2.5C8.5 2.5 2.5 8.5 2.5 16c0 2.6.7 5 2 7.1L3 30l7.2-1.5c2 1.1 4.3 1.8 6.8 1.8 7.5 0 13.5-6 13.5-13.5S24.5 2.5 16 2.5zm0 24.5c-2.2 0-4.3-.6-6.1-1.7l-.4-.3-4.5.9 1-4.4-.3-.5c-1.2-1.9-1.9-4.1-1.9-6.4 0-6.6 5.4-12 12-12s12 5.4 12 12-5.4 12-12 12zm6.6-9c-.4-.2-2.1-1-2.4-1.2-.3-.1-.6-.2-.8.2-.3.4-1 1.2-1.2 1.5-.2.2-.5.3-.9.1-.4-.2-1.7-.6-3.2-2-1.2-1.1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8.2-.2.4-.4.5-.6.2-.2.3-.4.4-.6.1-.2.1-.4 0-.6-.1-.2-.8-2-1.2-2.7-.3-.7-.7-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.5 1.5-1.5 3.6 0 2.1 1.5 4.2 1.7 4.5.2.3 3 4.6 7.3 6.4 1 .4 1.8.7 2.4.9 1 .3 2 .3 2.7.2.8-.1 2.5-1 2.8-2 .4-.9.4-1.8.3-2-.1-.2-.4-.3-.8-.5z"/></svg>`;
    return `
      <div class="whatsapp-choice-list">
        <a href="${escapeHtml(wa1)}" target="_blank" rel="noopener noreferrer" class="whatsapp-choice-btn">
          ${waIcon}
          <span>
            <strong>Enviar no WhatsApp 1</strong>
            <small>${escapeHtml(CONFIG.phonePrimary || '(22) 99901-0771')}</small>
          </span>
        </a>
        <a href="${escapeHtml(wa2)}" target="_blank" rel="noopener noreferrer" class="whatsapp-choice-btn">
          ${waIcon}
          <span>
            <strong>Enviar no WhatsApp 2</strong>
            <small>${escapeHtml(CONFIG.phoneSecondary || '(22) 99767-4063')}</small>
          </span>
        </a>
      </div>
    `;
  }

  function showCheckoutError(msg) {
    if (!dom.checkoutErrorMsg) return;
    if (!msg) {
      dom.checkoutErrorMsg.classList.add('is-hidden');
      dom.checkoutErrorMsg.textContent = '';
    } else {
      dom.checkoutErrorMsg.classList.remove('is-hidden');
      dom.checkoutErrorMsg.textContent = msg;
    }
  }

  function openCheckoutModal() {
    if (state.cart.length === 0) return;
    const totals = calculateCartTotals();
    const draft = AUTH_API
      ? AUTH_API.saveOrderDraft({
          items: state.cart,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          total: totals.totalAfterCoupon,
          pixTotal: totals.pixTotal,
          couponCode: state.appliedCoupon ? state.appliedCoupon.code : ''
        })
      : null;

    if (dom.checkoutConfirmForm) {
      dom.checkoutConfirmForm.dataset.draftId = draft ? draft.draftId : '';
    }

    const session = AUTH_API ? AUTH_API.getSession() : null;
    const nameInput = document.getElementById('checkout-customer-name');
    const phoneInput = document.getElementById('checkout-customer-phone');
    const paySelect = document.getElementById('checkout-payment-method');
    const notesInput = document.getElementById('checkout-notes');
    const checkInput = document.getElementById('checkout-explicit-confirm');

    if (nameInput && !nameInput.value && session?.name) nameInput.value = session.name;
    if (phoneInput && !phoneInput.value && session?.phone) phoneInput.value = session.phone;
    if (paySelect) paySelect.value = 'pix';
    if (notesInput) notesInput.value = '';
    if (checkInput) checkInput.checked = false;
    showCheckoutError('');

    if (dom.checkoutSummaryBox) {
      const itemsHtml = state.cart.map(item =>
        `<li><span>${Number(item.qty)}x ${escapeHtml(item.title)}</span><strong>${formatMoney(item.price * item.qty)}</strong></li>`
      ).join('');
      const pixRow = (totals.pixRule && totals.pixDiscountAmt > 0)
        ? `<div class="checkout-summary-pix">No Pix: <strong>${formatMoney(totals.pixTotal)}</strong></div>`
        : '';
      dom.checkoutSummaryBox.innerHTML = `
        <ul>${itemsHtml}</ul>
        <div class="checkout-summary-total">
          <span>Total do pedido</span>
          <strong>${formatMoney(totals.totalAfterCoupon)}</strong>
        </div>
        ${pixRow}
      `;
    }

    closeCart();
    openDialog(dom.checkoutModalOverlay, nameInput || dom.closeCheckoutModalBtn);
  }

  function closeCheckoutModal() {
    closeDialog(dom.checkoutModalOverlay);
  }

  function handleCheckout() {
    if (state.cart.length === 0) {
      showToast('Seu carrinho está vazio.', 'info');
      return;
    }
    openCheckoutModal();
  }

  async function handleConfirmCheckoutSubmit() {
    if (state.cart.length === 0) {
      showCheckoutError('Seu carrinho está vazio.');
      return;
    }

    const submitBtn = dom.checkoutConfirmForm?.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Confirmando...';
    }

    const totals = calculateCartTotals();
    const customerName = document.getElementById('checkout-customer-name')?.value || '';
    const customerPhone = document.getElementById('checkout-customer-phone')?.value || '';
    const paymentMethod = document.getElementById('checkout-payment-method')?.value || 'pix';
    const notes = document.getElementById('checkout-notes')?.value || '';
    const explicitConfirmation = Boolean(document.getElementById('checkout-explicit-confirm')?.checked);
    const draftId = dom.checkoutConfirmForm?.dataset.draftId || '';

    let res = { ok: false, message: 'Módulo de pedidos indisponível.' };
    try {
      const fn = AUTH_API?.confirmOrderAsync || AUTH_API?.confirmOrder;
      res = fn
        ? await fn({
            draftId,
            items: state.cart,
            subtotal: totals.subtotal,
            discountAmount: totals.discountAmount,
            total: totals.totalAfterCoupon,
            pixTotal: totals.pixTotal,
            couponCode: state.appliedCoupon ? state.appliedCoupon.code : '',
            customerName,
            customerPhone,
            paymentMethod,
            notes,
            explicitConfirmation
          })
        : res;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirmar Pedido';
      }
    }

    if (!res.ok) {
      showCheckoutError(res.message);
      return;
    }

    const order = res.order;
    const payLabel = order.paymentMethod === 'cartao' ? 'Cartão (até 3x sem juros)' : 'Pix';
    const itemsLines = order.items.map(item =>
      `• ${item.qty}x ${item.title} (${formatMoney(item.price)})`
    ).join('\n');
    const couponLine = order.couponCode ? `\nCupom aplicado: ${order.couponCode}` : '';
    const notesLine = order.notes ? `\nObservações: ${order.notes}` : '';
    const waMessage =
      `Olá! Pedido confirmado no Majú Lab 3D:\n` +
      `Código: ${order.id}\n` +
      `Cliente: ${order.customerName} (${order.customerPhone})\n` +
      `Pagamento: ${payLabel}\n\n` +
      `${itemsLines}${couponLine}${notesLine}\n\n` +
      `Total: ${formatMoney(order.total)}` +
      (order.pixTotal < order.total ? ` (${formatMoney(order.pixTotal)} no Pix)` : '');

    state.cart = [];
    state.appliedCoupon = null;
    saveCart();
    renderCart();
    closeCheckoutModal();
    showToast(`Pedido ${order.id} confirmado!`, 'success');

    showInfoModal(
      'Pedido Confirmado!',
      `Seu pedido <strong>${escapeHtml(order.id)}</strong> foi validado em nome de <strong>${escapeHtml(order.customerName)}</strong>.<br><br>Agora clique abaixo para enviar o resumo pronto pelo WhatsApp e combinar o envio:` +
      buildWhatsAppButtonsHtml(waMessage)
    );
  }

  // --- CARROSSEL ---
  function initCarousel() {
    if (dom.prevLancamentos && dom.carouselLancamentos) {
      dom.prevLancamentos.addEventListener('click', () => {
        dom.carouselLancamentos.scrollBy({ left: -280, behavior: 'smooth' });
      });
    }

    if (dom.nextLancamentos && dom.carouselLancamentos) {
      dom.nextLancamentos.addEventListener('click', () => {
        dom.carouselLancamentos.scrollBy({ left: 280, behavior: 'smooth' });
      });
    }
  }

  // --- FILTRO DE CATEGORIAS ---
  function applyCategoryFilter(category, shouldScroll = true) {
    state.activeFilter = category;

    const tags = document.querySelectorAll('.filter-tag');
    tags.forEach(tag => {
      const isMatch = tag.getAttribute('data-filter') === category;
      tag.classList.toggle('active', isMatch);
      tag.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    if (dom.productsGrid) {
      const cards = dom.productsGrid.querySelectorAll('.product-card');
      let visibleCount = 0;
      cards.forEach(card => {
        const cardCat = card.getAttribute('data-category');
        if (category === 'all' || cardCat === category) {
          card.classList.remove('is-hidden');
          visibleCount++;
        } else {
          card.classList.add('is-hidden');
        }
      });

      if (dom.catalogCountSubtitle) {
        dom.catalogCountSubtitle.textContent = category === 'all'
          ? `Exibindo todos os ${visibleCount} produtos do catálogo`
          : `Exibindo ${visibleCount} produto(s) nesta categoria`;
      }
    }

    if (shouldScroll) {
      const targetSection = document.getElementById('produtos');
      if (targetSection) targetSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function filterCategory(category) {
    applyCategoryFilter(category, true);
  }

  // --- BUSCA RÁPIDA ---
  function handleSearch() {
    const term = dom.searchInput ? SEC.sanitizeText(dom.searchInput.value, 80).toLowerCase() : '';
    if (!term) {
      applyCategoryFilter('all', true);
      return;
    }

    if (!dom.productsGrid) return;
    const cards = dom.productsGrid.querySelectorAll('.product-card');
    let found = 0;

    cards.forEach(card => {
      const title = (card.querySelector('.product-title')?.textContent || '').toLowerCase();
      const sku = (card.getAttribute('data-sku') || '').toLowerCase();
      const desc = (card.getAttribute('data-desc') || '').toLowerCase();
      const cat = (card.getAttribute('data-category') || '').toLowerCase();
      if (title.includes(term) || sku.includes(term) || desc.includes(term) || cat.includes(term)) {
        card.classList.remove('is-hidden');
        found++;
      } else {
        card.classList.add('is-hidden');
      }
    });

    if (dom.catalogCountSubtitle) {
      dom.catalogCountSubtitle.textContent = `Busca por "${term}": ${found} criação(ões) encontrada(s)`;
    }
    showToast(`Busca por "${term}": ${found} criação(ões) encontrada(s).`, 'info');
    const targetSection = document.getElementById('produtos');
    if (targetSection) targetSection.scrollIntoView({ behavior: 'smooth' });
  }

  // --- BRIEFING DE ENCOMENDA PERSONALIZADA ---
  async function handleCustomOrderSubmit() {
    const rawName = SEC.sanitizeText(document.getElementById('custom-name')?.value, 80);
    const name = typeof SEC.formatPersonName === 'function' ? SEC.formatPersonName(rawName) : rawName;
    const theme = SEC.sanitizeText(document.getElementById('custom-theme')?.value, 160);
    const size = SEC.sanitizeText(document.getElementById('custom-size')?.value, 60);
    const deadline = SEC.sanitizeText(document.getElementById('custom-deadline')?.value, 80);
    const notes = SEC.sanitizeText(document.getElementById('custom-notes')?.value, 800);
    const refFile = SEC.sanitizeText(dom.customRefFile?.files?.[0]?.name, 120);

    if (!theme) {
      showToast('Informe o tema ou ideia desejada para o personalizado.', 'info');
      return;
    }

    if (SUPABASE_API && SUPABASE_API.isEnabled()) {
      await SUPABASE_API.submitCustomOrderRequest({
        customerName: name,
        theme,
        size,
        deadline,
        notes,
        referenceFilename: refFile
      });
    }

    const lines = [
      'Olá! Gostaria de solicitar um orçamento de peça personalizada no Majú Lab 3D:',
      name ? `• Nome: ${name}` : null,
      `• Tema / Ideia: ${theme}`,
      size ? `• Tamanho aproximado: ${size}` : null,
      deadline ? `• Prazo desejado: ${deadline}` : null,
      refFile ? `• Imagem de referência: ${refFile} (vou enviar na conversa)` : null,
      notes ? `• Cores e detalhes: ${notes}` : null
    ].filter(Boolean);

    const waMessage = lines.join('\n');
    showInfoModal(
      'Briefing Pronto para Envio',
      `<p>Preparamos o resumo da sua encomenda personalizada. Escolha um dos nossos WhatsApps para enviar${refFile ? ' e anexar a imagem <strong>' + escapeHtml(refFile) + '</strong>' : ''}:</p>` +
      buildWhatsAppButtonsHtml(waMessage)
    );
  }

  // --- AUTENTICAÇÃO E "ACESSAR MINHA CONTA" ---
  function syncAuthUI() {
    const session = AUTH_API ? AUTH_API.getSession() : null;
    const isAdminUser = Boolean(session && session.role === 'admin');

    if (dom.adminTopbarSlot) {
      dom.adminTopbarSlot.innerHTML = isAdminUser
        ? `<a href="admin.html" class="admin-topbar-link" title="Ir para o Painel Administrativo">Painel Admin</a>`
        : '';
    }

    if (dom.adminHeaderSlot) {
      dom.adminHeaderSlot.innerHTML = '';
    }

    if (session) {
      const firstName = session.name.split(' ')[0];
      if (dom.accountHeaderLabel) {
        dom.accountHeaderLabel.textContent = isAdminUser ? `Admin • ${firstName}` : `Olá, ${firstName}`;
      }
    } else if (dom.accountHeaderLabel) {
      dom.accountHeaderLabel.textContent = 'Acessar minha conta';
    }

    renderAccountModalView();
  }

  function showAuthError(msg) {
    if (!dom.authErrorMsg) return;
    if (!msg) {
      dom.authErrorMsg.classList.add('is-hidden');
      dom.authErrorMsg.textContent = '';
    } else {
      dom.authErrorMsg.classList.remove('is-hidden');
      dom.authErrorMsg.textContent = msg;
    }
  }

  function updatePasswordStrengthUI(password) {
    const meter = document.getElementById('reg-password-meter');
    const reqBadge = document.getElementById('reg-password-req');
    const strengthLabel = document.getElementById('reg-password-strength');
    if (!meter || !reqBadge || !strengthLabel) return;

    const val = String(password || '');
    const metMin = val.length >= 6;
    reqBadge.classList.toggle('is-met', metMin);

    if (!val) {
      meter.removeAttribute('data-level');
      strengthLabel.textContent = '';
      return;
    }

    let score = 0;
    if (metMin) score++;
    if (val.length >= 8 && /[A-Za-z]/.test(val) && /\d/.test(val)) score++;
    if (val.length >= 10 && /[^A-Za-z0-9]/.test(val)) score++;

    if (!metMin || score <= 1) {
      meter.setAttribute('data-level', metMin ? 'medium' : 'weak');
      strengthLabel.textContent = metMin ? 'Boa' : 'Curta';
    } else if (score === 2) {
      meter.setAttribute('data-level', 'medium');
      strengthLabel.textContent = 'Boa';
    } else {
      meter.setAttribute('data-level', 'strong');
      strengthLabel.textContent = 'Forte';
    }
  }

  function setInlineFieldFeedback(inputEl, feedbackEl, status, message = '') {
    if (inputEl) {
      inputEl.classList.toggle('is-invalid', status === 'error');
    }
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.classList.remove('is-error', 'is-valid', 'is-hidden');
    if (status === 'error') {
      feedbackEl.classList.add('is-error');
    } else if (status === 'valid') {
      feedbackEl.classList.add('is-valid');
    } else {
      feedbackEl.classList.add('is-hidden');
    }
  }

  function clearAuthModalInputs() {
    showAuthError('');
    if (dom.loginForm) dom.loginForm.reset();
    if (dom.registerForm) dom.registerForm.reset();

    ['login-password', 'reg-password'].forEach(id => {
      const inp = document.getElementById(id);
      if (inp) inp.type = 'password';
    });

    setInlineFieldFeedback(
      document.getElementById('reg-email'),
      document.getElementById('reg-email-feedback'),
      'clear'
    );
    setInlineFieldFeedback(
      document.getElementById('reg-phone'),
      document.getElementById('reg-phone-feedback'),
      'clear'
    );

    updatePasswordStrengthUI('');
    state.loginTurnstile?.reset();
    state.registerTurnstile?.reset();
  }

  function switchAuthTab(tab) {
    clearAuthModalInputs();
    if (tab === 'register') {
      if (dom.loginForm) dom.loginForm.classList.add('is-hidden');
      if (dom.registerForm) dom.registerForm.classList.remove('is-hidden');
      if (dom.tabLoginBtn) dom.tabLoginBtn.classList.remove('active');
      if (dom.tabRegisterBtn) dom.tabRegisterBtn.classList.add('active');
    } else {
      if (dom.loginForm) dom.loginForm.classList.remove('is-hidden');
      if (dom.registerForm) dom.registerForm.classList.add('is-hidden');
      if (dom.tabLoginBtn) dom.tabLoginBtn.classList.add('active');
      if (dom.tabRegisterBtn) dom.tabRegisterBtn.classList.remove('active');
    }
  }

  function renderAccountModalView() {
    const session = AUTH_API ? AUTH_API.getSession() : null;
    if (!dom.accountGuestView || !dom.accountLoggedView) return;

    if (!session) {
      dom.accountGuestView.classList.remove('is-hidden');
      dom.accountLoggedView.classList.add('is-hidden');
      return;
    }

    dom.accountGuestView.classList.add('is-hidden');
    dom.accountLoggedView.classList.remove('is-hidden');

    const isAdminUser = session.role === 'admin';
    if (dom.accountProfileBanner) {
      dom.accountProfileBanner.innerHTML = `
        <span class="account-role-pill ${isAdminUser ? 'role-admin' : 'role-customer'}">
          ${isAdminUser ? 'Administrador da Loja' : 'Cliente / Comprador'}
        </span>
        <div class="account-profile-name">${escapeHtml(session.name)}</div>
        <div class="account-profile-email">${escapeHtml(session.email)}</div>
      `;
    }

    if (dom.accountActionsStack) {
      dom.accountActionsStack.innerHTML = `
        ${isAdminUser ? `<a href="admin.html" class="btn-account-admin">Acessar Painel Administrativo</a>` : ''}
        <button type="button" class="btn-account-primary" data-action="close-account">
          ${isAdminUser ? 'Continuar Navegando na Loja' : 'Continuar Comprando'}
        </button>
        <button type="button" class="btn-account-logout" data-action="logout">
          Sair da Conta
        </button>
      `;
    }
  }

  function ensureStoreTurnstile() {
    if (typeof SEC.mountTurnstile !== 'function') return;
    if (!state.loginTurnstile) {
      state.loginTurnstile = SEC.mountTurnstile(document.getElementById('login-turnstile-container'));
    }
    if (!state.registerTurnstile) {
      state.registerTurnstile = SEC.mountTurnstile(document.getElementById('register-turnstile-container'));
    }
  }

  function openAccountModal() {
    clearAuthModalInputs();
    ensureStoreTurnstile();
    renderAccountModalView();
    openDialog(dom.accountModalOverlay, dom.closeAccountModalBtn);
  }

  function closeAccountModal() {
    clearAuthModalInputs();
    closeDialog(dom.accountModalOverlay);
  }

  async function handleLoginSubmit() {
    if (!AUTH_API) return;
    const identifier = SEC.sanitizeText(document.getElementById('login-identifier')?.value, 160);
    const password = document.getElementById('login-password')?.value || '';
    const rememberMe = Boolean(document.getElementById('login-remember')?.checked);
    const captchaToken = state.loginTurnstile?.enabled ? state.loginTurnstile.getToken() : undefined;

    if (state.loginTurnstile?.enabled && !captchaToken) {
      showAuthError('Complete a verificação de segurança antes de entrar.');
      return;
    }

    const fn = AUTH_API.loginAsync || AUTH_API.login;
    const res = await fn(identifier, password, captchaToken, rememberMe);

    if (!res.ok) {
      state.loginTurnstile?.reset();
      showAuthError(res.message);
      return;
    }

    clearAuthModalInputs();
    syncAuthUI();

    if (res.session.role === 'admin') {
      showToast(`Bem-vinda, ${res.session.name}! Redirecionando para o Painel Admin...`, 'success');
      setTimeout(() => {
        window.location.href = 'admin.html';
      }, 450);
    } else {
      showToast(`Bem-vindo(a), ${res.session.name}!`, 'success');
      renderAccountModalView();
    }
  }

  async function handleRegisterSubmit() {
    if (!AUTH_API) return;
    const rawName = SEC.sanitizeText(document.getElementById('reg-name')?.value, 120);
    const name = typeof SEC.formatPersonName === 'function' ? SEC.formatPersonName(rawName) : rawName;
    const rawEmail = SEC.sanitizeText(document.getElementById('reg-email')?.value, 160);
    const phone = SEC.sanitizeText(document.getElementById('reg-phone')?.value, 30);
    const password = document.getElementById('reg-password')?.value || '';
    const captchaToken = state.registerTurnstile?.enabled ? state.registerTurnstile.getToken() : undefined;

    let email = rawEmail.toLowerCase();
    if (typeof SEC.validateEmailAddress === 'function') {
      const emailCheck = SEC.validateEmailAddress(rawEmail);
      if (!emailCheck.ok) {
        showAuthError(emailCheck.message);
        setInlineFieldFeedback(
          document.getElementById('reg-email'),
          document.getElementById('reg-email-feedback'),
          'error',
          emailCheck.message
        );
        return;
      }
      email = emailCheck.email;
    }

    if (phone && typeof SEC.validateWhatsAppNumber === 'function') {
      const phoneCheck = SEC.validateWhatsAppNumber(phone, false);
      if (!phoneCheck.ok) {
        showAuthError(phoneCheck.message);
        setInlineFieldFeedback(
          document.getElementById('reg-phone'),
          document.getElementById('reg-phone-feedback'),
          'error',
          phoneCheck.message
        );
        return;
      }
    }

    if (state.registerTurnstile?.enabled && !captchaToken) {
      showAuthError('Complete a verificação de segurança antes de criar sua conta.');
      return;
    }

    const fn = AUTH_API.registerCustomerAsync || AUTH_API.registerCustomer;
    const res = await fn({ name, email, phone, password, captchaToken });
    if (!res.ok) {
      state.registerTurnstile?.reset();
      showAuthError(res.message);
      return;
    }

    clearAuthModalInputs();
    if (res.needsEmailConfirmation) {
      showToast(res.message, 'success');
      switchAuthTab('login');
      return;
    }

    syncAuthUI();
    showToast(`Conta criada com sucesso! Boas compras, ${res.session.name}.`, 'success');
  }

  async function handleLogout() {
    const fn = AUTH_API?.logoutAsync || AUTH_API?.logout;
    if (fn) await fn();
    syncAuthUI();
    closeAccountModal();
    showToast('Você saiu da sua conta.', 'info');
  }

  // --- MODAIS INFORMATIVOS E TOASTS ---
  function showInfoModal(title, content) {
    if (dom.modalTitle) dom.modalTitle.textContent = title;
    if (dom.modalBody) dom.modalBody.innerHTML = content;
    openDialog(dom.infoModalOverlay, dom.closeInfoModalBtn);
  }

  function closeInfoModal() {
    closeDialog(dom.infoModalOverlay);
  }

  function openCustomProjectsModal() {
    const target = document.getElementById('personalizados');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      const themeInput = document.getElementById('custom-theme');
      if (themeInput) themeInput.focus({ preventScroll: true });
    }
  }

  function showToast(message, type = 'info') {
    if (!dom.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✓' : 'i'}</span> <span>${escapeHtml(message)}</span>`;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-leaving');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  async function handleNewsletter(form) {
    const emailInput = form.querySelector('input[type="email"]');
    const rawEmail = emailInput ? emailInput.value.trim() : '';
    if (!rawEmail) return;

    let email = rawEmail.toLowerCase();
    if (typeof SEC.validateEmailAddress === 'function') {
      const emailCheck = SEC.validateEmailAddress(rawEmail);
      if (!emailCheck.ok) {
        showToast(emailCheck.message, 'error');
        emailInput?.focus();
        return;
      }
      email = emailCheck.email;
    }

    if (SUPABASE_API && SUPABASE_API.isEnabled()) {
      const sbRes = await SUPABASE_API.subscribeNewsletter(email);
      if (sbRes.ok) {
        form.reset();
        showToast(
          sbRes.alreadySubscribed
            ? `O e-mail ${email} já está cadastrado na nossa lista!`
            : `E-mail ${email} inscrito com sucesso no Supabase!`,
          'success'
        );
        return;
      }
    }

    if (CONFIG.newsletterEndpoint) {
      try {
        const res = await fetch(CONFIG.newsletterEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email })
        });
        if (res.ok) {
          showToast(`E-mail ${email} inscrito com sucesso!`, 'success');
          form.reset();
          return;
        }
      } catch (err) {
        // segue para alternativa via WhatsApp
      }
    }

    const waMessage = `Olá! Gostaria de receber novidades e lançamentos do Majú Lab 3D no meu e-mail: ${email}`;
    form.reset();
    showInfoModal(
      'Confirme sua inscrição no WhatsApp',
      `<p>Para garantir que você receba nossas coleções sazonais e lançamentos sem falhas, confirme o envio do seu e-mail <strong>${escapeHtml(email)}</strong> pelo WhatsApp:</p>` +
      buildWhatsAppButtonsHtml(waMessage)
    );
  }

  function initMobileMenu() {
    if (dom.mobileToggle && dom.mainNav) {
      dom.mobileToggle.addEventListener('click', () => {
        const isOpen = dom.mainNav.classList.toggle('open');
        dom.mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      dom.mainNav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          dom.mainNav.classList.remove('open');
          dom.mobileToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function initDelegatedEvents() {
    // Delegação para cards, filtros, campanhas e carrinho
    document.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.getAttribute('data-action');
        if (action === 'add-to-cart') {
          addToCartById(actionEl.getAttribute('data-product-id'));
          return;
        }
        if (action === 'filter-category') {
          filterCategory(actionEl.getAttribute('data-category') || 'all');
          return;
        }
        if (action === 'qty-dec') {
          updateQty(Number(actionEl.getAttribute('data-index')), -1);
          return;
        }
        if (action === 'qty-inc') {
          updateQty(Number(actionEl.getAttribute('data-index')), 1);
          return;
        }
        if (action === 'remove-item') {
          removeFromCart(Number(actionEl.getAttribute('data-index')));
          return;
        }
        if (action === 'remove-coupon') {
          removeCoupon();
          return;
        }
        if (action === 'close-account') {
          closeAccountModal();
          return;
        }
        if (action === 'logout') {
          handleLogout();
          return;
        }
      }

      const filterLink = e.target.closest('[data-filter]');
      if (filterLink) {
        const cat = filterLink.getAttribute('data-filter') || 'all';
        filterCategory(cat);
      }
    });
  }

  function initEvents() {
    if (dom.openCartBtn) dom.openCartBtn.addEventListener('click', openCart);
    if (dom.closeCartBtn) dom.closeCartBtn.addEventListener('click', closeCart);
    if (dom.cartOverlay) dom.cartOverlay.addEventListener('click', closeCart);
    if (dom.btnStartShopping) dom.btnStartShopping.addEventListener('click', closeCart);
    if (dom.couponApplyBtn) dom.couponApplyBtn.addEventListener('click', applyCouponFromInput);
    if (dom.checkoutBtn) dom.checkoutBtn.addEventListener('click', handleCheckout);

    if (dom.accountHeaderBtn) dom.accountHeaderBtn.addEventListener('click', openAccountModal);
    if (dom.closeAccountModalBtn) dom.closeAccountModalBtn.addEventListener('click', closeAccountModal);
    if (dom.tabLoginBtn) dom.tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
    if (dom.tabRegisterBtn) dom.tabRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
    if (dom.loginForm) {
      dom.loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleLoginSubmit();
      });
    }
    if (dom.registerForm) {
      dom.registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleRegisterSubmit();
      });
    }

    if (dom.closeInfoModalBtn) dom.closeInfoModalBtn.addEventListener('click', closeInfoModal);
    if (dom.confirmInfoModalBtn) dom.confirmInfoModalBtn.addEventListener('click', closeInfoModal);
    if (dom.closeCheckoutModalBtn) dom.closeCheckoutModalBtn.addEventListener('click', closeCheckoutModal);
    if (dom.cancelCheckoutBtn) {
      dom.cancelCheckoutBtn.addEventListener('click', () => {
        closeCheckoutModal();
        openCart();
      });
    }
    if (dom.checkoutConfirmForm) {
      dom.checkoutConfirmForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleConfirmCheckoutSubmit();
      });
    }

    if (dom.searchForm) {
      dom.searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSearch();
      });
    }

    if (dom.customOrderForm) {
      dom.customOrderForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleCustomOrderSubmit();
      });
    }

    if (dom.customRefFile && dom.customRefHint) {
      dom.customRefFile.addEventListener('change', () => {
        const file = dom.customRefFile.files?.[0];
        dom.customRefHint.textContent = file
          ? `Arquivo selecionado: "${file.name}". Lembre-se de enviá-lo no chat do WhatsApp após abrir a conversa.`
          : 'Ao abrir o WhatsApp, anexe a imagem selecionada diretamente na conversa.';
      });
    }

    if (dom.newsletterForm) {
      dom.newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleNewsletter(dom.newsletterForm);
      });
    }

    if (dom.infoModalOverlay) {
      dom.infoModalOverlay.addEventListener('click', (e) => {
        if (e.target === dom.infoModalOverlay) closeInfoModal();
      });
    }

    if (dom.accountModalOverlay) {
      dom.accountModalOverlay.addEventListener('click', (e) => {
        if (e.target === dom.accountModalOverlay) closeAccountModal();
      });
    }

    if (dom.checkoutModalOverlay) {
      dom.checkoutModalOverlay.addEventListener('click', (e) => {
        if (e.target === dom.checkoutModalOverlay) closeCheckoutModal();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCart();
        closeInfoModal();
        closeAccountModal();
        closeCheckoutModal();
        if (dom.mainNav && dom.mainNav.classList.contains('open')) {
          dom.mainNav.classList.remove('open');
          if (dom.mobileToggle) dom.mobileToggle.setAttribute('aria-expanded', 'false');
        }
        return;
      }
      handleDialogFocusTrap(e);
    });

    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (
        (CATALOG_API && e.key === CATALOG_API.STORAGE_KEY) ||
        (MODULES_API && Object.values(MODULES_API.KEYS).includes(e.key))
      ) {
        loadAndRenderProducts();
        renderCart();
      }
      if (AUTH_API && e.key === AUTH_API.SESSION_KEY) {
        syncAuthUI();
      }
    });

    const regPasswordEl = document.getElementById('reg-password');
    if (regPasswordEl) {
      regPasswordEl.addEventListener('input', (e) => {
        updatePasswordStrengthUI(e.target.value);
      });
    }

    document.querySelectorAll('[data-toggle-password]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-password');
        const inp = targetId ? document.getElementById(targetId) : null;
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
    });

    const regEmailEl = document.getElementById('reg-email');
    const regEmailFeedbackEl = document.getElementById('reg-email-feedback');
    if (regEmailEl) {
      const validateRegEmail = (showValidMsg) => {
        const val = regEmailEl.value.trim();
        if (!val) {
          setInlineFieldFeedback(regEmailEl, regEmailFeedbackEl, 'clear');
          return;
        }
        if (typeof SEC.validateEmailAddress === 'function') {
          const check = SEC.validateEmailAddress(val);
          if (!check.ok) {
            setInlineFieldFeedback(regEmailEl, regEmailFeedbackEl, 'error', check.message);
          } else {
            setInlineFieldFeedback(
              regEmailEl,
              regEmailFeedbackEl,
              showValidMsg ? 'valid' : 'clear',
              showValidMsg ? 'E-mail válido' : ''
            );
          }
        }
      };

      regEmailEl.addEventListener('input', () => {
        if (regEmailEl.classList.contains('is-invalid')) {
          validateRegEmail(true);
        } else {
          setInlineFieldFeedback(regEmailEl, regEmailFeedbackEl, 'clear');
        }
      });
      regEmailEl.addEventListener('blur', () => validateRegEmail(false));
    }

    const regPhoneEl = document.getElementById('reg-phone');
    const regPhoneFeedbackEl = document.getElementById('reg-phone-feedback');
    if (regPhoneEl) {
      const validateRegPhone = (showValidMsg) => {
        const val = regPhoneEl.value.trim();
        if (!val) {
          setInlineFieldFeedback(regPhoneEl, regPhoneFeedbackEl, 'clear');
          return;
        }
        if (typeof SEC.validateWhatsAppNumber === 'function') {
          const check = SEC.validateWhatsAppNumber(val, false);
          if (!check.ok) {
            setInlineFieldFeedback(regPhoneEl, regPhoneFeedbackEl, 'error', check.message);
          } else {
            setInlineFieldFeedback(
              regPhoneEl,
              regPhoneFeedbackEl,
              showValidMsg ? 'valid' : 'clear',
              showValidMsg ? 'WhatsApp no formato válido' : ''
            );
          }
        }
      };

      regPhoneEl.addEventListener('input', () => {
        if (typeof SEC.formatWhatsAppInput === 'function') {
          regPhoneEl.value = SEC.formatWhatsAppInput(regPhoneEl.value);
        }
        if (regPhoneEl.value.replace(/\D/g, '').length >= 11) {
          validateRegPhone(true);
        } else {
          setInlineFieldFeedback(regPhoneEl, regPhoneFeedbackEl, 'clear');
        }
      });
      regPhoneEl.addEventListener('blur', () => validateRegPhone(false));
    }

    const checkoutPhoneEl = document.getElementById('checkout-customer-phone');
    if (checkoutPhoneEl) {
      checkoutPhoneEl.addEventListener('input', () => {
        if (typeof SEC.formatWhatsAppInput === 'function') {
          checkoutPhoneEl.value = SEC.formatWhatsAppInput(checkoutPhoneEl.value);
        }
      });
    }

    window.addEventListener('pagehide', clearAuthModalInputs);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) clearAuthModalInputs();
    });

    initDelegatedEvents();
    initCarousel();
    initMobileMenu();
    loadCart();
    loadAndRenderProducts();
    renderCart();
    syncAuthUI();

    if (AUTH_API && typeof AUTH_API.initSession === 'function') {
      AUTH_API.initSession((_session, meta) => {
        syncAuthUI();
        if (meta && meta.expired) {
          showToast('Sua sessão expirou por segurança. Faça login novamente.', 'info');
        }
      }).then(() => syncAuthUI());
    }

    if (SUPABASE_API && SUPABASE_API.isEnabled()) {
      Promise.all([
        CATALOG_API?.syncFromSupabase ? CATALOG_API.syncFromSupabase(false) : Promise.resolve(),
        MODULES_API?.syncFromSupabase ? MODULES_API.syncFromSupabase() : Promise.resolve()
      ]).then(() => {
        loadAndRenderProducts();
        renderCart();
      });
    }
  }

  window.majuApp = {
    addToCart,
    addToCartById,
    updateQty,
    removeFromCart,
    openCart,
    closeCart,
    applyCouponFromInput,
    removeCoupon,
    handleCheckout,
    filterCategory,
    handleSearch,
    showInfoModal,
    closeInfoModal,
    openAccountModal,
    closeAccountModal,
    switchAuthTab,
    handleLoginSubmit,
    handleRegisterSubmit,
    handleLogout,
    openCustomProjectsModal,
    handleNewsletter,
    showToast,
    loadAndRenderProducts
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEvents);
  } else {
    initEvents();
  }

})();
