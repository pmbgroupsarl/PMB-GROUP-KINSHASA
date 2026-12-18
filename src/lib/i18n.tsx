import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type LanguageCode =
  | 'ln'
  | 'kg'
  | 'lua'
  | 'sw'
  | 'fr'
  | 'en'
  | 'pt'
  | 'es'
  | 'ar'
  | 'zh'
  | 'de'
  | 'it'
  | 'nl'
  | 'ru'
  | 'ja'
  | 'ko'
  | 'tr'
  | 'hi'
  | 'pl'
  | 'sv';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  frenchName: string;
  group: 'drc' | 'intl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  // 4 Langues Nationales de la République Démocratique du Congo (en tête)
  { code: 'ln', nativeName: 'Lingála', frenchName: 'Lingala (RDC)', group: 'drc' },
  { code: 'kg', nativeName: 'Kikongo (Kituba)', frenchName: 'Kikongo / Kituba (RDC)', group: 'drc' },
  { code: 'lua', nativeName: 'Tshiluba', frenchName: 'Tshiluba (RDC)', group: 'drc' },
  { code: 'sw', nativeName: 'Kiswahili', frenchName: 'Swahili (RDC)', group: 'drc' },
  // 16 Langues Internationales (Total = 20 langues)
  { code: 'fr', nativeName: 'Français', frenchName: 'Français', group: 'intl' },
  { code: 'en', nativeName: 'English', frenchName: 'Anglais', group: 'intl' },
  { code: 'pt', nativeName: 'Português', frenchName: 'Portugais', group: 'intl' },
  { code: 'es', nativeName: 'Español', frenchName: 'Espagnol', group: 'intl' },
  { code: 'ar', nativeName: 'العربية', frenchName: 'Arabe', group: 'intl' },
  { code: 'zh', nativeName: '中文 (简体)', frenchName: 'Chinois', group: 'intl' },
  { code: 'de', nativeName: 'Deutsch', frenchName: 'Allemand', group: 'intl' },
  { code: 'it', nativeName: 'Italiano', frenchName: 'Italien', group: 'intl' },
  { code: 'nl', nativeName: 'Nederlands', frenchName: 'Néerlandais', group: 'intl' },
  { code: 'ru', nativeName: 'Русский', frenchName: 'Russe', group: 'intl' },
  { code: 'ja', nativeName: '日本語', frenchName: 'Japonais', group: 'intl' },
  { code: 'ko', nativeName: '한국어', frenchName: 'Coréen', group: 'intl' },
  { code: 'tr', nativeName: 'Türkçe', frenchName: 'Turc', group: 'intl' },
  { code: 'hi', nativeName: 'हिन्दी', frenchName: 'Hindi', group: 'intl' },
  { code: 'pl', nativeName: 'Polski', frenchName: 'Polonais', group: 'intl' },
  { code: 'sv', nativeName: 'Svenska', frenchName: 'Suédois', group: 'intl' },
];

export type BranchIdKey =
  | 'pmb-shop'
  | 'pmb-store'
  | 'pmb-transport'
  | 'pmb-immobilier'
  | 'pmb-event'
  | 'pmb-fondation';

export interface TranslationSchema {
  nav: {
    home: string;
    branches: string;
    fondation: string;
    news: string;
    contact: string;
    requestQuote: string;
    openMenu: string;
    closeMenu: string;
    languageLabel: string;
    drcGroupLabel: string;
    intlGroupLabel: string;
    activeQuotesLabel: string;
    scrollToTop: string;
    scrollToBottom: string;
  };
  hero: {
    holidaySlogan: string;
    defaultSlogan: string;
    holidayHeadline: string;
    defaultHeadline: string;
    showGreeting: string;
    showPresentation: string;
    hidePresentation: string;
    greetingDetail: string;
    donateFondation: string;
    shipTransport: string;
    holidayShop: string;
    exploreShop: string;
    branchesBtn: string;
    carouselTitle: string;
    pause: string;
    play: string;
    prevBranch: string;
    nextBranch: string;
    servicesCount: string;
    detailSheet: string;
    openFondationSpace: string;
  };
  branches: Record<
    BranchIdKey,
    {
      name: string;
      shortName: string;
      mission: string;
    }
  >;
  servicesSection: {
    kicker: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allBranches: string;
    catalogTab: string;
    emptyTitle: string;
    emptySubtitle: string;
    resetSearch: string;
    orderBtn: string;
    available: string;
    onOrder: string;
  };
  modal: {
    branchWord: string;
    officialMission: string;
    operationalDeployment: string;
    keyServices: string;
    requestQuoteFor: string;
    contactWhatsapp: string;
    fondationGateway: string;
  };
  countdown: {
    targetLabel: string;
    title: string;
    editionLabel: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    celebrationBadge: string;
    celebrationTitle: string;
    celebrationBody: string;
  };
  clock: {
    liveClockLabel: string;
    kinshasaOption: string;
    localOption: string;
    kinshasaShort: string;
    localShort: string;
  };
  maintenance: {
    badge: string;
    title: string;
    defaultMessage: string;
    whatsappLabel: string;
    adminBtn: string;
  };
  footer: {
    quickFindKicker: string;
    quickFindTitle: string;
    quickFindDesc: string;
    googleSearchBtn: string;
    googleMapsBtn: string;
    fullGuideBtn: string;
    helpSupportTitle: string;
    helpSupportDesc: string;
    findUsGuideBtn: string;
    faqShortcutBtn: string;
    contactShortcutBtn: string;
    adminDashboard: string;
    rightsReserved: string;
  };
}

const FR_TRANSLATIONS: TranslationSchema = {
  nav: {
    home: 'Accueil',
    branches: '6 Branches',
    fondation: 'PMB Fondation',
    news: 'Actualités',
    contact: 'Contact',
    requestQuote: 'Demander un devis',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    languageLabel: 'Langue',
    drcGroupLabel: 'Langues Nationales · RDC (4)',
    intlGroupLabel: 'Langues Internationales (16)',
    activeQuotesLabel: 'demandes de devis en cours',
    scrollToTop: 'Haut de page',
    scrollToBottom: 'Bas de page',
  },
  hero: {
    holidaySlogan:
      'PMB GROUP SARL vous souhaite de Joyeuses Fêtes et une excellente année 2027 !',
    defaultSlogan: 'PMB GROUP SARL — Pôle Multiservices, Logistique & Action Sociale',
    holidayHeadline: 'Votre Partenaire Logistique et Humanitaire pour Fêter la Victoire en 2027',
    defaultHeadline: 'Votre Partenaire Logistique, Commercial et Humanitaire à Kinshasa',
    showGreeting: 'Voir le message de vœux PMB GROUP SARL',
    showPresentation: 'Présentation officielle PMB GROUP SARL',
    hidePresentation: 'Réduire la présentation',
    greetingDetail:
      'PMB GROUP SARL (RCCM/24-A-04653 P-Id) mobilise ses 6 divisions opérationnelles à Kinshasa — télécoms, alimentation, transport multimodal, immobilier, événementiel LED et solidarité sociale — au service des particuliers et entreprises.',
    donateFondation: 'Offrir un Don (Fondation)',
    shipTransport: 'Expédier (Transport)',
    holidayShop: 'Offres de Noël (Shop)',
    exploreShop: 'Boutique & Services (Shop)',
    branchesBtn: '6 Branches',
    carouselTitle: 'Carrousel des 6 branches',
    pause: 'Pause',
    play: 'Lecture',
    prevBranch: 'Branche précédente',
    nextBranch: 'Branche suivante',
    servicesCount: 'prestations',
    detailSheet: 'Fiche détaillée',
    openFondationSpace: 'Espace PMB Fondation',
  },
  branches: {
    'pmb-shop': {
      name: 'PMB Shop',
      shortName: 'Shop',
      mission: 'Connectivité et services numériques de proximité pour particuliers et revendeurs.',
    },
    'pmb-store': {
      name: 'PMB Store',
      shortName: 'Store',
      mission: 'Distribution de produits de première nécessité et de boissons de qualité.',
    },
    'pmb-transport': {
      name: 'PMB Transport',
      shortName: 'Transport',
      mission:
        'Mobilité urbaine, transport multimodal (terrestre, maritime par paquebot, aérien par avion) et logistique Import & Export connectée.',
    },
    'pmb-immobilier': {
      name: 'PMB Immo',
      shortName: 'Immo',
      mission: 'Immobilier, location, vente, gestion et rénovation de bâtiments.',
    },
    'pmb-event': {
      name: 'PMB Events',
      shortName: 'Events',
      mission: 'Production audiovisuelle, sonorisation Line Array, écrans LED et événements.',
    },
    'pmb-fondation': {
      name: 'PMB Fondation',
      shortName: 'Fondation',
      mission: 'Actions sociales, aide humanitaire et encadrement communautaire.',
    },
  },
  servicesSection: {
    kicker: '6 Branches Officielles · Kinshasa',
    title: 'Nos pôles opérationnels',
    subtitle:
      'Sélectionnez une branche pour ouvrir sa fiche détaillée, ses prestations et ses modalités d’intervention.',
    searchPlaceholder: 'Rechercher (Transport, LED, Shop...)',
    allBranches: 'Toutes les branches (6)',
    catalogTab: 'Catalogue Shop & Store',
    emptyTitle: 'Aucune prestation ne correspond à votre recherche',
    emptySubtitle: 'Réinitialisez la recherche pour afficher les 6 branches officielles.',
    resetSearch: 'Afficher les 6 branches',
    orderBtn: 'Commander',
    available: 'Disponible',
    onOrder: 'Sur commande',
  },
  modal: {
    branchWord: 'Branche',
    officialMission: 'Mission officielle',
    operationalDeployment: 'Déploiement opérationnel',
    keyServices: 'Services & Prestations Clés',
    requestQuoteFor: 'Demander un devis pour',
    contactWhatsapp: 'Contacter sur WhatsApp',
    fondationGateway: 'Passerelle de Paiement Fondation',
  },
  countdown: {
    targetLabel: 'Cap sur le 1er Janvier 2027 · 00h00',
    title: 'Compte à rebours avant 2027 — PMB GROUP SARL',
    editionLabel: 'Kinshasa, RDC · Édition Fêtes',
    days: 'Jours',
    hours: 'Heures',
    minutes: 'Minutes',
    seconds: 'Secondes',
    celebrationBadge: '1er – 5 Janvier 2027 · Célébration Officielle',
    celebrationTitle: 'BONNE ANNÉE 2027 — PMB GROUP SARL',
    celebrationBody:
      'La Direction et les équipes des 6 branches de PMB GROUP SARL à Kinshasa vous adressent leurs vœux les plus chaleureux de santé, de paix et de réussite tout au long de cette nouvelle année 2027.',
  },
  clock: {
    liveClockLabel: 'Heure officielle en direct',
    kinshasaOption: 'Kinshasa (WAT · UTC+1)',
    localOption: 'Heure locale',
    kinshasaShort: 'Kinshasa UTC+1',
    localShort: 'Local',
  },
  maintenance: {
    badge: 'Intervention Technique en Cours',
    title: 'SITE EN MAINTENANCE',
    defaultMessage:
      "Site en cours de maintenance. L'équipe de PMB GROUP SARL optimise vos services. Nous revenons très vite !",
    whatsappLabel: 'WhatsApp',
    adminBtn: 'Dashboard Admin',
  },
  footer: {
    quickFindKicker: 'Google Search & Google Maps · Kinshasa',
    quickFindTitle: 'Comment trouver PMB GROUP SARL sur Google ?',
    quickFindDesc:
      '1. Tapez « PMB GROUP SARL Kinshasa » ou « site:pmb-group-sarl-kinshasa.ai.studio » sur Google · 2. Sur Google Maps, recherchez « Bandal Synkin Arrêt Station Tshibangu » · 3. Vérifiez le RCCM/24-A-04653 P-Id.',
    googleSearchBtn: 'Google Search',
    googleMapsBtn: 'Google Maps',
    fullGuideBtn: 'Guide complet',
    helpSupportTitle: 'Aide & Support',
    helpSupportDesc:
      'Accédez rapidement au guide pour nous trouver sur Google, aux réponses aux questions fréquentes (FAQ) ou à notre équipe client à Kinshasa.',
    findUsGuideBtn: 'Comment nous trouver',
    faqShortcutBtn: 'Consulter la FAQ',
    contactShortcutBtn: 'Contacter le support',
    adminDashboard: 'Dashboard Admin',
    rightsReserved: 'Tous droits réservés.',
  },
};

