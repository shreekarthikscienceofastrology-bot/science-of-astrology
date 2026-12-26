/**
 * SHREE KARTHIK SCIENCE OF ASTROLOGY
 * Core Portal Controller & Sacred Services Orchestration
 * Dedicated to the 6 Sacred Services:
 * 1. Birth Chart
 * 2. Horoscope & Natal Chart
 * 3. Numerical Horary Reading (1-249)
 * 4. Numerology (Vedic & Chaldean)
 * 5. Gemstone (Certified Gemstones & Online Ordering)
 * 6. Spatial Energy Design (16-Zone Audit)
 */

document.addEventListener('DOMContentLoaded', () => {
  initCelestialCanvas();
  initHeroZodiacRing();
  initVisitorTracking();
  if (typeof RASI_GEMSTONES !== 'undefined' && typeof NON_PRECIOUS_GEMSTONES !== 'undefined') {
    initRasiGemstonesSection();
    initNonPreciousGemstonesSection();
    void loadManagedGemstonePageContent();
  }
  initGemstonesModule();
  initGemstoneOrderRequestModal();
  initGemstoneOrderingModal();
  initThemeModeControl();
  initMobileNav();
  initGlobalModalKeybindings();
  initContactFormHandler();
});

function initVisitorTracking() {
  const storageKey = 'shree_karthik_visitor_id';
  let visitorId;
  try {
    visitorId = localStorage.getItem(storageKey);

    if (!visitorId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(storageKey, visitorId);
    }
  } catch (error) {
    console.warn('Could not create an anonymous website visitor ID:', error);
    return;
  }

  fetch('/api/visits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId, pagePath: window.location.pathname }),
    keepalive: true
  }).then(response => {
    if (!response.ok) throw new Error(`Visit tracking returned ${response.status}.`);
  }).catch(error => {
    console.warn('Could not record this anonymous website visit:', error);
  });
}

/* ==========================================================================
   1. Interactive Celestial Star Background (Canvas)
   ========================================================================== */
function initCelestialCanvas() {
  const canvas = document.getElementById('celestial-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    createStars();
  });

  let stars = [];
  const starCount = Math.min(100, Math.floor((width * height) / 12000));
  let mouse = { x: -1000, y: -1000 };

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  function createStars() {
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.6 + 0.6,
        alpha: Math.random() * 0.7 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15
      });
    }
  }

  createStars();

  function animate() {
    ctx.clearRect(0, 0, width, height);

    // Draw Constellation Lines between close stars (Darker Gold)
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i].x - stars[j].x;
        const dy = stars[i].y - stars[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 110) {
          const lineAlpha = (1 - dist / 110) * 0.2;
          ctx.beginPath();
          ctx.moveTo(stars[i].x, stars[i].y);
          ctx.lineTo(stars[j].x, stars[j].y);
          ctx.strokeStyle = `rgba(155, 110, 19, ${lineAlpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    // Draw Stars
    stars.forEach(star => {
      star.alpha += star.twinkleSpeed;
      if (star.alpha > 0.9 || star.alpha < 0.2) {
        star.twinkleSpeed = -star.twinkleSpeed;
      }

      star.x += star.vx;
      star.y += star.vy;

      if (star.x < 0) star.x = width;
      if (star.x > width) star.x = 0;
      if (star.y < 0) star.y = height;
      if (star.y > height) star.y = 0;

      // Soft glow near cursor
      const mdx = star.x - mouse.x;
      const mdy = star.y - mouse.y;
      const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
      let extraAlpha = 0;
      if (mdist < 140) {
        extraAlpha = (1 - mdist / 140) * 0.45;
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(184, 134, 27, ${Math.min(1, star.alpha + extraAlpha)})`;
      ctx.shadowBlur = 6;
      ctx.shadowColor = 'rgba(155, 110, 19, 0.45)';
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    requestAnimationFrame(animate);
  }

  animate();
}

/* ==========================================================================
   2. Hero Rotating Astrolabe Zodiac Glyphs
   ========================================================================== */
