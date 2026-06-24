// ==========================================================================
// APOSTOLOS INVENTORY DASHBOARD - CORE LOGIC
// Includes local database utilities, Chart.js setups, and POS/CRUD logic.
// ==========================================================================

// --- Firebase Project Credentials ---
// Configured dynamically from the .env file if present.
// Leave these values blank here to protect your credentials in source control.
let FIREBASE_CONFIG = {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
};

// --- App Security ---
let APP_PASSWORD = "ApostolosCutz2026"; // Fallback default security password

// --- Seed Data Definition ---
const INITIAL_PRODUCTS = [
    { id: 'prod-1', name: 'Premium Beard Oil (30ml)', category: 'Retail', stock: 12, threshold: 5, price: 12500 },
    { id: 'prod-2', name: 'Matte Clay Pomade (100g)', category: 'Retail', stock: 4, threshold: 6, price: 8500 },
    { id: 'prod-3', name: 'Professional Cordless Detailer', category: 'Tool', stock: 3, threshold: 2, price: 95000 },
    { id: 'prod-4', name: 'Classic Styling Gel (250ml)', category: 'Retail', stock: 18, threshold: 5, price: 5000 },
    { id: 'prod-5', name: 'Menthol Aftershave Splash', category: 'Retail', stock: 2, threshold: 4, price: 9500 },
    { id: 'prod-6', name: 'Tea Tree Cleansing Shampoo', category: 'Consumable', stock: 8, threshold: 3, price: 12000 },
    { id: 'prod-7', name: 'Ergonomic Neck Duster', category: 'Tool', stock: 1, threshold: 2, price: 6000 }
];

const INITIAL_SALES = [
    { id: 'sale-1', date: '2026-06-17T10:15:00', productId: 'prod-1', productName: 'Premium Beard Oil (30ml)', qty: 2, price: 12500, total: 25000 },
    { id: 'sale-2', date: '2026-06-17T14:30:00', productId: 'prod-2', productName: 'Matte Clay Pomade (100g)', qty: 1, price: 8500, total: 8500 },
    { id: 'sale-3', date: '2026-06-18T11:00:00', productId: 'prod-4', productName: 'Classic Styling Gel (250ml)', qty: 3, price: 5000, total: 15000 },
    { id: 'sale-4', date: '2026-06-18T16:45:00', productId: 'prod-3', productName: 'Professional Cordless Detailer', qty: 1, price: 95000, total: 95000 },
    { id: 'sale-5', date: '2026-06-19T09:30:00', productId: 'prod-1', productName: 'Premium Beard Oil (30ml)', qty: 1, price: 12500, total: 12500 },
    { id: 'sale-6', date: '2026-06-19T13:20:00', productId: 'prod-6', productName: 'Tea Tree Cleansing Shampoo', qty: 1, price: 12000, total: 12000 },
    { id: 'sale-7', date: '2026-06-20T12:00:00', productId: 'prod-4', productName: 'Classic Styling Gel (250ml)', qty: 2, price: 5000, total: 10000 },
    { id: 'sale-8', date: '2026-06-20T15:10:00', productId: 'prod-5', productName: 'Menthol Aftershave Splash', qty: 1, price: 9500, total: 9500 },
    { id: 'sale-9', date: '2026-06-21T10:00:00', productId: 'prod-2', productName: 'Matte Clay Pomade (100g)', qty: 2, price: 8500, total: 17000 },
    { id: 'sale-10', date: '2026-06-21T16:00:00', productId: 'prod-1', productName: 'Premium Beard Oil (30ml)', qty: 1, price: 12500, total: 12500 },
    { id: 'sale-11', date: '2026-06-22T11:45:00', productId: 'prod-6', productName: 'Tea Tree Cleansing Shampoo', qty: 2, price: 12000, total: 24000 },
    { id: 'sale-12', date: '2026-06-22T14:15:00', productId: 'prod-4', productName: 'Classic Styling Gel (250ml)', qty: 1, price: 5000, total: 5000 },
    { id: 'sale-13', date: '2026-06-23T09:10:00', productId: 'prod-1', productName: 'Premium Beard Oil (30ml)', qty: 2, price: 12500, total: 25000 },
    { id: 'sale-14', date: '2026-06-23T10:30:00', productId: 'prod-2', productName: 'Matte Clay Pomade (100g)', qty: 1, price: 8500, total: 8500 }
];

// --- Local Storage Utilities ---
const DB = {
    getProducts: () => {
        const stored = localStorage.getItem('ap_products_v2');
        if (!stored) {
            localStorage.setItem('ap_products_v2', JSON.stringify(INITIAL_PRODUCTS));
            return INITIAL_PRODUCTS;
        }
        return JSON.parse(stored);
    },
    saveProducts: (products) => {
        localStorage.setItem('ap_products_v2', JSON.stringify(products));
    },
    getSales: () => {
        const stored = localStorage.getItem('ap_sales_v2');
        if (!stored) {
            localStorage.setItem('ap_sales_v2', JSON.stringify(INITIAL_SALES));
            return INITIAL_SALES;
        }
        return JSON.parse(stored);
    },
    saveSales: (sales) => {
        localStorage.setItem('ap_sales_v2', JSON.stringify(sales));
    }
};

// --- Firebase Functions ---
function loadLocalDatabase() {
    products = DB.getProducts();
    sales = DB.getSales();
}

