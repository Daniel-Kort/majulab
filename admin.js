/**
 * MAJÚ LAB 3D - PAINEL DO LOJISTA (PROTEGIDO POR RBAC)
 * Gerenciamento completo de Produtos, Categorias, Campanhas e Descontos.
 */

(function () {
  'use strict';

  const CATALOG_API = window.MAJU_CATALOG_DATA;
  const MODULES_API = window.MAJU_MODULES;
  const AUTH_API = window.MAJU_AUTH;
  const SUPABASE_API = window.MAJU_SUPABASE;
  const CONFIG = window.MAJU_CONFIG || {};
  const SEC = window.MAJU_SECURITY || {
    escapeHtml: (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    sanitizeText: (t, n = 500) => String(t || '').trim().slice(0, n),
    sanitizeHexColor: (c, fb = '#0B5364') => (/^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : fb),
    sanitizeImageUrl: (u) => String(u || '').trim(),
    sanitizeId: (id) => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  };

  let products = [];
  let deleteTargetId = null;
  let currentUploadedImage = null;
  let currentView = 'products';
  let categoryOpenedFromProduct = false;
  let eventsInitialized = false;
  let adminTurnstile = null;

  function escapeHtml(text) {
    return SEC.escapeHtml(text);
  }

  function formatMoney(amount) {
    return Number(amount || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  // --- PROTEÇÃO DE ROTA E ESTADO ---
  function assertAdminAccess() {
    if (!AUTH_API) return false;
    const guard = AUTH_API.requireAdminOrBlock();
    applyRouteGate(guard);
    return guard.allowed;
  }

  function applyRouteGate(guardResult) {
    const gateEl = document.getElementById('admin-auth-gate');
    const layoutEl = document.getElementById('admin-layout');
    const titleEl = document.getElementById('auth-gate-title');
    const subtitleEl = document.getElementById('auth-gate-subtitle');
    const errorEl = document.getElementById('auth-gate-error');
    const formEl = document.getElementById('admin-gate-form');
    const forbiddenEl = document.getElementById('auth-gate-forbidden-actions');

    if (guardResult.allowed) {
      if (gateEl) gateEl.style.display = 'none';
      if (layoutEl) layoutEl.style.display = 'flex';
      const userNameEl = document.getElementById('admin-user-name');
      if (userNameEl && guardResult.session) {
        userNameEl.textContent = guardResult.session.name;
      }
      return true;
    }

    if (layoutEl) layoutEl.style.display = 'none';
    if (gateEl) gateEl.style.display = 'flex';

    if (guardResult.reason === 'forbidden') {
      if (titleEl) titleEl.textContent = 'Acesso Negado (403)';
      if (subtitleEl) {
        subtitleEl.textContent = `A conta "${guardResult.session.name}" possui perfil Cliente / Comprador e não tem permissão para acessar o Painel Administrativo.`;
      }
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.textContent = 'Redirecionando para a experiência da loja...';
      }
      if (formEl) formEl.style.display = 'none';
      if (forbiddenEl) forbiddenEl.style.display = 'block';
      setTimeout(() => {
        window.location.replace('index.html');
      }, 2200);
    } else {
      if (titleEl) titleEl.textContent = 'Área Administrativa Restrita';
      if (subtitleEl) subtitleEl.textContent = 'Faça login com uma conta de Administrador para gerenciar o catálogo da loja.';
      if (formEl) formEl.style.display = 'flex';
      if (forbiddenEl) forbiddenEl.style.display = 'none';
    }
    return false;
  }

  function initAdminTurnstile() {
    if (adminTurnstile || typeof SEC.mountTurnstile !== 'function') return;
    adminTurnstile = SEC.mountTurnstile(document.getElementById('admin-turnstile-container'));
  }

  function clearGateForm() {
    document.getElementById('admin-gate-form')?.reset();
    const errEl = document.getElementById('auth-gate-error');
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }
    adminTurnstile?.reset();
  }

  async function handleGateLogin() {
    if (!AUTH_API) return;
    const idVal = SEC.sanitizeText(document.getElementById('gate-identifier')?.value, 160);
    const passVal = document.getElementById('gate-password')?.value || '';
    const rememberMe = Boolean(document.getElementById('gate-remember')?.checked);
    const errorEl = document.getElementById('auth-gate-error');
    const submitBtn = document.querySelector('#admin-gate-form button[type="submit"]');
    const captchaToken = adminTurnstile?.enabled ? adminTurnstile.getToken() : undefined;

    if (adminTurnstile?.enabled && !captchaToken) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.textContent = 'Complete a verificação de segurança antes de entrar.';
      }
      return;
    }

    if (errorEl) errorEl.style.display = 'none';

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verificando...';
    }

    try {
      const fn = AUTH_API.loginAsync || AUTH_API.login;
      const res = await fn.call(AUTH_API, idVal, passVal, captchaToken, rememberMe);
      if (!res.ok) {
        adminTurnstile?.reset();
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.textContent = res.message || 'E-mail ou senha inválidos.';
        }
        return;
      }

      if (res.session.role !== 'admin') {
        clearGateForm();
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.textContent = 'Esta conta pertence ao perfil Cliente / Comprador. Redirecionando para a loja...';
        }
        setTimeout(() => {
          window.location.replace('index.html');
        }, 1200);
        return;
      }

      clearGateForm();
      assertAdminAccess();
      loadAllData();
      initEvents();
    } catch (err) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.textContent = 'Erro ao processar login: ' + (err.message || 'Tente novamente.');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Entrar no Painel Admin';
      }
    }
  }

  async function handleLogout() {
    clearGateForm();
    const fn = AUTH_API?.logoutAsync || AUTH_API?.logout;
    if (fn) await fn();
    window.location.href = 'index.html';
  }

  // --- TROCA DE ABAS / MÓDULOS ---
  function switchView(viewName) {
    if (!assertAdminAccess()) return;
    currentView = viewName;

    document.querySelectorAll('.admin-sidebar .nav-item[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    document.querySelectorAll('.admin-view').forEach(sec => {
      sec.style.display = sec.id === `view-${viewName}` ? 'block' : 'none';
    });

    const pageTitle = document.getElementById('admin-page-title');
    const actionBtnLabel = document.getElementById('btn-topbar-primary-label');

    const viewMeta = {
      products: { title: 'Catálogo e Cadastro de Produtos', btn: 'Novo Produto 3D' },
      orders: { title: 'Gerenciamento de Pedidos Confirmados', btn: 'Atualizar Pedidos' },
      categories: { title: 'Gerenciamento de Categorias', btn: 'Nova Categoria' },
      campaigns: { title: 'Campanhas Promocionais', btn: 'Nova Campanha' },
      discounts: { title: 'Descontos e Cupons', btn: 'Novo Desconto' }
    };

    const meta = viewMeta[viewName] || viewMeta.products;
    if (pageTitle) pageTitle.textContent = meta.title;
    if (actionBtnLabel) actionBtnLabel.textContent = meta.btn;

    document.getElementById('admin-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('active');

    if (viewName === 'orders') renderOrdersTable();
    if (viewName === 'categories') renderCategoriesTable();
    if (viewName === 'campaigns') renderCampaignsTable();
    if (viewName === 'discounts') renderDiscountsTable();
    if (viewName === 'products') renderTable();
  }

  function handleTopbarPrimaryAction() {
    if (currentView === 'orders') {
      renderOrdersTable();
      updateKPIs();
      showToast('Lista de pedidos confirmados atualizada.', 'info');
      return;
    }
    if (currentView === 'categories') return openCategoryModal(false);
    if (currentView === 'campaigns') return openCampaignModal();
    if (currentView === 'discounts') return openDiscountModal();
    return openCreateModal();
  }

  // --- DROPDOWNS DINÂMICOS (CATEGORIAS) ---
  function populateCategorySelects(selectedValue) {
    if (!MODULES_API) return;
    const categories = MODULES_API.getCategories();

    const filterSel = document.getElementById('filter-category-select');
    if (filterSel) {
      const prev = filterSel.value || 'all';
      filterSel.innerHTML = `<option value="all">Todas as Categorias</option>` +
        categories.map(c => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join('');
      filterSel.value = categories.some(c => c.slug === prev) ? prev : 'all';
    }

    const formSel = document.getElementById('form-category');
    if (formSel) {
      const target = selectedValue || formSel.value || categories[0]?.slug || 'geral';
      formSel.innerHTML = categories.map(c =>
        `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`
      ).join('');
      formSel.value = categories.some(c => c.slug === target) ? target : (categories[0]?.slug || 'geral');
    }

    const cmpSel = document.getElementById('cmp-form-category');
    if (cmpSel) {
      const prevCmp = cmpSel.value || 'all';
      cmpSel.innerHTML = `<option value="all">Todas as Categorias</option>` +
        categories.map(c => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`).join('');
      cmpSel.value = categories.some(c => c.slug === prevCmp) ? prevCmp : 'all';
    }

    const dscSel = document.getElementById('dsc-form-category');
    if (dscSel) {
      const prevDsc = dscSel.value || (categories[0]?.slug || 'geral');
      dscSel.innerHTML = categories.map(c =>
        `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`
      ).join('');
      dscSel.value = categories.some(c => c.slug === prevDsc) ? prevDsc : (categories[0]?.slug || 'geral');
    }
  }

  // --- CARREGAMENTO & PERSISTÊNCIA DE PRODUTOS ---
  function setFormImage(imageDataOrPath) {
    const safeUrl = SEC.sanitizeImageUrl(imageDataOrPath);
    currentUploadedImage = safeUrl || null;
    const prompt = document.getElementById('dropzone-prompt');
    const previewBox = document.getElementById('form-image-preview-box');
    const previewImg = document.getElementById('form-preview-img');

    if (safeUrl) {
      if (previewImg) previewImg.src = safeUrl;
      if (prompt) prompt.style.display = 'none';
      if (previewBox) previewBox.style.display = 'flex';
    } else {
      if (previewImg) previewImg.src = '';
      if (prompt) prompt.style.display = 'flex';
      if (previewBox) previewBox.style.display = 'none';
      const fileInput = document.getElementById('form-image-file');
      if (fileInput) fileInput.value = '';
    }
    updateLivePreview();
  }

  function updateSupabaseStatusBadge() {
    const badge = document.getElementById('supabase-status-badge');
    if (!badge) return;
    if (SUPABASE_API && SUPABASE_API.isEnabled()) {
      badge.textContent = 'Supabase Conectado';
      badge.classList.add('is-online');
    } else {
      badge.textContent = 'Modo Local';
      badge.classList.remove('is-online');
    }
  }

  async function loadAllData() {
    if (!assertAdminAccess()) return;
    updateSupabaseStatusBadge();
    products = CATALOG_API ? CATALOG_API.getCatalog() : [];
    populateCategorySelects();
    renderTable();
    renderOrdersTable();
    renderCategoriesTable();
    renderCampaignsTable();
    renderDiscountsTable();
    updateKPIs();

    if (SUPABASE_API && SUPABASE_API.isEnabled()) {
      const [remoteProducts] = await Promise.all([
        CATALOG_API?.syncFromSupabase ? CATALOG_API.syncFromSupabase(true) : Promise.resolve(null),
        MODULES_API?.syncFromSupabase ? MODULES_API.syncFromSupabase() : Promise.resolve(null),
        AUTH_API?.getConfirmedOrdersAsync ? AUTH_API.getConfirmedOrdersAsync() : Promise.resolve(null)
      ]);
      if (Array.isArray(remoteProducts)) {
        products = remoteProducts;
      }
      populateCategorySelects();
      renderTable();
      renderOrdersTable();
      renderCategoriesTable();
      renderCampaignsTable();
      renderDiscountsTable();
      updateKPIs();
    }
  }

  function saveProducts() {
    if (!assertAdminAccess()) return;
    if (CATALOG_API) CATALOG_API.saveCatalog(products);
    renderTable();
    updateKPIs();
  }

  function getStatusBadge(status) {
    switch (status) {
      case 'pronta_entrega':
        return `<span class="status-pill status-pronta">Pronta Entrega</span>`;
      case 'sob_encomenda':
        return `<span class="status-pill status-encomenda">Sob Encomenda</span>`;
      case 'esgotado':
        return `<span class="status-pill status-esgotado">Esgotado</span>`;
      default:
        return `<span class="status-pill">${escapeHtml(status)}</span>`;
    }
  }

  // --- RENDERIZAÇÃO DA TABELA DE PRODUTOS ---
  function renderTable() {
    const tbody = document.getElementById('products-table-body');
    const emptyState = document.getElementById('empty-table-state');
    const countLabel = document.getElementById('table-count-label');
    const searchVal = (document.getElementById('admin-search-input')?.value || '').trim().toLowerCase();
    const catVal = document.getElementById('filter-category-select')?.value || 'all';
    const statusVal = document.getElementById('filter-status-select')?.value || 'all';

    const filtered = products.filter(p => {
      const matchSearch =
        (p.title && p.title.toLowerCase().includes(searchVal)) ||
        (p.sku && p.sku.toLowerCase().includes(searchVal)) ||
        (p.filament && p.filament.toLowerCase().includes(searchVal)) ||
        (p.variants && p.variants.toLowerCase().includes(searchVal));
      const matchCat = catVal === 'all' || p.category === catVal;
      const matchStatus = statusVal === 'all' || p.status === statusVal;
      return matchSearch && matchCat && matchStatus;
    });

    if (countLabel) {
      countLabel.textContent = `Exibindo ${filtered.length} de ${products.length} produto(s)`;
    }

    if (filtered.length === 0) {
      if (tbody) tbody.innerHTML = '';
      if (emptyState) emptyState.style.display = 'flex';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    tbody.innerHTML = filtered.map(p => {
      const priceNum = Number(p.price || 0);
      const oldPriceNum = Number(p.oldPrice || 0);
      const safeImg = SEC.sanitizeImageUrl(p.image);
      const iconContent = safeImg
        ? `<img src="${escapeHtml(safeImg)}" alt="${escapeHtml(p.title)}">`
        : (MODULES_API ? MODULES_API.renderThemeSvg(p.theme || 'cubo', 36) : '');

      const subInfo = [p.sku, p.dimensions || p.variants || p.filament].filter(Boolean).join(' • ');
      const catName = MODULES_API ? MODULES_API.getCategoryName(p.category) : p.category;

      return `
        <tr>
          <td class="td-media-cell" data-label="Foto">
            <div class="table-product-icon">${iconContent}</div>
          </td>
          <td class="td-title-cell" data-label="Peça 3D / SKU">
            <div class="table-product-title">${escapeHtml(p.title)}</div>
            <div class="table-product-sub">${escapeHtml(subInfo || 'PLA Premium')}</div>
          </td>
          <td data-label="Categoria">
            <span class="badge-category">${escapeHtml(catName)}</span>
          </td>
          <td data-label="Preço Anterior">
            <span class="price-normal">${oldPriceNum > priceNum ? formatMoney(oldPriceNum) : '-'}</span>
          </td>
          <td data-label="Preço Venda">
            <span class="price-promo">${formatMoney(priceNum)}</span>
          </td>
          <td data-label="Selo">
            <span class="badge-pill">${escapeHtml(p.badge || '3D')}</span>
          </td>
          <td data-label="Status">
            ${getStatusBadge(p.status || 'pronta_entrega')}
          </td>
          <td class="td-actions-cell" data-label="Ações">
            <div class="action-buttons-group">
              <button type="button" class="action-btn edit-btn" onclick="window.adminApp.openEditModal(${Number(p.id)})" title="Editar Produto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="action-btn delete-btn" onclick="window.adminApp.openDeleteModal(${Number(p.id)})" title="Excluir Produto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // --- KPIS ---
  function updateKPIs() {
    const totalEl = document.getElementById('kpi-total-products');
    const avgEl = document.getElementById('kpi-avg-price');
    const catEl = document.getElementById('kpi-total-categories');
    const catNoteEl = document.getElementById('kpi-categories-note');
    const navCatBadge = document.getElementById('nav-categories-badge');
    const navOrdersBadge = document.getElementById('nav-orders-badge');
    const cmpEl = document.getElementById('kpi-active-campaigns');
    const cmpNoteEl = document.getElementById('kpi-campaign-note');
    const dscEl = document.getElementById('kpi-active-discounts');

    if (totalEl) totalEl.textContent = products.length;

    if (avgEl) {
      const avg = products.length > 0
        ? products.reduce((acc, p) => acc + Number(p.price || 0), 0) / products.length
        : 0;
      avgEl.textContent = formatMoney(avg);
    }

    if (MODULES_API) {
      const cats = MODULES_API.getCategories();
      const activeCampaigns = MODULES_API.getActiveCampaigns();
      const activeDiscounts = MODULES_API.getActiveDiscounts();

      if (catEl) catEl.textContent = String(cats.length);
      if (catNoteEl) {
        catNoteEl.textContent = `${cats.length} categoria(s) ativa(s) na loja`;
      }
      if (navCatBadge) navCatBadge.textContent = String(cats.length);
      if (cmpEl) cmpEl.textContent = activeCampaigns.length;
      if (cmpNoteEl) {
        cmpNoteEl.textContent = activeCampaigns.length > 0
          ? activeCampaigns[0].title
          : 'Nenhuma campanha ativa';
      }
      if (dscEl) dscEl.textContent = activeDiscounts.length;
    }

    if (AUTH_API && navOrdersBadge) {
      const confirmedOrders = AUTH_API.getConfirmedOrders();
      navOrdersBadge.textContent = String(confirmedOrders.length);
    }
  }

  // --- PRÉ-VISUALIZAÇÃO AO VIVO ---
  function updateLivePreview() {
    const titleVal = document.getElementById('form-title')?.value || 'Nome da Peça 3D';
    const oldPriceVal = parseFloat(document.getElementById('form-old-price')?.value) || 0;
    const priceVal = parseFloat(document.getElementById('form-price')?.value) || 0;
    const badgeVal = document.getElementById('form-badge')?.value || '3D';

    const previewBadge = document.getElementById('preview-badge');
    const previewTitle = document.getElementById('preview-title');
    const previewOldPrice = document.getElementById('preview-old-price');
    const previewPrice = document.getElementById('preview-price');
    const previewInstallments = document.getElementById('preview-installments');
    const previewIconContainer = document.getElementById('preview-icon-container');

    if (previewTitle) previewTitle.textContent = titleVal;
    if (previewBadge) previewBadge.innerHTML = escapeHtml(badgeVal).replace(' ', '<br>');
    if (previewOldPrice) previewOldPrice.textContent = oldPriceVal > priceVal ? formatMoney(oldPriceVal) : '';
    if (previewPrice) previewPrice.textContent = formatMoney(priceVal);
    if (previewInstallments) previewInstallments.textContent = `3x de ${formatMoney(priceVal / 3)} sem juros`;
    if (previewIconContainer) {
      const safePreview = SEC.sanitizeImageUrl(currentUploadedImage);
      if (safePreview) {
        previewIconContainer.innerHTML = `<img src="${escapeHtml(safePreview)}" class="product-real-img" alt="Foto da Peça 3D">`;
      } else {
        previewIconContainer.innerHTML = `<div style="font-size:0.75rem;color:#7A949E;text-align:center;padding:12px;font-weight:600;">Foto obrigatória</div>`;
      }
    }
  }

  // --- CRUD PRODUTOS ---
  function openCreateModal() {
    if (!assertAdminAccess()) return;
    document.getElementById('product-form').reset();
    document.getElementById('form-product-id').value = '';
    document.getElementById('modal-form-title').textContent = 'Cadastrar Nova Criação 3D';
    document.getElementById('btn-save-product').textContent = 'Cadastrar Produto';

    populateCategorySelects();

    document.getElementById('form-sku').value = 'ML3D-CAT-' + String(products.length + 1).padStart(2, '0');
    document.getElementById('form-old-price').value = '';
    document.getElementById('form-price').value = '39.90';
    document.getElementById('form-badge').value = 'NOVO';

    setFormImage(null);
    document.getElementById('product-modal-overlay').classList.add('active');
  }

  function openEditModal(id) {
    if (!assertAdminAccess()) return;
    const product = products.find(p => Number(p.id) === Number(id));
    if (!product) return;

    document.getElementById('form-product-id').value = product.id;
    document.getElementById('modal-form-title').textContent = 'Editar Produto 3D';
    document.getElementById('btn-save-product').textContent = 'Salvar Alterações';

    populateCategorySelects(product.category || 'geral');

    document.getElementById('form-title').value = product.title || '';
    document.getElementById('form-sku').value = product.sku || '';
    document.getElementById('form-status').value = product.status || 'pronta_entrega';
    document.getElementById('form-old-price').value = product.oldPrice || '';
    document.getElementById('form-price').value = product.price || '';
    document.getElementById('form-badge').value = product.badge || '';
    document.getElementById('form-filament').value = product.filament || '';
    document.getElementById('form-variants').value = product.variants || '';
    document.getElementById('form-dimensions').value = product.dimensions || '';
    document.getElementById('form-description').value = product.desc || '';

    setFormImage(product.image || null);
    document.getElementById('product-modal-overlay').classList.add('active');
  }

  function closeModal() {
    document.getElementById('product-modal-overlay')?.classList.remove('active');
  }

  async function handleFormSubmit() {
    if (!assertAdminAccess()) return;
    const idVal = document.getElementById('form-product-id').value;
    const title = document.getElementById('form-title').value.trim();
    const sku = document.getElementById('form-sku').value.trim();
    const category = document.getElementById('form-category').value;
    const status = document.getElementById('form-status').value;
    const oldPrice = parseFloat(document.getElementById('form-old-price').value) || 0;
    const price = parseFloat(document.getElementById('form-price').value) || 0;
    const badge = document.getElementById('form-badge').value.trim() || '3D';
    const filament = document.getElementById('form-filament').value.trim() || 'PLA de fonte renovável';
    const variants = document.getElementById('form-variants').value.trim();
    const dimensions = document.getElementById('form-dimensions').value.trim();
    const desc = document.getElementById('form-description').value.trim();

    if (!title || price <= 0) {
      showToast('Preencha o nome do produto e um valor válido.', 'error');
      return;
    }

    if (!currentUploadedImage) {
      showToast('É obrigatório carregar uma foto do produto para salvar.', 'error');
      document.getElementById('upload-dropzone')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    let savedProduct = null;
    if (idVal) {
      const index = products.findIndex(p => Number(p.id) === Number(idVal));
      if (index !== -1) {
        savedProduct = {
          ...products[index],
          title, sku, category, status, oldPrice, price, badge,
          filament, variants, dimensions,
          theme: products[index].theme || 'cubo',
          desc,
          image: currentUploadedImage
        };
        products[index] = savedProduct;
      }
    } else {
      savedProduct = {
        id: Date.now(),
        sku: sku || ('ML3D-' + Date.now().toString().slice(-4)),
        title, category, status, oldPrice, price, badge,
        filament, variants, dimensions,
        theme: 'cubo',
        desc,
        image: currentUploadedImage
      };
      products.unshift(savedProduct);
    }

    saveProducts();
    if (savedProduct && CATALOG_API?.saveProductRemote) {
      const remoteRes = await CATALOG_API.saveProductRemote(savedProduct);
      if (remoteRes && !remoteRes.ok) {
        showToast(`Salvo localmente, erro ao sincronizar com Supabase: ${remoteRes.message}`, 'error');
        closeModal();
        return;
      }
    }

    showToast(idVal ? `"${title}" atualizado com sucesso!` : `Nova criação "${title}" cadastrada no catálogo!`, 'success');
    closeModal();
  }

  function openDeleteModal(id) {
    if (!assertAdminAccess()) return;
    deleteTargetId = id;
    const product = products.find(p => Number(p.id) === Number(id));
    if (product) {
      document.getElementById('delete-modal-text').innerHTML =
        `Você tem certeza que deseja remover <strong>"${escapeHtml(product.title)}"</strong>? Esta peça sairá do catálogo da loja.`;
    }
    document.getElementById('delete-modal-overlay').classList.add('active');
  }

  function closeDeleteModal() {
    deleteTargetId = null;
    document.getElementById('delete-modal-overlay')?.classList.remove('active');
  }

  async function confirmDelete() {
    if (!assertAdminAccess() || !deleteTargetId) return;
    const targetId = deleteTargetId;
    const product = products.find(p => Number(p.id) === Number(targetId));
    products = products.filter(p => Number(p.id) !== Number(targetId));
    saveProducts();
    closeDeleteModal();
    if (CATALOG_API?.deleteProductRemote) {
      const remoteRes = await CATALOG_API.deleteProductRemote(targetId);
      if (remoteRes && !remoteRes.ok) {
        showToast(`Removido localmente, erro ao remover no Supabase: ${remoteRes.message}`, 'error');
        return;
      }
    }
    showToast(`"${product ? product.title : 'Produto'}" removido do catálogo.`, 'info');
  }

  async function resetDemoCatalog() {
    if (!assertAdminAccess()) return;
    if (confirm('Deseja restaurar o catálogo oficial completo da Majú Lab 3D (40 produtos)?')) {
      if (CATALOG_API?.resetCatalogRemote) {
        const res = await CATALOG_API.resetCatalogRemote();
        products = Array.isArray(res?.products) ? res.products : (CATALOG_API ? CATALOG_API.getCatalog() : []);
      } else {
        products = CATALOG_API ? CATALOG_API.resetCatalog() : [];
      }
      renderTable();
      updateKPIs();
      showToast('Catálogo oficial restaurado com todos os 40 produtos!', 'success');
    }
  }

  // --- CRUD CATEGORIAS ---
  function renderCategoriesTable() {
    if (!MODULES_API) return;
    const tbody = document.getElementById('categories-table-body');
    const countLabel = document.getElementById('categories-count-label');
    if (!tbody) return;
    const cats = MODULES_API.getCategories();

    if (countLabel) {
      countLabel.textContent = `${cats.length} categoria(s) cadastrada(s)`;
    }

    tbody.innerHTML = cats.map(c => {
      const count = products.filter(p => p.category === c.slug).length;
      const safeId = SEC.sanitizeId(c.id);
      const safeColor = SEC.sanitizeHexColor(c.color, '#0B5364');
      return `
        <tr>
          <td data-label="Cor"><span class="color-dot-swatch" style="background:${safeColor};"></span></td>
          <td data-label="Categoria"><strong>${escapeHtml(c.name)}</strong></td>
          <td data-label="Slug"><code>${escapeHtml(c.slug)}</code></td>
          <td data-label="Descrição">${escapeHtml(c.description || '-')}</td>
          <td data-label="Produtos">${count} produto(s)</td>
          <td class="td-actions-cell" data-label="Ações">
            <div class="action-buttons-group">
              <button type="button" class="action-btn edit-btn" onclick="window.adminApp.openCategoryModal(false, '${safeId}')" title="Editar Categoria">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="action-btn delete-btn" onclick="window.adminApp.removeCategory('${safeId}')" title="Excluir Categoria">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openCategoryModal(fromProduct = false, editId = '') {
    if (!assertAdminAccess()) return;
    categoryOpenedFromProduct = Boolean(fromProduct);
    document.getElementById('category-form').reset();
    document.getElementById('cat-form-id').value = editId || '';
    document.getElementById('cat-form-color').value = '#0B5364';

    if (editId && MODULES_API) {
      const cat = MODULES_API.getCategories().find(c => c.id === editId);
      if (cat) {
        document.getElementById('category-modal-title').textContent = 'Editar Categoria';
        document.getElementById('cat-form-name').value = cat.name;
        document.getElementById('cat-form-color').value = cat.color || '#0B5364';
        document.getElementById('cat-form-desc').value = cat.description || '';
      }
    } else {
      document.getElementById('category-modal-title').textContent = 'Cadastrar Nova Categoria';
    }

    document.getElementById('category-modal-overlay').classList.add('active');
  }

  function closeCategoryModal() {
    document.getElementById('category-modal-overlay')?.classList.remove('active');
  }

  async function handleCategorySubmit() {
    if (!assertAdminAccess() || !MODULES_API) return;
    const submitBtn = document.querySelector('#category-form button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const payload = {
        id: document.getElementById('cat-form-id').value || null,
        name: document.getElementById('cat-form-name').value,
        color: document.getElementById('cat-form-color').value,
        description: document.getElementById('cat-form-desc').value
      };
      const res = MODULES_API.saveCategoryRemote
        ? await MODULES_API.saveCategoryRemote(payload)
        : MODULES_API.saveCategory(payload);

      if (!res || !res.ok) {
        showToast(res?.message || 'Não foi possível salvar a categoria.', 'error');
        return;
      }

      populateCategorySelects(categoryOpenedFromProduct ? res.category.slug : undefined);
      renderCategoriesTable();
      updateKPIs();
      closeCategoryModal();
      showToast(`Categoria "${res.category.name}" salva com sucesso!`, 'success');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function removeCategory(id) {
    if (!assertAdminAccess() || !MODULES_API) return;
    if (!confirm('Deseja excluir esta categoria?')) return;
    const res = MODULES_API.deleteCategoryRemote
      ? await MODULES_API.deleteCategoryRemote(id)
      : MODULES_API.deleteCategory(id);
    if (!res.ok) {
      showToast(res.message, 'error');
      return;
    }
    populateCategorySelects();
    renderCategoriesTable();
    updateKPIs();
    showToast('Categoria removida.', 'info');
  }

  // --- PEDIDOS CONFIRMADOS (ADMIN) ---
  function renderOrdersTable() {
    if (!assertAdminAccess() || !AUTH_API) return;
    const tbody = document.getElementById('orders-table-body');
    const emptyEl = document.getElementById('empty-orders-state');
    const countLabel = document.getElementById('orders-count-label');
    const revenueLabel = document.getElementById('orders-revenue-label');
    if (!tbody) return;

    const allConfirmed = AUTH_API.getConfirmedOrders();
    const searchVal = (document.getElementById('orders-search-input')?.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('filter-order-status-select')?.value || 'all';

    const filtered = allConfirmed.filter(o => {
      const itemsText = (o.items || []).map(i => i.title).join(' ').toLowerCase();
      const matchSearch =
        !searchVal ||
        (o.id && o.id.toLowerCase().includes(searchVal)) ||
        (o.customerName && o.customerName.toLowerCase().includes(searchVal)) ||
        (o.customerPhone && o.customerPhone.toLowerCase().includes(searchVal)) ||
        itemsText.includes(searchVal);
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchSearch && matchStatus;
    });

    if (countLabel) {
      countLabel.textContent = `Exibindo ${filtered.length} de ${allConfirmed.length} pedido(s) confirmado(s)`;
    }
    if (revenueLabel) {
      const totalConfirmedValue = filtered
        .filter(o => o.status !== 'cancelado')
        .reduce((acc, o) => acc + Number(o.total || 0), 0);
      revenueLabel.textContent = `Total válido exibido: ${formatMoney(totalConfirmedValue)}`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'flex';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    tbody.innerHTML = filtered.map(o => {
      const cleanDigits = String(o.customerPhone || '').replace(/\D/g, '');
      const waTarget = cleanDigits.startsWith('55') ? cleanDigits : `55${cleanDigits}`;
      const waReplyText = encodeURIComponent(`Olá, ${o.customerName}! Recebemos seu pedido confirmado ${o.id} no Majú Lab 3D.`);
      const payLabel = o.paymentMethod === 'cartao' ? 'Cartão (até 3x)' : 'Pix';
      const itemsSummary = (o.items || []).map(i =>
        `<li><strong>${Number(i.qty)}x</strong> ${escapeHtml(i.title)} <span>(${formatMoney(i.price)})</span></li>`
      ).join('');

      const safeOrderId = SEC.sanitizeId(o.id);
      return `
        <tr>
          <td data-label="Pedido / Data">
            <div class="table-product-title">${escapeHtml(o.id)}</div>
            <div class="table-product-sub">Confirmado em ${escapeHtml(o.confirmedAt)}</div>
          </td>
          <td data-label="Cliente / WhatsApp">
            <div class="table-product-title">${escapeHtml(o.customerName)}</div>
            <div class="table-product-sub">${escapeHtml(o.customerPhone)}</div>
            ${o.notes ? `<div class="table-product-sub">Obs: ${escapeHtml(o.notes)}</div>` : ''}
          </td>
          <td data-label="Itens Confirmados">
            <ul class="order-items-mini-list">${itemsSummary}</ul>
          </td>
          <td data-label="Pagamento / Total">
            <span class="order-payment-pill">${escapeHtml(payLabel)}</span>
            <div class="price-promo">${formatMoney(o.total)}</div>
            ${o.pixTotal && o.pixTotal < o.total ? `<div class="table-product-sub">Pix: ${formatMoney(o.pixTotal)}</div>` : ''}
            ${o.couponCode ? `<div class="table-product-sub">Cupom: ${escapeHtml(o.couponCode)}</div>` : ''}
          </td>
          <td data-label="Status">
            <select class="order-status-select" aria-label="Status do pedido ${escapeHtml(o.id)}" onchange="window.adminApp.handleOrderStatusChange('${safeOrderId}', this.value)">
              <option value="confirmado" ${o.status === 'confirmado' ? 'selected' : ''}>Confirmado</option>
              <option value="em_producao" ${o.status === 'em_producao' ? 'selected' : ''}>Em Produção</option>
              <option value="enviado" ${o.status === 'enviado' ? 'selected' : ''}>Enviado</option>
              <option value="concluido" ${o.status === 'concluido' ? 'selected' : ''}>Concluído</option>
              <option value="cancelado" ${o.status === 'cancelado' ? 'selected' : ''}>Cancelado</option>
            </select>
          </td>
          <td class="td-actions-cell" data-label="Ações">
            <div class="action-buttons-group">
              ${cleanDigits.length >= 10 ? `<a href="https://wa.me/${escapeHtml(waTarget)}?text=${waReplyText}" target="_blank" rel="noopener noreferrer" class="action-btn order-wa-mini-btn" title="Chamar cliente no WhatsApp">WA</a>` : ''}
              <button type="button" class="action-btn delete-btn" onclick="window.adminApp.removeConfirmedOrder('${safeOrderId}')" title="Remover Pedido">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function handleOrderStatusChange(orderId, newStatus) {
    if (!assertAdminAccess() || !AUTH_API) return;
    const res = AUTH_API.updateConfirmedOrderStatus(orderId, newStatus);
    if (!res.ok) {
      showToast(res.message, 'error');
      renderOrdersTable();
      return;
    }
    renderOrdersTable();
    updateKPIs();
    showToast(`Status do pedido ${orderId} atualizado.`, 'success');
  }

  function removeConfirmedOrder(orderId) {
    if (!assertAdminAccess() || !AUTH_API) return;
    if (!confirm(`Deseja remover o pedido confirmado ${orderId} da lista?`)) return;
    const res = AUTH_API.deleteConfirmedOrder(orderId);
    if (!res.ok) {
      showToast(res.message, 'error');
      return;
    }
    renderOrdersTable();
    updateKPIs();
    showToast(`Pedido ${orderId} removido.`, 'info');
  }

  // --- CRUD CAMPANHAS ---
  function renderCampaignsTable() {
    if (!MODULES_API) return;
    const tbody = document.getElementById('campaigns-table-body');
    const emptyEl = document.getElementById('empty-campaigns-state');
    if (!tbody) return;

    const list = MODULES_API.getCampaigns();
    if (list.length === 0) {
      tbody.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'flex';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    tbody.innerHTML = list.map(c => {
      const catName = c.categorySlug === 'all' ? 'Todas as Categorias' : MODULES_API.getCategoryName(c.categorySlug);
      const period = (c.startDate || c.endDate)
        ? `${c.startDate || 'Início imediato'} até ${c.endDate || 'Indeterminado'}`
        : 'Contínua';
      const statusCls = c.status === 'ativa' ? 'status-pronta' : (c.status === 'agendada' ? 'status-encomenda' : 'status-esgotado');
      const statusLabel = c.status === 'ativa' ? 'Ativa' : (c.status === 'agendada' ? 'Agendada' : 'Pausada');

      const safeId = SEC.sanitizeId(c.id);
      const safeBannerColor = SEC.sanitizeHexColor(c.bannerColor, '#0B5364');

      return `
        <tr>
          <td data-label="Campanha">
            <div class="table-product-title">${escapeHtml(c.title)}</div>
            <div class="table-product-sub">${escapeHtml(c.subtitle || '-')}</div>
          </td>
          <td data-label="Selo"><span class="badge-pill" style="background:${safeBannerColor};color:#FFF;">${escapeHtml(c.badgeText)}</span></td>
          <td data-label="Categoria">${escapeHtml(catName)}</td>
          <td data-label="Período">${escapeHtml(period)}</td>
          <td data-label="Status"><span class="status-pill ${statusCls}">${statusLabel}</span></td>
          <td class="td-actions-cell" data-label="Ações">
            <div class="action-buttons-group">
              <button type="button" class="action-btn edit-btn" onclick="window.adminApp.openCampaignModal('${safeId}')" title="Editar Campanha">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="action-btn delete-btn" onclick="window.adminApp.removeCampaign('${safeId}')" title="Excluir Campanha">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openCampaignModal(editId = '') {
    if (!assertAdminAccess()) return;
    populateCategorySelects();
    document.getElementById('campaign-form').reset();
    document.getElementById('cmp-form-id').value = editId || '';
    document.getElementById('cmp-form-color').value = '#0B5364';
    document.getElementById('cmp-form-badge').value = 'CAMPANHA';

    if (editId && MODULES_API) {
      const cmp = MODULES_API.getCampaigns().find(c => c.id === editId);
      if (cmp) {
        document.getElementById('campaign-modal-title').textContent = 'Editar Campanha';
        document.getElementById('cmp-form-title').value = cmp.title;
        document.getElementById('cmp-form-subtitle').value = cmp.subtitle || '';
        document.getElementById('cmp-form-badge').value = cmp.badgeText || 'CAMPANHA';
        document.getElementById('cmp-form-color').value = cmp.bannerColor || '#0B5364';
        const cmpCatSel = document.getElementById('cmp-form-category');
        if (cmpCatSel) {
          const targetSlug = cmp.categorySlug || 'all';
          const hasOpt = Array.from(cmpCatSel.options).some(opt => opt.value === targetSlug);
          cmpCatSel.value = hasOpt ? targetSlug : 'all';
        }
        document.getElementById('cmp-form-status').value = cmp.status || 'ativa';
        document.getElementById('cmp-form-start').value = cmp.startDate || '';
        document.getElementById('cmp-form-end').value = cmp.endDate || '';
      }
    } else {
      document.getElementById('campaign-modal-title').textContent = 'Cadastrar Nova Campanha';
    }

    document.getElementById('campaign-modal-overlay').classList.add('active');
  }

  function closeCampaignModal() {
    document.getElementById('campaign-modal-overlay')?.classList.remove('active');
  }

  async function handleCampaignSubmit() {
    if (!assertAdminAccess() || !MODULES_API) return;
    const submitBtn = document.querySelector('#campaign-form button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const payload = {
        id: document.getElementById('cmp-form-id').value || null,
        title: document.getElementById('cmp-form-title').value,
        subtitle: document.getElementById('cmp-form-subtitle').value,
        badgeText: document.getElementById('cmp-form-badge').value,
        bannerColor: document.getElementById('cmp-form-color').value,
        categorySlug: document.getElementById('cmp-form-category').value,
        status: document.getElementById('cmp-form-status').value,
        startDate: document.getElementById('cmp-form-start').value,
        endDate: document.getElementById('cmp-form-end').value
      };
      const res = MODULES_API.saveCampaignRemote
        ? await MODULES_API.saveCampaignRemote(payload)
        : MODULES_API.saveCampaign(payload);

      if (!res || !res.ok) {
        showToast(res?.message || 'Não foi possível salvar a campanha.', 'error');
        return;
      }

      renderCampaignsTable();
      updateKPIs();
      closeCampaignModal();
      showToast(`Campanha "${res.campaign.title}" salva com sucesso!`, 'success');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function removeCampaign(id) {
    if (!assertAdminAccess() || !MODULES_API) return;
    if (!confirm('Deseja excluir esta campanha?')) return;
    const res = MODULES_API.deleteCampaignRemote
      ? await MODULES_API.deleteCampaignRemote(id)
      : MODULES_API.deleteCampaign(id);
    if (res && !res.ok) {
      showToast(res.message, 'error');
      return;
    }
    renderCampaignsTable();
    updateKPIs();
    showToast('Campanha removida.', 'info');
  }

  // --- CRUD DESCONTOS ---
  function toggleDiscountFields() {
    const type = document.getElementById('dsc-form-type')?.value || 'cupom';
    const codeGroup = document.getElementById('dsc-code-group');
    const codeInput = document.getElementById('dsc-form-code');
    const catGroup = document.getElementById('dsc-category-group');

    if (codeGroup) codeGroup.style.display = type === 'cupom' ? 'flex' : 'none';
    if (codeInput) codeInput.required = type === 'cupom';
    if (catGroup) catGroup.style.display = type === 'categoria' ? 'flex' : 'none';
  }

  function renderDiscountsTable() {
    if (!MODULES_API) return;
    const tbody = document.getElementById('discounts-table-body');
    const emptyEl = document.getElementById('empty-discounts-state');
    if (!tbody) return;

    const list = MODULES_API.getDiscounts();
    if (list.length === 0) {
      tbody.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'flex';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    const typeLabels = {
      cupom: 'Cupom',
      pix: 'Pagamento Pix',
      geral: 'Geral na Loja',
      categoria: 'Por Categoria'
    };

    tbody.innerHTML = list.map(d => {
      const targetText = d.type === 'cupom'
        ? `<code>${escapeHtml(d.code)}</code>`
        : (d.type === 'categoria' ? escapeHtml(MODULES_API.getCategoryName(d.categorySlug)) : 'Toda a loja');
      const valText = d.mode === 'valor_fixo' ? formatMoney(d.value) : `${Number(d.value)}% OFF`;
      const minText = d.minOrder > 0 ? formatMoney(d.minOrder) : 'Sem mínimo';
      const statusCls = d.status === 'ativo' ? 'status-pronta' : 'status-esgotado';

      const safeDiscountId = SEC.sanitizeId(d.id);
      return `
        <tr>
          <td data-label="Regra"><strong>${escapeHtml(d.name)}</strong></td>
          <td data-label="Tipo"><span class="badge-category">${escapeHtml(typeLabels[d.type] || d.type)}</span></td>
          <td data-label="Código / Alvo">${targetText}</td>
          <td data-label="Valor"><strong class="price-promo">${escapeHtml(valText)}</strong></td>
          <td data-label="Mínimo">${escapeHtml(minText)}</td>
          <td data-label="Status"><span class="status-pill ${statusCls}">${d.status === 'ativo' ? 'Ativo' : 'Inativo'}</span></td>
          <td class="td-actions-cell" data-label="Ações">
            <div class="action-buttons-group">
              <button type="button" class="action-btn edit-btn" onclick="window.adminApp.openDiscountModal('${safeDiscountId}')" title="Editar Desconto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="action-btn delete-btn" onclick="window.adminApp.removeDiscount('${safeDiscountId}')" title="Excluir Desconto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openDiscountModal(editId = '') {
    if (!assertAdminAccess()) return;
    populateCategorySelects();
    document.getElementById('discount-form').reset();
    document.getElementById('dsc-form-id').value = editId || '';
    document.getElementById('dsc-form-min').value = '0';

    if (editId && MODULES_API) {
      const d = MODULES_API.getDiscounts().find(item => item.id === editId);
      if (d) {
        document.getElementById('discount-modal-title').textContent = 'Editar Desconto';
        document.getElementById('dsc-form-name').value = d.name;
        document.getElementById('dsc-form-type').value = d.type;
        document.getElementById('dsc-form-mode').value = d.mode;
        document.getElementById('dsc-form-code').value = d.code || '';
        const catSelect = document.getElementById('dsc-form-category');
        if (catSelect) {
          const hasCat = Array.from(catSelect.options).some(opt => opt.value === d.categorySlug);
          catSelect.value = hasCat ? d.categorySlug : (catSelect.options[0]?.value || '');
        }
        document.getElementById('dsc-form-value').value = d.value;
        document.getElementById('dsc-form-min').value = d.minOrder || 0;
        document.getElementById('dsc-form-status').value = d.status || 'ativo';
      }
    } else {
      document.getElementById('discount-modal-title').textContent = 'Cadastrar Novo Desconto';
    }

    toggleDiscountFields();
    document.getElementById('discount-modal-overlay').classList.add('active');
  }

  function closeDiscountModal() {
    document.getElementById('discount-modal-overlay')?.classList.remove('active');
  }

  async function handleDiscountSubmit() {
    if (!assertAdminAccess() || !MODULES_API) return;
    const submitBtn = document.querySelector('#discount-form button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const payload = {
        id: document.getElementById('dsc-form-id').value || null,
        name: document.getElementById('dsc-form-name').value,
        type: document.getElementById('dsc-form-type').value,
        mode: document.getElementById('dsc-form-mode').value,
        code: document.getElementById('dsc-form-code').value,
        categorySlug: document.getElementById('dsc-form-category').value,
        value: document.getElementById('dsc-form-value').value,
        minOrder: document.getElementById('dsc-form-min').value,
        status: document.getElementById('dsc-form-status').value
      };
      const res = MODULES_API.saveDiscountRemote
        ? await MODULES_API.saveDiscountRemote(payload)
        : MODULES_API.saveDiscount(payload);

      if (!res || !res.ok) {
        showToast(res?.message || 'Não foi possível salvar o desconto.', 'error');
        return;
      }

      renderDiscountsTable();
      updateKPIs();
      closeDiscountModal();
      showToast(`Desconto "${res.discount.name}" salvo com sucesso!`, 'success');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function removeDiscount(id) {
    if (!assertAdminAccess() || !MODULES_API) return;
    if (!confirm('Deseja excluir esta regra de desconto?')) return;
    const res = MODULES_API.deleteDiscountRemote
      ? await MODULES_API.deleteDiscountRemote(id)
      : MODULES_API.deleteDiscount(id);
    if (res && !res.ok) {
      showToast(res.message || 'Erro ao remover desconto.', 'error');
      return;
    }
    renderDiscountsTable();
    updateKPIs();
    showToast('Desconto removido.', 'info');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('admin-toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✓' : 'i'}</span> <span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  function initEvents() {
    if (eventsInitialized) return;
    eventsInitialized = true;

    document.getElementById('btn-topbar-primary-action')?.addEventListener('click', handleTopbarPrimaryAction);
    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
    document.getElementById('btn-confirm-delete')?.addEventListener('click', confirmDelete);
    document.getElementById('btn-reset-demo')?.addEventListener('click', resetDemoCatalog);

    async function processProductImageFile(file) {
      if (!file) return;
      if (typeof SEC.validateImageFile === 'function') {
        const check = await SEC.validateImageFile(file);
        if (!check.ok) {
          showToast(check.message, 'error');
          return;
        }
      }

      if (SUPABASE_API && SUPABASE_API.isEnabled()) {
        showToast('Enviando foto para o Supabase...', 'info');
        const publicUrl = await SUPABASE_API.uploadProductImage(file);
        if (publicUrl) {
          setFormImage(publicUrl);
          showToast('Foto do produto enviada com sucesso!', 'success');
          return;
        }
        showToast('Erro ao enviar foto para o Supabase Storage. Verifique seu login de admin.', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setFormImage(event.target.result);
        showToast('Foto do produto carregada com sucesso!', 'success');
      };
      reader.readAsDataURL(file);
    }

    const fileInput = document.getElementById('form-image-file');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) processProductImageFile(file);
      });
    }

    const removeBtn = document.getElementById('btn-remove-photo');
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setFormImage(null);
        showToast('Foto removida.', 'info');
      });
    }

    const dropzone = document.getElementById('upload-dropzone');
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          processProductImageFile(e.dataTransfer.files[0]);
        }
      });
    }

    document.getElementById('admin-search-input')?.addEventListener('input', renderTable);
    document.getElementById('filter-category-select')?.addEventListener('change', renderTable);
    document.getElementById('filter-status-select')?.addEventListener('change', renderTable);
    document.getElementById('orders-search-input')?.addEventListener('input', renderOrdersTable);
    document.getElementById('filter-order-status-select')?.addEventListener('change', renderOrdersTable);
    document.getElementById('btn-refresh-orders')?.addEventListener('click', () => {
      renderOrdersTable();
      updateKPIs();
      showToast('Pedidos confirmados atualizados.', 'info');
    });

    ['form-title', 'form-old-price', 'form-price', 'form-badge'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', updateLivePreview);
        el.addEventListener('change', updateLivePreview);
      }
    });

    const toggleBtn = document.getElementById('mobile-toggle-btn');
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const closeBtn = document.getElementById('sidebar-close-btn');

    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        const isOpen = sidebar.classList.toggle('open');
        backdrop?.classList.toggle('active', isOpen);
      });
    }

    if (backdrop && sidebar) {
      backdrop.addEventListener('click', () => {
        sidebar.classList.remove('open');
        backdrop.classList.remove('active');
      });
    }

    if (closeBtn && sidebar) {
      closeBtn.addEventListener('click', () => {
        sidebar.classList.remove('open');
        backdrop?.classList.remove('active');
      });
    }

    ['product-modal-overlay', 'category-modal-overlay', 'campaign-modal-overlay', 'discount-modal-overlay', 'delete-modal-overlay'].forEach(overlayId => {
      document.getElementById(overlayId)?.addEventListener('click', (e) => {
        if (e.target.id === overlayId) {
          e.target.classList.remove('active');
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closeCategoryModal();
        closeCampaignModal();
        closeDiscountModal();
        closeDeleteModal();
      }
    });

    window.addEventListener('storage', (e) => {
      if (AUTH_API && e.key === AUTH_API.SESSION_KEY) {
        assertAdminAccess();
      }
      if (AUTH_API && e.key === AUTH_API.CONFIRMED_ORDERS_KEY) {
        renderOrdersTable();
        updateKPIs();
      }
      if (MODULES_API && Object.values(MODULES_API.KEYS).includes(e.key)) {
        populateCategorySelects();
        renderCategoriesTable();
        renderCampaignsTable();
        renderDiscountsTable();
        updateKPIs();
      }
    });
  }

  async function bootAdminPanel() {
    window.addEventListener('pagehide', clearGateForm);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted && !AUTH_API?.isAdmin?.()) clearGateForm();
    });

    if (AUTH_API && typeof AUTH_API.initSession === 'function') {
      await AUTH_API.initSession((_session, meta) => {
        if (meta && meta.expired) {
          assertAdminAccess();
          const errEl = document.getElementById('auth-gate-error');
          if (errEl) {
            errEl.style.display = 'block';
            errEl.textContent = 'Sua sessão expirou por segurança. Faça login novamente.';
          }
        }
      });
    }
    initAdminTurnstile();
    if (!assertAdminAccess()) return;
    loadAllData();
    initEvents();
  }

  window.adminApp = {
    switchView,
    openCreateModal,
    openEditModal,
    closeModal,
    handleFormSubmit,
    openDeleteModal,
    closeDeleteModal,
    confirmDelete,
    resetDemoCatalog,
    openCategoryModal,
    closeCategoryModal,
    handleCategorySubmit,
    removeCategory,
    renderOrdersTable,
    handleOrderStatusChange,
    removeConfirmedOrder,
    openCampaignModal,
    closeCampaignModal,
    handleCampaignSubmit,
    removeCampaign,
    openDiscountModal,
    closeDiscountModal,
    handleDiscountSubmit,
    removeDiscount,
    toggleDiscountFields,
    showToast,
    handleGateLogin,
    handleLogout
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAdminPanel);
  } else {
    bootAdminPanel();
  }
})();