function initHeroZodiacRing() {
  const container = document.getElementById('hero-astrolabe-glyphs');
  if (!container || typeof ZODIAC_SIGNS === 'undefined') return;

  const renderGlyphs = () => {
    const size = container.clientWidth;
    const center = size / 2;
    const radius = Math.max(0, center - 18);

    container.innerHTML = ZODIAC_SIGNS.map((sign, idx) => {
      const angle = (idx * 30 - 90) * (Math.PI / 180);
      const x = center + radius * Math.cos(angle) - 18;
      const y = center + radius * Math.sin(angle) - 18;

      return `
        <a
          href="#horoscopes-section"
          class="absolute w-9 h-9 rounded-full bg-white border border-yellow-700/50 hover:border-yellow-600 shadow-md flex items-center justify-center text-yellow-800 hover:text-yellow-900 hover:scale-125 transition-all cursor-pointer group"
          style="left: ${x}px; top: ${y}px;"
          title="${sign.name} (${sign.dates})"
        >
          <span class="text-base font-serif">${sign.symbol}</span>
          <span class="absolute -bottom-6 hidden group-hover:block bg-[#1C1814] text-[#F9F6EE] text-[10px] py-0.5 px-2 rounded whitespace-nowrap shadow-md z-30 font-serif">
            ${sign.name}
          </span>
        </a>
      `;
    }).join('');
  };

  renderGlyphs();
  window.addEventListener('resize', renderGlyphs, { passive: true });
}

/* ==========================================================================
   4. Gemstone: Nine Gemstones Catalog (Stones Only)
   ========================================================================== */
