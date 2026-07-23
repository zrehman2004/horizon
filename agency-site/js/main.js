/* ═══════════════════════════════════════════════════════════
   RU HORIZON — main.js
   Lenis · GSAP ScrollTrigger · Magnetic cursor · Interactions
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ——————————————————————————————————
     1. LENIS SMOOTH SCROLL
     —————————————————————————————————— */
  const lenis = new Lenis({
    duration: 1.2,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  gsap.registerPlugin(ScrollTrigger);

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (time) {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  /* Anchor link smooth scroll */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var target = document.querySelector(this.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -72, duration: 1.4 });
      if (navMobile.classList.contains('open')) toggleMobileNav();
    });
  });

  /* ——————————————————————————————————
     2. HEADER — scroll hide/show + style
     —————————————————————————————————— */
  var header = document.getElementById('header');
  var lastScroll = 0;

  lenis.on('scroll', function (e) {
    var y = e.animatedScroll;
    if (y > 100) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    if (y > lastScroll && y > 400) {
      header.classList.add('hidden');
    } else {
      header.classList.remove('hidden');
    }
    lastScroll = y;
  });

  /* ——————————————————————————————————
     3. MOBILE NAV
     —————————————————————————————————— */
  var navToggle = document.getElementById('navToggle');
  var navMobile = document.getElementById('navMobile');

  function toggleMobileNav() {
    navToggle.classList.toggle('active');
    navMobile.classList.toggle('open');
  }
  navToggle.addEventListener('click', toggleMobileNav);

  navMobile.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      if (navMobile.classList.contains('open')) toggleMobileNav();
    });
  });

  /* ——————————————————————————————————
     4. SCROLL REVEAL SYSTEM
     —————————————————————————————————— */
  function initReveals() {
    document.querySelectorAll('.reveal-up, .reveal-text').forEach(function (el) {
      var delay = parseFloat(el.getAttribute('data-delay')) || 0;

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: function () {
          setTimeout(function () {
            el.classList.add('revealed');
          }, delay * 1000);
        },
      });
    });
  }

  /* ——————————————————————————————————
     5. HERO ANIMATIONS
     —————————————————————————————————— */
  function initHero() {
    var tl = gsap.timeline({ delay: 0.3 });

    tl.to('.hero-title', {
      opacity: 1,
      clipPath: 'inset(0 0% 0 0)',
      duration: 1,
      ease: 'power3.out',
    })
    .to('.hero-sub', {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power3.out',
    }, '-=0.5')
    .to('.hero-ctas', {
      opacity: 1,
      y: 0,
      duration: 0.7,
      ease: 'power3.out',
    }, '-=0.4')
    .to('.hero-stats', {
      opacity: 1,
      y: 0,
      duration: 0.7,
      ease: 'power3.out',
    }, '-=0.3');

    /* Manually set initial states for hero elements */
    gsap.set('.hero-title', { opacity: 0, clipPath: 'inset(0 100% 0 0)' });
    gsap.set('.hero-sub', { opacity: 0, y: 30 });
    gsap.set('.hero-ctas', { opacity: 0, y: 30 });
    gsap.set('.hero-stats', { opacity: 0, y: 20 });
  }

  /* ——————————————————————————————————
     6. STAT COUNTER
     —————————————————————————————————— */
  function initCounters() {
    document.querySelectorAll('.stat-num[data-target]').forEach(function (counter) {
      ScrollTrigger.create({
        trigger: counter,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          var target = parseInt(counter.getAttribute('data-target'), 10);
          var duration = target > 1000 ? 2 : 1.5;
          gsap.to({ val: 0 }, {
            val: target,
            duration: duration,
            ease: 'power2.out',
            onUpdate: function () {
              var current = Math.round(this.targets()[0].val);
              if (target >= 1000) {
                counter.textContent = current.toLocaleString();
              } else {
                counter.textContent = current;
              }
            },
          });
        },
      });
    });
  }

  /* ——————————————————————————————————
     7. SCROLL INDICATOR FADE-OUT
     —————————————————————————————————— */
  function initScrollIndicator() {
    var indicator = document.querySelector('.scroll-indicator');
    if (!indicator) return;

    ScrollTrigger.create({
      trigger: '.hero',
      start: 'top top',
      end: '10% top',
      onUpdate: function (self) {
        indicator.style.opacity = 1 - self.progress * 3;
      },
    });
  }

  /* ——————————————————————————————————
     8. PARALLAX
     —————————————————————————————————— */
  function initParallax() {
    gsap.to('.hero-bg-gradient', {
      yPercent: 30,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
      },
    });

    gsap.to('.hero-3d', {
      yPercent: 20,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
      },
    });

    gsap.utils.toArray('.services-orb').forEach(function (orb) {
      gsap.to(orb, {
        yPercent: -40,
        ease: 'none',
        scrollTrigger: {
          trigger: '.services',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.8,
        },
      });
    });
  }

  /* ——————————————————————————————————
     9. TIMELINE ANIMATION
     —————————————————————————————————— */
  function initTimeline() {
    var items = gsap.utils.toArray('.timeline-item');
    var lineFill = document.querySelector('.timeline-line-fill');

    ScrollTrigger.create({
      trigger: '.timeline',
      start: 'top 80%',
      end: 'bottom 60%',
      scrub: 0.3,
      onUpdate: function (self) {
        if (lineFill) lineFill.style.height = (self.progress * 100) + '%';
      },
    });

    items.forEach(function (item, i) {
      ScrollTrigger.create({
        trigger: item,
        start: 'top 75%',
        once: true,
        onEnter: function () {
          item.classList.add('active');
          gsap.fromTo(item.querySelector('.timeline-content'), {
            opacity: 0,
            x: 30,
          }, {
            opacity: 1,
            x: 0,
            duration: 0.7,
            ease: 'power3.out',
            delay: i * 0.1,
          });
        },
      });
    });
  }

  /* ——————————————————————————————————
     10. MAGNETIC CURSOR
     —————————————————————————————————— */
  function initMagneticCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.magnetic').forEach(function (el) {
      var strength = parseInt(el.getAttribute('data-strength'), 10) || 20;
      var rect;

      el.addEventListener('mouseenter', function () {
        rect = el.getBoundingClientRect();
      });

      el.addEventListener('mousemove', function (e) {
        if (!rect) rect = el.getBoundingClientRect();
        var centerX = rect.left + rect.width / 2;
        var centerY = rect.top + rect.height / 2;
        var deltaX = (e.clientX - centerX) / rect.width * strength;
        var deltaY = (e.clientY - centerY) / rect.height * strength;
        el.style.transform = 'translate(' + deltaX + 'px, ' + deltaY + 'px)';
      });

      el.addEventListener('mouseleave', function () {
        el.style.transform = 'translate(0, 0)';
        rect = null;
      });
    });
  }

  /* ——————————————————————————————————
     11. CARD MOUSE GLOW
     —————————————————————————————————— */
  function initCardGlow() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.service-card, .pricing-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = ((e.clientX - rect.left) / rect.width * 100) + '%';
        var y = ((e.clientY - rect.top) / rect.height * 100) + '%';
        card.style.setProperty('--mouse-x', x);
        card.style.setProperty('--mouse-y', y);
      });
    });
  }

  /* ——————————————————————————————————
     12. FAQ ACCORDION
     —————————————————————————————————— */
  function initFAQ() {
    document.querySelectorAll('.faq-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var item = trigger.closest('.faq-item');
        var isOpen = item.classList.contains('open');

        document.querySelectorAll('.faq-item.open').forEach(function (openItem) {
          openItem.classList.remove('open');
          openItem.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ——————————————————————————————————
     13. CONTACT FORM
     —————————————————————————————————— */
  function initForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = document.getElementById('formName').value.trim();
      var email = document.getElementById('formEmail').value.trim();
      var phone = document.getElementById('formPhone').value.trim();
      var budget = document.getElementById('formBudget').value;
      var message = document.getElementById('formMessage').value.trim();

      if (!name || !email || !message) return;

      var waText = 'Hi RU Horizon,%0A%0A'
        + 'Name: ' + encodeURIComponent(name) + '%0A'
        + 'Email: ' + encodeURIComponent(email) + '%0A'
        + (phone ? 'Phone: ' + encodeURIComponent(phone) + '%0A' : '')
        + 'Budget: ' + encodeURIComponent(budget) + '%0A'
        + 'Message: ' + encodeURIComponent(message);

      window.open('https://wa.me/923338618767?text=' + waText, '_blank');

      form.classList.add('submitted');
    });
  }

  /* ——————————————————————————————————
     14. HEADER ACTIVE LINK TRACKING
     —————————————————————————————————— */
  function initActiveNav() {
    var sections = ['services', 'pricing', 'process', 'contact'];
    var navLinks = document.querySelectorAll('.nav-link');

    sections.forEach(function (id) {
      ScrollTrigger.create({
        trigger: '#' + id,
        start: 'top 40%',
        end: 'bottom 40%',
        onToggle: function (self) {
          navLinks.forEach(function (link) { link.classList.remove('active'); });
          if (self.isActive) {
            var activeLink = document.querySelector('.nav-link[href="#' + id + '"]');
            if (activeLink) activeLink.classList.add('active');
          }
        },
      });
    });
  }

  /* ——————————————————————————————————
     INIT EVERYTHING
     —————————————————————————————————— */
  function init() {
    initHero();
    initReveals();
    initCounters();
    initScrollIndicator();
    initParallax();
    initTimeline();
    initMagneticCursor();
    initCardGlow();
    initFAQ();
    initForm();
    initActiveNav();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
