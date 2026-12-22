document.addEventListener('DOMContentLoaded', () => {
  // 1. Header glassmorphism ao rolar
  const header = document.getElementById('header') || document.querySelector('.site-header');
  const onScroll = () => {
    if (header) {
      const scrolled = window.scrollY > 40;
      header.classList.toggle('scrolled', scrolled);
      header.classList.toggle('has-light-bg', scrolled);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 1b. Hero imagem cheia: fade + zoom out, autoplay + dots dinâmicos + swipe touch no mobile
  (function () {
    const slides = Array.from(document.querySelectorAll('.fs-slide'));
    const nav = document.getElementById('fsNav');
    const count = document.getElementById('fsCount');
    const card = document.getElementById('fsCard');
    if (!slides.length || !card || !count || !nav) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DELAY = 6000;
    const pad = (n) => String(n).padStart(2, '0');
    let cur = 0, timer = null, touchStartX = 0;

    // Gera os tracinhos conforme a quantidade real de slides no Gutenberg
    nav.innerHTML = '';
    slides.forEach((_, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.i = String(i);
      btn.setAttribute('aria-label', `Ver imagem ${i + 1}`);
      if (i === 0) btn.classList.add('active');
      btn.innerHTML = '<span></span>';
      nav.appendChild(btn);
    });
    const dots = Array.from(nav.querySelectorAll('button'));

    const go = (i) => {
      cur = (i + slides.length) % slides.length;
      slides.forEach((el, k) => el.classList.toggle('active', k === cur));
      dots.forEach((d, k) => {
        d.classList.remove('active');
        if (k === cur) {
          void d.offsetWidth;
          d.classList.add('active');
        }
      });
      count.textContent = pad(cur + 1) + ' / ' + pad(slides.length);
    };

    const start = () => {
      clearInterval(timer);
      go(cur);
      if (reduce || slides.length < 2) return;
      timer = setInterval(() => go(cur + 1), DELAY);
    };

    dots.forEach((d) =>
      d.addEventListener('click', () => {
        cur = +d.dataset.i;
        start();
      })
    );

    card.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    card.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 42) {
        cur = dx < 0 ? cur + 1 : cur - 1;
        start();
      }
    }, { passive: true });

    start();
  })();

  // 2. Menu Mobile legado (caso algum template ainda use #mobileDrawer)
  const drawer = document.getElementById('mobileDrawer');
  const openBtn = document.getElementById('openMenu');
  const closeBtn = document.getElementById('closeMenu');

  const toggleDrawer = (open) => {
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };

  if (drawer && openBtn && closeBtn) {
    openBtn.addEventListener('click', () => toggleDrawer(true));
    closeBtn.addEventListener('click', () => toggleDrawer(false));
    document.querySelectorAll('.drawer-link').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) toggleDrawer(false);
    });
  }

  // 3. Ambientes: acordeão sincronizado com a janela em arco
  (function () {
    const items = Array.from(document.querySelectorAll('.room-item'));
    const slides = Array.from(document.querySelectorAll('.rm-slide'));
    const count = document.getElementById('rmCount');
    const prog = document.getElementById('rmProg');
    const stage = document.getElementById('rmStage');
    const grid = document.querySelector('.rooms-grid');
    if (!items.length || !slides.length || !grid || !stage || !count || !prog) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DELAY = 6000;
    const pad = (n) => String(n).padStart(2, '0');
    let cur = 0, timer = null, visible = false, hovering = false;

    const restartProgress = () => {
      prog.classList.remove('run');
      void prog.offsetWidth;
      if (!reduce && visible && !hovering && items.length > 1) prog.classList.add('run');
    };

    const setRoom = (i) => {
      cur = (i + items.length) % items.length;
      items.forEach((it, k) => {
        const on = k === cur;
        it.classList.toggle('active', on);
        const trigger = it.querySelector('.room-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', String(on));
      });
      slides.forEach((el, k) => el.classList.toggle('active', k === cur));
      count.textContent = pad(cur + 1) + ' / ' + pad(items.length);
      restartProgress();
    };

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    const start = () => {
      stop();
      restartProgress();
      if (reduce || !visible || hovering || items.length < 2) return;
      timer = setInterval(() => setRoom(cur + 1), DELAY);
    };

    items.forEach((it, k) => {
      const trigger = it.querySelector('.room-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        setRoom(k);
        start();
        // No mobile, se a janela em arco saiu da tela ao descer o acordeão, traz suavemente para vista
        if (window.innerWidth < 1024) {
          const rect = stage.getBoundingClientRect();
          const headerOffset = (header ? header.offsetHeight : 0) + 12;
          if (rect.top < headerOffset) {
            const targetY = window.scrollY + rect.top - headerOffset;
            window.scrollTo({ top: targetY, behavior: 'smooth' });
          }
        }
      });
    });

    grid.addEventListener('mouseenter', () => {
      hovering = true;
      stop();
    });
    grid.addEventListener('mouseleave', () => {
      hovering = false;
      start();
    });

    new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          visible = e.isIntersecting;
          if (visible) {
            stage.classList.add('in');
            start();
          } else {
            stop();
          }
        });
      },
      { threshold: 0.2 }
    ).observe(grid);
  })();

  // 4. Revelação suave no scroll
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  // 5. Formulário que monta mensagem pronta para WhatsApp da Cerrato
  const leadForm = document.getElementById('whatsappForm');
  if (leadForm) {
    leadForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const phone = leadForm.dataset.phone || '5562993044048';
      const nome = document.getElementById('nome')?.value.trim() || '';
      const telefone = document.getElementById('telefone')?.value.trim() || '';
      const bairro = document.getElementById('bairro')?.value.trim() || '';
      const detalhes = document.getElementById('detalhes')?.value.trim() || '';

      const ambientes = Array.from(leadForm.querySelectorAll('input[name="amb"]:checked')).map(
        (cb) => cb.value
      );

      if (!nome || !telefone) {
        alert('Por favor, preencha seu nome e WhatsApp.');
        return;
      }

      let msg = `Olá, equipe Cerrato Interiores! Vim pelo site e gostaria de solicitar um projeto planejado.\n\n`;
      msg += `*Nome:* ${nome}\n`;
      msg += `*WhatsApp:* ${telefone}\n`;
      if (bairro) msg += `*Local:* ${bairro}\n`;
      if (ambientes.length) msg += `*Ambientes:* ${ambientes.join(', ')}\n`;
      if (detalhes) msg += `*Observações:* ${detalhes}\n`;

      const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener');
    });
  }
});
window.addEventListener('load', () => {
  const lazySlides = Array.from(document.querySelectorAll('.fs-slide img[data-src]'));

  const loadSlide = (index) => {
    const img = lazySlides[index];
    if (!img) return;

    const next = () => loadSlide(index + 1);
    img.addEventListener('load', next, { once: true });
    img.addEventListener('error', next, { once: true });

    if (img.dataset.srcset) {
      img.srcset = img.dataset.srcset;
      img.removeAttribute('data-srcset');
    }
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  };

  setTimeout(() => loadSlide(0), 4500);
});