function initGemstonesModule() {
  const container = document.getElementById('gemstones-grid');
  if (!container || typeof SACRED_GEMSTONES === 'undefined') return;

  if (!container.dataset.catalogRefreshStarted && typeof loadServerGemstoneCatalog === 'function') {
    container.dataset.catalogRefreshStarted = 'true';
    container.innerHTML = '<p class="col-span-full py-10 text-center text-sm text-stone-600">Loading gemstones...</p>';
    loadServerGemstoneCatalog()
      .then(() => {
        initGemstonesModule();
        initRasiGemstonesSection();
        updateOrderPricingPreview();
      })
      .catch(error => {
        console.error('Could not load the server gemstone catalog:', error);
        container.innerHTML = '<p class="col-span-full py-10 text-center text-sm font-semibold text-rose-700">The current gemstone catalog is unavailable. Please refresh and try again later.</p>';
      });
    return;
  }

  const gems = (typeof getActiveGemstones === 'function') ? getActiveGemstones() : SACRED_GEMSTONES;
  if (gems.length === 0) {
    container.innerHTML = '<p class="col-span-full py-10 text-center text-sm text-stone-600">Gemstones will be displayed here once available.</p>';
    return;
  }

  let html = '';
  gems.forEach(gem => {
    const isOutOfStock = gem.outOfStock === true;
    html += `
      <div class="luxury-card flex flex-col justify-between group overflow-hidden border border-yellow-700/35 hover:border-yellow-600 transition-all ${isOutOfStock ? 'opacity-75' : ''}">
        <!-- PURE GEMSTONE DISPLAY (ONLY STONE, NO ORNAMENTS) -->
        <div class="relative w-full h-64 bg-gradient-to-b from-[#FCFBF7] via-[#F8F4EA] to-[#EFE7D5] flex items-center justify-center p-6 border-b border-yellow-800/15 overflow-hidden">
          
          <!-- Subtle Sacred Pedestal Glow -->
          <div class="absolute inset-0 bg-radial from-amber-200/40 via-transparent to-transparent pointer-events-none"></div>

          <!-- Pure Gemstone SVG (No rings, no metal, only stone) -->
          <div class="w-44 h-44 flex items-center justify-center group-hover:scale-110 transition-transform duration-500 relative z-10">
            ${gem.imageUrl ? `<img src="${gem.imageUrl}" alt="${escapeGemstoneHtml(gem.name)}" class="w-full h-full object-contain p-2 rounded-lg" onerror="this.outerHTML='${gem.stoneSvg ? gem.stoneSvg.replace(/"/g, '&quot;') : ''}'">` : gem.stoneSvg}
          </div>

          

          ${isOutOfStock ? `
            <div class="absolute top-3 right-3 bg-red-900/90 text-white text-[9px] font-serif uppercase tracking-wider px-2.5 py-1 rounded-full border border-red-500/60 z-20">
              Reserved / Out of Stock
            </div>
          ` : ''}
        </div>

        <!-- Details Content -->
        <div class="p-6 flex flex-col justify-between flex-1">
          <div>
            <h4 class="font-serif text-lg font-bold text-stone-900 group-hover:text-yellow-800 transition-colors">${escapeGemstoneHtml(gem.name)}</h4>
            <p class="mt-2 text-[11px] font-bold tracking-wide text-emerald-700">✓ 100% Precious Stone · Original Certificate · Best Price</p>
            <p class="mt-3 text-xs text-stone-600 leading-relaxed">${escapeGemstoneHtml(gem.description)}</p>
          </div>

          <!-- Gemstone Ordering Action -->
          <div class="mt-5 pt-4 border-t border-yellow-800/15 space-y-3">
            ${isOutOfStock ? `
              <button disabled class="w-full text-xs py-3 rounded-lg border border-stone-300 bg-stone-100 text-stone-400 font-serif font-bold cursor-not-allowed text-center">
                Currently Reserved / Out of Stock
              </button>
            ` : `
              <button 
                class="order-gemstone-btn btn-gold-primary w-full text-xs py-3 flex items-center justify-center gap-2 cursor-pointer shadow-md"
                data-gem-id="${gem.id}"
              >
                <span>Order Gemstone</span>
                <span class="text-sm">💎</span>
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  container.querySelectorAll('.order-gemstone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const gemId = btn.getAttribute('data-gem-id');
      openGemstoneOrderModal(gemId);
    });
  });

}

let ACTIVE_RASI_GEMSTONES = typeof RASI_GEMSTONES === 'undefined' ? [] : RASI_GEMSTONES;
let ACTIVE_NON_PRECIOUS_GEMSTONES = typeof NON_PRECIOUS_GEMSTONES === 'undefined' ? [] : NON_PRECIOUS_GEMSTONES;

async function loadManagedGemstonePageContent() {
  const status = document.getElementById('gemstone-content-status');
  try {
    const response = await fetch('/api/gemstone-page-content', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Content service returned ${response.status}.`);
    if (!Array.isArray(data)) throw new Error('Content service returned invalid data.');

    const rasiItems = data.filter(item => item.section === 'rasi').map(item => ({
      rasiEnglish: item.name,
      rasiTamil: item.rasiTamil,
      symbol: item.symbol,
      planet: item.planet,
      gemstone: item.gemstone,
      image: item.image,
      benefit: item.benefit
    }));
    const nonPreciousItems = data.filter(item => item.section === 'non_precious').map(item => ({
      name: item.name,
      description: item.description,
      image: item.image,
      imageCredit: item.imageCredit,
      imageSource: item.imageSource,
      imageLicense: item.imageLicense,
      imageLicenseUrl: item.imageLicenseUrl
    }));
    if (rasiItems.length !== 12 || nonPreciousItems.length !== 10) {
      throw new Error('Content service did not return all 12 Rasi and 10 non-precious entries.');
    }

    ACTIVE_RASI_GEMSTONES = rasiItems;
    ACTIVE_NON_PRECIOUS_GEMSTONES = nonPreciousItems;
    initRasiGemstonesSection();
    initNonPreciousGemstonesSection();
  } catch (error) {
    console.error('Could not load managed gemstone page content:', error);
    if (status) {
      status.textContent = /gemstone_page_content|schema cache/i.test(error.message)
        ? 'Showing the built-in gemstone guide. Run supabase_schema.sql to enable live admin-managed updates.'
        : 'Live gemstone updates are temporarily unavailable. Showing the built-in guide; please try again later.';
      status.classList.remove('hidden');
    }
  }
}

