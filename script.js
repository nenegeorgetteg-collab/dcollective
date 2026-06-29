/**
 * DCOLLECTIVE – Agence Touristique
 * script.js – Fonctionnalités JavaScript principales
 *
 * Sommaire :
 *  1. Utilitaires
 *  2. Header / Navbar sticky
 *  3. Menu hamburger (mobile)
 *  4. Défilement fluide des ancres
 *  5. Animations au scroll (Intersection Observer)
 *  6. Compteurs animés
 *  7. Accordéon FAQ
 *  8. Galerie / Lightbox
 *  9. Validation du formulaire de contact
 * 10. Bouton "Retour en haut"
 * 11. Mise à jour de l'année dans le footer
 * 12. Initialisation
 */

'use strict';

/* ============================================================
   1. UTILITAIRES
============================================================ */

/**
 * Sélecteur court (retourne un seul élément)
 * @param {string} sel – sélecteur CSS
 * @param {Element} [ctx=document]
 * @returns {Element|null}
 */
const $ = (sel, ctx = document) => ctx.querySelector(sel);

/**
 * Sélecteur court (retourne tous les éléments)
 * @param {string} sel – sélecteur CSS
 * @param {Element} [ctx=document]
 * @returns {NodeList}
 */
const $$ = (sel, ctx = document) => ctx.querySelectorAll(sel);

/**
 * Attache un écouteur d'événement avec désinscription automatique optionnelle.
 * @param {EventTarget} el
 * @param {string} event
 * @param {Function} fn
 * @param {object} [opts]
 */
const on = (el, event, fn, opts) => el && el.addEventListener(event, fn, opts);

/**
 * Formate un nombre avec des séparateurs de milliers.
 * @param {number} n
 * @returns {string}
 */
const formatNumber = n => n.toLocaleString('fr-FR');


/* ============================================================
   2. HEADER / NAVBAR STICKY
============================================================ */

/**
 * Ajoute ou retire la classe "scrolled" sur le header selon
 * la position de défilement. Cette classe déclenche le fond
 * marine + ombre via CSS.
 */
function initStickyHeader() {
  const header = $('#header');
  if (!header) return;

  const THRESHOLD = 80; // pixels avant déclenchement

  const toggle = () => {
    header.classList.toggle('scrolled', window.scrollY > THRESHOLD);
  };

  // Appel initial pour les rechargements en milieu de page
  toggle();
  on(window, 'scroll', toggle, { passive: true });
}


/* ============================================================
   3. MENU HAMBURGER (MOBILE)
============================================================ */

/**
 * Gère l'ouverture/fermeture du menu mobile.
 * - Bascule les classes "open" sur le bouton et la liste.
 * - Met à jour l'attribut aria-expanded.
 * - Ferme le menu si on clique en dehors.
 * - Ferme le menu quand on clique sur un lien de navigation.
 */
