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
    maxInstallments: 3
  });

  global.MAJU_CONFIG = COMPANY_CONFIG;
})(window);