function initRasiGemstonesSection() {
  const container = document.getElementById('rasi-gemstones-grid');
  if (!container || !Array.isArray(ACTIVE_RASI_GEMSTONES)) return;

  container.innerHTML = ACTIVE_RASI_GEMSTONES.map((item, index) => `
    <article class="luxury-card flex flex-col overflow-hidden border border-yellow-700/30 p-4 sm:p-5" role="listitem" aria-labelledby="rasi-gemstone-title-${index}">
      <div class="flex items-center gap-3 border-b border-yellow-800/15 pb-3">
        <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-yellow-700/30 bg-yellow-50 text-3xl" aria-hidden="true">${escapeGemstoneHtml(item.symbol)}</span>
        <div class="min-w-0">
          <h3 class="font-serif text-lg font-bold text-stone-900">${escapeGemstoneHtml(item.rasiTamil)}</h3>
          <p class="text-xs text-stone-600">${escapeGemstoneHtml(item.rasiEnglish)}</p>
        </div>
      </div>
      <div class="mt-4 flex h-36 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#FCFBF7] via-[#F8F4EA] to-[#EFE7D5] p-3">
        <img src="${escapeGemstoneHtml(item.image)}" alt="${escapeGemstoneHtml(item.gemstone)} for ${escapeGemstoneHtml(item.rasiEnglish)}" class="h-full w-full object-contain" loading="lazy" decoding="async">
      </div>
      <div class="flex flex-1 flex-col pt-4">
        <p class="text-[10px] font-bold uppercase tracking-wider text-yellow-900">Recommended precious gemstone</p>
        <h4 id="rasi-gemstone-title-${index}" class="mt-1 font-serif text-lg font-bold text-stone-900">${escapeGemstoneHtml(item.gemstone)}</h4>
        <p class="mt-1 text-xs font-semibold text-stone-600">Ruling planet: ${escapeGemstoneHtml(item.planet)}</p>
        <p class="mt-3 flex-1 text-xs leading-relaxed text-stone-600">${escapeGemstoneHtml(item.benefit)}</p>
        <button type="button" class="rasi-order-request-btn btn-gold-primary mt-4 w-full py-2.5 text-xs" data-rasi-index="${index}">
          Order ${escapeGemstoneHtml(item.gemstone)}
        </button>
      </div>
    </article>
  `).join('');

  container.querySelectorAll('.rasi-order-request-btn').forEach(button => {
    button.addEventListener('click', () => {
      const item = ACTIVE_RASI_GEMSTONES[Number(button.getAttribute('data-rasi-index'))];
      if (!item) return;
      openGemstoneOrderRequestModal({
        gemstone: item.gemstone,
        category: 'Precious',
        rasi: `${item.rasiTamil} (${item.rasiEnglish})`
      });
    });
  });
}

function initNonPreciousGemstonesSection() {
  const container = document.getElementById('non-precious-gemstones-grid');
  if (!container || !Array.isArray(ACTIVE_NON_PRECIOUS_GEMSTONES)) return;

  container.innerHTML = ACTIVE_NON_PRECIOUS_GEMSTONES.map((gemstone, index) => `
    <article class="luxury-card flex flex-col items-center p-5 text-center">
      <div class="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#FCFBF7] via-[#F8F4EA] to-[#EFE7D5]">
        <img src="${escapeGemstoneHtml(gemstone.image)}" alt="${escapeGemstoneHtml(gemstone.name)} gemstone photograph" class="h-full w-full rounded-xl object-contain p-2" loading="lazy" decoding="async">
      </div>
      <h3 class="mt-4 font-serif text-lg font-bold text-stone-900">${escapeGemstoneHtml(gemstone.name)}</h3>
      <p class="mt-2 min-h-12 text-xs leading-relaxed text-stone-600"><span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-yellow-900">Benefit</span>${escapeGemstoneHtml(gemstone.description)}</p>
      <button type="button" class="non-precious-order-request-btn btn-gold-primary mt-4 w-full py-2.5 text-xs" data-gemstone-index="${index}">
        Order ${escapeGemstoneHtml(gemstone.name)}
      </button>
    </article>
  `).join('');
  container.insertAdjacentHTML('beforeend', `
    <article class="luxury-card flex flex-col items-center justify-center border border-dashed border-yellow-700/45 p-5 text-center">
      <div class="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#FCFBF7] via-[#F8F4EA] to-[#EFE7D5]">
        <span class="font-serif text-4xl font-black text-yellow-900">1,000+</span>
      </div>
      <h3 class="mt-4 font-serif text-lg font-bold text-stone-900">Still 1,000+ Non-Precious Gemstones Available</h3>
      <button type="button" class="non-precious-order-request-btn btn-gold-primary mt-4 w-full py-2.5 text-xs" data-gemstone-index="all">
        Request another gemstone
      </button>
    </article>
  `);

  container.querySelectorAll('.non-precious-order-request-btn').forEach(button => {
    button.addEventListener('click', () => {
      const gemstoneIndex = button.getAttribute('data-gemstone-index');
      if (gemstoneIndex === 'all') {
        openGemstoneOrderRequestModal({
          gemstone: 'Other non-precious gemstone from the 1,000+ collection',
          category: 'Non-Precious',
          rasi: ''
        });
        return;
      }
      const gemstone = ACTIVE_NON_PRECIOUS_GEMSTONES[Number(gemstoneIndex)];
      if (!gemstone) return;
      openGemstoneOrderRequestModal({ gemstone: gemstone.name, category: 'Non-Precious', rasi: '' });
    });
  });
}