function initHamburger() {
  const hamburger = $('#hamburger');
  const navList   = $('#navList');
  if (!hamburger || !navList) return;

  const close = () => {
    hamburger.classList.remove('open');
    navList.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  const toggle = () => {
    const isOpen = navList.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    // Bloque le scroll du body quand le menu est ouvert
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  on(hamburger, 'click', toggle);

  // Fermer quand on clique sur un lien du menu
  $$('.nav__link', navList).forEach(link => on(link, 'click', close));

  // Fermer si clic hors du menu
  on(document, 'click', e => {
    if (!hamburger.contains(e.target) && !navList.contains(e.target)) {
      close();
    }
  });

  // Fermer avec Echap
  on(document, 'keydown', e => {
    if (e.key === 'Escape') close();
  });
}


/* ============================================================
   4. DÉFILEMENT FLUIDE DES ANCRES
============================================================ */

/**
 * Défilement fluide vers la section ciblée, avec compensation
 * de la hauteur du header fixe. Remplace le scroll-behavior CSS
 * pour les ancres avec hash afin de contrôler l'offset précisément.
 */
function initSmoothScroll() {
  const header = $('#header');

  on(document, 'click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const targetId = link.getAttribute('href');
    if (targetId === '#') return;

    const target = $(targetId);
    if (!target) return;

    e.preventDefault();

    const headerH = header ? header.offsetHeight : 72;
    const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;

    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  });
}


/* ============================================================
   5. ANIMATIONS AU SCROLL (Intersection Observer)
============================================================ */

/**
 * Utilise l'API Intersection Observer pour ajouter la classe
 * "visible" aux éléments avec la classe "reveal" quand ils
 * entrent dans le viewport.
 *
 * La transition CSS appliquée sur .reveal.visible produit
 * l'effet fade-in + glissement vers le haut.
 */
function initScrollReveal() {
  const items = $$('.reveal');
  if (!items.length) return;

  // Si le navigateur ne supporte pas l'API, on révèle tout
  if (!('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          // On arrête d'observer une fois visible (pas de répétition)
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12, // 12 % de l'élément visible suffit
      rootMargin: '0px 0px -40px 0px',
    }
  );

  items.forEach(el => observer.observe(el));
}


/* ============================================================
   6. COMPTEURS ANIMÉS
============================================================ */

/**
 * Anime les compteurs de la section statistiques.
 * Chaque élément doit avoir l'attribut data-target avec la valeur finale.
 * L'animation démarre seulement quand le compteur devient visible.
 */
function initCounters() {
  const counters = $$('.stat-item__number[data-target]');
  if (!counters.length) return;

  /**
   * Anime un compteur de 0 vers la valeur cible.
   * @param {HTMLElement} el
   */
  const animateCounter = el => {
    const target   = parseInt(el.dataset.target, 10);
    const duration = 2000; // ms
    const start    = performance.now();

    /**
     * Fonction d'easing « ease out cubic »
     * @param {number} t – progression [0,1]
     * @returns {number}
     */
    const easeOut = t => 1 - Math.pow(1 - t, 3);

    const update = now => {
      const elapsed  = Math.min(now - start, duration);
      const progress = easeOut(elapsed / duration);
      const current  = Math.round(progress * target);

      el.textContent = formatNumber(current);

      if (elapsed < duration) {
        requestAnimationFrame(update);
      } else {
        // Valeur finale exacte + suffixe "+"
        el.textContent = formatNumber(target) + '+';
      }
    };

    requestAnimationFrame(update);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach(el => observer.observe(el));
}


/* ============================================================
   7. ACCORDÉON FAQ
============================================================ */

/**
 * Gère l'accordéon de la section FAQ.
 * - Un seul élément ouvert à la fois.
 * - La hauteur de la réponse est animée via max-height CSS.
 * - L'état open est géré par la classe "active" sur .faq__item.
 * - Accessibilité : aria-expanded mis à jour.
 */
function initFaqAccordion() {
  const items = $$('.faq__item');
  if (!items.length) return;

  items.forEach(item => {
    const btn    = $('.faq__question', item);
    const answer = $('.faq__answer', item);
    if (!btn || !answer) return;

    on(btn, 'click', () => {
      const isActive = item.classList.contains('active');

      // Fermer tous les items ouverts
      items.forEach(i => {
        i.classList.remove('active');
        $('.faq__question', i)?.setAttribute('aria-expanded', 'false');
      });

      // Si l'item n'était pas déjà ouvert, l'ouvrir
      if (!isActive) {
        item.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}


/* ============================================================
   8. GALERIE / LIGHTBOX
============================================================ */

/**
 * Gère la galerie interactive :
 * - Clic sur une image → ouvre la lightbox avec l'image en grand.
 * - Clic sur le fond ou le bouton × → ferme la lightbox.
 * - Touche Echap → ferme la lightbox.
 */
function initGallery() {
  const galleryItems  = $$('.gallery__item');
  const lightbox      = $('#lightbox');
  const lightboxImg   = $('#lightboxImg');
  const lightboxClose = $('#lightboxClose');

  if (!lightbox || !lightboxImg) return;

  /**
   * Ouvre la lightbox avec l'URL spécifiée.
   * @param {string} src
   * @param {string} [alt='Image de destination']
   */
  const openLightbox = (src, alt = 'Image de destination') => {
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  };

  /**
   * Ferme la lightbox et libère le scroll.
   */
  const closeLightbox = () => {
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.style.overflow = '';
  };

  // Ouvrir au clic sur une image de la galerie
  galleryItems.forEach(item => {
    on(item, 'click', () => {
      const fullSrc = item.dataset.full || $('.gallery__img', item)?.style.backgroundImage
        .replace(/url\(['"]?(.*?)['"]?\)/, '$1');
      if (fullSrc) openLightbox(fullSrc);
    });

    // Accessibilité clavier
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', 'Agrandir l\'image');
    on(item, 'keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });
  });

  // Fermer via le bouton ×
  on(lightboxClose, 'click', closeLightbox);

  // Fermer via clic sur le fond
  on(lightbox, 'click', e => {
    if (e.target === lightbox) closeLightbox();
  });

  // Fermer via Echap
  on(document, 'keydown', e => {
    if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
  });
}


/* ============================================================
   9. VALIDATION DU FORMULAIRE DE CONTACT
============================================================ */

/**
 * Valide le formulaire de contact côté client.
 *
 * Règles :
 *  - Nom : requis, ≥ 2 caractères
 *  - Email : requis, format valide
 *  - Téléphone : requis, ≥ 8 chiffres
 *  - Message : requis, ≥ 20 caractères
 */
function initContactForm() {
  const form = $('#contactForm');
  if (!form) return;

  /* --- Règles de validation -------------------------------- */
  const RULES = {
    fname: {
      el:      () => $('#fname'),
      errorEl: () => $('#fnameError'),
      validate(val) {
        if (!val.trim())       return 'Veuillez saisir votre nom.';
        if (val.trim().length < 2) return 'Le nom doit comporter au moins 2 caractères.';
        return null;
      },
    },
    femail: {
      el:      () => $('#femail'),
      errorEl: () => $('#femailError'),
      validate(val) {
        if (!val.trim()) return 'Veuillez saisir votre adresse email.';
        // Regex simple mais robuste
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim())) return 'Adresse email invalide.';
        return null;
      },
    },
    fphone: {
      el:      () => $('#fphone'),
      errorEl: () => $('#fphoneError'),
      validate(val) {
        if (!val.trim()) return 'Veuillez saisir votre numéro de téléphone.';
        // Au moins 8 chiffres (espaces, +, - tolérés)
        if (val.replace(/\D/g, '').length < 8) return 'Numéro de téléphone invalide (min. 8 chiffres).';
        return null;
      },
    },
    fmessage: {
      el:      () => $('#fmessage'),
      errorEl: () => $('#fmessageError'),
      validate(val) {
        if (!val.trim())       return 'Veuillez saisir votre message.';
        if (val.trim().length < 20) return 'Le message doit comporter au moins 20 caractères.';
        return null;
      },
    },
  };

  /**
   * Affiche ou efface une erreur pour un champ.
   * @param {object} rule
   * @param {string|null} msg
   * @returns {boolean} vrai si valide
   */
  const displayError = (rule, msg) => {
    const input   = rule.el();
    const errorEl = rule.errorEl();
    if (!input || !errorEl) return !msg;

    if (msg) {
      input.classList.add('error');
      errorEl.textContent = msg;
    } else {
      input.classList.remove('error');
      errorEl.textContent = '';
    }
    return !msg;
  };

  /**
   * Valide un seul champ et retourne vrai si valide.
   * @param {string} name
   * @returns {boolean}
   */
  const validateField = name => {
    const rule = RULES[name];
    if (!rule) return true;
    const val = rule.el()?.value ?? '';
    return displayError(rule, rule.validate(val));
  };

  // Validation à la perte de focus (blur) pour un retour immédiat
  Object.keys(RULES).forEach(name => {
    const input = RULES[name].el();
    if (input) on(input, 'blur', () => validateField(name));
    // Effacer l'erreur dès que l'utilisateur retape
    if (input) on(input, 'input', () => {
      input.classList.remove('error');
      const errorEl = RULES[name].errorEl();
      if (errorEl) errorEl.textContent = '';
    });
  });

  /* --- Soumission ----------------------------------------- */
  on(form, 'submit', e => {
    e.preventDefault();

    // Valider tous les champs
    const isValid = Object.keys(RULES).every(name => validateField(name));

    if (!isValid) {
      // Focus sur le premier champ en erreur
      const firstError = form.querySelector('.error');
      if (firstError) firstError.focus();
      return;
    }

    // --- Simulation d'envoi (remplacez par un fetch réel) ---
    const submitBtn  = form.querySelector('[type="submit"]');
    const successMsg = $('#formSuccess');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi en cours…';

    setTimeout(() => {
      form.reset();
      submitBtn.disabled = false;
      submitBtn.textContent = 'Envoyer ma demande';
      if (successMsg) {
        successMsg.hidden = false;
        // Cacher le message de succès après 6 secondes
        setTimeout(() => { successMsg.hidden = true; }, 6000);
      }
    }, 1400); // Délai simulé
  });
}


/* ============================================================
   10. BOUTON "RETOUR EN HAUT"
============================================================ */

/**
 * Affiche un bouton flottant "retour en haut" quand l'utilisateur
 * a défilé au moins de la hauteur d'une fenêtre.
 * Le bouton est visible via la classe CSS "visible".
 */
function initBackToTop() {
  const btn = $('#backToTop');
  if (!btn) return;

  // Seuil d'apparition
  const THRESHOLD = window.innerHeight;

  const toggleVisibility = () => {
    if (window.scrollY > THRESHOLD) {
      btn.classList.add('visible');
      btn.hidden = false;
    } else {
      btn.classList.remove('visible');
      // On attend la fin de la transition avant de cacher
      setTimeout(() => {
        if (!btn.classList.contains('visible')) btn.hidden = true;
      }, 400);
    }
  };

  on(window, 'scroll', toggleVisibility, { passive: true });

  on(btn, 'click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Initialisation
  toggleVisibility();
}


/* ============================================================
   11. ANNÉE DYNAMIQUE DANS LE FOOTER
============================================================ */

/**
 * Insère l'année courante dans l'élément #year du footer.
 */
function initFooterYear() {
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}


/* ============================================================
   12. ACTIVE LINK DANS LA NAVBAR (highlight de section active)
============================================================ */

/**
 * Met en évidence le lien de navigation correspondant
 * à la section actuellement visible dans le viewport.
 */
function initActiveNavLink() {
  const navLinks = $$('.nav__link');
  if (!navLinks.length) return;

  // Construire la liste des sections ciblées
  const sections = Array.from(navLinks)
    .map(link => {
      const id = link.getAttribute('href')?.replace('#', '');
      return id ? $(('#' + id)) : null;
    })
    .filter(Boolean);

  if (!sections.length) return;

  const headerH = parseInt(getComputedStyle(document.documentElement)
    .getPropertyValue('--header-h')) || 72;

  const updateActive = () => {
    let current = '';

    sections.forEach(section => {
      const top = section.getBoundingClientRect().top;
      if (top <= headerH + 40) current = section.id;
    });

    navLinks.forEach(link => {
      const href = link.getAttribute('href')?.replace('#', '');
      if (href === current) {
        link.style.color = 'var(--color-gold)';
      } else {
        link.style.color = '';
      }
    });
  };

  on(window, 'scroll', updateActive, { passive: true });
  updateActive();
}


/* ============================================================
   12. INITIALISATION PRINCIPALE
============================================================ */

/**
 * Point d'entrée. Toutes les fonctionnalités sont initialisées
 * une fois le DOM chargé.
 */
document.addEventListener('DOMContentLoaded', () => {
  initFooterYear();        // 11 – Année dans le footer
  initStickyHeader();      //  2 – Header sticky
  initHamburger();         //  3 – Menu mobile
  initSmoothScroll();      //  4 – Défilement fluide
  initScrollReveal();      //  5 – Animations au scroll
  initCounters();          //  6 – Compteurs animés
  initFaqAccordion();      //  7 – Accordéon FAQ
  initGallery();           //  8 – Galerie + Lightbox
  initContactForm();       //  9 – Formulaire de contact
  initBackToTop();         // 10 – Bouton retour en haut
  initActiveNavLink();     // 12 – Lien actif dans la nav
});
