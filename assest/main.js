/**
 * STITCH LUXURY BOUTIQUE - Main Vanilla JavaScript
 * Persian RTL eCommerce, Cart Drawer, Quick View & Telegram Direct Order Engine
 */

// Format numbers into Persian digits
function toPersianDigits(n) {
  if (n === null || n === undefined) return '';
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return n.toString().replace(/\d/g, (x) => persianDigits[parseInt(x)]);
}

// Format price with comma separation and Toman currency
function formatPrice(amount) {
  if (!amount && amount !== 0) return 'تماس بگیرید';
  const parts = amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return toPersianDigits(parts) + ' تومان';
}

// Toast notification helper
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconSvg = '';
  if (type === 'telegram') {
    iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
  } else {
    iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  }

  toast.innerHTML = `${iconSvg} <span>${message}</span>`;
  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 50);

  // Remove after 3.5s
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// ==========================================================================
// CART ENGINE (LocalStorage Persistent)
// ==========================================================================
const CART_STORAGE_KEY = 'stitch_luxury_cart_v1';

function getCart() {
  try {
    const data = localStorage.getItem(CART_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Cart load error:', e);
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    updateCartUI();
  } catch (e) {
    console.error('Cart save error:', e);
  }
}

function addToCart(productId, size = null, color = null, quantity = 1) {
  const product = STITCH_PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const cart = getCart();
  const selectedSize = size || (product.sizes ? product.sizes[0] : 'استاندارد');
  const selectedColor = color || (product.colors ? product.colors[0] : 'اصلی');

  const existingIndex = cart.findIndex(
    item => item.id === productId && item.size === selectedSize && item.color === selectedColor
  );

  if (existingIndex > -1) {
    cart[existingIndex].quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      size: selectedSize,
      color: selectedColor,
      quantity: quantity
    });
  }

  saveCart(cart);
  showToast(`«${product.title}» به سبد خرید اضافه شد`);
  openCartDrawer();
}

function updateCartItemQty(index, delta) {
  const cart = getCart();
  if (!cart[index]) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
    showToast('آیتم از سبد خرید حذف شد');
  }
  saveCart(cart);
}

function removeCartItem(index) {
  const cart = getCart();
  if (cart[index]) {
    cart.splice(index, 1);
    saveCart(cart);
    showToast('آیتم از سبد خرید حذف شد');
  }
}

function clearCart() {
  saveCart([]);
}

// Telegram order generation for entire cart
function generateTelegramCartOrder() {
  const cart = getCart();
  if (cart.length === 0) {
    showToast('سبد خرید شما در حال حاضر خالی است!', 'telegram');
    return;
  }

  let total = 0;
  let itemsText = '';

  cart.forEach((item, idx) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    itemsText += `\n🔸 *${toPersianDigits(idx + 1)}. ${item.title}*\n`;
    itemsText += `   ▫️ سایز: ${item.size} | رنگ: ${item.color}\n`;
    itemsText += `   ▫️ تعداد: ${toPersianDigits(item.quantity)} عدد | فی: ${formatPrice(item.price)}\n`;
  });

  const orderMessage = 
`سلام، قصد ثبت سفارش از طریق سایت فروشگاه استیچ را دارم.

🛍 *جزئیات سفارش:*
${itemsText}
──────────────
💰 *مجموع کل سفارش:* ${formatPrice(total)}
📦 *شیوه ارسال:* پست پیشتاز / پیک اکسپرس
──────────────
لطفاً جهت هماهنگی و پرداخت، اطلاعات و نحوه واریز را ارسال فرمایید. سپاسگزارم.`;

  const encoded = encodeURIComponent(orderMessage);
  const telegramUrl = `https://t.me/${STITCH_CONFIG.telegramUsername}?text=${encoded}`;
  
  window.open(telegramUrl, '_blank');
  showToast('در حال هدایت به تلگرام جهت ثبت نهایی سفارش...', 'telegram');
}

// Telegram direct single product order
function orderSingleProductTelegram(productId, size = null, color = null) {
  const product = STITCH_PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const selSize = size || (product.sizes ? product.sizes[0] : 'استاندارد');
  const selColor = color || (product.colors ? product.colors[0] : 'اصلی');

  const message = 
`سلام، مایل به خرید و استعلام موجودی این محصول از سایت استیچ هستم:

🌟 *محصول:* ${product.title}
💵 *قیمت:* ${formatPrice(product.price)}
📏 *سایز مدنظر:* ${selSize}
🎨 *رنگ مدنظر:* ${selColor}
🆔 *کد محصول:* ${product.id}

لطفاً راهنمایی بفرمایید.`;

  const encoded = encodeURIComponent(message);
  const telegramUrl = `https://t.me/${STITCH_CONFIG.telegramUsername}?text=${encoded}`;
  window.open(telegramUrl, '_blank');
  showToast('در حال باز کردن تلگرام...', 'telegram');
}