let activeGemstoneOrderRequest = null;

function initGemstoneOrderRequestModal() {
  const modal = document.getElementById('gemstone-enquiry-modal');
  const closeButton = document.getElementById('close-gem-enquiry-modal');
  const form = document.getElementById('gemstone-enquiry-form');
  const status = document.getElementById('gem-enquiry-status');
  const submitButton = document.getElementById('gem-enquiry-submit');

  if (!modal || !form) return;
  closeButton?.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.classList.add('hidden');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!activeGemstoneOrderRequest) return;

    const name = document.getElementById('gem-enquiry-name').value.trim();
    const email = document.getElementById('gem-enquiry-email').value.trim();
    const phone = document.getElementById('gem-enquiry-phone').value.trim();
    const address = document.getElementById('gem-enquiry-address').value.trim();
    if (status) {
      status.textContent = 'Saving your order request and sending email notifications...';
      status.className = 'mt-3 text-center text-xs font-semibold text-stone-600';
    }
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Submitting request...';
    }

    try {
      const response = await fetch('/api/gemstone-order-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          address,
          gemstone: activeGemstoneOrderRequest.gemstone,
          gemstoneType: activeGemstoneOrderRequest.category,
          rasi: activeGemstoneOrderRequest.rasi
        })
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || 'The server could not save your order request.');
      }

      const emailState = value => {
        if (value === 'SENT') return 'sent';
        if (value === 'NOT_CONFIGURED') return 'not configured';
        if (value === 'FAILED') return 'failed; the mail server settings need attention';
        return 'could not be confirmed';
      };
      if (status) {
        status.textContent = `Your ${activeGemstoneOrderRequest.gemstone} order request (${result.orderId}) was saved. Price is to be confirmed by our team. Your confirmation email: ${emailState(result.customerEmailStatus)}. Team recieved your order email.`;
        status.className = 'mt-3 text-center text-xs font-semibold text-emerald-700';
      }
      form.reset();
    } catch (error) {
      console.error('Could not submit the gemstone order request:', error);
      if (status) {
        status.textContent = `We could not submit your order request. Please try again. ${error.message}`;
        status.className = 'mt-3 text-center text-xs font-semibold text-rose-700';
      }
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Submit Order Request ✦';
      }
    }
  });
}

function openGemstoneOrderRequestModal(enquiry) {
  const modal = document.getElementById('gemstone-enquiry-modal');
  if (!modal) return;
  activeGemstoneOrderRequest = enquiry;
  document.getElementById('gem-enquiry-category').textContent = `${enquiry.category} Gemstone Order Request`;
  document.getElementById('gem-enquiry-title').textContent = enquiry.gemstone;
  document.getElementById('gem-enquiry-rasi').textContent = enquiry.rasi ? `Rasi: ${enquiry.rasi}` : '';
  document.getElementById('gem-enquiry-status').textContent = '';
  modal.classList.remove('hidden');
  document.getElementById('gem-enquiry-name').focus();
}

/* ==========================================================================
   5. Gemstone Ordering Modal (Pure Stone Order Engine)
   ========================================================================== */
let activeOrderGemId = 'ruby';
let activeCurrency = 'INR';

