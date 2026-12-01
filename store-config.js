/**
 * MAJÚ LAB 3D - CONFIGURAÇÃO DA EMPRESA E CONSTANTES DO SISTEMA
 * Dados extraídos do Comprovante de Inscrição CNPJ e Catálogos.
 */
(function (global) {
  'use strict';

  const COMPANY_CONFIG = Object.freeze({
    brandName: 'Majú Lab 3D',
    legalName: '70.136.621 JULIA LINHARES PEREIRA LEPRE',
    cnpj: '70.136.621/0001-82',
    porte: 'ME',
    foundedDate: '13/11/2026',
    founders: 'Júlia & Manuella',
    slogan: 'Criatividade que constrói possibilidades.',
    address: 'Rua Cubatão, 346 - Parque das Águas',
    cityState: 'Bom Jesus do Itabapoana - RJ',
    cep: '28.360-000',
    phonePrimary: '(22) 99901-0771',
    phoneSecondary: '(22) 99767-4063',
    whatsappPrimaryUrl: 'https://wa.me/5522999010771',
    whatsappSecondaryUrl: 'https://wa.me/5522997674063',
    email: 'gilmarlepre@hotmail.com',
    logoPath: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/site-assets/logo-majulab.png',
    siteUrl: 'https://majulab3d.com.br',
    newsletterEndpoint: '',
    supabaseUrl: 'https://nyujlmquuasqngjzyeoa.supabase.co',
    supabaseAnonKey: 'sb_publishable_kuRn2pmUHBV7LOaDX6FQvA_7td60sPR',
    supabaseStorageBucket: 'product-images',
    turnstileSiteKey: '0x4AAAAAAGagGjKE7GmHhoN6',
    maxInstallments: 3
  });

  const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeText(text, maxLen = 500) {
    return String(text || '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeHexColor(color, fallback = '#0B5364') {
    const val = String(color || '').trim();
    return /^#[0-9a-f]{3,8}$/i.test(val) ? val : fallback;
  }

  function sanitizeId(id) {
    return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  }

  function sanitizeImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(raw)) {
      return raw;
    }
    if (/^assets\/[a-z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(raw) && !raw.includes('..')) {
      return raw;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (e) {
      return '';
    }
    return '';
  }

  async function validateImageFile(file) {
    if (!file) return { ok: false, message: 'Nenhum arquivo selecionado.' };
    if (file.size <= 0) return { ok: false, message: 'O arquivo selecionado está vazio.' };
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, message: 'A imagem excede 5MB. Escolha uma foto menor.' };
    }
    const declaredMime = String(file.type || '').toLowerCase();
    if (declaredMime && !ALLOWED_IMAGE_MIME.includes(declaredMime)) {
      return { ok: false, message: 'Formato inválido. Envie apenas imagens JPG, PNG ou WEBP.' };
    }
    try {
      const buf = await file.slice(0, 12).arrayBuffer();
      const b = new Uint8Array(buf);
      if (b.length >= 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) {
        return { ok: true, mime: 'image/jpeg', ext: 'jpg' };
      }
      if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47 &&
          b[4] === 0x0D && b[5] === 0x0A && b[6] === 0x1A && b[7] === 0x0A) {
        return { ok: true, mime: 'image/png', ext: 'png' };
      }
      if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
          b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
        return { ok: true, mime: 'image/webp', ext: 'webp' };
      }
      return { ok: false, message: 'Assinatura de arquivo inválida. Use uma imagem JPG, PNG ou WEBP real.' };
    } catch (e) {
      return { ok: false, message: 'Não foi possível validar o arquivo de imagem.' };
    }
  }

  const turnstileQueue = [];
  let turnstileScriptLoading = false;

  function loadTurnstileApi(cb) {
    if (global.turnstile) {
      cb();
      return;
    }
    turnstileQueue.push(cb);
    if (turnstileScriptLoading) return;
    turnstileScriptLoading = true;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.defer = true;
    s.onload = () => {
      while (turnstileQueue.length) {
        const fn = turnstileQueue.shift();
        try { fn(); } catch (e) { /* ignora falha de callback */ }
      }
    };
    document.head.appendChild(s);
  }

  function mountTurnstile(containerEl) {
    const siteKey = String(COMPANY_CONFIG.turnstileSiteKey || '').trim();
    if (!siteKey || !containerEl) {
      return { enabled: false, getToken: () => undefined, reset: () => {} };
    }
    containerEl.style.display = 'flex';
    containerEl.style.justifyContent = 'center';
    let widgetId = null;

    loadTurnstileApi(() => {
      if (!global.turnstile || widgetId !== null) return;
      widgetId = global.turnstile.render(containerEl, { sitekey: siteKey, theme: 'light' });
    });

    return {
      enabled: true,
      getToken: () => (global.turnstile && widgetId !== null) ? global.turnstile.getResponse(widgetId) : '',
      reset: () => {
        if (global.turnstile && widgetId !== null) global.turnstile.reset(widgetId);
      }
    };
  }

  const VALID_BR_DDDS = new Set([
    '11','12','13','14','15','16','17','18','19',
    '21','22','24','27','28',
    '31','32','33','34','35','37','38',
    '41','42','43','44','45','46','47','48','49',
    '51','53','54','55',
    '61','62','63','64','65','66','67','68','69',
    '71','73','74','75','77','79',
    '81','82','83','84','85','86','87','88','89',
    '91','92','93','94','95','96','97','98','99'
  ]);

  function normalizeBrazilDigits(phone) {
    let digits = String(phone || '').replace(/\D/g, '');
    if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
      digits = digits.slice(2);
    }
    return digits;
  }

  function formatWhatsAppInput(phone) {
    const digits = normalizeBrazilDigits(phone).slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function validateWhatsAppNumber(phone, required = false) {
    const raw = String(phone || '').trim();
    if (!raw) {
      return required
        ? { ok: false, message: 'Informe um número de WhatsApp válido com DDD.' }
        : { ok: true, formatted: '' };
    }
    const digits = normalizeBrazilDigits(raw);
    if (digits.length !== 11) {
      return { ok: false, message: 'Número de WhatsApp inválido. Informe DDD + 9 + 8 dígitos (ex: (22) 99999-9999).' };
    }
    const ddd = digits.slice(0, 2);
    if (!VALID_BR_DDDS.has(ddd)) {
      return { ok: false, message: `O DDD (${ddd}) não existe no Brasil.` };
    }
    if (digits[2] !== '9') {
      return { ok: false, message: 'Celular/WhatsApp inválido: após o DDD o número deve começar com 9.' };
    }
    const subscriber = digits.slice(2);
    const tail8 = digits.slice(3);
    if (/^(.)\1+$/.test(digits) || /^(.)\1+$/.test(subscriber) || /^(.)\1+$/.test(tail8) ||
        tail8 === '12345678' || tail8 === '87654321' || tail8 === '01234567') {
      return { ok: false, message: 'Informe um número de WhatsApp real (sequências repetidas não são aceitas).' };
    }
    return {
      ok: true,
      digits,
      formatted: `(${ddd}) ${digits.slice(2, 7)}-${digits.slice(7)}`
    };
  }

  const PT_LOWER_PARTICLES = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);

  function formatPersonName(name) {
    const clean = sanitizeText(name, 120).replace(/\s+/g, ' ');
    if (!clean) return '';
    return clean
      .toLocaleLowerCase('pt-BR')
      .split(' ')
      .map((word, idx) => {
        if (!word) return '';
        if (idx > 0 && PT_LOWER_PARTICLES.has(word)) {
          return word;
        }
        return word.charAt(0).toLocaleUpperCase('pt-BR') + word.slice(1);
      })
      .join(' ');
  }

  function validateEmailAddress(email) {
    const clean = sanitizeText(email, 160).toLowerCase();
    if (!clean) {
      return { ok: false, email: '', message: 'Informe seu e-mail.' };
    }
    if (clean.includes('..') || clean.startsWith('.') || clean.endsWith('.')) {
      return { ok: false, email: clean, message: 'E-mail inválido. Verifique a pontuação digitada.' };
    }
    const parts = clean.split('@');
    if (parts.length !== 2) {
      return { ok: false, email: clean, message: 'Informe um e-mail válido (ex: nome@dominio.com).' };
    }
    const [localPart, domain] = parts;
    if (!localPart || localPart.length > 64 || localPart.startsWith('.') || localPart.endsWith('.')) {
      return { ok: false, email: clean, message: 'E-mail inválido antes do "@".' };
    }
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(localPart)) {
      return { ok: false, email: clean, message: 'O e-mail contém caracteres inválidos.' };
    }
    if (!domain || domain.length > 253 || !domain.includes('.')) {
      return { ok: false, email: clean, message: 'Domínio de e-mail inválido (ex: gmail.com, hotmail.com).' };
    }
    const labels = domain.split('.');
    const tld = labels[labels.length - 1];
    if (labels.some(l => !l || l.length > 63 || !/^[a-z0-9-]+$/i.test(l) || l.startsWith('-') || l.endsWith('-')) ||
        !/^[a-z]{2,24}$/i.test(tld)) {
      return { ok: false, email: clean, message: 'Domínio de e-mail inválido. Confira o endereço digitado.' };
    }
    return { ok: true, email: clean };
  }

  global.MAJU_CONFIG = COMPANY_CONFIG;
  global.MAJU_SECURITY = Object.freeze({
    escapeHtml,
    sanitizeText,
    sanitizeHexColor,
    sanitizeId,
    sanitizeImageUrl,
    validateImageFile,
    mountTurnstile,
    formatWhatsAppInput,
    validateWhatsAppNumber,
    formatPersonName,
    validateEmailAddress
  });
})(window);
