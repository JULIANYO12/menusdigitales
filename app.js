/**
 * ==========================================================================
 * MENÚ DIGITAL — APP.JS
 * Lógica principal para la vista pública del menú digital.
 * Carrito de compras, checkout, búsqueda, filtros, temas y más.
 * ==========================================================================
 */

(function () {
    'use strict';

    // ========== CONFIGURACIÓN ==========
    const CONFIG = {
        DATA_URL: 'data/menu.json',
        LOCALSTORAGE_KEY: 'digitalmenu_data',
        CART_KEY: 'digitalmenu_cart',
        CURRENCY_FORMAT: {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }
    };

    // ========== ESTADO DE LA APLICACIÓN ==========
    let appData = null;
    let currentCategory = 'all';
    let searchQuery = '';
    let cart = [];                // Array de { productId, quantity }
    let currentModalProductId = null;

    // ========== SELECTORES DOM ==========
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const DOM = {
        loader: $('#app-loader'),
        header: $('#main-header'),
        headerLogo: $('#header-logo'),
        headerName: $('#header-name'),
        headerDesc: $('#header-desc'),
        btnTheme: $('#btn-theme-toggle'),
        iconTheme: $('#icon-theme'),
        btnSearch: $('#btn-search-toggle'),
        searchBar: $('#search-bar'),
        searchInput: $('#search-input'),
        searchClear: $('#btn-search-clear'),
        bannerImg: $('#banner-img'),
        bannerTitle: $('#banner-title'),
        bannerSubtitle: $('#banner-subtitle'),
        featuredSection: $('#featured-section'),
        featuredScroll: $('#featured-scroll'),
        categoriesScroll: $('#categories-scroll'),
        productsGrid: $('#products-grid'),
        noResults: $('#no-results'),
        btnClearFilters: $('#btn-clear-filters'),
        footerLogo: $('#footer-logo'),
        footerName: $('#footer-name'),
        footerDesc: $('#footer-desc'),
        footerHours: $('#footer-hours-text'),
        footerAddress: $('#footer-address-text'),
        footerSocial: $('#footer-social'),
        footerYear: $('#footer-year'),
        whatsappBtn: $('#whatsapp-btn'),
        // Modal
        modal: $('#product-modal'),
        modalBackdrop: $('#modal-backdrop'),
        modalClose: $('#modal-close'),
        modalImg: $('#modal-img'),
        modalTag: $('#modal-tag'),
        modalName: $('#modal-name'),
        modalDesc: $('#modal-desc'),
        modalPrice: $('#modal-price'),
        modalAddCart: $('#modal-add-cart'),
        // Cart
        btnCartToggle: $('#btn-cart-toggle'),
        cartBadge: $('#cart-badge'),
        cartDrawer: $('#cart-drawer'),
        cartDrawerBackdrop: $('#cart-drawer-backdrop'),
        cartDrawerClose: $('#cart-drawer-close'),
        cartItems: $('#cart-items'),
        cartEmpty: $('#cart-empty'),
        cartFooter: $('#cart-footer'),
        cartTotal: $('#cart-total'),
        btnCheckout: $('#btn-checkout'),
        // Checkout
        checkoutModal: $('#checkout-modal'),
        checkoutBackdrop: $('#checkout-backdrop'),
        checkoutClose: $('#checkout-close'),
        checkoutName: $('#checkout-name'),
        checkoutPhone: $('#checkout-phone'),
        checkoutAddress: $('#checkout-address'),
        checkoutAddressWrap: $('#checkout-address-wrap'),
        checkoutMesa: $('#checkout-mesa'),
        checkoutMesaWrap: $('#checkout-mesa-wrap'),
        checkoutNotes: $('#checkout-notes'),
        checkoutSummary: $('#checkout-summary'),
        checkoutTotal: $('#checkout-total'),
        btnSendOrder: $('#btn-send-order'),
        // Toast
        toast: $('#toast'),
        toastText: $('#toast-text'),
        // Floating cart bar
        cartBar: $('#cart-bar'),
        cartBarCount: $('#cart-bar-count'),
        cartBarTotal: $('#cart-bar-total'),
        cartBarBtn: $('#cart-bar-btn')
    };

    // ========== UTILIDADES ==========

    /** Formatea un número como moneda COP */
    function formatPrice(amount) {
        return new Intl.NumberFormat('es-CO', CONFIG.CURRENCY_FORMAT).format(amount);
    }

    /** Quita acentos y pasa a minúsculas para búsqueda */
    function normalize(str) {
        return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    /** Muestra un toast de notificación */
    function showToast(message, duration = 2000) {
        DOM.toastText.textContent = message;
        DOM.toast.classList.remove('hidden');
        clearTimeout(DOM.toast._timeout);
        DOM.toast._timeout = setTimeout(() => {
            DOM.toast.classList.add('hidden');
        }, duration);
    }

    /** Placeholder SVG para imágenes rotas */
    const PLACEHOLDER_IMG = "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22><rect fill=%22%23ddd%22 width=%22200%22 height=%22200%22/><text fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22>Sin imagen</text></svg>";

    // ========== CARGA DE DATOS ==========

    async function loadData() {
        try {
            const response = await fetch(CONFIG.DATA_URL + '?v=' + Date.now());
            if (response.ok) {
                appData = await response.json();
                localStorage.setItem(CONFIG.LOCALSTORAGE_KEY, JSON.stringify(appData));
            } else {
                throw new Error('JSON no disponible');
            }
        } catch (error) {
            console.warn('Cargando desde localStorage:', error.message);
            const cached = localStorage.getItem(CONFIG.LOCALSTORAGE_KEY);
            if (cached) {
                try {
                    appData = JSON.parse(cached);
                } catch (parseError) {
                    console.warn('Datos locales invalidos:', parseError.message);
                    localStorage.removeItem(CONFIG.LOCALSTORAGE_KEY);
                }
            } else {
                appData = null;
            }
        }

        if (!appData || !Array.isArray(appData.categories) || !Array.isArray(appData.products)) {
            appData = {
                business: {
                    name: 'Menú Digital',
                    description: 'Nuestro menú',
                    logo: 'img/logo.png',
                    banner: 'img/banner.jpg',
                    bannerTitle: 'Bienvenidos',
                    bannerSubtitle: 'Descubre nuestros productos',
                    theme: 'light',
                    whatsapp: '',
                    social: {},
                    colors: {},
                    address: '',
                    hours: ''
                },
                categories: [],
                products: []
            };
        }

        // Cargar carrito desde localStorage
        loadCart();
        initApp();
    }

    // ========== INICIALIZACIÓN ==========

    function initApp() {
        applyTheme();
        applyColors();
        renderBusiness();
        renderBanner();
        renderFeatured();
        renderCategories();
        renderProducts();
        updateCartUI();
        setupEventListeners();
        hideLoader();
    }

    function hideLoader() {
        setTimeout(() => {
            DOM.loader.classList.add('fade-out');
            setTimeout(() => { DOM.loader.style.display = 'none'; }, 400);
        }, 300);
    }

    // ========== TEMA (LIGHT/DARK) ==========

    function applyTheme() {
        const savedTheme = localStorage.getItem('digitalmenu_theme');
        const theme = savedTheme || appData.business.theme || 'light';
        document.body.setAttribute('data-theme', theme);
        updateThemeIcon(theme);
    }

    function updateThemeIcon(theme) {
        if (theme === 'dark') {
            DOM.iconTheme.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
        } else {
            DOM.iconTheme.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
        }
    }

    function toggleTheme() {
        const current = document.body.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', next);
        localStorage.setItem('digitalmenu_theme', next);
        updateThemeIcon(next);
    }

    // ========== COLORES PERSONALIZADOS ==========

    function applyColors() {
        const colors = appData.business.colors;
        if (!colors) return;
        const root = document.documentElement;
        if (colors.primary) root.style.setProperty('--color-primary', colors.primary);
        if (colors.secondary) root.style.setProperty('--color-secondary', colors.secondary);
        if (colors.accent) root.style.setProperty('--color-accent', colors.accent);
    }

    // ========== RENDERIZADO ==========

    function renderBusiness() {
        const biz = appData.business;
        DOM.headerName.textContent = biz.name;
        DOM.headerDesc.textContent = biz.description;
        if (biz.logo) { DOM.headerLogo.src = biz.logo; DOM.headerLogo.style.display = ''; }

        DOM.footerName.textContent = biz.name;
        DOM.footerDesc.textContent = biz.description;
        if (biz.logo) { DOM.footerLogo.src = biz.logo; DOM.footerLogo.style.display = ''; }
        if (biz.hours) DOM.footerHours.textContent = biz.hours;
        if (biz.address) DOM.footerAddress.textContent = biz.address;
        DOM.footerYear.textContent = new Date().getFullYear();
        if (biz.whatsapp) DOM.whatsappBtn.href = `https://wa.me/${biz.whatsapp}`;
        renderSocial(biz.social);
        document.title = `${biz.name} — Menú Digital`;
    }

    function renderSocial(social) {
        if (!social) return;
        let html = '';
        if (social.instagram) {
            html += `<a href="${social.instagram}" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>`;
        }
        if (social.facebook) {
            html += `<a href="${social.facebook}" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
            </a>`;
        }
        if (social.tiktok) {
            html += `<a href="${social.tiktok}" target="_blank" rel="noopener" aria-label="TikTok" title="TikTok">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.88-2.88 2.89 2.89 0 0 1 2.88-2.88c.28 0 .56.04.82.11v-3.5a6.36 6.36 0 0 0-.82-.06A6.35 6.35 0 0 0 3.14 15a6.35 6.35 0 0 0 6.35 6.35 6.35 6.35 0 0 0 6.35-6.35V8.73a8.19 8.19 0 0 0 4.75 1.5V6.78a4.84 4.84 0 0 1-1-.09z"/></svg>
            </a>`;
        }
        DOM.footerSocial.innerHTML = html;
    }

    function renderBanner() {
        const biz = appData.business;
        if (biz.banner) DOM.bannerImg.src = biz.banner;
        if (biz.bannerTitle) DOM.bannerTitle.textContent = biz.bannerTitle;
        if (biz.bannerSubtitle) DOM.bannerSubtitle.textContent = biz.bannerSubtitle;
    }

    function renderFeatured() {
        const featured = appData.products.filter(p => p.featured && p.active);
        if (featured.length === 0) { DOM.featuredSection.classList.add('hidden'); return; }

        DOM.featuredSection.classList.remove('hidden');
        DOM.featuredScroll.innerHTML = featured.map(product => `
            <article class="featured-card" data-product-id="${product.id}" role="button" tabindex="0" aria-label="Ver ${product.name}">
                <div class="product-card-img-wrap" style="width:100%;min-height:auto;">
                    <img class="featured-card-img" src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.src='${PLACEHOLDER_IMG}'">
                    ${product.tag ? `<span class="product-tag" data-tag="${product.tag}">${product.tag}</span>` : ''}
                </div>
                <div class="featured-card-body">
                    <h3 class="featured-card-name">${product.name}</h3>
                    <p class="featured-card-desc">${product.description}</p>
                    <div class="product-card-bottom">
                        <span class="featured-card-price">${formatPrice(product.price)}</span>
                        <button class="btn-add-card" data-add-id="${product.id}" aria-label="Agregar ${product.name}" title="Agregar al pedido">+</button>
                    </div>
                </div>
            </article>
        `).join('');
    }

    function renderCategories() {
        const categories = appData.categories
            .filter(c => c.active !== false)
            .sort((a, b) => a.order - b.order);

        const pillsHTML = categories.map(cat => `
            <button class="category-pill" data-category="${cat.id}">
                <span>${cat.name}</span>
            </button>
        `).join('');

        DOM.categoriesScroll.innerHTML = `
            <button class="category-pill active" data-category="all"><span>Todos</span></button>
            ${pillsHTML}
        `;
    }

    function renderProducts() {
        let products = appData.products.filter(p => p.active);

        if (currentCategory !== 'all') {
            products = products.filter(p => p.categoryId === parseInt(currentCategory));
        }

        if (searchQuery) {
            const q = normalize(searchQuery);
            products = products.filter(p =>
                normalize(p.name).includes(q) ||
                normalize(p.description).includes(q)
            );
        }

        products.sort((a, b) => (a.order || 0) - (b.order || 0));

        if (products.length === 0) {
            DOM.productsGrid.innerHTML = '';
            DOM.noResults.classList.remove('hidden');
            return;
        }

        DOM.noResults.classList.add('hidden');

        DOM.productsGrid.innerHTML = products.map((product, i) => `
            <article class="product-card" data-product-id="${product.id}" style="animation-delay: ${i * 0.04}s" aria-label="Ver ${product.name}">
                <div class="product-card-img-wrap" role="button" tabindex="0">
                    <img class="product-card-img" src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.src='${PLACEHOLDER_IMG}'">
                    ${product.tag ? `<span class="product-tag" data-tag="${product.tag}">${product.tag}</span>` : ''}
                </div>
                <div class="product-card-body">
                    <h3 class="product-card-name">${product.name}</h3>
                    <p class="product-card-desc">${product.description}</p>
                    <div class="product-card-bottom">
                        <span class="product-card-price">${formatPrice(product.price)}</span>
                        <button class="btn-add-card" data-add-id="${product.id}" aria-label="Agregar ${product.name}" title="Agregar al pedido">+</button>
                    </div>
                </div>
            </article>
        `).join('');
    }

    // ========== MODAL DEL PRODUCTO ==========

    function openProductModal(productId) {
        const product = appData.products.find(p => p.id === productId);
        if (!product) return;

        currentModalProductId = productId;
        DOM.modalImg.src = product.image;
        DOM.modalImg.alt = product.name;
        DOM.modalName.textContent = product.name;
        DOM.modalDesc.textContent = product.description;
        DOM.modalPrice.textContent = formatPrice(product.price);

        if (product.tag) {
            DOM.modalTag.textContent = product.tag;
            DOM.modalTag.setAttribute('data-tag', product.tag);
            DOM.modalTag.classList.remove('hidden');
        } else {
            DOM.modalTag.classList.add('hidden');
        }

        DOM.modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeProductModal() {
        DOM.modal.classList.add('hidden');
        document.body.style.overflow = '';
        currentModalProductId = null;
    }

    // ========== CARRITO DE COMPRAS ==========

    /** Carga el carrito desde localStorage */
    function loadCart() {
        try {
            const saved = localStorage.getItem(CONFIG.CART_KEY);
            if (saved) cart = JSON.parse(saved);
        } catch (e) {
            cart = [];
        }
    }

    /** Guarda el carrito en localStorage */
    function saveCart() {
        localStorage.setItem(CONFIG.CART_KEY, JSON.stringify(cart));
    }

    /** Agrega un producto al carrito */
    function addToCart(productId) {
        const existing = cart.find(item => item.productId === productId);
        if (existing) {
            existing.quantity++;
        } else {
            cart.push({ productId, quantity: 1 });
        }
        saveCart();
        updateCartUI();

        const product = appData.products.find(p => p.id === productId);
        showToast(`✅ ${product ? product.name : 'Producto'} agregado`);
    }

    /** Actualiza la cantidad de un item */
    function updateCartQuantity(productId, delta) {
        const item = cart.find(i => i.productId === productId);
        if (!item) return;

        item.quantity += delta;
        if (item.quantity <= 0) {
            cart = cart.filter(i => i.productId !== productId);
        }
        saveCart();
        updateCartUI();
        renderCartItems();
    }

    /** Elimina un item del carrito */
    function removeFromCart(productId) {
        cart = cart.filter(i => i.productId !== productId);
        saveCart();
        updateCartUI();
        renderCartItems();
    }

    /** Calcula el total del carrito */
    function getCartTotal() {
        return cart.reduce((total, item) => {
            const product = appData.products.find(p => p.id === item.productId);
            return total + (product ? product.price * item.quantity : 0);
        }, 0);
    }

    /** Cuenta items totales */
    function getCartCount() {
        return cart.reduce((sum, item) => sum + item.quantity, 0);
    }

    /** Actualiza badge, barra flotante y visibilidad del footer del carrito */
    function updateCartUI() {
        const count = getCartCount();
        const total = getCartTotal();
        const hasItems = cart.length > 0;

        // Badge del header
        DOM.cartBadge.textContent = count;
        DOM.cartBadge.classList.toggle('hidden', count === 0);

        // Vacío vs con items en el drawer
        DOM.cartEmpty.style.display = hasItems ? 'none' : '';
        DOM.cartFooter.classList.toggle('hidden', !hasItems);

        // Total del drawer
        DOM.cartTotal.textContent = formatPrice(total);

        // Barra flotante del carrito (siempre visible si hay items)
        DOM.cartBar.classList.toggle('hidden', !hasItems);
        DOM.cartBarCount.textContent = count === 1 ? '1 producto' : `${count} productos`;
        DOM.cartBarTotal.textContent = formatPrice(total);

        // Mover botón WhatsApp arriba si hay carrito
        document.body.classList.toggle('has-cart-items', hasItems);
    }

    /** Renderiza los items del carrito dentro del drawer */
    function renderCartItems() {
        if (cart.length === 0) {
            DOM.cartItems.innerHTML = '';
            DOM.cartEmpty.style.display = '';
            DOM.cartFooter.classList.add('hidden');
            return;
        }

        DOM.cartEmpty.style.display = 'none';
        DOM.cartFooter.classList.remove('hidden');

        DOM.cartItems.innerHTML = cart.map(item => {
            const product = appData.products.find(p => p.id === item.productId);
            if (!product) return '';
            return `
                <div class="cart-item" data-cart-id="${item.productId}">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${product.name}</div>
                        <div class="cart-item-price">${formatPrice(product.price)} c/u</div>
                    </div>
                    <div class="cart-item-controls">
                        <button class="cart-qty-btn" data-qty-minus="${item.productId}" aria-label="Disminuir cantidad">−</button>
                        <span class="cart-qty">${item.quantity}</span>
                        <button class="cart-qty-btn" data-qty-plus="${item.productId}" aria-label="Aumentar cantidad">+</button>
                        <button class="cart-item-remove" data-remove-id="${item.productId}" aria-label="Eliminar" title="Eliminar">🗑</button>
                    </div>
                </div>
            `;
        }).join('');

        DOM.cartTotal.textContent = formatPrice(getCartTotal());
    }

    // ========== CART DRAWER ==========

    function openCartDrawer() {
        renderCartItems();
        DOM.cartDrawer.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeCartDrawer() {
        DOM.cartDrawer.classList.add('hidden');
        document.body.style.overflow = '';
    }

    // ========== CHECKOUT ==========

    let checkoutOrderType = 'mesa';
    let checkoutPayment = 'efectivo';

    function openCheckout() {
        closeCartDrawer();

        // Rellenar resumen
        DOM.checkoutSummary.innerHTML = cart.map(item => {
            const product = appData.products.find(p => p.id === item.productId);
            if (!product) return '';
            return `
                <div class="checkout-summary-item">
                    <span class="checkout-summary-item-name">${item.quantity}x ${product.name}</span>
                    <span class="checkout-summary-item-price">${formatPrice(product.price * item.quantity)}</span>
                </div>
            `;
        }).join('');

        DOM.checkoutTotal.textContent = formatPrice(getCartTotal());

        // Restaurar datos previos del cliente
        const savedName = localStorage.getItem('dm_customer_name');
        const savedPhone = localStorage.getItem('dm_customer_phone');
        if (savedName) DOM.checkoutName.value = savedName;
        if (savedPhone) DOM.checkoutPhone.value = savedPhone;

        // Mostrar/ocultar campos según tipo de pedido
        updateCheckoutFields();

        DOM.checkoutModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeCheckout() {
        DOM.checkoutModal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    function updateCheckoutFields() {
        // Mostrar dirección solo para domicilio
        DOM.checkoutAddressWrap.classList.toggle('hidden', checkoutOrderType !== 'domicilio');
        // Mostrar mesa solo para mesa
        DOM.checkoutMesaWrap.classList.toggle('hidden', checkoutOrderType !== 'mesa');
    }

    /** Envía el pedido por WhatsApp */
    function sendOrder() {
        const name = DOM.checkoutName.value.trim();
        const phone = DOM.checkoutPhone.value.trim();
        const address = DOM.checkoutAddress.value.trim();
        const mesa = DOM.checkoutMesa.value.trim();
        const notes = DOM.checkoutNotes.value.trim();

        // Validaciones
        if (!name) { showToast('⚠️ Ingresa tu nombre'); DOM.checkoutName.focus(); return; }
        if (!phone) { showToast('⚠️ Ingresa tu teléfono'); DOM.checkoutPhone.focus(); return; }
        if (checkoutOrderType === 'domicilio' && !address) {
            showToast('⚠️ Ingresa tu dirección'); DOM.checkoutAddress.focus(); return;
        }

        // Guardar nombre y teléfono para futuros pedidos
        localStorage.setItem('dm_customer_name', name);
        localStorage.setItem('dm_customer_phone', phone);

        // Construir el mensaje de WhatsApp
        const orderTypeLabels = { mesa: '🍽️ Para Mesa', domicilio: '🛵 Domicilio', recoger: '🏪 Para Recoger' };
        const paymentLabels = { efectivo: '💵 Efectivo', nequi: '📱 Nequi', transferencia: '🏦 Transferencia' };

        let msg = `🛒 *NUEVO PEDIDO*\n`;
        msg += `━━━━━━━━━━━━━━━━\n\n`;
        msg += `👤 *Cliente:* ${name}\n`;
        msg += `📞 *Teléfono:* ${phone}\n`;
        msg += `📦 *Tipo:* ${orderTypeLabels[checkoutOrderType] || checkoutOrderType}\n`;

        if (checkoutOrderType === 'domicilio' && address) {
            msg += `📍 *Dirección:* ${address}\n`;
        }
        if (checkoutOrderType === 'mesa' && mesa) {
            msg += `🪑 *Mesa:* ${mesa}\n`;
        }

        msg += `💳 *Pago:* ${paymentLabels[checkoutPayment] || checkoutPayment}\n`;
        msg += `\n━━━━━━━━━━━━━━━━\n`;
        msg += `📋 *DETALLE DEL PEDIDO:*\n\n`;

        cart.forEach(item => {
            const product = appData.products.find(p => p.id === item.productId);
            if (product) {
                msg += `▪️ ${item.quantity}x *${product.name}*\n`;
                msg += `   ${formatPrice(product.price * item.quantity)}\n`;
            }
        });

        msg += `\n━━━━━━━━━━━━━━━━\n`;
        msg += `💰 *TOTAL: ${formatPrice(getCartTotal())}*\n`;

        if (notes) {
            msg += `\n📝 *Notas:* ${notes}\n`;
        }

        msg += `\n¡Gracias por tu pedido! 🙏`;

        // Abrir WhatsApp
        const waURL = `https://wa.me/${appData.business.whatsapp}?text=${encodeURIComponent(msg)}`;
        window.open(waURL, '_blank');

        // Limpiar carrito después de enviar
        cart = [];
        saveCart();
        updateCartUI();
        closeCheckout();
        showToast('✅ Pedido enviado por WhatsApp');

        // Limpiar formulario
        DOM.checkoutNotes.value = '';
        DOM.checkoutMesa.value = '';
        DOM.checkoutAddress.value = '';
    }

    // ========== EVENT LISTENERS ==========

    function setupEventListeners() {
        // Tema
        DOM.btnTheme.addEventListener('click', toggleTheme);

        // Search toggle
        DOM.btnSearch.addEventListener('click', () => {
            DOM.searchBar.classList.toggle('hidden');
            if (!DOM.searchBar.classList.contains('hidden')) {
                DOM.searchInput.focus();
            } else {
                DOM.searchInput.value = '';
                searchQuery = '';
                DOM.searchClear.classList.add('hidden');
                renderProducts();
            }
        });

        // Search input
        DOM.searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim();
            DOM.searchClear.classList.toggle('hidden', !searchQuery);
            renderProducts();
        });

        // Search clear
        DOM.searchClear.addEventListener('click', () => {
            DOM.searchInput.value = '';
            searchQuery = '';
            DOM.searchClear.classList.add('hidden');
            DOM.searchInput.focus();
            renderProducts();
        });

        // Clear filters
        DOM.btnClearFilters.addEventListener('click', () => {
            currentCategory = 'all';
            searchQuery = '';
            DOM.searchInput.value = '';
            DOM.searchClear.classList.add('hidden');
            document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
            document.querySelector('[data-category="all"]').classList.add('active');
            renderProducts();
        });

        // Categories
        DOM.categoriesScroll.addEventListener('click', (e) => {
            const pill = e.target.closest('.category-pill');
            if (!pill) return;
            currentCategory = pill.dataset.category;
            document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            renderProducts();
        });

        // Product card click — open modal (but NOT if clicking the add button)
        DOM.productsGrid.addEventListener('click', (e) => {
            // If it's the "+" add button, add to cart
            const addBtn = e.target.closest('.btn-add-card');
            if (addBtn) {
                e.stopPropagation();
                addToCart(parseInt(addBtn.dataset.addId));
                return;
            }
            const card = e.target.closest('.product-card');
            if (card) openProductModal(parseInt(card.dataset.productId));
        });

        // Featured card click
        DOM.featuredScroll.addEventListener('click', (e) => {
            const addBtn = e.target.closest('.btn-add-card');
            if (addBtn) {
                e.stopPropagation();
                addToCart(parseInt(addBtn.dataset.addId));
                return;
            }
            const card = e.target.closest('.featured-card');
            if (card) openProductModal(parseInt(card.dataset.productId));
        });

        // Keyboard accessibility
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const card = e.target.closest('.product-card, .featured-card');
                if (card) openProductModal(parseInt(card.dataset.productId));
            }
            if (e.key === 'Escape') {
                closeProductModal();
                closeCartDrawer();
                closeCheckout();
            }
        });

        // Modal close
        DOM.modalClose.addEventListener('click', closeProductModal);
        DOM.modalBackdrop.addEventListener('click', closeProductModal);

        // Modal add to cart button
        DOM.modalAddCart.addEventListener('click', () => {
            if (currentModalProductId) {
                addToCart(currentModalProductId);
                closeProductModal();
            }
        });

        // Cart toggle
        DOM.btnCartToggle.addEventListener('click', openCartDrawer);
        DOM.cartDrawerClose.addEventListener('click', closeCartDrawer);
        DOM.cartDrawerBackdrop.addEventListener('click', closeCartDrawer);

        // Floating cart bar button
        DOM.cartBarBtn.addEventListener('click', openCartDrawer);

        // Cart item actions (delegation)
        DOM.cartItems.addEventListener('click', (e) => {
            const minusBtn = e.target.closest('[data-qty-minus]');
            const plusBtn = e.target.closest('[data-qty-plus]');
            const removeBtn = e.target.closest('[data-remove-id]');

            if (minusBtn) updateCartQuantity(parseInt(minusBtn.dataset.qtyMinus), -1);
            if (plusBtn) updateCartQuantity(parseInt(plusBtn.dataset.qtyPlus), 1);
            if (removeBtn) removeFromCart(parseInt(removeBtn.dataset.removeId));
        });

        // Checkout button
        DOM.btnCheckout.addEventListener('click', openCheckout);

        // Checkout close
        DOM.checkoutClose.addEventListener('click', closeCheckout);
        DOM.checkoutBackdrop.addEventListener('click', closeCheckout);

        // Order type buttons
        document.querySelectorAll('.order-type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.order-type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                checkoutOrderType = btn.dataset.type;
                updateCheckoutFields();
            });
        });

        // Payment buttons
        document.querySelectorAll('.payment-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                checkoutPayment = btn.dataset.payment;
            });
        });

        // Send order
        DOM.btnSendOrder.addEventListener('click', sendOrder);

        // Header scroll effect
        window.addEventListener('scroll', () => {
            DOM.header.classList.toggle('scrolled', window.scrollY > 10);
        }, { passive: true });
    }

    // ========== INICIO ==========
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadData);
    } else {
        loadData();
    }

})();
