/**
 * ==========================================================================
 * MENÚ DIGITAL — ADMIN.JS
 * Panel de administración para gestionar el menú digital.
 * CRUD de categorías, productos, configuración del negocio y apariencia.
 * ==========================================================================
 */

(function () {
    'use strict';

    // ========== CONFIGURACIÓN ==========
    const CONFIG = {
        DATA_URL: 'data/menu.json',
        SAVE_URL: 'api/save.php', // Endpoint para guardar (PHP/Node)
        LOCALSTORAGE_KEY: 'digitalmenu_data',
    };

    // ========== ESTADO ==========
    let menuData = null;
    let isLoggedIn = false;
    let hasUnsavedChanges = false;

    // ========== SELECTORES ==========
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    // ========== UTILIDADES ==========

    /**
     * Muestra un toast de notificación
     * @param {string} message
     * @param {number} duration - ms
     */
    function showToast(message, duration = 2500) {
        const toast = $('#admin-toast');
        const text = $('#admin-toast-text');
        text.textContent = message;
        toast.classList.remove('hidden');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => {
            toast.classList.add('hidden');
        }, duration);
    }

    /**
     * Genera un nuevo ID único basado en el máximo existente
     * @param {Array} items
     * @returns {number}
     */
    function generateId(items) {
        if (!items || items.length === 0) return 1;
        return Math.max(...items.map(i => i.id)) + 1;
    }

    /**
     * Formatea precio para display
     * @param {number} amount
     * @returns {string}
     */
    function formatPrice(amount) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    // ========== CARGA DE DATOS ==========

    /**
     * Carga datos del menú (JSON o localStorage)
     */
    async function loadData() {
        try {
            const res = await fetch(CONFIG.DATA_URL + '?v=' + Date.now());
            if (res.ok) {
                menuData = await res.json();
                localStorage.setItem(CONFIG.LOCALSTORAGE_KEY, JSON.stringify(menuData));
            } else {
                throw new Error('No se pudo cargar JSON');
            }
        } catch (err) {
            console.warn('Intentando localStorage:', err.message);
            const cached = localStorage.getItem(CONFIG.LOCALSTORAGE_KEY);
            if (cached) {
                menuData = JSON.parse(cached);
            } else {
                // Datos por defecto
                menuData = {
                    business: { name: 'Mi Restaurante', description: '', logo: '', whatsapp: '', banner: '', bannerTitle: '', bannerSubtitle: '', theme: 'light', social: {}, colors: {}, address: '', hours: '' },
                    categories: [],
                    products: [],
                    admin: { username: 'admin', password: 'admin123' }
                };
            }
        }
    }

    /**
     * Guarda datos en localStorage y opcionalmente en servidor
     */
    async function saveData() {
        // Guardar en localStorage
        localStorage.setItem(CONFIG.LOCALSTORAGE_KEY, JSON.stringify(menuData));

        // Intentar guardar en servidor
        try {
            const res = await fetch(CONFIG.SAVE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(menuData)
            });
            if (res.ok) {
                showToast('✅ Guardado correctamente');
            } else {
                showToast('💾 Guardado localmente (servidor no disponible)');
            }
        } catch (err) {
            showToast('💾 Guardado localmente');
        }

        hasUnsavedChanges = false;
    }

    /**
     * Marca que hay cambios sin guardar
     */
    function markDirty() {
        hasUnsavedChanges = true;
    }

    // ========== LOGIN ==========

    /**
     * Maneja el login
     */
    function setupLogin() {
        const form = $('#login-form');
        const error = $('#login-error');

        // Verificar si ya hay sesión activa
        if (sessionStorage.getItem('admin_logged')) {
            showDashboard();
            return;
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = $('#login-user').value.trim();
            const pass = $('#login-pass').value;

            if (user === menuData.admin.username && pass === menuData.admin.password) {
                sessionStorage.setItem('admin_logged', 'true');
                error.classList.add('hidden');
                showDashboard();
            } else {
                error.classList.remove('hidden');
                error.style.animation = 'none';
                error.offsetHeight;
                error.style.animation = 'fadeIn 0.3s ease';
            }
        });
    }

    /**
     * Muestra el dashboard y oculta login
     */
    function showDashboard() {
        isLoggedIn = true;
        $('#login-screen').classList.add('hidden');
        $('#admin-dashboard').classList.remove('hidden');
        initDashboard();
    }

    // ========== DASHBOARD ==========

    /**
     * Inicializa el dashboard
     */
    function initDashboard() {
        updateStats();
        loadBusinessForm();
        renderCategoriesList();
        renderProductsList();
        loadAppearance();
        setupSidebar();
        setupBusinessForm();
        setupCategoriesSection();
        setupProductsSection();
        setupAppearanceSection();
        setupSaveButton();
        setupQuickActions();
    }

    /**
     * Actualiza estadísticas del dashboard
     */
    function updateStats() {
        $('#stat-products').textContent = menuData.products.length;
        $('#stat-categories').textContent = menuData.categories.length;
        $('#stat-featured').textContent = menuData.products.filter(p => p.featured).length;
        $('#stat-active').textContent = menuData.products.filter(p => p.active).length;
    }

    // ========== SIDEBAR NAVIGATION ==========

    function setupSidebar() {
        // Toggle sidebar on mobile
        $('#btn-sidebar-toggle').addEventListener('click', () => {
            $('#admin-sidebar').classList.toggle('open');
        });

        $('#btn-sidebar-close').addEventListener('click', () => {
            $('#admin-sidebar').classList.remove('open');
        });

        // Navigation
        const links = $$('.sidebar-link[data-section]');
        links.forEach(link => {
            link.addEventListener('click', () => {
                const section = link.dataset.section;
                navigateTo(section);
                $('#admin-sidebar').classList.remove('open');
            });
        });

        // Preview menu
        $('#btn-preview').addEventListener('click', () => {
            window.open('index.html', '_blank');
        });

        // Logout
        $('#btn-logout').addEventListener('click', () => {
            sessionStorage.removeItem('admin_logged');
            location.reload();
        });
    }

    /**
     * Navega a una sección del admin
     * @param {string} sectionName
     */
    function navigateTo(sectionName) {
        // Actualizar links activos
        $$('.sidebar-link[data-section]').forEach(l => l.classList.remove('active'));
        const activeLink = $(`.sidebar-link[data-section="${sectionName}"]`);
        if (activeLink) activeLink.classList.add('active');

        // Mostrar sección
        $$('.admin-section').forEach(s => s.classList.remove('active'));
        const section = $(`#section-${sectionName}`);
        if (section) section.classList.add('active');

        // Actualizar título
        const titles = {
            dashboard: 'Dashboard',
            business: 'Datos del Negocio',
            categories: 'Categorías',
            products: 'Productos',
            appearance: 'Apariencia'
        };
        $('#topbar-title').textContent = titles[sectionName] || 'Dashboard';

        // Refrescar datos si es necesario
        if (sectionName === 'dashboard') updateStats();
        if (sectionName === 'products') renderProductsList();
        if (sectionName === 'categories') renderCategoriesList();
    }

    // ========== QUICK ACTIONS ==========

    function setupQuickActions() {
        $$('[data-goto]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.goto;
                navigateTo(target);

                // Si es productos o categorías, abrir el modal de nuevo
                setTimeout(() => {
                    if (target === 'products') {
                        openProductModalAdmin();
                    } else if (target === 'categories') {
                        openCategoryModal();
                    }
                }, 300);
            });
        });
    }

    // ========== SAVE BUTTON ==========

    function setupSaveButton() {
        $('#btn-save-all').addEventListener('click', () => {
            collectBusinessData();
            collectAppearanceData();
            saveData();
            updateStats();
        });
    }

    // ========== BUSINESS SECTION ==========

    function loadBusinessForm() {
        const biz = menuData.business;
        $('#biz-name').value = biz.name || '';
        $('#biz-whatsapp').value = biz.whatsapp || '';
        $('#biz-description').value = biz.description || '';
        $('#biz-address').value = biz.address || '';
        $('#biz-hours').value = biz.hours || '';
        $('#biz-instagram').value = biz.social?.instagram || '';
        $('#biz-facebook').value = biz.social?.facebook || '';
        $('#biz-tiktok').value = biz.social?.tiktok || '';
        $('#biz-logo').value = biz.logo || '';
        $('#biz-banner').value = biz.banner || '';
        $('#biz-banner-title').value = biz.bannerTitle || '';
        $('#biz-banner-subtitle').value = biz.bannerSubtitle || '';

        // Previews
        updateImagePreview('biz-logo', 'biz-logo-preview');
        updateImagePreview('biz-banner', 'biz-banner-preview');
    }

    function setupBusinessForm() {
        // Image preview listeners
        $('#biz-logo').addEventListener('input', () => updateImagePreview('biz-logo', 'biz-logo-preview'));
        $('#biz-banner').addEventListener('input', () => updateImagePreview('biz-banner', 'biz-banner-preview'));

        // Mark dirty on any change
        $$('#section-business input, #section-business textarea').forEach(el => {
            el.addEventListener('input', markDirty);
        });
    }

    function updateImagePreview(inputId, previewId) {
        const val = $(`#${inputId}`).value;
        const preview = $(`#${previewId}`);
        if (val) {
            preview.src = val;
            preview.style.display = '';
        } else {
            preview.style.display = 'none';
        }
    }

    function collectBusinessData() {
        menuData.business.name = $('#biz-name').value.trim();
        menuData.business.whatsapp = $('#biz-whatsapp').value.trim();
        menuData.business.description = $('#biz-description').value.trim();
        menuData.business.address = $('#biz-address').value.trim();
        menuData.business.hours = $('#biz-hours').value.trim();
        menuData.business.logo = $('#biz-logo').value.trim();
        menuData.business.banner = $('#biz-banner').value.trim();
        menuData.business.bannerTitle = $('#biz-banner-title').value.trim();
        menuData.business.bannerSubtitle = $('#biz-banner-subtitle').value.trim();

        if (!menuData.business.social) menuData.business.social = {};
        menuData.business.social.instagram = $('#biz-instagram').value.trim();
        menuData.business.social.facebook = $('#biz-facebook').value.trim();
        menuData.business.social.tiktok = $('#biz-tiktok').value.trim();
    }

    // ========== CATEGORIES SECTION ==========

    function renderCategoriesList() {
        const list = $('#categories-list');
        const categories = [...menuData.categories].sort((a, b) => a.order - b.order);

        if (categories.length === 0) {
            list.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--color-text-secondary);">No hay categorías. ¡Crea la primera!</p>';
            return;
        }

        list.innerHTML = categories.map(cat => `
            <div class="admin-list-item" data-id="${cat.id}">
                <div class="admin-list-item-info">
                    <div class="admin-list-item-name">${cat.icon || ''} ${cat.name}</div>
                    <div class="admin-list-item-meta">
                        <span>Orden: ${cat.order}</span>
                        <span>${cat.active !== false ? '<span class="badge badge-success">Activa</span>' : '<span class="badge badge-danger">Inactiva</span>'}</span>
                        <span>${menuData.products.filter(p => p.categoryId === cat.id).length} productos</span>
                    </div>
                </div>
                <div class="admin-list-item-actions">
                    <button class="btn btn-sm btn-ghost btn-edit-cat" data-id="${cat.id}" title="Editar">✏️</button>
                    <button class="btn btn-sm btn-ghost btn-del-cat" data-id="${cat.id}" title="Eliminar">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    function setupCategoriesSection() {
        // Add category button
        $('#btn-add-category').addEventListener('click', () => openCategoryModal());

        // Edit / Delete via delegation
        $('#categories-list').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-cat');
            const delBtn = e.target.closest('.btn-del-cat');

            if (editBtn) {
                const id = parseInt(editBtn.dataset.id);
                openCategoryModal(id);
            }

            if (delBtn) {
                const id = parseInt(delBtn.dataset.id);
                if (confirm('¿Eliminar esta categoría? Los productos asociados no se eliminarán.')) {
                    menuData.categories = menuData.categories.filter(c => c.id !== id);
                    renderCategoriesList();
                    markDirty();
                    showToast('Categoría eliminada');
                }
            }
        });

        // Modal events
        $('#category-modal-close').addEventListener('click', closeCategoryModal);
        $('#category-modal-cancel').addEventListener('click', closeCategoryModal);
        $('#category-modal .admin-modal-backdrop').addEventListener('click', closeCategoryModal);

        $('#category-modal-save').addEventListener('click', saveCategory);
    }

    function openCategoryModal(editId = null) {
        const modal = $('#category-modal');
        const title = $('#category-modal-title');

        if (editId) {
            const cat = menuData.categories.find(c => c.id === editId);
            if (!cat) return;
            title.textContent = 'Editar Categoría';
            $('#cat-edit-id').value = cat.id;
            $('#cat-name').value = cat.name;
            $('#cat-icon').value = cat.icon || '';
            $('#cat-order').value = cat.order;
        } else {
            title.textContent = 'Nueva Categoría';
            $('#cat-edit-id').value = '';
            $('#cat-name').value = '';
            $('#cat-icon').value = '';
            $('#cat-order').value = menuData.categories.length + 1;
        }

        modal.classList.remove('hidden');
    }

    function closeCategoryModal() {
        $('#category-modal').classList.add('hidden');
    }

    function saveCategory() {
        const name = $('#cat-name').value.trim();
        if (!name) {
            showToast('⚠️ El nombre es obligatorio');
            return;
        }

        const editId = $('#cat-edit-id').value;
        const icon = $('#cat-icon').value.trim();
        const order = parseInt($('#cat-order').value) || 1;

        if (editId) {
            // Editar
            const cat = menuData.categories.find(c => c.id === parseInt(editId));
            if (cat) {
                cat.name = name;
                cat.icon = icon;
                cat.order = order;
            }
        } else {
            // Crear
            menuData.categories.push({
                id: generateId(menuData.categories),
                name: name,
                icon: icon,
                order: order,
                active: true
            });
        }

        closeCategoryModal();
        renderCategoriesList();
        markDirty();
        showToast(editId ? 'Categoría actualizada' : 'Categoría creada');
    }

    // ========== PRODUCTS SECTION ==========

    function renderProductsList() {
        const list = $('#products-list');
        let products = [...menuData.products].sort((a, b) => (a.order || 0) - (b.order || 0));

        // Apply filters
        const filterCat = $('#filter-category').value;
        const filterSearch = ($('#filter-search').value || '').trim().toLowerCase();

        if (filterCat !== 'all') {
            products = products.filter(p => p.categoryId === parseInt(filterCat));
        }
        if (filterSearch) {
            products = products.filter(p =>
                p.name.toLowerCase().includes(filterSearch) ||
                p.description.toLowerCase().includes(filterSearch)
            );
        }

        // Update category filter dropdown
        updateCategoryFilter();

        if (products.length === 0) {
            list.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--color-text-secondary);">No hay productos. ¡Crea el primero!</p>';
            return;
        }

        list.innerHTML = products.map(prod => {
            const cat = menuData.categories.find(c => c.id === prod.categoryId);
            return `
                <div class="admin-list-item" data-id="${prod.id}">
                    <img class="admin-list-item-img" src="${prod.image}" alt="${prod.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22><rect fill=%22%23ddd%22 width=%2250%22 height=%2250%22/></svg>'">
                    <div class="admin-list-item-info">
                        <div class="admin-list-item-name">${prod.name}</div>
                        <div class="admin-list-item-meta">
                            <span>${formatPrice(prod.price)}</span>
                            <span>${cat ? cat.name : 'Sin categoría'}</span>
                            ${prod.featured ? '<span class="badge badge-warning">⭐ Destacado</span>' : ''}
                            ${prod.active ? '<span class="badge badge-success">Activo</span>' : '<span class="badge badge-danger">Inactivo</span>'}
                            ${prod.tag ? `<span class="badge badge-primary">${prod.tag}</span>` : ''}
                        </div>
                    </div>
                    <div class="admin-list-item-actions">
                        <button class="btn btn-sm btn-ghost btn-toggle-feat" data-id="${prod.id}" title="${prod.featured ? 'Quitar de destacados' : 'Marcar como destacado'}">${prod.featured ? '⭐' : '☆'}</button>
                        <button class="btn btn-sm btn-ghost btn-toggle-active" data-id="${prod.id}" title="${prod.active ? 'Desactivar' : 'Activar'}">${prod.active ? '✅' : '❌'}</button>
                        <button class="btn btn-sm btn-ghost btn-edit-prod" data-id="${prod.id}" title="Editar">✏️</button>
                        <button class="btn btn-sm btn-ghost btn-del-prod" data-id="${prod.id}" title="Eliminar">🗑️</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function updateCategoryFilter() {
        const select = $('#filter-category');
        const currentVal = select.value;
        select.innerHTML = '<option value="all">Todas las categorías</option>';
        menuData.categories.sort((a, b) => a.order - b.order).forEach(cat => {
            select.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
        });
        select.value = currentVal || 'all';
    }

    function setupProductsSection() {
        // Add product button
        $('#btn-add-product').addEventListener('click', () => openProductModalAdmin());

        // Filters
        $('#filter-category').addEventListener('change', renderProductsList);
        $('#filter-search').addEventListener('input', renderProductsList);

        // List actions via delegation
        $('#products-list').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-prod');
            const delBtn = e.target.closest('.btn-del-prod');
            const featBtn = e.target.closest('.btn-toggle-feat');
            const activeBtn = e.target.closest('.btn-toggle-active');

            if (editBtn) {
                openProductModalAdmin(parseInt(editBtn.dataset.id));
            }
            if (delBtn) {
                const id = parseInt(delBtn.dataset.id);
                if (confirm('¿Eliminar este producto?')) {
                    menuData.products = menuData.products.filter(p => p.id !== id);
                    renderProductsList();
                    markDirty();
                    showToast('Producto eliminado');
                }
            }
            if (featBtn) {
                const prod = menuData.products.find(p => p.id === parseInt(featBtn.dataset.id));
                if (prod) {
                    prod.featured = !prod.featured;
                    renderProductsList();
                    markDirty();
                }
            }
            if (activeBtn) {
                const prod = menuData.products.find(p => p.id === parseInt(activeBtn.dataset.id));
                if (prod) {
                    prod.active = !prod.active;
                    renderProductsList();
                    markDirty();
                }
            }
        });

        // Modal events
        $('#product-modal-close').addEventListener('click', closeProductModalAdmin);
        $('#product-modal-cancel').addEventListener('click', closeProductModalAdmin);
        $('#product-modal-admin .admin-modal-backdrop').addEventListener('click', closeProductModalAdmin);
        $('#product-modal-save').addEventListener('click', saveProduct);
    }

    function openProductModalAdmin(editId = null) {
        const modal = $('#product-modal-admin');
        const title = $('#product-modal-title');

        // Populate category select
        const catSelect = $('#prod-category');
        catSelect.innerHTML = menuData.categories.sort((a, b) => a.order - b.order)
            .map(c => `<option value="${c.id}">${c.name}</option>`).join('');

        if (editId) {
            const prod = menuData.products.find(p => p.id === editId);
            if (!prod) return;
            title.textContent = 'Editar Producto';
            $('#prod-edit-id').value = prod.id;
            $('#prod-name').value = prod.name;
            $('#prod-category').value = prod.categoryId;
            $('#prod-description').value = prod.description;
            $('#prod-price').value = prod.price;
            $('#prod-tag').value = prod.tag || '';
            $('#prod-order').value = prod.order || 1;
            $('#prod-image').value = prod.image || '';
            $('#prod-active').checked = prod.active;
            $('#prod-featured').checked = prod.featured;
        } else {
            title.textContent = 'Nuevo Producto';
            $('#prod-edit-id').value = '';
            $('#prod-name').value = '';
            if (catSelect.options.length) catSelect.selectedIndex = 0;
            $('#prod-description').value = '';
            $('#prod-price').value = '';
            $('#prod-tag').value = '';
            $('#prod-order').value = menuData.products.length + 1;
            $('#prod-image').value = '';
            $('#prod-active').checked = true;
            $('#prod-featured').checked = false;
        }

        updateImagePreview('prod-image', 'prod-image-preview');
        modal.classList.remove('hidden');

        // Setup image preview
        $('#prod-image').addEventListener('input', () => updateImagePreview('prod-image', 'prod-image-preview'));
    }

    function closeProductModalAdmin() {
        $('#product-modal-admin').classList.add('hidden');
    }

    function saveProduct() {
        const name = $('#prod-name').value.trim();
        const category = parseInt($('#prod-category').value);
        const price = parseFloat($('#prod-price').value);

        if (!name) {
            showToast('⚠️ El nombre es obligatorio');
            return;
        }
        if (!category) {
            showToast('⚠️ Selecciona una categoría');
            return;
        }
        if (isNaN(price) || price <= 0) {
            showToast('⚠️ El precio debe ser mayor a 0');
            return;
        }

        const editId = $('#prod-edit-id').value;
        const productData = {
            categoryId: category,
            name: name,
            description: $('#prod-description').value.trim(),
            price: price,
            image: $('#prod-image').value.trim(),
            tag: $('#prod-tag').value,
            order: parseInt($('#prod-order').value) || 1,
            active: $('#prod-active').checked,
            featured: $('#prod-featured').checked
        };

        if (editId) {
            const prod = menuData.products.find(p => p.id === parseInt(editId));
            if (prod) {
                Object.assign(prod, productData);
            }
        } else {
            productData.id = generateId(menuData.products);
            menuData.products.push(productData);
        }

        closeProductModalAdmin();
        renderProductsList();
        markDirty();
        showToast(editId ? 'Producto actualizado' : 'Producto creado');
    }

    // ========== APPEARANCE SECTION ==========

    function loadAppearance() {
        const biz = menuData.business;
        $('#app-theme').value = biz.theme || 'light';

        const colors = biz.colors || {};
        setColorValue('primary', colors.primary || '#e85d04');
        setColorValue('secondary', colors.secondary || '#ffba08');
        setColorValue('accent', colors.accent || '#d00000');
    }

    function setColorValue(name, value) {
        $(`#color-${name}`).value = value;
        $(`#color-${name}-hex`).value = value;
    }

    function setupAppearanceSection() {
        // Sync color picker and hex input
        ['primary', 'secondary', 'accent'].forEach(name => {
            $(`#color-${name}`).addEventListener('input', (e) => {
                $(`#color-${name}-hex`).value = e.target.value;
                markDirty();
            });
            $(`#color-${name}-hex`).addEventListener('input', (e) => {
                const val = e.target.value;
                if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                    $(`#color-${name}`).value = val;
                }
                markDirty();
            });
        });

        $('#app-theme').addEventListener('change', markDirty);
    }

    function collectAppearanceData() {
        menuData.business.theme = $('#app-theme').value;
        if (!menuData.business.colors) menuData.business.colors = {};
        menuData.business.colors.primary = $('#color-primary').value;
        menuData.business.colors.secondary = $('#color-secondary').value;
        menuData.business.colors.accent = $('#color-accent').value;
    }

    // ========== WARN UNSAVED CHANGES ==========

    window.addEventListener('beforeunload', (e) => {
        if (hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    // ========== INICIO ==========

    async function init() {
        await loadData();
        setupLogin();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