function initGemstoneOrderingModal() {
  const modal = document.getElementById('gemstone-order-modal');
  const closeBtn = document.getElementById('close-gem-order-modal');
  const pujaCheckbox = document.getElementById('order-gem-puja');
  const orderForm = document.getElementById('gemstone-checkout-form');

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  if (pujaCheckbox) pujaCheckbox.addEventListener('change', updateOrderPricingPreview);

  if (orderForm) {
    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitButton = orderForm.querySelector('button[type="submit"]');
      const submitStatus = document.getElementById('gemstone-order-submit-status');
      const submitLabel = submitButton?.textContent;
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Submitting order...';
      }
      if (submitStatus) {
        submitStatus.textContent = 'Saving your order securely. Please wait...';
        submitStatus.className = 'mt-3 text-center text-xs font-semibold text-stone-600';
      }
      const currentGems = (typeof getActiveGemstones === 'function') ? getActiveGemstones() : SACRED_GEMSTONES;
      const gem = currentGems.find(g => g.id === activeOrderGemId) || currentGems[0];
      const buyerName = document.getElementById('order-buyer-name')?.value || 'Blessed Seeker';
      const buyerGotra = '';
      const buyerEmail = document.getElementById('order-buyer-email')?.value || '';
      const buyerPhone = document.getElementById('order-buyer-phone')?.value || '';
      const buyerAddress = document.getElementById('order-buyer-address')?.value || '';
      const pricing = calculateGemstonePrice(gem.id);
      const totalAmount = formatGemstonePrice(pricing.grandTotal);
      const orderId = `SK-GEM-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const newOrder = {
        id: orderId,
        date: new Date().toISOString(),
        gemId: gem.id,
        gemName: gem.name,
        currency: 'INR',
        total: totalAmount,
        buyerName: buyerName,
        buyerGotra: buyerGotra,
        buyerEmail: buyerEmail,
        buyerPhone: buyerPhone,
        buyerAddress: buyerAddress,
        pujaIncluded: true,
        status: 'Pending Consecration'
      };

      let orderResult;
      try {
        const orderResponse = await fetch('/api/orders/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newOrder)
        });
        orderResult = await orderResponse.json();
        if (!orderResponse.ok || orderResult.success !== true) {
          throw new Error(orderResult.error || 'The server could not save your order.');
        }
      } catch (err) {
        console.error('Error saving order:', err);
        if (submitStatus) {
          submitStatus.textContent = `We could not confirm your order. Please try again. ${err.message}`;
          submitStatus.className = 'mt-3 text-center text-xs font-semibold text-rose-700';
        }
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = submitLabel;
        }
        return;
      }

      const confirmedOrderId = orderResult.orderId || orderId;
      const confirmedTotal = orderResult.total || totalAmount;
      newOrder.id = confirmedOrderId;
      newOrder.total = confirmedTotal;
      try {
        const storedOrders = JSON.parse(localStorage.getItem('shree_karthik_orders') || '[]');
        storedOrders.unshift(newOrder);
        localStorage.setItem('shree_karthik_orders', JSON.stringify(storedOrders));
      } catch (err) {
        console.warn('Order was saved on the server, but the browser backup could not be updated:', err);
      }

      const orderEmailStatus = orderResult.customerEmailStatus || 'NOT_CONFIGURED';
      const emailNotice = orderEmailStatus === 'SENT'
        ? `A confirmation was sent to ${buyerEmail}.`
        : orderEmailStatus === 'QUEUED'
          ? `An order confirmation is being sent to ${buyerEmail}.`
        : orderEmailStatus === 'NOT_CONFIGURED'
          ? 'Your order is recorded by the server. Email confirmation is pending email service configuration.'
          : 'Your order is recorded by the server, but email delivery could not be confirmed.';
      orderForm.reset();
      if (submitStatus) {
        submitStatus.textContent = `Order confirmed (${confirmedOrderId}). ${buyerName}, your ${gem.name} order is recorded for ${confirmedTotal}. ${emailNotice}`;
        submitStatus.className = 'mt-3 text-center text-xs font-semibold text-emerald-800';
      }
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = submitLabel;
      }
    });
  }
}

function openGemstoneOrderModal(gemId) {
  activeOrderGemId = gemId;
  const currentGems = (typeof getActiveGemstones === 'function') ? getActiveGemstones() : SACRED_GEMSTONES;
  const gem = currentGems.find(g => g.id === gemId);
  if (!gem || gem.inStock === false) return;
  const modal = document.getElementById('gemstone-order-modal');
  if (!modal) return;

  const titleEl = document.getElementById('order-modal-gem-title');
  const svgPreviewEl = document.getElementById('order-modal-gem-svg');
  if (titleEl) titleEl.textContent = gem.name;
  if (svgPreviewEl) {
    svgPreviewEl.innerHTML = gem.imageUrl ? `<img src="${gem.imageUrl}" alt="${escapeGemstoneHtml(gem.name)}" class="w-full h-full object-contain p-2 rounded-lg">` : (gem.stoneSvg || '');
  }

  updateOrderPricingPreview();
  modal.classList.remove('hidden');
}

function updateOrderPricingPreview() {
  const grandTotalEl = document.getElementById('order-price-grand-total');
  if (grandTotalEl) {
    grandTotalEl.textContent = '100% Precious Stone · Original Certificate · Best Price';
  }
}

function formatGemstonePrice(price) {
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice)) {
    throw new Error('The gemstone price is not a valid number.');
  }
  return `₹${numericPrice.toLocaleString('en-IN', { maximumFractionDigits: 20 })}`;
}

/* ==========================================================================
   6. Consultation Booking Modal (Deprecated - Inquiries directed to Contact)
   ========================================================================== */
function initConsultationBooking() {
  // Consultation booking is now seamlessly integrated into the Sanctuary Contact system
}

/* ==========================================================================
   7. Dark Mode / Light Mode Control (Renamed from Nocturne; No Sound)
   ========================================================================== */
function initThemeModeControl() {
  const themeBtn = document.getElementById('toggle-theme-btn');
  const iconEl = document.getElementById('theme-btn-icon');
  const textEl = document.getElementById('theme-btn-text');

  // Check saved preference
  try {
    const savedTheme = localStorage.getItem('shree_karthik_theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('theme-nocturne');
    }
  } catch(e) {}

  const isDarkInitial = document.body.classList.contains('theme-nocturne');
  updateButton(isDarkInitial);

  if (!themeBtn) return;

  function updateButton(isDark) {
    if (iconEl) iconEl.textContent = isDark ? '☀️' : '🌙';
    if (textEl) textEl.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    if (themeBtn) themeBtn.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }

  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('theme-nocturne');
    const isDark = document.body.classList.contains('theme-nocturne');
    updateButton(isDark);
    try {
      localStorage.setItem('shree_karthik_theme', isDark ? 'dark' : 'light');
    } catch(e) {}
  });
}

/* ==========================================================================
   8. Mobile Navigation Drawer Toggle
   ========================================================================== */
function initMobileNav() {
  const toggleBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (!toggleBtn || !mobileNav) return;

  toggleBtn.addEventListener('click', () => {
    const isHidden = mobileNav.classList.contains('hidden');
    if (isHidden) {
      mobileNav.classList.remove('hidden');
      toggleBtn.setAttribute('aria-expanded', 'true');
    } else {
      mobileNav.classList.add('hidden');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Close mobile nav when clicking a link inside it
  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.classList.add('hidden');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ==========================================================================
   9. Global Modal Keybindings (Escape to Close)
   ========================================================================== */
function initGlobalModalKeybindings() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.getElementById('gemstone-order-modal')?.classList.add('hidden');
      document.getElementById('mobile-nav')?.classList.add('hidden');
    }
  });
}

/* ==========================================================================
   10. Contact Form Submissions (contact.html & #contact)
   ========================================================================== */
function initContactFormHandler() {
  const contactForm = document.getElementById('sanctuary-contact-form');
  if (!contactForm) return;

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name')?.value || 'Blessed Seeker';
    const email = document.getElementById('contact-email')?.value || '';
    const phone = document.getElementById('contact-phone')?.value || '';
    const service = document.getElementById('contact-service')?.value || 'Astrology Inquiry';
    const message = document.getElementById('contact-message')?.value || '';
    const status = document.getElementById('contact-form-status');
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const payload = { name, email, phone, service, message, submittedAt: new Date().toISOString() };

    if (status) {
      status.textContent = 'Sending your message...';
      status.className = 'text-xs font-semibold text-stone-600';
    }
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || 'The server could not save your message.');
      }

      const waText = encodeURIComponent(`Hello Shree Karthik,
My Name: ${name}
Phone: ${phone}
Email: ${email}
Service of Interest: ${service}
Inquiry Details: ${message}`);
      if (status) {
        const adminStatus = result.emailStatus || 'unconfirmed';
        const senderStatus = result.customerEmailStatus || 'unconfirmed';
        const describeStatus = value => {
          if (value === 'SENT') return 'sent';
          if (value === 'FAILED') return 'could not be sent';
          if (value === 'NOT_CONFIGURED') return 'not configured';
          return 'unconfirmed';
        };
        status.textContent = `Message received and saved. Team recieved your email and for your confirmation email: ${describeStatus(senderStatus)}.`;
        const bothEmailsSent = adminStatus === 'SENT' && senderStatus === 'SENT';
        status.className = `rounded-lg border px-4 py-3 text-sm leading-relaxed font-semibold ${bothEmailsSent ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`;
      }
      contactForm.reset();
      if (confirm(`Your message was saved, ${name}.`)) {
        window.open(`https://wa.me/919655375550?text=${waText}`, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      console.error('Could not submit the contact inquiry:', error);
      if (status) {
        status.textContent = `Your message could not be saved. Please try again or contact us directly. ${error.message}`;
        status.className = 'text-xs font-semibold text-rose-700';
      }
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