async function initializeFirebase(config) {
    try {
        if (typeof firebase === 'undefined') {
            console.error("Firebase SDK not loaded. Check script tags in index.html.");
            loadLocalDatabase();
            return;
        }

        // Initialize Firebase
        if (!firebase.apps.length) {
            firebaseApp = firebase.initializeApp(config);
        } else {
            firebaseApp = firebase.app();
        }
        db = firebaseApp.firestore();
        firebaseLinked = true;
        console.log("Firebase initialized successfully in Cloud Sync mode.");
        
        // Verify connectivity and check if database is empty by doing a one-time get
        const productsSnapshot = await db.collection('products').limit(1).get();
        
        if (productsSnapshot.empty) {
            console.log("Firebase Firestore is empty. Seeding database with current local data...");
            const batch = db.batch();
            
            // Get current local products or initial seeds
            const localProducts = DB.getProducts();
            localProducts.forEach(p => {
                const docRef = db.collection('products').doc(p.id);
                batch.set(docRef, p);
            });
            
            const localSales = DB.getSales();
            localSales.forEach(s => {
                const docRef = db.collection('sales').doc(s.id);
                batch.set(docRef, s);
            });
            
            await batch.commit();
            console.log("Firestore database seeding complete.");
        }
        
        // Start real-time sync listeners
        setupFirestoreListeners();
        
    } catch (error) {
        console.error("Firebase connection error:", error);
        alert("Failed to connect to Firebase. Reverting to local storage. Please check your FIREBASE_CONFIG in app.js. Error: " + error.message);
        firebaseLinked = false;
        db = null;
        firebaseApp = null;
        loadLocalDatabase();
        updateUI();
    }
}

function setupFirestoreListeners() {
    if (!db) return;

    // Listen to products
    productsUnsubscribe = db.collection('products').onSnapshot(snapshot => {
        const updatedProducts = [];
        snapshot.forEach(doc => {
            updatedProducts.push(doc.data());
        });
        
        products = updatedProducts;
        
        // Refresh POS dropdown and UI
        populateProductDropdowns();
        updateUI();
    }, error => {
        console.error("Products listener error:", error);
    });

    // Listen to sales
    salesUnsubscribe = db.collection('sales').onSnapshot(snapshot => {
        const updatedSales = [];
        snapshot.forEach(doc => {
            updatedSales.push(doc.data());
        });
        sales = updatedSales;
        updateUI();
    }, error => {
        console.error("Sales listener error:", error);
    });
}

// --- Application State ---
let products = [];
let sales = [];
let revenueChart = null;
let velocityChart = null;
let categoryChart = null;

// --- Firebase State ---
let firebaseApp = null;
let db = null;
let firebaseLinked = false;
let productsUnsubscribe = null;
let salesUnsubscribe = null;

// --- Chart Styling Helpers ---
const chartFonts = {
    familyBody: "'Instrument Sans', sans-serif",
    familyNumbers: "'Manrope', sans-serif",
    familyHeading: "'Cormorant Garamond', serif"
};

const chartColors = {
    terracotta: '#B5541A',
    terracottaGlow: 'rgba(181, 84, 26, 0.15)',
    terracottaFade: 'rgba(181, 84, 26, 0.02)',
    adobe: '#8C5A3C',
    gridLines: 'rgba(140, 90, 60, 0.15)',
    text: '#F5F0E8',
    textMuted: '#BCB4A6',
    overlay: '#1A0E06'
};

// --- Load Environment Variables ---
async function loadEnv() {
    try {
        const response = await fetch('.env');
        if (!response.ok) {
            console.log('.env file not found or not accessible. Using default fallback settings.');
            return {};
        }
        const text = await response.text();
        const env = {};
        
        // Split by lines and parse
        text.split(/\r?\n/).forEach(line => {
            line = line.trim();
            // Skip comments and empty lines
            if (!line || line.startsWith('#')) return;
            
            const eqIndex = line.indexOf('=');
            if (eqIndex > 0) {
                const key = line.substring(0, eqIndex).trim();
                let value = line.substring(eqIndex + 1).trim();
                
                // Remove wrapping quotes if present
                if ((value.startsWith('"') && value.endsWith('"')) || 
                    (value.startsWith("'") && value.endsWith("'"))) {
                    value = value.substring(1, value.length - 1);
                }
                env[key] = value;
            }
        });
        return env;
    } catch (e) {
        console.warn('Could not read .env file. Running in local fallback mode.', e);
        return {};
    }
}

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', async () => {
    // Load environment variables dynamically from .env file
    const env = await loadEnv();
    
    if (env.FIREBASE_API_KEY) FIREBASE_CONFIG.apiKey = env.FIREBASE_API_KEY;
    if (env.FIREBASE_AUTH_DOMAIN) FIREBASE_CONFIG.authDomain = env.FIREBASE_AUTH_DOMAIN;
    if (env.FIREBASE_PROJECT_ID) FIREBASE_CONFIG.projectId = env.FIREBASE_PROJECT_ID;
    if (env.FIREBASE_STORAGE_BUCKET) FIREBASE_CONFIG.storageBucket = env.FIREBASE_STORAGE_BUCKET;
    if (env.FIREBASE_MESSAGING_SENDER_ID) FIREBASE_CONFIG.messagingSenderId = env.FIREBASE_MESSAGING_SENDER_ID;
    if (env.FIREBASE_APP_ID) FIREBASE_CONFIG.appId = env.FIREBASE_APP_ID;
    
    if (env.APP_PASSWORD) APP_PASSWORD = env.APP_PASSWORD;
    // --- Security Lock Check ---
    const loginOverlay = document.getElementById('login-overlay');
    const formLogin = document.getElementById('form-login');
    const inputPassword = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');
    
    const isAuthed = sessionStorage.getItem('ap_authenticated') === 'true';
    
    if (isAuthed) {
        if (loginOverlay) loginOverlay.classList.add('hidden');
    } else {
        if (loginOverlay) loginOverlay.classList.remove('hidden');
    }
    
    if (formLogin) {
        formLogin.addEventListener('submit', (e) => {
            e.preventDefault();
            const password = inputPassword.value;
            
            if (password === APP_PASSWORD) {
                sessionStorage.setItem('ap_authenticated', 'true');
                if (loginOverlay) loginOverlay.classList.add('hidden');
                if (loginError) loginError.style.display = 'none';
            } else {
                if (loginError) loginError.style.display = 'block';
                inputPassword.value = '';
                inputPassword.focus();
            }
        });
    }

    // Check if Firebase is configured in code
    if (FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId) {
        initializeFirebase(FIREBASE_CONFIG);
    } else {
        loadLocalDatabase();
    }
    
    // Set Current Date in Header
    updateDateDisplay();
    
    // Initialize Dashboard UI & Charts
    initNavigation();
    initCharts();
    initSettings();
    updateUI();
    
    // Bind Event Listeners
    bindSalesEvents();
    bindProductEvents();
    bindCSVImportEvents();
});