type PartialTranslations = {
  [K in keyof TranslationSchema]?: Partial<TranslationSchema[K]>;
};

const TRANSLATIONS_MAP: Record<LanguageCode, PartialTranslations> = {
  fr: FR_TRANSLATIONS,

  // 1. LINGÁLA (ln)
  ln: {
    nav: {
      home: 'Boyambi',
      branches: 'Bitape 6',
      fondation: 'PMB Fondation',
      news: 'Bansango',
      contact: 'Kosolola',
      requestQuote: 'Sɛnga ntalo (Devis)',
      openMenu: 'Fungola menu',
      closeMenu: 'Kanga menu',
      languageLabel: 'Lokótá',
      drcGroupLabel: 'Ndinga ya Ekólo RDC (4)',
      intlGroupLabel: 'Ndinga ya Mokili Mobimba (16)',
      activeQuotesLabel: 'bosɛngi ntalo ezali kosalama',
      scrollToTop: 'Mata na likoló',
      scrollToBottom: 'Kita na nsé',
    },
    hero: {
      holidaySlogan:
        'PMB GROUP SARL ezali kopesa bino Fɛti ya Esengo mpe Mobu ya Sika 2027 ya Bolamu!',
      defaultSlogan: 'PMB GROUP SARL — Misala mingi, Transport mpe Lisalisi ya Bato',
      holidayHeadline:
        'Moninga na bino ya Transport mpe Lisalisi ya Bato mpo na kosepela Elonga na 2027',
      defaultHeadline: 'Moninga na bino ya Transport, Mombonge mpe Lisalisi na Kinshasa',
      showGreeting: 'Tánga maloba ya libonza ya PMB GROUP SARL',
      showPresentation: 'Boyebi ya PMB GROUP SARL',
      hidePresentation: 'Kitisa boyebi',
      greetingDetail:
        'PMB GROUP SARL (RCCM/24-A-04653 P-Id) ezali kosala na bitape 6 na Kinshasa — telefone, bilei, transport ya mabele, mayi mpe mpepo, bandako, ba-fɛti LED mpe lisalisi ya bana na bato.',
      donateFondation: 'Pesa Likabo (Fondation)',
      shipTransport: 'Tinda Biloko (Transport)',
      holidayShop: 'Bomba ya Noɛlɛ (Shop)',
      exploreShop: 'Magazini & Misala (Shop)',
      branchesBtn: 'Bitape 6',
      carouselTitle: 'Bitape 6 ya PMB GROUP SARL',
      pause: 'Tɛlɛma',
      play: 'Tambola',
      prevBranch: 'Etape ya liboso',
      nextBranch: 'Etape elandi',
      servicesCount: 'misala',
      detailSheet: 'Tála makambo nyonso',
      openFondationSpace: 'Ndako ya PMB Fondation',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Misala ya telefone, ba-unités, internet mpe Mobile Money pene na bino.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Kokabola mai ya peto, masanga ya mbuma mpe bilei ya ntina mikolo nyonso.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission:
          'Kotambwisa bato mpe biloko na nzela ya mabele, masuwa (paquebot) mpe mpepo (avion) na Import-Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Kotonga, kobongisa, kofutela mpe koteka bandako mpe mabele na kimia.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Ba-écran LED ya minene, son ya makasi Line Array mpe kobongisa bafɛti.',
      },
      'pmb-fondation': {
        name: 'PMB Fondation',
        shortName: 'Fondation',
        mission: 'Kosunga bato bazangi, kopesa bana mikanda ya kelasi mpe botomboli bato.',
      },
    },
    servicesSection: {
      kicker: 'Bitape 6 ya Leta · Kinshasa',
      title: 'Misala na biso ya mikolo nyonso',
      subtitle: 'Pona etape moko mpo na komona misala na yango mpe ndenge ya kosala.',
      searchPlaceholder: 'Luka mosala (Transport, LED, Shop...)',
      allBranches: 'Bitape nyonso (6)',
      catalogTab: 'Biloko ya Shop & Store',
      emptyTitle: 'Eloko moko te ekokani na boluki na yo',
      emptySubtitle: 'Banda lisusu boluki mpo na komona bitape 6 nyonso.',
      resetSearch: 'Lakisa bitape 6',
      orderBtn: 'Somba / Sɛnga',
      available: 'Ezali',
      onOrder: 'Na komande',
    },
    modal: {
      branchWord: 'Etape',
      officialMission: 'Mosala ya liboso',
      operationalDeployment: 'Ndenge tosalaka na Kinshasa',
      keyServices: 'Misala ya ntina',
      requestQuoteFor: 'Sɛnga ntalo mpo na',
      contactWhatsapp: 'Solola na WhatsApp',
      fondationGateway: 'Futa to pesa likabo (Fondation)',
    },
    countdown: {
      targetLabel: 'Kokoma na 1er Yanuali 2027 · 00h00',
      title: 'Kotánga mikolo tii na 2027 — PMB GROUP SARL',
      editionLabel: 'Kinshasa, RDC · Fɛti ya Mobu',
      days: 'Mikolo',
      hours: 'Ngonga',
      minutes: 'Minuti',
      seconds: 'Sekonde',
      celebrationBadge: '1 – 5 Yanuali 2027 · Fɛti ya Ekólo',
      celebrationTitle: 'MOBU ELAMU 2027 — PMB GROUP SARL',
      celebrationBody:
        'Bakambi mpe basali ya bitape 6 ya PMB GROUP SARL na Kinshasa bazali kotombela bino kolongono ya nzoto, kimia mpe elonga na mobu ya sika 2027.',
    },
    clock: {
      liveClockLabel: 'Ngonga ya solo sikoyo',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Ngonga ya esika ozali',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Esika ozali',
    },
    maintenance: {
      badge: 'Bobongisi ya Tekiniki Ezali Kosalama',
      title: 'SITE EZALI NA BOBONGISI',
      defaultMessage:
        'Site ezali sikoyo na bobongisi. Ekipi ya PMB GROUP SARL ezali kobongisa misala na bino. Tokozonga nokinoki!',
      whatsappLabel: 'WhatsApp',
      adminBtn: 'Dashboard Admin',
    },
    footer: {
      quickFindKicker: 'Google Search & Google Maps · Kinshasa',
      quickFindTitle: 'Ndenge nini kokuta PMB GROUP SARL na Google ?',
      quickFindDesc:
        '1. Koma « PMB GROUP SARL Kinshasa » to « site:pmb-group-sarl-kinshasa.ai.studio » na Google · 2. Na Google Maps, luka « Bandal Synkin Arrêt Station Tshibangu » · 3. Tala RCCM/24-A-04653 P-Id.',
      googleSearchBtn: 'Google Search',
      googleMapsBtn: 'Google Maps',
      fullGuideBtn: 'Malako mobimba',
      adminDashboard: 'Dashboard Admin',
      rightsReserved: 'Makoki nyonso ebatelami.',
    },
  },

  // 2. KIKONGO / KITUBA (kg)
  kg: {
    nav: {
      home: 'Lubantiku',
      branches: 'Bitini 6',
      fondation: 'PMB Fondation',
      news: 'Bansangu',
      contact: 'Kusolola',
      requestQuote: 'Lomba ntalu (Devis)',
      openMenu: 'Kangula menu',
      closeMenu: 'Kanga menu',
      languageLabel: 'Ndinga',
      drcGroupLabel: 'Bandînga ya Ekólo RDC (4)',
      intlGroupLabel: 'Bandînga ya Nsi-Nsi (16)',
      activeQuotesLabel: 'ndomba ya ntalu ke salama',
      scrollToTop: 'Tomboka na zulu',
      scrollToBottom: 'Kulumuka na nsi',
    },
    hero: {
      holidaySlogan:
        'PMB GROUP SARL ke pesa beno Fɛti ya Kyese mpe Mvula ya Mpa 2027 ya Mbote!',
      defaultSlogan: 'PMB GROUP SARL — Bisalu mingi, Transport mpe Lusadisu ya Bantu',
      holidayHeadline:
        'Nkweno na beno ya Transport mpe Lusadisu samu na kusepela Nunga na 2027',
      defaultHeadline: 'Nkweno na beno ya Transport, Mumbongo mpe Lusadisu na Kinshasa',
      showGreeting: 'Tanga mambu ya kyese ya PMB GROUP SARL',
      showPresentation: 'Kuzaba PMB GROUP SARL',
      hidePresentation: 'Kufika kuzaba',
      greetingDetail:
        'PMB GROUP SARL (RCCM/24-A-04653 P-Id) ke sala na bitini 6 na Kinshasa — telefone, madya, transport ya ntoto, maza mpe ndeke, banzo, ba-écran LED mpe lusadisu ya bantu.',
      donateFondation: 'Pesa Makabu (Fondation)',
      shipTransport: 'Tinda Bima (Transport)',
      holidayShop: 'Mambu ya Noɛlɛ (Shop)',
      exploreShop: 'Magazini & Bisalu (Shop)',
      branchesBtn: 'Bitini 6',
      carouselTitle: 'Bitini 6 ya PMB GROUP SARL',
      pause: 'Telama',
      play: 'Tambula',
      prevBranch: 'Kitini ya ntete',
      nextBranch: 'Kitini ke landa',
      servicesCount: 'bisalu',
      detailSheet: 'Tala mambu yonso',
      openFondationSpace: 'Nzo ya PMB Fondation',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Bisalu ya telefone, ba-unités, internet mpe Mobile Money pene-pene na beno.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Kukabula maza ya mbote, malafu ya mbuma mpe bima ya madya ya ntina.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission:
          'Kunata bantu mpe bima na ntoto, na masuwa (paquebot) mpe na ndeke (avion) na Import-Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Kuteka, kufutisa, kubongisa mpe kuyidika banzo mpe ntoto.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Ba-écran LED ya nene, son ya Line Array mpe kubongisa bafɛti.',
      },
      'pmb-fondation': {
        name: 'PMB Fondation',
        shortName: 'Fondation',
        mission: 'Kusadisa bantu ya mpasi, kupesa bana mikanda ya nzo-nkanda mpe lusadisu.',
      },
    },
    servicesSection: {
      kicker: 'Bitini 6 ya Leta · Kinshasa',
      title: 'Bisalu na beto ya mbote',
      subtitle: 'Pona kitini mosi samu na kumona bisalu na yo mpe mutindu ya kusala.',
      searchPlaceholder: 'Sosa kisalu (Transport, LED, Shop...)',
      allBranches: 'Bitini yonso (6)',
      catalogTab: 'Bima ya Shop & Store',
      emptyTitle: 'Kima mosi ve ke wakana na nsosa na nge',
      emptySubtitle: 'Vutuka na lubantiku samu na kumona bitini 6 yonso.',
      resetSearch: 'Monisa bitini 6',
      orderBtn: 'Lomba / Sumba',
      available: 'Ke vanda',
      onOrder: 'Na komande',
    },
    modal: {
      branchWord: 'Kitini',
      officialMission: 'Kisalu ya ntete',
      operationalDeployment: 'Mutindu beto ke salaka na Kinshasa',
      keyServices: 'Bisalu ya ntina',
      requestQuoteFor: 'Lomba ntalu samu na',
      contactWhatsapp: 'Solola na WhatsApp',
      fondationGateway: 'Futa to pesa makabu (Fondation)',
    },
    countdown: {
      targetLabel: 'Tii na 1er Yanuali 2027 · 00h00',
      title: 'Kutanga bilumbu tii na 2027 — PMB GROUP SARL',
      editionLabel: 'Kinshasa, RDC · Mambu ya Fɛti',
      days: 'Bilumbu',
      hours: 'Bangonga',
      minutes: 'Minuti',
      seconds: 'Sekonde',
      celebrationBadge: '1 – 5 Yanuali 2027 · Kyese ya Leta',
      celebrationTitle: 'MVULA YA MBOTE 2027 — PMB GROUP SARL',
      celebrationBody:
        'Bamfumu mpe bisadi ya bitini 6 ya PMB GROUP SARL na Kinshasa ke lombila beno mavimpi, ngemba mpe nunga na mvula ya mpa 2027.',
    },
    clock: {
      liveClockLabel: 'Ngonga ya kieleka ntangu yayi',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Ngonga ya kisika nge kele',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Kisika nge kele',
    },
    maintenance: {
      badge: 'Kubongisa ya Tekiniki Ke Salama',
      title: 'SITE KE NA KUBONGISAMA',
      defaultMessage:
        'Site ke na kubongisama ntangu yayi. Ekipi ya PMB GROUP SARL ke tomisa bisalu na beno. Beto ke vutuka nswalu!',
      whatsappLabel: 'WhatsApp',
      adminBtn: 'Dashboard Admin',
    },
    footer: {
      quickFindKicker: 'Google Search & Google Maps · Kinshasa',
      quickFindTitle: 'Mutindu nki kumona PMB GROUP SARL na Google ?',
      quickFindDesc:
        '1. Sonika « PMB GROUP SARL Kinshasa » to « site:pmb-group-sarl-kinshasa.ai.studio » na Google · 2. Na Google Maps, sosa « Bandal Synkin Arrêt Station Tshibangu » · 3. Tala RCCM/24-A-04653 P-Id.',
      googleSearchBtn: 'Google Search',
      googleMapsBtn: 'Google Maps',
      fullGuideBtn: 'Mambu yonso',
      adminDashboard: 'Dashboard Admin',
      rightsReserved: 'Banswa yonso ke bumbama.',
    },
  },

  // 3. TSHILUBA (lua)
  lua: {
    nav: {
      home: 'Mubangilu',
      branches: 'Bitupa 6',
      fondation: 'PMB Fondation',
      news: 'Ngumu',
      contact: 'Kuyukila',
      requestQuote: 'Lomba mushinga (Devis)',
      openMenu: 'Unzulula menu',
      closeMenu: 'Kanga menu',
      languageLabel: 'Muakulu',
      drcGroupLabel: 'Miakulu ya Ditunga dia RDC (4)',
      intlGroupLabel: 'Miakulu ya Buloba Bua Mjima (16)',
      activeQuotesLabel: 'dilomba dia mushinga didi dienzeka',
      scrollToTop: 'Banda ku kuulu',
      scrollToBottom: 'Pueka muinshi',
    },
    hero: {
      holidaySlogan:
        'PMB GROUP SARL udi unuvudila Ditalala dia Noɛlɛ ne Tshipidilu tshimpe tshia 2027!',
      defaultSlogan: 'PMB GROUP SARL — Midimu ya bungi, Transport ne Dikuatshisha Bantu',
      holidayHeadline:
        'Muena mudimu wenu wa Transport ne Dikuatshisha bua kusanka Bupole mu 2027',
      defaultHeadline: 'Muena mudimu wenu wa Transport, Mushinga ne Dikuatshisha mu Kinshasa',
      showGreeting: 'Bala mêyi a disanka a PMB GROUP SARL',
      showPresentation: 'Diumvua dia PMB GROUP SARL',
      hidePresentation: 'Kepesha diumvua',
      greetingDetail:
        'PMB GROUP SARL (RCCM/24-A-04653 P-Id) udi wenza mudimu mu bitupa 6 mu Kinshasa — telefone, biakudia, transport wa panshi, mâyi ne ndeke, nzubu, ba-écran LED ne dikuatshisha dia bantu.',
      donateFondation: 'Fila Dipa (Fondation)',
      shipTransport: 'Tuma Bintu (Transport)',
      holidayShop: 'Masanka a Noɛlɛ (Shop)',
      exploreShop: 'Magazini & Midimu (Shop)',
      branchesBtn: 'Bitupa 6',
      carouselTitle: 'Bitupa 6 bia PMB GROUP SARL',
      pause: 'Imana',
      play: 'Enda',
      prevBranch: 'Tshitupa tshia kumpala',
      nextBranch: 'Tshitupa tshidi tshilonda',
      servicesCount: 'midimu',
      detailSheet: 'Tangila bionso',
      openFondationSpace: 'Nzubu wa PMB Fondation',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Midimu ya telefone, ba-unités, internet ne Mobile Money pabuipi nenu.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Kuabanya mâyi mimpe, mayi a bimuma ne biakudia bia mushinga.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission:
          'Kuambula bantu ne bintu panshi, mu mazuwa (paquebot) ne mu ndeke (avion) mu Import-Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Kupana, kusomba, kulongolola ne kuibaka nzubu ne maloba.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Ba-écran LED binene, tshiona tshia Line Array ne kulongolola masanka.',
      },
      'pmb-fondation': {
        name: 'PMB Fondation',
        shortName: 'Fondation',
        mission: 'Kukuatshisha bapele, kupesha bana mikanda ya kalasa ne dikolesha bantu.',
      },
    },
    servicesSection: {
      kicker: 'Bitupa 6 bia Bulelela · Kinshasa',
      title: 'Midimu yetu ya mushinga',
      subtitle: 'Sunguila tshitupa tshimue bua kumona midimu yatshio ne mushindu wa kuyenza.',
      searchPlaceholder: 'Keba mudimu (Transport, LED, Shop...)',
      allBranches: 'Bitupa bionso (6)',
      catalogTab: 'Bintu bia Shop & Store',
      emptyTitle: 'Kakuena mudimu udi ukumbana ne dikeba diebe to',
      emptySubtitle: 'Pingana ku ntuadijilu bua kumona bitupa 6 bionso.',
      resetSearch: 'Leja bitupa 6',
      orderBtn: 'Lomba / Sumba',
      available: 'Bidi kuoku',
      onOrder: 'Pa komande',
    },
    modal: {
      branchWord: 'Tshitupa',
      officialMission: 'Mudimu munene',
      operationalDeployment: 'Mushindu utudi tuenza mu Kinshasa',
      keyServices: 'Midimu ya mushinga',
      requestQuoteFor: 'Lomba mushinga bua',
      contactWhatsapp: 'Yukila pa WhatsApp',
      fondationGateway: 'Futa anyi fila dipa (Fondation)',
    },
    countdown: {
      targetLabel: 'Too ne ku 1er Yanuali 2027 · 00h00',
      title: 'Kubala matuku too ne mu 2027 — PMB GROUP SARL',
      editionLabel: 'Kinshasa, RDC · Tshikondo tshia Masanka',
      days: 'Matuku',
      hours: 'Mêba',
      minutes: 'Minite',
      seconds: 'Sekonde',
      celebrationBadge: '1 – 5 Yanuali 2027 · Disanka dia Bulelela',
      celebrationTitle: 'TSHIDIMU TSHIMPE 2027 — PMB GROUP SARL',
      celebrationBody:
        'Balombodi ne bena mudimu ba bitupa 6 bia PMB GROUP SARL mu Kinshasa badi banujingila bukole bua mubidi, ditalala ne diambulula mu tshidimu tshipiatshipia 2027.',
    },
    clock: {
      liveClockLabel: 'Dîba dia bulelela mpindieu',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Dîba dia muaba uudi',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Muaba uudi',
    },
    maintenance: {
      badge: 'Dulongolola dia Tekiniki Didi Dienzibua',
      title: 'SITE UDI MU DULONGOLOLA',
      defaultMessage:
        'Site udi mu dulongolola mpindieu. Tshisumbu tshia PMB GROUP SARL tshidi tshilongolola midimu yenu. Netupingane lubilu!',
      whatsappLabel: 'WhatsApp',
      adminBtn: 'Dashboard Admin',
    },
    footer: {
      quickFindKicker: 'Google Search & Google Maps · Kinshasa',
      quickFindTitle: 'Mushindu kayi wa kupeta PMB GROUP SARL pa Google ?',
      quickFindDesc:
        '1. Funda « PMB GROUP SARL Kinshasa » anyi « site:pmb-group-sarl-kinshasa.ai.studio » pa Google · 2. Pa Google Maps, keba « Bandal Synkin Arrêt Station Tshibangu » · 3. Tangila RCCM/24-A-04653 P-Id.',
      googleSearchBtn: 'Google Search',
      googleMapsBtn: 'Google Maps',
      fullGuideBtn: 'Mêyi onso',
      adminDashboard: 'Dashboard Admin',
      rightsReserved: 'Makokeshi onso mmalama.',
    },
  },

  // 4. KISWAHILI (sw)
  sw: {
    nav: {
      home: 'Mwanzo',
      branches: 'Matawi 6',
      fondation: 'PMB Fondation',
      news: 'Habari',
      contact: 'Wasiliana',
      requestQuote: 'Omba Makadirio (Devis)',
      openMenu: 'Fungua menyu',
      closeMenu: 'Funga menyu',
      languageLabel: 'Lugha',
      drcGroupLabel: 'Lugha za Taifa · RDC (4)',
      intlGroupLabel: 'Lugha za Kimataifa (16)',
      activeQuotesLabel: 'maombi ya makadirio yanashughulikiwa',
      scrollToTop: 'Nenda juu ya ukurasa',
      scrollToBottom: 'Shuka chini ya ukurasa',
    },
    hero: {
      holidaySlogan:
        'PMB GROUP SARL inawatakia Sikukuu Njema na Mwaka Mpya wa 2027 wenye mafanikio!',
      defaultSlogan: 'PMB GROUP SARL — Huduma Nyingi, Usafirishaji & Msaada wa Kijamii',
      holidayHeadline:
        'Mshirika wako wa Usafirishaji na Utu kwa ajili ya Kusherehekea Ushindi mwaka 2027',
      defaultHeadline: 'Mshirika wako wa Usafirishaji, Biashara na Msaada mjini Kinshasa',
      showGreeting: 'Soma ujumbe wa salamu wa PMB GROUP SARL',
      showPresentation: 'Utambulisho rasmi wa PMB GROUP SARL',
      hidePresentation: 'Funga maelezo',
      greetingDetail:
        'PMB GROUP SARL (RCCM/24-A-04653 P-Id) inaendesha vitengo 6 mjini Kinshasa — mawasiliano, chakula, usafirishaji wa nchi kavu, bahari na anga, majengo, skrini za LED na mshikamano wa kijamii.',
      donateFondation: 'Toa Mchango (Fondation)',
      shipTransport: 'Tuma Mizigo (Transport)',
      holidayShop: 'Ofa za Krismasi (Shop)',
      exploreShop: 'Duka & Huduma (Shop)',
      branchesBtn: 'Matawi 6',
      carouselTitle: 'Matawi 6 ya PMB GROUP SARL',
      pause: 'Simamisha',
      play: 'Endesha',
      prevBranch: 'Tawi lililopita',
      nextBranch: 'Tawi linalofuata',
      servicesCount: 'huduma',
      detailSheet: 'Maelezo kamili',
      openFondationSpace: 'Ukumbi wa PMB Fondation',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Mawasiliano, vocha, intaneti na huduma za Mobile Money karibu nawe.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Usambazaji wa bidhaa muhimu za nyumbani, maji na vinywaji bora.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission:
          'Usafiri wa mijini, usafirishaji wa nchi kavu, meli (paquebot) na ndege (avion) kwa Import & Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Uuzaji, upangishaji, usimamizi na ukarabati wa majengo na viwanja.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Utengenezaji wa hafla, sauti za Line Array na skrini kubwa za LED.',
      },
      'pmb-fondation': {
        name: 'PMB Fondation',
        shortName: 'Fondation',
        mission: 'Huduma za kijamii, msaada wa kibinadamu na maendeleo ya jamii.',
      },
    },
    servicesSection: {
      kicker: 'Matawi 6 Rasmi · Kinshasa',
      title: 'Vitengo vyetu vya utendaji',
      subtitle: 'Chagua tawi ili kufungua maelezo yake kamili, huduma na namna ya kufanya kazi.',
      searchPlaceholder: 'Tafuta huduma (Transport, LED, Shop...)',
      allBranches: 'Matawi yote (6)',
      catalogTab: 'Bidhaa za Shop & Store',
      emptyTitle: 'Hakuna huduma inayolingana na utafutaji wako',
      emptySubtitle: 'Weka upya utafutaji ili kuona matawi yote 6 rasmi.',
      resetSearch: 'Onyesha matawi 6',
      orderBtn: 'Agiza sasa',
      available: 'Inapatikana',
      onOrder: 'Kwa oda',
    },
    modal: {
      branchWord: 'Tawi',
      officialMission: 'Dhamira rasmi',
      operationalDeployment: 'Utekelezaji mjini Kinshasa',
      keyServices: 'Huduma Kuu',
      requestQuoteFor: 'Omba makadirio kwa',
      contactWhatsapp: 'Wasiliana kwa WhatsApp',
      fondationGateway: 'Lango la Malipo Fondation',
    },
    countdown: {
      targetLabel: 'Kuelekea 1 Januari 2027 · 00:00',
      title: 'Hesabu ya siku kabla ya 2027 — PMB GROUP SARL',
      editionLabel: 'Kinshasa, RDC · Toleo la Sikukuu',
      days: 'Siku',
      hours: 'Saa',
      minutes: 'Dakika',
      seconds: 'Sekunde',
      celebrationBadge: '1 – 5 Januari 2027 · Sherehe Rasmi',
      celebrationTitle: 'HERI YA MWAKA MPYA 2027 — PMB GROUP SARL',
      celebrationBody:
        'Uongozi na timu za matawi 6 ya PMB GROUP SARL mjini Kinshasa zinawatakia heri ya afya njema, amani na mafanikio tele katika mwaka huu mpya wa 2027.',
    },
    clock: {
      liveClockLabel: 'Saa kamili moja kwa moja',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Saa ya mahali ulipo',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Mahali ulipo',
    },
    maintenance: {
      badge: 'Marekebisho ya Kiufundi Yanaendelea',
      title: 'TOVUTI IPO KATIKA MATENGENEZO',
      defaultMessage:
        'Tovuti ipo katika matengenezo kwa sasa. Timu ya PMB GROUP SARL inaboresha huduma zenu. Tutarudi hivi punde!',
      whatsappLabel: 'WhatsApp',
      adminBtn: 'Dashboard Admin',
    },
    footer: {
      quickFindKicker: 'Google Search & Google Maps · Kinshasa',
      quickFindTitle: 'Jinsi ya kupata PMB GROUP SARL kwenye Google?',
      quickFindDesc:
        '1. Andika « PMB GROUP SARL Kinshasa » au « site:pmb-group-sarl-kinshasa.ai.studio » kwenye Google · 2. Kwenye Google Maps, tafuta « Bandal Synkin Arrêt Station Tshibangu » · 3. Hakikisha RCCM/24-A-04653 P-Id.',
      googleSearchBtn: 'Google Search',
      googleMapsBtn: 'Google Maps',
      fullGuideBtn: 'Mwongozo kamili',
      adminDashboard: 'Dashboard Admin',
      rightsReserved: 'Haki zote zimehifadhiwa.',
    },
  },

  // 5. ENGLISH (en)
  en: {
    nav: {
      home: 'Home',
      branches: '6 Branches',
      fondation: 'PMB Foundation',
      news: 'News',
      contact: 'Contact',
      requestQuote: 'Request a Quote',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      languageLabel: 'Language',
      drcGroupLabel: 'DRC National Languages (4)',
      intlGroupLabel: 'International Languages (16)',
      activeQuotesLabel: 'active quote requests',
      scrollToTop: 'Scroll to top',
      scrollToBottom: 'Scroll to bottom',
    },
    hero: {
      holidaySlogan:
        'PMB GROUP SARL wishes you Happy Holidays and a prosperous New Year 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multi-Service Group, Logistics & Social Action',
      holidayHeadline: 'Your Logistics & Humanitarian Partner to Celebrate Victory in 2027',
      defaultHeadline: 'Your Logistics, Commercial & Humanitarian Partner in Kinshasa',
      showGreeting: 'Read the PMB GROUP SARL holiday message',
      showPresentation: 'Official PMB GROUP SARL overview',
      hidePresentation: 'Collapse overview',
      greetingDetail:
        'PMB GROUP SARL (RCCM/24-A-04653 P-Id) mobilizes its 6 operational divisions in Kinshasa — telecoms, FMCG, multimodal transport, real estate, LED events and social solidarity — for individuals and businesses.',
      donateFondation: 'Donate (Foundation)',
      shipTransport: 'Ship Cargo (Transport)',
      holidayShop: 'Holiday Deals (Shop)',
      exploreShop: 'Shop & Services',
      branchesBtn: '6 Branches',
      carouselTitle: '6 Official Divisions Carousel',
      pause: 'Pause',
      play: 'Play',
      prevBranch: 'Previous branch',
      nextBranch: 'Next branch',
      servicesCount: 'services',
      detailSheet: 'View details',
      openFondationSpace: 'PMB Foundation Space',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Connectivity, smartphones, mobile money and digital services for everyone.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Wholesale & retail distribution of essential groceries, water and fresh juices.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission:
          'Urban mobility and multimodal freight (land, sea vessel & air cargo) with connected Import & Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Real estate sales, rentals, property management and full building renovation.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Audiovisual production, Line Array sound systems, giant LED screens & staging.',
      },
      'pmb-fondation': {
        name: 'PMB Foundation',
        shortName: 'Foundation',
        mission: 'Social solidarity, humanitarian aid, school kits and community support.',
      },
    },
    servicesSection: {
      kicker: '6 Official Divisions · Kinshasa',
      title: 'Our Operational Divisions',
      subtitle: 'Select a division to inspect its full service sheet and operating modalities.',
      searchPlaceholder: 'Search services (Transport, LED, Shop...)',
      allBranches: 'All Branches (6)',
      catalogTab: 'Shop & Store Catalog',
      emptyTitle: 'No service matches your search',
      emptySubtitle: 'Reset your search to display all 6 official divisions.',
      resetSearch: 'Show 6 branches',
      orderBtn: 'Order',
      available: 'Available',
      onOrder: 'On request',
    },
    modal: {
      branchWord: 'Division',
      officialMission: 'Official Mission',
      operationalDeployment: 'Operational Deployment',
      keyServices: 'Key Services & Solutions',
      requestQuoteFor: 'Request a quote for',
      contactWhatsapp: 'Chat on WhatsApp',
      fondationGateway: 'Foundation Payment Gateway',
    },
    countdown: {
      targetLabel: 'Countdown to January 1, 2027 · 00:00',
      title: 'New Year 2027 Countdown — PMB GROUP SARL',
      editionLabel: 'Kinshasa, DRC · Holiday Edition',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
      celebrationBadge: 'January 1 – 5, 2027 · Official Celebration',
      celebrationTitle: 'HAPPY NEW YEAR 2027 — PMB GROUP SARL',
      celebrationBody:
        'Management and all 6 divisions of PMB GROUP SARL in Kinshasa wish you good health, peace and success throughout 2027.',
    },
    clock: {
      liveClockLabel: 'Live Official Time',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Visitor Local Time',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Local',
    },
    maintenance: {
      badge: 'Technical Maintenance in Progress',
      title: 'SITE UNDER MAINTENANCE',
      defaultMessage:
        'Site under maintenance. The PMB GROUP SARL team is optimizing your services. We will be back very soon!',
      whatsappLabel: 'WhatsApp',
      adminBtn: 'Dashboard Admin',
    },
    footer: {
      quickFindKicker: 'Google Search & Google Maps · Kinshasa',
      quickFindTitle: 'How to find PMB GROUP SARL on Google?',
      quickFindDesc:
        '1. Search "PMB GROUP SARL Kinshasa" or "site:pmb-group-sarl-kinshasa.ai.studio" on Google · 2. On Google Maps, search "Bandal Synkin Arrêt Station Tshibangu" · 3. Verify RCCM/24-A-04653 P-Id.',
      googleSearchBtn: 'Google Search',
      googleMapsBtn: 'Google Maps',
      fullGuideBtn: 'Step-by-step guide',
      helpSupportTitle: 'Help & Support',
      helpSupportDesc:
        'Quickly access our Google Search & Maps guide, explore Frequently Asked Questions (FAQ), or contact our Kinshasa client team.',
      findUsGuideBtn: 'How to find us',
      faqShortcutBtn: 'Go to FAQ',
      contactShortcutBtn: 'Contact Support',
      adminDashboard: 'Dashboard Admin',
      rightsReserved: 'All rights reserved.',
    },
  },

  // 6. PORTUGUÊS (pt)
  pt: {
    nav: {
      home: 'Início',
      branches: '6 Ramos',
      fondation: 'Fundação PMB',
      news: 'Notícias',
      contact: 'Contato',
      requestQuote: 'Pedir orçamento',
      languageLabel: 'Idioma',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL deseja Boas Festas e um excelente ano de 2027!',
      defaultSlogan: 'PMB GROUP SARL — Serviços Múltiplos, Logística & Ação Social',
      holidayHeadline: 'Seu Parceiro Logístico e Humanitário para Celebrar a Vitória em 2027',
      defaultHeadline: 'Seu Parceiro Logístico, Comercial e Humanitário em Kinshasa',
      donateFondation: 'Fazer Doação (Fundação)',
      shipTransport: 'Enviar Carga (Transporte)',
      exploreShop: 'Loja & Serviços (Shop)',
      branchesBtn: '6 Ramos',
      detailSheet: 'Ver detalhes',
      openFondationSpace: 'Espaço PMB Fundação',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Conectividade e serviços digitais de proximidade para clientes e revendedores.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Distribuição de produtos essenciais, água mineral e sumos naturais.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transporte',
        mission:
          'Mobilidade urbana e transporte multimodal (terrestre, marítimo e aéreo) Import & Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Imobiliária, aluguel, venda, gestão e reforma completa de edifícios.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Eventos',
        mission: 'Produção audiovisual, som Line Array e telas LED gigantes para eventos.',
      },
      'pmb-fondation': {
        name: 'PMB Fundação',
        shortName: 'Fundação',
        mission: 'Ações sociais, ajuda humanitária e apoio comunitário.',
      },
    },
    countdown: {
      targetLabel: 'Rumo a 1 de Janeiro de 2027 · 00h00',
      title: 'Contagem regressiva para 2027 — PMB GROUP SARL',
      days: 'Dias',
      hours: 'Horas',
      minutes: 'Minutos',
      seconds: 'Segundos',
      celebrationTitle: 'FELIZ ANO NOVO 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Hora oficial em direto',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Hora local',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Local',
    },
    maintenance: {
      badge: 'Manutenção Técnica em Curso',
      title: 'SITE EM MANUTENÇÃO',
      defaultMessage:
        'Site em manutenção. A equipe da PMB GROUP SARL está otimizando seus serviços. Voltamos em breve!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 7. ESPAÑOL (es)
  es: {
    nav: {
      home: 'Inicio',
      branches: '6 Ramas',
      fondation: 'Fundación PMB',
      news: 'Noticias',
      contact: 'Contacto',
      requestQuote: 'Solicitar presupuesto',
      languageLabel: 'Idioma',
    },
    hero: {
      holidaySlogan: '¡PMB GROUP SARL le desea Felices Fiestas y un excelente año 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multiservicios, Logística y Acción Social',
      holidayHeadline: 'Su Socio Logístico y Humanitario para Celebrar la Victoria en 2027',
      defaultHeadline: 'Su Socio Logístico, Comercial y Humanitario en Kinshasa',
      donateFondation: 'Hacer Donación (Fundación)',
      shipTransport: 'Enviar Carga (Transporte)',
      exploreShop: 'Tienda y Servicios (Shop)',
      branchesBtn: '6 Ramas',
      detailSheet: 'Ficha detallada',
      openFondationSpace: 'Espacio PMB Fundación',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Conectividad y servicios digitales de proximidad para particulares y comercios.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Distribución mayorista y minorista de alimentos esenciales y bebidas.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transporte',
        mission: 'Movilidad urbana y transporte multimodal (terrestre, marítimo y aéreo).',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Bienes raíces, alquiler, venta, gestión y renovación integral.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Eventos',
        mission: 'Producción audiovisual, sonido Line Array y pantallas gigantes LED.',
      },
      'pmb-fondation': {
        name: 'PMB Fundación',
        shortName: 'Fundación',
        mission: 'Acción social, ayuda humanitaria y apoyo comunitario.',
      },
    },
    countdown: {
      targetLabel: 'Rumbo al 1 de Enero de 2027 · 00:00',
      title: 'Cuenta regresiva para 2027 — PMB GROUP SARL',
      days: 'Días',
      hours: 'Horas',
      minutes: 'Minutos',
      seconds: 'Segundos',
      celebrationTitle: 'FELIZ AÑO NUEVO 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Hora oficial en vivo',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Hora local',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Local',
    },
    maintenance: {
      badge: 'Mantenimiento Técnico en Curso',
      title: 'SITIO EN MANTENIMIENTO',
      defaultMessage:
        'Sitio en mantenimiento. El equipo de PMB GROUP SARL está optimizando sus servicios. ¡Volvemos pronto!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 8. العربية (ar)
  ar: {
    nav: {
      home: 'الرئيسية',
      branches: 'الفروع الستة',
      fondation: 'مؤسسة PMB',
      news: 'الأخبار',
      contact: 'اتصل بنا',
      requestQuote: 'طلب عرض سعر',
      languageLabel: 'اللغة',
    },
    hero: {
      holidaySlogan: 'تتمنى لكم مجموعة PMB GROUP SARL أعياداً سعيدة وعام 2027 مزدهراً!',
      defaultSlogan: 'PMB GROUP SARL — خدمات متعددة، لوجستيات وعمل اجتماعي',
      holidayHeadline: 'شريككم اللوجستي والإنساني للاحتفال بالنجاح في 2027',
      defaultHeadline: 'شريككم اللوجستي والتجاري والإنساني في كينشاسا',
      donateFondation: 'تقديم تبرع (المؤسسة)',
      shipTransport: 'شحن البضائع (النقل)',
      exploreShop: 'المتجر والخدمات',
      branchesBtn: 'الفروع الستة',
      detailSheet: 'عرض التفاصيل',
      openFondationSpace: 'بوابة مؤسسة PMB',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'خدمات الاتصالات والهواتف والدفع عبر الهاتف المحمول.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'توزيع المنتجات الغذائية الأساسية والمياه والعصائر الطازجة.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'النقل البري والبحري والجوي وخدمات الاستيراد والتصدير.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'بيع وتأجير وإدارة وتجديد العقارات والمباني.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'الإنتاج السمعي البصري وشاشات LED العملاقة وتنظيم الفعاليات.',
      },
      'pmb-fondation': {
        name: 'مؤسسة PMB',
        shortName: 'Fondation',
        mission: 'العمل الاجتماعي والمساعدات الإنسانية ودعم المجتمع.',
      },
    },
    countdown: {
      targetLabel: 'نحو 1 يناير 2027 · 00:00',
      title: 'العد التنازلي لعام 2027 — PMB GROUP SARL',
      days: 'أيام',
      hours: 'ساعات',
      minutes: 'دقائق',
      seconds: 'ثوانٍ',
      celebrationTitle: 'سنة جديدة سعيدة 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'التوقيت المباشر',
      kinshasaOption: 'كينشاسا (UTC+1)',
      localOption: 'التوقيت المحلي',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'محلي',
    },
    maintenance: {
      badge: 'أعمال صيانة تقنية جارية',
      title: 'الموقع قيد الصيانة',
      defaultMessage:
        'الموقع قيد الصيانة حالياً. يعمل فريق PMB GROUP SARL على تحسين خدماتكم. سنعود قريباً!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 9. 中文 (zh)
  zh: {
    nav: {
      home: '首页',
      branches: '六大分支',
      fondation: 'PMB 基金会',
      news: '动态',
      contact: '联系我们',
      requestQuote: '申请报价',
      languageLabel: '语言',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL 祝您节日快乐，2027 年新年大吉！',
      defaultSlogan: 'PMB GROUP SARL — 综合服务、物流与社会公益中心',
      holidayHeadline: '您在金沙萨值得信赖的物流与公益合作伙伴，共迎 2027',
      defaultHeadline: '您在金沙萨的物流、商业与人道主义合作伙伴',
      donateFondation: '爱心捐赠（基金会）',
      shipTransport: '货运物流（Transport）',
      exploreShop: '商城与服务（Shop）',
      branchesBtn: '六大分支',
      detailSheet: '查看详情',
      openFondationSpace: '进入 PMB 基金会',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: '面向个人和商户的通讯充值、智能手机及移动支付服务。',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: '优质饮用水、天然果汁及日用食品批发与零售配送。',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: '城市出行与陆运、海运及空运多式联运进出口物流。',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: '房地产买卖、租赁、托管与建筑全面翻新工程。',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: '大型 LED 屏幕制作安装、专业音响与大型活动策划执行。',
      },
      'pmb-fondation': {
        name: 'PMB 基金会',
        shortName: 'Fondation',
        mission: '金沙萨人道主义援助、助学支持与社区帮扶行动。',
      },
    },
    countdown: {
      targetLabel: '迈向 2027 年 1 月 1 日 · 00:00',
      title: '2027 新年倒计时 — PMB GROUP SARL',
      days: '天',
      hours: '时',
      minutes: '分',
      seconds: '秒',
      celebrationTitle: '2027 新年快乐 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: '实时官方时间',
      kinshasaOption: '金沙萨 (WAT · UTC+1)',
      localOption: '本地时间',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: '本地',
    },
    maintenance: {
      badge: '系统技术维护中',
      title: '网站维护中',
      defaultMessage: '网站正在维护中，PMB GROUP SARL 团队正在优化服务，很快恢复！',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 10. DEUTSCH (de)
  de: {
    nav: {
      home: 'Startseite',
      branches: '6 Bereiche',
      fondation: 'PMB Stiftung',
      news: 'Aktuelles',
      contact: 'Kontakt',
      requestQuote: 'Angebot anfordern',
      languageLabel: 'Sprache',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL wünscht frohe Festtage und ein erfolgreiches Jahr 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multiservice, Logistik & Soziales Engagement',
      holidayHeadline: 'Ihr Logistik- und Sozialpartner für ein erfolgreiches Jahr 2027',
      defaultHeadline: 'Ihr Logistik-, Handels- und Hilfspartner in Kinshasa',
      donateFondation: 'Spenden (Stiftung)',
      shipTransport: 'Fracht senden (Transport)',
      exploreShop: 'Shop & Services',
      branchesBtn: '6 Bereiche',
      detailSheet: 'Details ansehen',
      openFondationSpace: 'PMB Stiftungsbereich',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Telekommunikation, Smartphones und Mobile-Money-Dienste vor Ort.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Groß- und Einzelhandel für Getränke und Grundnahrungsmittel.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Urbane Mobilität sowie Land-, See- und Luftfracht im Import & Export.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Immobilienverkauf, Vermietung, Verwaltung und Komplettsanierung.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Audiovisuelle Produktion, Line-Array-Sound und LED-Großbildwände.',
      },
      'pmb-fondation': {
        name: 'PMB Stiftung',
        shortName: 'Fondation',
        mission: 'Humanitäre Hilfe, Bildungsförderung und soziale Projekte.',
      },
    },
    countdown: {
      targetLabel: 'Countdown bis 1. Januar 2027 · 00:00',
      title: 'Neujahrs-Countdown 2027 — PMB GROUP SARL',
      days: 'Tage',
      hours: 'Stunden',
      minutes: 'Minuten',
      seconds: 'Sekunden',
      celebrationTitle: 'FROHES NEUES JAHR 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Aktuelle Uhrzeit',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Ortszeit',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Lokal',
    },
    maintenance: {
      badge: 'Technische Wartung läuft',
      title: 'SEITE IN WARTUNG',
      defaultMessage:
        'Website befindet sich in Wartung. Das Team von PMB GROUP SARL optimiert Ihre Dienste. Bis gleich!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 11. ITALIANO (it)
  it: {
    nav: {
      home: 'Home',
      branches: '6 Divisioni',
      fondation: 'Fondazione PMB',
      news: 'Notizie',
      contact: 'Contatti',
      requestQuote: 'Richiedi preventivo',
      languageLabel: 'Lingua',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL vi augura Buone Feste e un eccellente 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multiservizi, Logistica e Impegno Sociale',
      holidayHeadline: 'Il Vostro Partner Logistico e Umanitario per il 2027',
      defaultHeadline: 'Il Vostro Partner Logistico, Commerciale e Umanitario a Kinshasa',
      donateFondation: 'Dona ora (Fondazione)',
      shipTransport: 'Spedisci (Trasporti)',
      exploreShop: 'Shop e Servizi',
      branchesBtn: '6 Divisioni',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Connettività, smartphone e servizi Mobile Money di prossimità.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Distribuzione di beni di prima necessità, acqua e succhi naturali.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Trasporti',
        mission: 'Mobilità urbana e logistica multimodale (terra, mare e aria).',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Vendita, affitto, gestione e ristrutturazione immobiliare.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Eventi',
        mission: 'Produzione audiovisiva, audio Line Array e maxischermi LED.',
      },
      'pmb-fondation': {
        name: 'PMB Fondazione',
        shortName: 'Fondazione',
        mission: 'Azioni sociali, aiuti umanitari e sostegno alla comunità.',
      },
    },
    countdown: {
      targetLabel: 'Verso il 1° Gennaio 2027 · 00:00',
      title: 'Conto alla rovescia 2027 — PMB GROUP SARL',
      days: 'Giorni',
      hours: 'Ore',
      minutes: 'Minuti',
      seconds: 'Secondi',
      celebrationTitle: 'BUON ANNO 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Ora ufficiale in diretta',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Ora locale',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Locale',
    },
    maintenance: {
      badge: 'Manutenzione Tecnica in Corso',
      title: 'SITO IN MANUTENZIONE',
      defaultMessage:
        'Sito in manutenzione. Il team di PMB GROUP SARL sta ottimizzando i servizi. Torniamo presto!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 12. NEDERLANDS (nl)
  nl: {
    nav: {
      home: 'Home',
      branches: '6 Takken',
      fondation: 'PMB Stichting',
      news: 'Nieuws',
      contact: 'Contact',
      requestQuote: 'Offerte aanvragen',
      languageLabel: 'Taal',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL wenst u fijne feestdagen en een succesvol 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multiservice, Logistiek & Sociale Actie',
      defaultHeadline: 'Uw Logistieke, Commerciële en Humanitaire Partner in Kinshasa',
      branchesBtn: '6 Takken',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Connectiviteit, smartphones en Mobile Money-diensten.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Distributie van basisproducten, drinkwater en natuurlijke sappen.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Stedelijke mobiliteit en multimodaal transport (weg, zee, lucht).',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Verkoop, verhuur, beheer en renovatie van vastgoed.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Audiovisuele productie, Line Array-geluid en LED-schermen.',
      },
      'pmb-fondation': {
        name: 'PMB Stichting',
        shortName: 'Fondation',
        mission: 'Sociale solidariteit, humanitaire hulp en gemeenschapssteun.',
      },
    },
    countdown: {
      title: 'Aftellen naar 2027 — PMB GROUP SARL',
      days: 'Dagen',
      hours: 'Uren',
      minutes: 'Minuten',
      seconds: 'Seconden',
      celebrationTitle: 'GELUKKIG NIEUWJAAR 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Actuele tijd',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Lokale tijd',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Lokaal',
    },
    maintenance: {
      badge: 'Technisch Onderhoud Bezig',
      title: 'SITE IN ONDERHOUD',
      defaultMessage:
        'Website in onderhoud. Het team van PMB GROUP SARL optimaliseert uw diensten. Tot snel!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 13. РУССКИЙ (ru)
  ru: {
    nav: {
      home: 'Главная',
      branches: '6 направлений',
      fondation: 'Фонд PMB',
      news: 'Новости',
      contact: 'Контакты',
      requestQuote: 'Запросить расчёт',
      languageLabel: 'Язык',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL поздравляет вас с праздниками и Новым 2027 годом!',
      defaultSlogan: 'PMB GROUP SARL — Многопрофильная группа, логистика и социальная помощь',
      defaultHeadline: 'Ваш логистический, коммерческий и гуманитарный партнёр в Киншасе',
      branchesBtn: '6 направлений',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Связь, смартфоны и сервисы мобильных платежей.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Поставка товаров первой необходимости, воды и натуральных соков.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Городские и международные перевозки (авто, морской и авиафрахт).',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Продажа, аренда, управление и ремонт недвижимости.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Светодиодные экраны LED, звук Line Array и организация мероприятий.',
      },
      'pmb-fondation': {
        name: 'Фонд PMB',
        shortName: 'Fondation',
        mission: 'Социальные проекты, гуманитарная помощь и поддержка молодёжи.',
      },
    },
    countdown: {
      title: 'Обратный отсчёт до 2027 года — PMB GROUP SARL',
      days: 'Дни',
      hours: 'Часы',
      minutes: 'Минуты',
      seconds: 'Секунды',
      celebrationTitle: 'С НОВЫМ 2027 ГОДОМ — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Точное время',
      kinshasaOption: 'Киншаса (WAT · UTC+1)',
      localOption: 'Местное время',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Местное',
    },
    maintenance: {
      badge: 'Технические работы',
      title: 'САЙТ НА ОБСЛУЖИВАНИИ',
      defaultMessage:
        'Сайт находится на техническом обслуживании. Команда PMB GROUP SARL улучшает сервис. Скоро вернёмся!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 14. 日本語 (ja)
  ja: {
    nav: {
      home: 'ホーム',
      branches: '6部門',
      fondation: 'PMB 財団',
      news: 'ニュース',
      contact: 'お問い合わせ',
      requestQuote: 'お見積り依頼',
      languageLabel: '言語',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL より、2027年新年のご挨拶を申し上げます。',
      defaultSlogan: 'PMB GROUP SARL — 総合物流・商業・社会支援グループ',
      defaultHeadline: 'キンシャサにおける物流・商業・人道支援の信頼パートナー',
      branchesBtn: '6部門',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: '通信チャージ、スマートフォン販売、モバイル決済サービス。',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: '生活必需品、飲料水、フレッシュジュースの卸売・小売。',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: '都市輸送および陸・海・空の複合国際輸出入ロジスティクス。',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: '不動産売買、賃貸、管理および建物の総合リノベーション。',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: '大型LEDスクリーン、Line Array音響、イベント空間演出。',
      },
      'pmb-fondation': {
        name: 'PMB 財団',
        shortName: 'Fondation',
        mission: '人道支援、教育支援、地域社会の持続的サポート。',
      },
    },
    countdown: {
      title: '2027年新年カウントダウン — PMB GROUP SARL',
      days: '日',
      hours: '時間',
      minutes: '分',
      seconds: '秒',
      celebrationTitle: '謹賀新年 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: '現在時刻',
      kinshasaOption: 'キンシャサ (WAT · UTC+1)',
      localOption: '現地時間',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: '現地',
    },
    maintenance: {
      badge: 'システムメンテナンス中',
      title: 'メンテナンス中',
      defaultMessage:
        '現在メンテナンス中です。PMB GROUP SARL チームがサービスを最適化しております。まもなく再開します。',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 15. 한국어 (ko)
  ko: {
    nav: {
      home: '홈',
      branches: '6개 사업부',
      fondation: 'PMB 재단',
      news: '소식',
      contact: '문의하기',
      requestQuote: '견적 요청',
      languageLabel: '언어',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL이 행복한 연말연시와 희망찬 2027년을 기원합니다!',
      defaultSlogan: 'PMB GROUP SARL — 종합 물류·상업·사회공헌 그룹',
      defaultHeadline: '킨샤사의 물류, 상업 및 인도주의 파트너',
      branchesBtn: '6개 사업부',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: '모바일 통신 충전, 스마트폰 판매 및 모바일 금융 서비스.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: '생필품, 생수 및 천연 주스 도소매 유통.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: '도심 모빌리티 및 육상·해상·항공 복합 수출입 물류.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: '부동산 매매, 임대, 자산 관리 및 건물 리노베이션.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: '대형 LED 스크린, Line Array 음향 및 무대 연출.',
      },
      'pmb-fondation': {
        name: 'PMB 재단',
        shortName: 'Fondation',
        mission: '인도적 지원, 교육 나눔 및 지역 사회 발전 사업.',
      },
    },
    countdown: {
      title: '2027 새해 카운트다운 — PMB GROUP SARL',
      days: '일',
      hours: '시간',
      minutes: '분',
      seconds: '초',
      celebrationTitle: '새해 복 많이 받으세요 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: '실시간 표준시',
      kinshasaOption: '킨샤사 (WAT · UTC+1)',
      localOption: '현지 시간',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: '현지',
    },
    maintenance: {
      badge: '기술 점검 진행 중',
      title: '사이트 점검 중',
      defaultMessage:
        '현재 시스템 점검 중입니다. PMB GROUP SARL 팀이 서비스를 최적화하고 있습니다. 곧 돌아오겠습니다!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 16. TÜRKÇE (tr)
  tr: {
    nav: {
      home: 'Ana Sayfa',
      branches: '6 Birim',
      fondation: 'PMB Vakfı',
      news: 'Haberler',
      contact: 'İletişim',
      requestQuote: 'Teklif Al',
      languageLabel: 'Dil',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL mutlu bayramlar ve başarılı bir 2027 yılı diler!',
      defaultSlogan: 'PMB GROUP SARL — Çoklu Hizmet, Lojistik ve Sosyal Sorumluluk',
      defaultHeadline: 'Kinşasa’daki Lojistik, Ticaret ve İnsani Yardım Ortağınız',
      branchesBtn: '6 Birim',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'İletişim, akıllı telefonlar ve mobil ödeme hizmetleri.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Temel gıda ürünleri, su ve doğal meyve suları dağıtımı.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Şehir içi ulaşım ve kara, deniz, hava çok modlu lojistik.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Gayrimenkul satış, kiralama, yönetim ve tadilat.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Görsel-işitsel prodüksiyon, Line Array ses ve dev LED ekranlar.',
      },
      'pmb-fondation': {
        name: 'PMB Vakfı',
        shortName: 'Fondation',
        mission: 'Sosyal yardım, eğitim desteği ve toplumsal dayanışma.',
      },
    },
    countdown: {
      title: '2027 Geri Sayımı — PMB GROUP SARL',
      days: 'Gün',
      hours: 'Saat',
      minutes: 'Dakika',
      seconds: 'Saniye',
      celebrationTitle: 'MUTLU YILLAR 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Canlı Saat',
      kinshasaOption: 'Kinşasa (WAT · UTC+1)',
      localOption: 'Yerel Saat',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Yerel',
    },
    maintenance: {
      badge: 'Teknik Bakım Sürüyor',
      title: 'SİTE BAKIMDA',
      defaultMessage:
        'Site bakımda. PMB GROUP SARL ekibi hizmetlerinizi iyileştiriyor. Çok yakında tekrar buradayız!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 17. हिन्दी (hi)
  hi: {
    nav: {
      home: 'मुख्य पृष्ठ',
      branches: '6 शाखाएँ',
      fondation: 'PMB फाउंडेशन',
      news: 'समाचार',
      contact: 'संपर्क करें',
      requestQuote: 'कोटेशन माँगें',
      languageLabel: 'भाषा',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL की ओर से 2027 के नववर्ष की हार्दिक शुभकामनाएँ!',
      defaultSlogan: 'PMB GROUP SARL — मल्टी-सर्विस, लॉजिस्टिक्स और सामाजिक सेवा',
      defaultHeadline: 'किंशासा में आपका विश्वसनीय लॉजिस्टिक्स, व्यापार और मानवतावादी साथी',
      branchesBtn: '6 शाखाएँ',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'कनेक्टिविटी, स्मार्टफोन और मोबाइल मनी डिजिटल सेवाएँ।',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'आवश्यक खाद्य सामग्री, पेयजल और प्राकृतिक जूस का वितरण।',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'शहरी परिवहन तथा सड़क, समुद्री और हवाई मल्टीमॉडल माल ढुलाई।',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'रियल एस्टेट खरीद-बिक्री, किराया, प्रबंधन और नवीनीकरण।',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'विशाल LED स्क्रीन, Line Array साउंड और भव्य इवेंट प्रबंधन।',
      },
      'pmb-fondation': {
        name: 'PMB फाउंडेशन',
        shortName: 'Fondation',
        mission: 'मानवीय सहायता, शिक्षा सहयोग और सामुदायिक विकास।',
      },
    },
    countdown: {
      title: 'नववर्ष 2027 उलटी गिनती — PMB GROUP SARL',
      days: 'दिन',
      hours: 'घंटे',
      minutes: 'मिनट',
      seconds: 'सेकंड',
      celebrationTitle: 'नववर्ष 2027 की शुभकामनाएँ — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'लाइव समय',
      kinshasaOption: 'किंशासा (WAT · UTC+1)',
      localOption: 'स्थानीय समय',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'स्थानीय',
    },
    maintenance: {
      badge: 'तकनीकी रखरखाव जारी है',
      title: 'वेबसाइट रखरखाव के अधीन है',
      defaultMessage:
        'साइट रखरखाव के अंतर्गत है। PMB GROUP SARL की टीम आपकी सेवाओं को बेहतर बना रही है। हम शीघ्र वापस आएंगे!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 18. POLSKI (pl)
  pl: {
    nav: {
      home: 'Strona główna',
      branches: '6 Oddziałów',
      fondation: 'Fundacja PMB',
      news: 'Aktualności',
      contact: 'Kontakt',
      requestQuote: 'Poproś o wycenę',
      languageLabel: 'Język',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL życzy Wesołych Świąt i pomyślnego roku 2027!',
      defaultSlogan: 'PMB GROUP SARL — Usługi Wielobranżowe, Logistyka i Pomoc Społeczna',
      defaultHeadline: 'Twój partner logistyczny, handlowy i humanitarny w Kinszasie',
      branchesBtn: '6 Oddziałów',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Łączność, smartfony i bezpieczne płatności Mobile Money.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Dystrybucja artykułów pierwszej potrzeby, wody i soków.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Transport miejski oraz multimodalny (lądowy, morski i lotniczy).',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Sprzedaż, wynajem, zarządzanie i renowacja nieruchomości.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Produkcja audiowizualna, nagłośnienie Line Array i ekrany LED.',
      },
      'pmb-fondation': {
        name: 'Fundacja PMB',
        shortName: 'Fondation',
        mission: 'Działania społeczne, pomoc humanitarna i wsparcie edukacji.',
      },
    },
    countdown: {
      title: 'Odliczanie do 2027 — PMB GROUP SARL',
      days: 'Dni',
      hours: 'Godziny',
      minutes: 'Minuty',
      seconds: 'Sekundy',
      celebrationTitle: 'SZCZĘŚLIWEGO NOWEGO ROKU 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Aktualny czas',
      kinshasaOption: 'Kinszasa (WAT · UTC+1)',
      localOption: 'Czas lokalny',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Lokalny',
    },
    maintenance: {
      badge: 'Trwają prace techniczne',
      title: 'STRONA W KONSERWACJI',
      defaultMessage:
        'Strona w trakcie konserwacji. Zespół PMB GROUP SARL optymalizuje usługi. Wrócimy wkrótce!',
      adminBtn: 'Dashboard Admin',
    },
  },

  // 19. SVENSKA (sv)
  sv: {
    nav: {
      home: 'Hem',
      branches: '6 Grenar',
      fondation: 'PMB Stiftelse',
      news: 'Nyheter',
      contact: 'Kontakt',
      requestQuote: 'Begär offert',
      languageLabel: 'Språk',
    },
    hero: {
      holidaySlogan: 'PMB GROUP SARL önskar er en God Helg och ett framgångsrikt 2027!',
      defaultSlogan: 'PMB GROUP SARL — Multiservice, Logistik & Socialt Ansvar',
      defaultHeadline: 'Er Logistik-, Handels- och Humanitära Partner i Kinshasa',
      branchesBtn: '6 Grenar',
    },
    branches: {
      'pmb-shop': {
        name: 'PMB Shop',
        shortName: 'Shop',
        mission: 'Uppkoppling, smartphones och digitala Mobile Money-tjänster.',
      },
      'pmb-store': {
        name: 'PMB Store',
        shortName: 'Store',
        mission: 'Distribution av dagligvaror, dricksvatten och färska juicer.',
      },
      'pmb-transport': {
        name: 'PMB Transport',
        shortName: 'Transport',
        mission: 'Stadsmobilitet samt multimodal frakt via väg, sjö och flyg.',
      },
      'pmb-immobilier': {
        name: 'PMB Immo',
        shortName: 'Immo',
        mission: 'Fastighetsförsäljning, uthyrning, förvaltning och renovering.',
      },
      'pmb-event': {
        name: 'PMB Events',
        shortName: 'Events',
        mission: 'Audiovisuell produktion, Line Array-ljud och LED-storbildsskärmar.',
      },
      'pmb-fondation': {
        name: 'PMB Stiftelse',
        shortName: 'Fondation',
        mission: 'Humanitärt bistånd, utbildningsstöd och samhällsinsatser.',
      },
    },
    countdown: {
      title: 'Nedräkning till 2027 — PMB GROUP SARL',
      days: 'Dagar',
      hours: 'Timmar',
      minutes: 'Minuter',
      seconds: 'Sekunder',
      celebrationTitle: 'GOTT NYTT ÅR 2027 — PMB GROUP SARL',
    },
    clock: {
      liveClockLabel: 'Officiell tid just nu',
      kinshasaOption: 'Kinshasa (WAT · UTC+1)',
      localOption: 'Lokal tid',
      kinshasaShort: 'Kinshasa UTC+1',
      localShort: 'Lokal',
    },
    maintenance: {
      badge: 'Tekniskt Underhåll Pågår',
      title: 'SIDAN UNDER UNDERHÅLL',
      defaultMessage:
        'Webbplatsen underhålls. PMB GROUP SARL optimerar era tjänster. Vi är snart tillbaka!',
      adminBtn: 'Dashboard Admin',
    },
  },
};

function mergeWithFrenchFallback(code: LanguageCode): TranslationSchema {
  if (code === 'fr') return FR_TRANSLATIONS;
  const target = TRANSLATIONS_MAP[code] || {};
  return {
    nav: { ...FR_TRANSLATIONS.nav, ...target.nav },
    hero: { ...FR_TRANSLATIONS.hero, ...target.hero },
    branches: {
      'pmb-shop': { ...FR_TRANSLATIONS.branches['pmb-shop'], ...target.branches?.['pmb-shop'] },
      'pmb-store': { ...FR_TRANSLATIONS.branches['pmb-store'], ...target.branches?.['pmb-store'] },
      'pmb-transport': {
        ...FR_TRANSLATIONS.branches['pmb-transport'],
        ...target.branches?.['pmb-transport'],
      },
      'pmb-immobilier': {
        ...FR_TRANSLATIONS.branches['pmb-immobilier'],
        ...target.branches?.['pmb-immobilier'],
      },
      'pmb-event': { ...FR_TRANSLATIONS.branches['pmb-event'], ...target.branches?.['pmb-event'] },
      'pmb-fondation': {
        ...FR_TRANSLATIONS.branches['pmb-fondation'],
        ...target.branches?.['pmb-fondation'],
      },
    },
    servicesSection: { ...FR_TRANSLATIONS.servicesSection, ...target.servicesSection },
    modal: { ...FR_TRANSLATIONS.modal, ...target.modal },
    countdown: { ...FR_TRANSLATIONS.countdown, ...target.countdown },
    clock: { ...FR_TRANSLATIONS.clock, ...target.clock },
    maintenance: { ...FR_TRANSLATIONS.maintenance, ...target.maintenance },
    footer: { ...FR_TRANSLATIONS.footer, ...target.footer },
  };
}

interface I18nContextValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  t: TranslationSchema;
  currentLanguageOption: LanguageOption;
}

const LANG_STORAGE_KEY = 'pmb_portal_lang_v1';

const I18nContext = createContext<I18nContextValue | null>(null);

function isSupportedLanguage(value: string | null): value is LanguageCode {
  return Boolean(value && SUPPORTED_LANGUAGES.some((item) => item.code === value));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return 'fr';
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (isSupportedLanguage(saved)) return saved;
    } catch {
      // Ignore storage error
    }
    return 'fr';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage error
    }
  }, [language]);

  const setLanguage = (code: LanguageCode) => {
    setLanguageState(code);
  };

  const t = mergeWithFrenchFallback(language);
  const currentLanguageOption =
    SUPPORTED_LANGUAGES.find((item) => item.code === language) ||
    SUPPORTED_LANGUAGES.find((item) => item.code === 'fr')!;

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, currentLanguageOption }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