// Update Cart DOM
function updateCartUI() {
  const cart = getCart();
  const badges = document.querySelectorAll('.cart-count-badge');
  const count = cart.reduce((acc, item) => acc + item.quantity, 0);

  badges.forEach(b => {
    b.textContent = toPersianDigits(count);
    b.style.display = count > 0 ? 'flex' : 'none';
  });

  const cartList = document.getElementById('cartDrawerItems');
  const cartSubtotal = document.getElementById('cartDrawerSubtotal');
  const cartTotal = document.getElementById('cartDrawerTotal');

  if (!cartList) return;

  if (cart.length === 0) {
    cartList.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon">🛍️</div>
        <p style="font-weight: 700; margin-bottom: 0.5rem;">سبد خرید شما خالی است</p>
        <p style="font-size: 0.85rem; color: var(--text-muted);">محصولات مورد علاقه خود را انتخاب و به سبد اضافه کنید.</p>
        <a href="products.html" class="btn btn-primary btn-sm" style="margin-top: 1.25rem;">مشاهده محصولات</a>
      </div>
    `;
    if (cartSubtotal) cartSubtotal.textContent = formatPrice(0);
    if (cartTotal) cartTotal.textContent = formatPrice(0);
    return;
  }

  let total = 0;
  cartList.innerHTML = cart.map((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    return `
      <div class="cart-item-card">
        <img src="${item.image}" alt="${item.title}" class="cart-item-img" />
        <div class="cart-item-info">
          <div class="cart-item-title">${item.title}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.25rem;">
            سایز: ${item.size} | رنگ: ${item.color}
          </div>
          <div class="cart-item-price">${formatPrice(item.price)}</div>
          <div class="cart-item-actions">
            <button class="qty-btn" onclick="updateCartItemQty(${index}, -1)" title="کاهش">−</button>
            <span class="qty-display">${toPersianDigits(item.quantity)}</span>
            <button class="qty-btn" onclick="updateCartItemQty(${index}, 1)" title="افزایش">+</button>
            <button class="cart-item-remove" onclick="removeCartItem(${index})">حذف</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (cartSubtotal) cartSubtotal.textContent = formatPrice(total);
  if (cartTotal) cartTotal.textContent = formatPrice(total);
}

// Open/Close Cart Drawer
function openCartDrawer() {
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

// ==========================================================================
// QUICK VIEW MODAL
// ==========================================================================
function openQuickView(productId) {
  const product = STITCH_PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const modalOverlay = document.getElementById('quickViewOverlay');
  const modalContainer = document.getElementById('quickViewContainer');
  if (!modalOverlay || !modalContainer) return;

  const badgeClass = product.badgeType ? `badge-${product.badgeType}` : 'badge-gold';

  modalContainer.innerHTML = `
    <div class="modal-content">
      <button class="modal-close-btn" onclick="closeQuickView()" title="بستن">✕</button>
      <div class="modal-grid">
        <div class="modal-gallery">
          <img src="${product.image}" id="quickViewMainImg" alt="${product.title}" />
        </div>
        <div class="modal-details">
          <div>
            <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.75rem;">
              <span class="badge ${badgeClass}">${product.badge || 'کالکشن اختصاصی'}</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">${product.categoryName}</span>
            </div>
            <h2 style="font-size: 1.4rem; font-weight: 800; margin-bottom: 0.75rem; line-height: 1.35;">${product.title}</h2>
            <div style="display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 1.25rem;">
              <span style="font-size: 1.5rem; font-weight: 900; color: var(--accent-gold-light);">${formatPrice(product.price)}</span>
              ${product.oldPrice ? `<span style="text-decoration: line-through; color: var(--text-muted); font-size: 0.95rem;">${formatPrice(product.oldPrice)}</span>` : ''}
            </div>
            <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.7; margin-bottom: 1.5rem;">${product.description}</p>
            
            <!-- Size Selector -->
            ${product.sizes && product.sizes.length > 0 ? `
              <div style="margin-bottom: 1.25rem;">
                <label style="display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--text-secondary);">انتخاب سایز:</label>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;" id="quickViewSizes">
                  ${product.sizes.map((s, i) => `
                    <button type="button" class="size-btn ${i === 0 ? 'active' : ''}" onclick="selectModalOption(this, 'size')" data-value="${s}" style="padding: 0.4rem 0.9rem; border-radius: var(--radius-sm); border: 1px solid var(--border-glass); background: ${i === 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.05)'}; color: ${i === 0 ? '#000' : 'var(--text-primary)'}; font-weight: 700; font-size: 0.85rem;">${s}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Color Selector -->
            ${product.colors && product.colors.length > 0 ? `
              <div style="margin-bottom: 1.5rem;">
                <label style="display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--text-secondary);">انتخاب رنگ:</label>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;" id="quickViewColors">
                  ${product.colors.map((c, i) => `
                    <button type="button" class="color-btn ${i === 0 ? 'active' : ''}" onclick="selectModalOption(this, 'color')" data-value="${c}" style="padding: 0.4rem 0.9rem; border-radius: var(--radius-sm); border: 1px solid var(--border-glass); background: ${i === 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.05)'}; color: ${i === 0 ? '#000' : 'var(--text-primary)'}; font-weight: 700; font-size: 0.85rem;">${c}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.5rem;">
            <button class="btn btn-primary" onclick="handleAddModalToCart('${product.id}')" style="width: 100%;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              افزودن به سبد خرید
            </button>
            <button class="btn btn-telegram" onclick="handleDirectTelegramModal('${product.id}')" style="width: 100%;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              سفارش سریع در تلگرام
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function selectModalOption(btn, group) {
  const container = btn.parentElement;
  container.querySelectorAll('button').forEach(b => {
    b.style.background = 'rgba(255,255,255,0.05)';
    b.style.color = 'var(--text-primary)';
    b.classList.remove('active');
  });
  btn.style.background = 'var(--accent-gold)';
  btn.style.color = '#000';
  btn.classList.add('active');
}

function handleAddModalToCart(productId) {
  const activeSize = document.querySelector('#quickViewSizes button.active');
  const activeColor = document.querySelector('#quickViewColors button.active');
  const size = activeSize ? activeSize.dataset.value : null;
  const color = activeColor ? activeColor.dataset.value : null;
  addToCart(productId, size, color, 1);
  closeQuickView();
}

function handleDirectTelegramModal(productId) {
  const activeSize = document.querySelector('#quickViewSizes button.active');
  const activeColor = document.querySelector('#quickViewColors button.active');
  const size = activeSize ? activeSize.dataset.value : null;
  const color = activeColor ? activeColor.dataset.value : null;
  orderSingleProductTelegram(productId, size, color);
}

function closeQuickView() {
  const modalOverlay = document.getElementById('quickViewOverlay');
  if (modalOverlay) modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

// ==========================================================================
// RENDER PRODUCT CARDS HTML
// ==========================================================================
function renderProductCardHTML(p) {
  const badgeClass = p.badgeType ? `badge-${p.badgeType}` : 'badge-gold';
  return `
    <div class="product-card" data-category="${p.category}" data-id="${p.id}" data-price="${p.price}">
      <div class="product-img-wrapper">
        <img src="${p.image}" alt="${p.title}" class="product-img" loading="lazy" />
        <div class="product-badges">
          ${p.badge ? `<span class="badge ${badgeClass}">${p.badge}</span>` : ''}
        </div>
        <button class="btn btn-outline btn-sm quick-view-overlay-btn" onclick="openQuickView('${p.id}')">
          مشاهده سریع
        </button>
      </div>
      <div class="product-content">
        <span class="product-category">${p.categoryName}</span>
        <h3 class="product-title">${p.title}</h3>
        <p class="product-desc">${p.description}</p>
        <div class="product-footer">
          <div class="product-price-box">
            ${p.oldPrice ? `<span class="old-price">${formatPrice(p.oldPrice)}</span>` : ''}
            <span class="current-price">${formatPrice(p.price)}</span>
          </div>
          <div class="product-card-actions">
            <button class="btn-card-icon" onclick="addToCart('${p.id}')" title="افزودن به سبد خرید">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            </button>
            <button class="btn-card-telegram" onclick="orderSingleProductTelegram('${p.id}')" title="سفارش مستقیم در تلگرام">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==========================================================================
// INITIALIZATION ON DOM READY
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  // Update Initial Cart UI
  updateCartUI();

  // Scroll Header Effect
  const header = document.querySelector('.site-header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }

  // Mobile Menu Toggle
  const mobileBtn = document.getElementById('mobileMenuToggle');
  const mobileOverlay = document.getElementById('mobileNavOverlay');
  const mobileClose = document.getElementById('mobileNavClose');

  if (mobileBtn && mobileOverlay) {
    mobileBtn.addEventListener('click', () => {
      mobileOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  }
  if (mobileClose && mobileOverlay) {
    mobileClose.addEventListener('click', () => {
      mobileOverlay.classList.remove('open');
      document.body.style.overflow = '';
    });
  }
  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', (e) => {
      if (e.target === mobileOverlay) {
        mobileOverlay.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  }

  // Cart Drawer Events
  const cartBtn = document.getElementById('cartButton');
  const cartClose = document.getElementById('cartDrawerClose');
  const cartOverlay = document.getElementById('cartDrawerOverlay');

  if (cartBtn) {
    cartBtn.addEventListener('click', openCartDrawer);
  }
  if (cartClose) {
    cartClose.addEventListener('click', closeCartDrawer);
  }
  if (cartOverlay) {
    cartOverlay.addEventListener('click', (e) => {
      if (e.target === cartOverlay) closeCartDrawer();
    });
  }

  // Quick View Overlay Close
  const qvOverlay = document.getElementById('quickViewOverlay');
  if (qvOverlay) {
    qvOverlay.addEventListener('click', (e) => {
      if (e.target === qvOverlay) closeQuickView();
    });
  }

  // Render Featured Products on Home Page
  const featuredContainer = document.getElementById('featuredProductsGrid');
  if (featuredContainer && typeof STITCH_PRODUCTS !== 'undefined') {
    const featured = STITCH_PRODUCTS.slice(0, 4);
    featuredContainer.innerHTML = featured.map(renderProductCardHTML).join('');
  }

  // Render All Products on Products Page
  const allProductsContainer = document.getElementById('allProductsGrid');
  if (allProductsContainer && typeof STITCH_PRODUCTS !== 'undefined') {
    renderFilteredProducts();
    initProductFilters();
  }

  // FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    if (question) {
      question.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        faqItems.forEach(other => other.classList.remove('active'));
        if (!isActive) item.classList.add('active');
      });
    }
  });

  // Contact Form Submission
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName')?.value || 'ناشناس';
      const phone = document.getElementById('contactPhone')?.value || '';
      const subject = document.getElementById('contactSubject')?.value || 'پیام عمومی';
      const message = document.getElementById('contactMessage')?.value || '';

      const telegramText = 
`📬 *پیام جدید از فرم تماس سایت:*
👤 نام: ${name}
📞 شماره تماس: ${phone}
📑 موضوع: ${subject}
📝 پیام:
${message}`;

      const encoded = encodeURIComponent(telegramText);
      const url = `https://t.me/${STITCH_CONFIG.telegramUsername}?text=${encoded}`;
      
      showToast('پیام شما ثبت شد. در حال اتصال به پشتیبان تلگرام...');
      contactForm.reset();
      setTimeout(() => {
        window.open(url, '_blank');
      }, 1000);
    });
  }

  // Discount Coupon apply
  const discountBtn = document.getElementById('applyDiscountBtn');
  if (discountBtn) {
    discountBtn.addEventListener('click', () => {
      const codeInput = document.getElementById('discountInput');
      if (codeInput && codeInput.value.trim().toUpperCase() === 'STITCH2025') {
        showToast('کد تخفیف ۱۰٪ ویژه با موفقیت اعمال شد!', 'success');
      } else {
        showToast('کد وارد شده معتبر نیست. (کد تست: STITCH2025)', 'telegram');
      }
    });
  }
});