// --- UI Sync & Core Dashboard Render ---
function updateUI() {
    calculateMetrics();
    renderLowStockAlerts();
    renderInventoryTable();
    renderSalesTable();
    populateProductDropdowns();
    refreshCharts();
}

function updateDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('en-US', options);
    document.getElementById('current-date').innerText = dateStr;
}

// --- Navigation Handler ---
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetView = item.getAttribute('data-view');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            sections.forEach(sec => sec.classList.remove('active'));
            
            item.classList.add('active');
            
            const targetSection = document.getElementById(`view-${targetView}`);
            if (targetSection) {
                targetSection.classList.add('active');
            }
            
            if (targetView === 'dashboard') {
                refreshCharts(); // re-animate and adjust chart size
            }
        });
    });
}

// --- Metric Card Logic ---
function calculateMetrics() {
    // 1. Total Revenue
    const totalRev = sales.reduce((sum, s) => sum + s.total, 0);
    document.getElementById('metric-revenue').innerText = `₦${totalRev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    
    // 2. Total Sales count
    document.getElementById('metric-sales').innerText = sales.length;
    
    // 3. Low Stock count
    const lowStockItems = products.filter(p => p.stock <= p.threshold);
    const lowStockCard = document.getElementById('low-stock-card');
    const lowStockMetric = document.getElementById('metric-low-stock');
    const lowStockStatus = document.getElementById('metric-low-stock-status');
    
    lowStockMetric.innerText = lowStockItems.length;
    
    if (lowStockItems.length > 0) {
        lowStockCard.classList.add('warning');
        lowStockStatus.innerHTML = `<span class="text-warning"><i class="fa-solid fa-triangle-exclamation"></i> ${lowStockItems.length} items require attention</span>`;
    } else {
        lowStockCard.classList.remove('warning');
        lowStockStatus.innerHTML = `<span class="text-success"><i class="fa-solid fa-circle-check"></i> All items healthy</span>`;
    }
}

// --- Alerts Widget Rendering ---
function renderLowStockAlerts() {
    const container = document.getElementById('low-stock-alerts');
    const lowStockItems = products.filter(p => p.stock <= p.threshold);
    
    if (lowStockItems.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-circle-check"></i>
                <p>No low stock warnings</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    lowStockItems.forEach(item => {
        const isOutOfStock = item.stock === 0;
        html += `
            <div class="alert-item">
                <div class="alert-item-info">
                    <h4>${escapeHtml(item.name)}</h4>
                    <p class="text-secondary">${item.category} • Threshold: ${item.threshold}</p>
                </div>
                <div class="alert-item-qty">
                    <span class="qty-num font-numbers ${isOutOfStock ? 'text-danger' : 'text-warning'}">${item.stock}</span>
                    <span>${isOutOfStock ? 'Out of Stock' : 'Low Stock'}</span>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

// --- Chart Setup & Refresh ---
function initCharts() {
    // 1. Line Chart: Financial Revenue Trend (Last 7 Days)
    const ctxRevenue = document.getElementById('revenueChart').getContext('2d');
    
    // Create gradient fill
    const gradRev = ctxRevenue.createLinearGradient(0, 0, 0, 300);
    gradRev.addColorStop(0, chartColors.terracottaGlow);
    gradRev.addColorStop(1, chartColors.terracottaFade);

    revenueChart = new Chart(ctxRevenue, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Daily Earnings (₦)',
                data: [],
                borderColor: chartColors.terracotta,
                borderWidth: 3,
                backgroundColor: gradRev,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: chartColors.terracotta,
                pointBorderColor: chartColors.text,
                pointBorderWidth: 1.5,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: chartColors.overlay,
                    titleFont: { family: chartFonts.familyBody, size: 12 },
                    bodyFont: { family: chartFonts.familyNumbers, size: 14, weight: 'bold' },
                    borderColor: chartColors.adobe,
                    borderWidth: 1,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `Revenue: ₦${context.raw.toFixed(2)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: {
                        color: chartColors.textMuted,
                        font: { family: chartFonts.familyBody, size: 11 }
                    }
                },
                y: {
                    grid: { color: chartColors.gridLines },
                    border: { dash: [4, 4] },
                    ticks: {
                        color: chartColors.textMuted,
                        font: { family: chartFonts.familyNumbers, size: 11 },
                        callback: function(value) {
                            return '₦' + value;
                        }
                    }
                }
            }
        }
    });

    // 2. Bar Chart: Inventory Velocity (Units Sold)
    const ctxVelocity = document.getElementById('velocityChart').getContext('2d');
    velocityChart = new Chart(ctxVelocity, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Units Sold',
                data: [],
                backgroundColor: chartColors.terracotta,
                hoverBackgroundColor: chartColors.accentHover,
                borderRadius: 6,
                borderWidth: 0,
                maxBarThickness: 48,
                barPercentage: 0.85,
                categoryPercentage: 0.9
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: chartColors.overlay,
                    titleFont: { family: chartFonts.familyBody, size: 12 },
                    bodyFont: { family: chartFonts.familyNumbers, size: 14, weight: 'bold' },
                    borderColor: chartColors.adobe,
                    borderWidth: 1,
                    displayColors: false
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: {
                        color: chartColors.textMuted,
                        font: { family: chartFonts.familyBody, size: 11 }
                    }
                },
                y: {
                    grid: { color: chartColors.gridLines },
                    border: { dash: [4, 4] },
                    ticks: {
                        color: chartColors.textMuted,
                        font: { family: chartFonts.familyNumbers, size: 11 },
                        stepSize: 1
                    }
                }
            }
        }
    });

    // 3. Donut Chart: Inventory Stock by Category
    const ctxCategory = document.getElementById('categoryChart').getContext('2d');
    categoryChart = new Chart(ctxCategory, {
        type: 'doughnut',
        data: {
            labels: ['Retail', 'Consumable', 'Tool'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: [
                    chartColors.terracotta,
                    chartColors.adobe,
                    chartColors.text
                ],
                borderWidth: 2,
                borderColor: chartColors.overlay,
                hoverBorderColor: chartColors.text
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: chartColors.text,
                        font: { family: chartFonts.familyBody, size: 11 },
                        padding: 15
                    }
                },
                tooltip: {
                    backgroundColor: chartColors.overlay,
                    titleFont: { family: chartFonts.familyBody, size: 12 },
                    bodyFont: { family: chartFonts.familyNumbers, size: 13, weight: 'bold' },
                    borderColor: chartColors.adobe,
                    borderWidth: 1,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return ` Stock: ${context.raw} items`;
                        }
                    }
                }
            }
        }
    });
}

function refreshCharts() {
    if (!revenueChart || !velocityChart || !categoryChart) return;
    
    // --- 1. Compute Revenue Trend (Last 7 Days) ---
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push({
            dateString: d.toISOString().split('T')[0],
            label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' })
        });
    }

    const revenueData = last7Days.map(day => {
        const total = sales
            .filter(s => s.date.startsWith(day.dateString))
            .reduce((sum, s) => sum + s.total, 0);
        return total;
    });

    revenueChart.data.labels = last7Days.map(d => d.label);
    revenueChart.data.datasets[0].data = revenueData;
    revenueChart.update();

    // --- 2. Compute Product Velocity (Total Qty Sold) ---
    const productQuantities = {};
    products.forEach(p => {
        productQuantities[p.id] = { name: p.name, qty: 0 };
    });
    
    sales.forEach(s => {
        if (productQuantities[s.productId]) {
            productQuantities[s.productId].qty += s.qty;
        }
    });

    const sortedProducts = Object.values(productQuantities)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5); // top 5

    velocityChart.data.labels = sortedProducts.map(p => {
        // Truncate name if long for bar charts
        return p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name;
    });
    velocityChart.data.datasets[0].data = sortedProducts.map(p => p.qty);
    velocityChart.update();

    // --- 3. Compute Stock by Category Doughnut ---
    let retailStock = 0;
    let consumableStock = 0;
    let toolStock = 0;
    products.forEach(p => {
        if (p.category === 'Retail') retailStock += p.stock;
        else if (p.category === 'Consumable') consumableStock += p.stock;
        else if (p.category === 'Tool') toolStock += p.stock;
    });
    categoryChart.data.datasets[0].data = [retailStock, consumableStock, toolStock];
    categoryChart.update();

    // --- 4. Render Performance Cards (Top 3 and Bottom 3) ---
    const perfData = products.map(p => {
        const itemSales = sales.filter(s => s.productId === p.id);
        const qtySold = itemSales.reduce((sum, s) => sum + s.qty, 0);
        const revGenerated = itemSales.reduce((sum, s) => sum + s.total, 0);
        return {
            name: p.name,
            category: p.category,
            stock: p.stock,
            qtySold: qtySold,
            revenue: revGenerated
        };
    });

    // Top 3 best selling
    const topPerforming = [...perfData]
        .sort((a, b) => b.qtySold - a.qtySold || b.revenue - a.revenue)
        .slice(0, 3);

    // Worst 3 underperforming
    const worstPerforming = [...perfData]
        .sort((a, b) => a.qtySold - b.qtySold || a.revenue - b.revenue)
        .slice(0, 3);

    // Render Top performing List
    const topListContainer = document.getElementById('top-performing-list');
    let topHtml = '';
    topPerforming.forEach(p => {
        topHtml += `
            <div class="performance-item">
                <div class="perf-item-info">
                    <h4>${escapeHtml(p.name)}</h4>
                    <p class="text-secondary">${p.category} • Stock: ${p.stock}</p>
                </div>
                <div class="perf-item-stats">
                    <span class="stats-qty font-numbers text-success">${p.qtySold} sold</span>
                    <span class="stats-rev font-numbers">₦${p.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
            </div>
        `;
    });
    topListContainer.innerHTML = topHtml || '<div class="empty-state"><p>No sales recorded</p></div>';

    // Render Worst performing List
    const worstListContainer = document.getElementById('worst-performing-list');
    let worstHtml = '';
    worstPerforming.forEach(p => {
        worstHtml += `
            <div class="performance-item">
                <div class="perf-item-info">
                    <h4>${escapeHtml(p.name)}</h4>
                    <p class="text-secondary">${p.category} • Stock: ${p.stock}</p>
                </div>
                <div class="perf-item-stats">
                    <span class="stats-qty font-numbers text-warning">${p.qtySold} sold</span>
                    <span class="stats-rev font-numbers">₦${p.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
            </div>
        `;
    });
    worstListContainer.innerHTML = worstHtml || '<div class="empty-state"><p>No sales recorded</p></div>';
}

// --- Inventory Table Render ---
function renderInventoryTable() {
    const tbody = document.querySelector('#inventory-table tbody');
    const searchVal = document.getElementById('inventory-search').value.toLowerCase();
    
    const filteredProducts = products.filter(p => 
        p.name.toLowerCase().includes(searchVal) || 
        p.category.toLowerCase().includes(searchVal)
    );
    
    if (filteredProducts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-secondary" style="text-align: center; padding: 3rem;">
                    <i class="fa-solid fa-circle-question" style="font-size: 2rem; margin-bottom: 0.5rem; display: block;"></i>
                    No products found matching search filters.
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    filteredProducts.forEach(product => {
        let statusBadge = '';
        if (product.stock === 0) {
            statusBadge = '<span class="badge badge-danger">Out of Stock</span>';
        } else if (product.stock <= product.threshold) {
            statusBadge = '<span class="badge badge-warning">Low Stock</span>';
        } else {
            statusBadge = '<span class="badge badge-success">In Stock</span>';
        }
        
        html += `
            <tr>
                <td style="font-weight: 600;">${escapeHtml(product.name)}</td>
                <td><span class="badge badge-accent">${product.category}</span></td>
                <td class="font-numbers ${product.stock <= product.threshold ? 'text-warning' : ''}" style="font-weight: 700;">${product.stock}</td>
                <td class="font-numbers">₦${product.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn-action btn-edit" onclick="openEditProduct('${product.id}')" title="Edit Item">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="deleteProduct('${product.id}')" title="Delete Item">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// --- Search Filter Binding ---
document.getElementById('inventory-search').addEventListener('input', renderInventoryTable);

// --- Sales Table Render ---
function renderSalesTable() {
    const tbody = document.querySelector('#sales-table tbody');
    
    if (sales.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-secondary" style="text-align: center; padding: 3rem;">
                    <i class="fa-solid fa-calculator" style="font-size: 2rem; margin-bottom: 0.5rem; display: block;"></i>
                    No sales recorded.
                </td>
            </tr>
        `;
        return;
    }
    
    // Sort sales by date descending
    const sortedSales = [...sales].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let html = '';
    sortedSales.forEach(sale => {
        const datetime = new Date(sale.date);
        const dateStr = datetime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = datetime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        
        let methodBadge = '';
        const method = sale.paymentMethod || 'Cash';
        if (method === 'Cash') {
            methodBadge = '<span class="badge badge-success">Cash</span>';
        } else if (method === 'POS Terminal') {
            methodBadge = '<span class="badge badge-accent">Card</span>';
        } else {
            methodBadge = '<span class="badge badge-warning">Transfer</span>';
        }
        
        html += `
            <tr>
                <td class="font-numbers">${dateStr} <span class="text-secondary" style="font-size: 0.8rem;">${timeStr}</span></td>
                <td style="font-weight: 600;">${escapeHtml(sale.productName)}</td>
                <td class="font-numbers">${sale.qty}</td>
                <td class="font-numbers" style="font-weight: 700; color: var(--accent-terracotta);">₦${sale.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>${methodBadge}</td>
                <td>
                    <button class="btn-action btn-delete" onclick="voidSale('${sale.id}')" title="Void Transaction">
                        <i class="fa-solid fa-arrow-rotate-left"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// --- POS Sale Modal Handlers & Logic ---
function bindSalesEvents() {
    const btnQuickSale = document.getElementById('btn-quick-sale');
    const modalSale = document.getElementById('modal-sale');
    const btnCloseSale = document.getElementById('btn-close-sale');
    const btnCancelSale = document.getElementById('btn-cancel-sale');
    const formLogSale = document.getElementById('form-log-sale');
    const saleProductSelect = document.getElementById('sale-product-select');
    const saleQtyInput = document.getElementById('sale-qty');
    
    // Autocomplete elements
    const saleProductSearch = document.getElementById('sale-product-search');
    const saleProductResults = document.getElementById('sale-product-results');
    
    // Open POS Modal
    btnQuickSale.addEventListener('click', () => {
        formLogSale.reset();
        if (saleProductSelect) saleProductSelect.value = '';
        if (saleProductSearch) saleProductSearch.value = '';
        if (saleProductResults) {
            saleProductResults.innerHTML = '';
            saleProductResults.style.display = 'none';
        }
        document.getElementById('sale-unit-price').innerText = '₦0.00';
        document.getElementById('sale-total-price').innerText = '₦0.00';
        modalSale.classList.add('active');
    });
    
    // Close Modal actions
    const closeModal = () => {
        modalSale.classList.remove('active');
        if (saleProductResults) saleProductResults.style.display = 'none';
    };
    
    btnCloseSale.addEventListener('click', closeModal);
    btnCancelSale.addEventListener('click', closeModal);
    
    // Search autocomplete input event
    if (saleProductSearch && saleProductResults) {
        saleProductSearch.addEventListener('input', () => {
            const query = saleProductSearch.value.trim().toLowerCase();
            
            if (!query) {
                saleProductResults.innerHTML = '';
                saleProductResults.style.display = 'none';
                return;
            }
            
            const matches = products.filter(p => 
                p.stock > 0 && 
                (p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query))
            );
            
            if (matches.length === 0) {
                saleProductResults.innerHTML = `
                    <div style="padding: 0.75rem 1rem; color: var(--text-muted); font-size: 0.95rem;">
                        No in-stock products found
                    </div>
                `;
                saleProductResults.style.display = 'block';
                return;
            }
            
            let html = '';
            matches.forEach(p => {
                html += `
                    <div class="search-result-item" data-id="${p.id}">
                        <div>
                            <strong style="display: block; font-size: 0.95rem;">${escapeHtml(p.name)}</strong>
                            <span class="result-stock" style="font-size: 0.75rem; color: var(--text-muted);">${p.category} • ${p.stock} in stock</span>
                        </div>
                        <span class="result-price">₦${p.price.toLocaleString('en-US')}</span>
                    </div>
                `;
            });
            saleProductResults.innerHTML = html;
            saleProductResults.style.display = 'block';
            
            const items = saleProductResults.querySelectorAll('.search-result-item');
            items.forEach(item => {
                item.addEventListener('click', () => {
                    const id = item.getAttribute('data-id');
                    const prod = products.find(p => p.id === id);
                    if (prod) {
                        saleProductSelect.value = prod.id;
                        saleProductSearch.value = prod.name;
                        document.getElementById('sale-unit-price').innerText = `₦${prod.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                        recalcSaleTotal();
                    }
                    saleProductResults.style.display = 'none';
                });
            });
        });
        
        document.addEventListener('click', (e) => {
            if (e.target !== saleProductSearch && e.target !== saleProductResults && !saleProductResults.contains(e.target)) {
                saleProductResults.style.display = 'none';
            }
        });
    }
    
    // Quantity change updates total price
    saleQtyInput.addEventListener('input', recalcSaleTotal);
    
    // Submit Sale Transaction
    formLogSale.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const productId = saleProductSelect.value;
        const qty = parseInt(saleQtyInput.value);
        const product = products.find(p => p.id === productId);
        const paymentMethod = document.getElementById('sale-payment-method').value;
        
        if (!product) {
            alert("Please select a product from the search results.");
            return;
        }
        
        // Validation: Verify sufficient stock
        if (product.stock < qty) {
            alert(`Insufficient stock! Current stock level is ${product.stock}.`);
            return;
        }
        
        // Deduct Stock
        product.stock -= qty;
        
        // Log Sale
        const newSale = {
            id: 'sale-' + Date.now(),
            date: new Date().toISOString(),
            productId: product.id,
            productName: product.name,
            qty: qty,
            price: product.price,
            total: product.price * qty,
            paymentMethod: paymentMethod
        };
        
        if (firebaseLinked && db) {
            try {
                const batch = db.batch();
                batch.update(db.collection('products').doc(product.id), { stock: product.stock });
                batch.set(db.collection('sales').doc(newSale.id), newSale);
                await batch.commit();
            } catch (err) {
                console.error("Error logging sale to Firestore:", err);
                alert("Failed to sync sale to cloud: " + err.message);
                product.stock += qty;
                return;
            }
        } else {
            DB.saveProducts(products);
            sales.push(newSale);
            DB.saveSales(sales);
            updateUI();
        }
        
        closeModal();
        showReceipt(newSale);
    });
    
    // Receipt Modal Event Listeners
    const modalReceipt = document.getElementById('modal-receipt');
    const btnCloseReceipt = document.getElementById('btn-close-receipt');
    const btnDoneReceipt = document.getElementById('btn-done-receipt');
    const btnPrintReceipt = document.getElementById('btn-print-receipt');
    
    const closeReceipt = () => {
        if (modalReceipt) modalReceipt.classList.remove('active');
    };
    
    if (btnCloseReceipt) btnCloseReceipt.addEventListener('click', closeReceipt);
    if (btnDoneReceipt) btnDoneReceipt.addEventListener('click', closeReceipt);
    
    if (btnPrintReceipt) {
        btnPrintReceipt.addEventListener('click', () => {
            window.print();
        });
    }
}

function recalcSaleTotal() {
    const prodId = document.getElementById('sale-product-select').value;
    const qty = parseInt(document.getElementById('sale-qty').value) || 0;
    const prod = products.find(p => p.id === prodId);
    
    if (prod) {
        const total = prod.price * qty;
        document.getElementById('sale-total-price').innerText = `₦${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
}

function populateProductDropdowns() {
    // No-op: dropdown selection has been replaced by dynamic autocomplete search
}

function showReceipt(sale) {
    const savedSettings = localStorage.getItem('ap_shop_settings');
    let shopName = "APOSTOLOS";
    let shopSub = "BARBING SALON & COLLEGE";
    let shopAddress = "123 Salon St, City Center";
    let shopContact = "Phone: +234 123 4567 | Email: info@apostolos.com";
    
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        const nameVal = settings.shopName || "APOSTOLOS";
        const words = nameVal.trim().split(' ');
        shopName = words[0].toUpperCase();
        shopSub = words.length > 1 ? words.slice(1).join(' ').toUpperCase() : "";
        
        shopAddress = settings.address || "";
        const emailPart = settings.supportEmail ? ` | Email: ${settings.supportEmail}` : "";
        shopContact = `Phone: ${settings.phone || ""}${emailPart}`;
    }
    
    const salonNameEl = document.getElementById('receipt-salon-name');
    const salonSubEl = document.getElementById('receipt-salon-sub');
    const salonAddressEl = document.getElementById('receipt-salon-address');
    const salonContactEl = document.getElementById('receipt-salon-contact');
    
    if (salonNameEl) salonNameEl.innerText = shopName;
    if (salonSubEl) salonSubEl.innerText = shopSub;
    if (salonAddressEl) salonAddressEl.innerText = shopAddress;
    if (salonContactEl) salonContactEl.innerText = shopContact;
    
    const datetime = new Date(sale.date);
    const dateStr = datetime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + " " + datetime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    const receiptDateEl = document.getElementById('receipt-date');
    const receiptNumberEl = document.getElementById('receipt-number');
    const receiptPaymentEl = document.getElementById('receipt-payment');
    
    if (receiptDateEl) receiptDateEl.innerText = dateStr;
    if (receiptNumberEl) receiptNumberEl.innerText = sale.id.toUpperCase();
    if (receiptPaymentEl) receiptPaymentEl.innerText = sale.paymentMethod || "Cash";
    
    const itemsTbody = document.getElementById('receipt-items');
    if (itemsTbody) {
        itemsTbody.innerHTML = `
            <tr>
                <td style="padding: 6px 0;">${escapeHtml(sale.productName)}</td>
                <td style="text-align: center; padding: 6px 0;">${sale.qty}</td>
                <td style="text-align: right; padding: 6px 0;">₦${sale.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            </tr>
        `;
    }
    
    const grandTotalEl = document.getElementById('receipt-grand-total');
    if (grandTotalEl) grandTotalEl.innerText = `₦${sale.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    
    const modalReceipt = document.getElementById('modal-receipt');
    if (modalReceipt) modalReceipt.classList.add('active');
}

// Void Sale transaction
window.voidSale = async function(saleId) {
    if (!confirm('Are you sure you want to void this sales transaction? Stock levels will be returned.')) return;
    
    const saleIdx = sales.findIndex(s => s.id === saleId);
    if (saleIdx === -1) return;
    
    const sale = sales[saleIdx];
    
    // Return stock to product database if it still exists
    const product = products.find(p => p.id === sale.productId);
    
    if (firebaseLinked && db) {
        try {
            const batch = db.batch();
            batch.delete(db.collection('sales').doc(saleId));
            if (product) {
                batch.update(db.collection('products').doc(product.id), { stock: product.stock + sale.qty });
            }
            await batch.commit();
        } catch (err) {
            console.error("Error voiding sale in Firestore:", err);
            alert("Failed to void sale on cloud: " + err.message);
        }
    } else {
        if (product) {
            product.stock += sale.qty;
            DB.saveProducts(products);
        }
        
        // Remove transaction record
        sales.splice(saleIdx, 1);
        DB.saveSales(sales);
        
        updateUI();
    }
};

// --- Product CRUD Modal Handlers & Logic ---
function bindProductEvents() {
    const btnAddItem = document.getElementById('btn-add-item');
    const modalProduct = document.getElementById('modal-product');
    const btnCloseProduct = document.getElementById('btn-close-product');
    const btnCancelProduct = document.getElementById('btn-cancel-product');
    const formProduct = document.getElementById('form-product');
    
    // Open Add Modal
    btnAddItem.addEventListener('click', () => {
        formProduct.reset();
        document.getElementById('product-id').value = '';
        document.getElementById('product-modal-title').innerText = 'Add New Product';
        document.getElementById('btn-submit-product').innerText = 'Save Product';
        modalProduct.classList.add('active');
    });
    
    // Close Modal actions
    const closeModal = () => modalProduct.classList.remove('active');
    btnCloseProduct.addEventListener('click', closeModal);
    btnCancelProduct.addEventListener('click', closeModal);
    
    // Submit Product Form (Add & Edit)
    formProduct.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('product-id').value;
        const name = document.getElementById('product-name').value;
        const category = document.getElementById('product-category').value;
        const stock = parseInt(document.getElementById('product-stock').value);
        const threshold = parseInt(document.getElementById('product-threshold').value);
        const price = parseFloat(document.getElementById('product-price').value);
        
        let targetProduct = null;
        let isNew = false;
        
        if (id) {
            // EDIT EXISTING
            targetProduct = { id, name, category, stock, threshold, price };
        } else {
            // ADD NEW
            isNew = true;
            targetProduct = {
                id: 'prod-' + Date.now(),
                name,
                category,
                stock,
                threshold,
                price
            };
        }
        
        if (firebaseLinked && db) {
            try {
                await db.collection('products').doc(targetProduct.id).set(targetProduct);
            } catch (err) {
                console.error("Error saving product to Firestore:", err);
                alert("Failed to save product to cloud: " + err.message);
                return;
            }
        } else {
            if (isNew) {
                products.push(targetProduct);
            } else {
                const idx = products.findIndex(p => p.id === id);
                if (idx > -1) products[idx] = targetProduct;
            }
            DB.saveProducts(products);
            updateUI();
        }
        
        closeModal();
    });
}

// Edit Product helper (exposed to global window object for onclick attributes)
window.openEditProduct = function(id) {
    const prod = products.find(p => p.id === id);
    if (!prod) return;
    
    document.getElementById('product-id').value = prod.id;
    document.getElementById('product-name').value = prod.name;
    document.getElementById('product-category').value = prod.category;
    document.getElementById('product-stock').value = prod.stock;
    document.getElementById('product-threshold').value = prod.threshold;
    document.getElementById('product-price').value = prod.price;
    
    document.getElementById('product-modal-title').innerText = 'Edit Product Details';
    document.getElementById('btn-submit-product').innerText = 'Update Product';
    
    document.getElementById('modal-product').classList.add('active');
};

// Delete Product helper
window.deleteProduct = async function(id) {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;
    
    if (firebaseLinked && db) {
        try {
            await db.collection('products').doc(id).delete();
        } catch (err) {
            console.error("Error deleting product from Firestore:", err);
            alert("Failed to delete product from cloud: " + err.message);
        }
    } else {
        products = products.filter(p => p.id !== id);
        DB.saveProducts(products);
        updateUI();
    }
};

// --- General Helpers ---
function escapeHtml(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
}

// --- Settings Handler ---
function initSettings() {
    const subnavItems = document.querySelectorAll('.subnav-item');
    const tabContents = document.querySelectorAll('.settings-tab-content');
    
    // Sub-navigation tab switching logic
    subnavItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = item.getAttribute('data-settings-tab');
            
            subnavItems.forEach(nav => nav.classList.remove('active'));
            tabContents.forEach(tab => tab.classList.remove('active'));
            
            item.classList.add('active');
            const activeTab = document.getElementById(`tab-${targetTab}`);
            if (activeTab) {
                activeTab.classList.add('active');
            }
        });
    });

    // Form settings profile submit
    const formProfile = document.getElementById('form-settings-profile');
    if (formProfile) {
        formProfile.addEventListener('submit', (e) => {
            e.preventDefault();
            const shopName = document.getElementById('settings-shop-name').value;
            const supportEmail = document.getElementById('settings-support-email').value;
            const phone = document.getElementById('settings-contact-phone').value;
            const address = document.getElementById('settings-address').value;
            
            // Save settings to Local Storage
            const shopSettings = { shopName, supportEmail, phone, address };
            localStorage.setItem('ap_shop_settings', JSON.stringify(shopSettings));
            
            // Update UI brand header name dynamically
            updateBrandNameUI(shopName);

            alert('Shop profile settings updated successfully!');
        });
    }

    // Load saved settings if any
    const savedSettings = localStorage.getItem('ap_shop_settings');
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        document.getElementById('settings-shop-name').value = settings.shopName;
        document.getElementById('settings-support-email').value = settings.supportEmail;
        document.getElementById('settings-contact-phone').value = settings.phone;
        document.getElementById('settings-address').value = settings.address;
        
        updateBrandNameUI(settings.shopName);
    }

    // Backup Database button
    const btnBackup = document.getElementById('btn-backup-db');
    if (btnBackup) {
        btnBackup.addEventListener('click', () => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
                products: products,
                sales: sales
            }, null, 4));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", "apostolos_inventory_backup.json");
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
        });
    }

    // Reset Database button
    const btnReset = document.getElementById('btn-reset-db');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            if (confirm('Are you sure you want to restore the system to factory settings? All custom inventory items and sales history will be permanently cleared.')) {
                localStorage.removeItem('ap_products_v2');
                localStorage.removeItem('ap_sales_v2');
                localStorage.removeItem('ap_shop_settings');
                alert('Database cleared successfully. Reloading system...');
                location.reload();
            }
        });
    }
}

// Helper to update the sidebar branding text dynamically
function updateBrandNameUI(shopName) {
    const brandHeader = document.querySelector('.brand-text h1');
    const brandSub = document.querySelector('.brand-text span');
    
    if (brandHeader) {
        // First word in uppercase for main heading
        const words = shopName.trim().split(' ');
        brandHeader.innerText = words[0].toUpperCase();
        
        if (brandSub) {
            // Remaining words for subheading
            if (words.length > 1) {
                brandSub.innerText = words.slice(1).join(' ').toUpperCase();
            } else {
                brandSub.innerText = '';
            }
        }
    }
}

// --- CSV Import Handlers & Logic ---
function bindCSVImportEvents() {
    const btnImport = document.getElementById('btn-import-csv');
    const fileInput = document.getElementById('csv-file-input');
    
    if (btnImport && fileInput) {
        // Trigger file select dialog
        btnImport.addEventListener('click', () => {
            fileInput.click();
        });
        
        // Handle file selected event
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = function(evt) {
                try {
                    const text = evt.target.result;
                    const importedData = parseCSVToProducts(text);
                    
                    if (importedData.length === 0) {
                        alert('Could not parse any valid product rows. Please check headers: Name, Category, Stock, Threshold, Price.');
                        return;
                    }
                    
                    let importCount = 0;
                    const newProducts = [];
                    importedData.forEach((p, idx) => {
                        if (!p.name) return; // skip rows without product name
                        
                        const newProduct = {
                            id: 'prod-' + Date.now() + '-' + idx + '-' + Math.floor(Math.random() * 1000),
                            name: p.name,
                            category: p.category || 'Retail',
                            stock: parseInt(p.stock) || 0,
                            threshold: parseInt(p.threshold) || 5,
                            price: parseFloat(p.price) || 0
                        };
                        newProducts.push(newProduct);
                        importCount++;
                    });
                    
                    if (importCount > 0) {
                        if (firebaseLinked && db) {
                            const batch = db.batch();
                            newProducts.forEach(p => {
                                const docRef = db.collection('products').doc(p.id);
                                batch.set(docRef, p);
                            });
                            batch.commit().then(() => {
                                alert(`Successfully imported and synced ${importCount} products to cloud!`);
                            }).catch(err => {
                                console.error("Error batch-writing CSV products to Firestore:", err);
                                alert("Failed to save imported products to cloud: " + err.message);
                            });
                        } else {
                            products.push(...newProducts);
                            DB.saveProducts(products);
                            updateUI();
                            alert(`Successfully imported ${importCount} products from CSV file!`);
                        }
                    } else {
                        alert('No products could be imported. Please verify the CSV column formats.');
                    }
                } catch (err) {
                    console.error(err);
                    alert('Error parsing CSV file. Please make sure it is a valid format.');
                }
                
                // Reset input value
                fileInput.value = '';
            };
            reader.readAsText(file);
        });
    }
}

// Map CSV headers to standard database properties
function parseCSVToProducts(text) {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return [];
    
    // Clean and normalize headers
    const rawHeaders = lines[0].split(',');
    const headers = rawHeaders.map(h => h.trim().toLowerCase().replace(/^["']|["']$/g, ''));
    
    // Dynamic index mapping
    const nameIdx = headers.findIndex(h => h.includes('name'));
    const catIdx = headers.findIndex(h => h.includes('cat'));
    const stockIdx = headers.findIndex(h => h.includes('stock') || h.includes('qty') || h.includes('level'));
    const threshIdx = headers.findIndex(h => h.includes('thresh') || h.includes('warning') || h.includes('limit'));
    const priceIdx = headers.findIndex(h => h.includes('price') || h.includes('rate') || h.includes('cost'));
    
    // Column fallback order if headers are missing/incorrect: [0]=Name, [1]=Category, [2]=Stock, [3]=Price, [4]=Threshold
    if (nameIdx === -1) {
        return lines.slice(1).map(line => {
            if (!line.trim()) return null;
            const values = parseCSVLine(line);
            return {
                name: values[0] || '',
                category: values[1] || 'Retail',
                stock: values[2] || '0',
                price: values[3] || '0',
                threshold: values[4] || '5'
            };
        }).filter(item => item !== null);
    }
    
    const result = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = parseCSVLine(line);
        const productData = {
            name: nameIdx !== -1 ? values[nameIdx] : '',
            category: catIdx !== -1 ? values[catIdx] : 'Retail',
            stock: stockIdx !== -1 ? values[stockIdx] : '0',
            threshold: threshIdx !== -1 ? values[threshIdx] : '5',
            price: priceIdx !== -1 ? values[priceIdx] : '0'
        };
        result.push(productData);
    }
    return result;
}

// Basic robust quote-aware CSV line splitter
function parseCSVLine(line) {
    const result = [];
    let insideQuote = false;
    let entry = '';
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"' || char === "'") {
            insideQuote = !insideQuote;
        } else if (char === ',' && !insideQuote) {
            result.push(entry.trim().replace(/^["']|["']$/g, ''));
            entry = '';
        } else {
            entry += char;
        }
    }
    result.push(entry.trim().replace(/^["']|["']$/g, ''));
    return result;
}