// Products Filter & Search Logic
function initProductFilters() {
  const pills = document.querySelectorAll('.filter-pill');
  const searchInput = document.getElementById('productSearchInput');
  const sortSelect = document.getElementById('productSortSelect');

  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderFilteredProducts();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', renderFilteredProducts);
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', renderFilteredProducts);
  }
}

function renderFilteredProducts() {
  const container = document.getElementById('allProductsGrid');
  if (!container || typeof STITCH_PRODUCTS === 'undefined') return;

  const activePill = document.querySelector('.filter-pill.active');
  const category = activePill ? activePill.dataset.category : 'all';
  const searchTerm = (document.getElementById('productSearchInput')?.value || '').trim().toLowerCase();
  const sortBy = document.getElementById('productSortSelect')?.value || 'newest';

  let filtered = STITCH_PRODUCTS.filter(p => {
    const matchCategory = (category === 'all' || p.category === category);
    const matchSearch = (
      p.title.toLowerCase().includes(searchTerm) || 
      p.description.toLowerCase().includes(searchTerm) ||
      p.categoryName.toLowerCase().includes(searchTerm)
    );
    return matchCategory && matchSearch;
  });

  // Sorting
  if (sortBy === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  const countElem = document.getElementById('productsCountDisplay');
  if (countElem) {
    countElem.textContent = `نمایش ${toPersianDigits(filtered.length)} محصول`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <div style="font-size: 3rem; margin-bottom: 1rem;">🔍</div>
        <h3 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem; color: var(--text-primary);">محصولی با این مشخصات یافت نشد</h3>
        <p>لطفاً عبارت جستجو یا دسته‌بندی انتخابی را تغییر دهید.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(renderProductCardHTML).join('');
}
