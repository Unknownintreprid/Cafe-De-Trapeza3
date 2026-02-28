// ===== NAVBAR =====
function renderNavCart() {
  const count = cart.getCount();
  const badge = document.getElementById('cart-badge');
  const countEl = document.getElementById('cart-count-text');
  if (badge) badge.textContent = count;
  if (countEl) countEl.textContent = count > 0 ? `(${count})` : '';
  badge && (badge.style.display = count > 0 ? 'flex' : 'none');
}

// ===== HERO PAGE =====
function renderHome() {
  const specials = menuManager.getAll().filter(i => i.specialty && i.available).slice(0, 6);
  const grid = document.getElementById('specials-grid');
  if (!grid) return;
  grid.innerHTML = specials.map(item => `
    <div class="special-card" data-item="${item.id}">
      <div class="special-card-img">
        ${item.emoji}
        ${item.bestSeller ? '<span class="special-badge">⭐ Best Seller</span>' : ''}
      </div>
      <div class="special-card-body">
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="special-footer">
          <span class="special-price">${formatCurrency(item.price)}</span>
          <button class="btn-add" onclick="addToCart(${item.id})">Add to Cart</button>
        </div>
      </div>
    </div>`).join('');
}

// ===== MENU PAGE =====
let menuState = {
  search: '',
  category: 'all',
  vegOnly: false,
  collapsed: new Set(),
};

function renderMenu() {
  let items = menuManager.getAvailable();
  const s = menuState;

  if (s.search) {
    const q = s.search.toLowerCase();
    items = items.filter(i => i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q) || i.category.toLowerCase().includes(q));
  }
  if (s.category !== 'all') items = items.filter(i => i.category === s.category);
  if (s.vegOnly) items = items.filter(i => i.vegetarian);

  // Group by category
  const grouped = {};
  CATEGORIES.forEach(cat => {
    const catItems = items.filter(i => i.category === cat.id);
    if (catItems.length) grouped[cat.id] = { ...cat, items: catItems };
  });

  const container = document.getElementById('menu-categories');
  if (!container) return;

  if (!Object.keys(grouped).length) {
    container.innerHTML = `<div class="empty-state"><span class="empty-state-icon">🔍</span><h3>No items found</h3><p>Try adjusting your filters</p></div>`;
    return;
  }

  container.innerHTML = Object.values(grouped).map(cat => {
    const isOpen = !menuState.collapsed.has(cat.id);
    return `
    <div class="category-section">
      <div class="category-header" onclick="toggleCategory('${cat.id}')">
        <div class="category-title-group">
          <span class="cat-emoji">${cat.emoji}</span>
          <span class="cat-name">${cat.name}</span>
          <span class="cat-count">${cat.items.length} items</span>
        </div>
        <span class="cat-chevron ${isOpen ? 'open' : ''}">▾</span>
      </div>
      ${isOpen ? `<div class="menu-grid">${cat.items.map(renderMenuItemCard).join('')}</div>` : ''}
    </div>`;
  }).join('');
}

function renderMenuItemCard(item) {
  const badges = [
    item.vegetarian ? '<span class="badge badge-veg">🌿 Veg</span>' : '',
    item.specialty ? '<span class="badge badge-special">★ Special</span>' : '',
    item.bestSeller ? '<span class="badge badge-bestseller">🔥 Best</span>' : '',
  ].filter(Boolean).join('');

  return `
  <div class="item-card">
    <div class="item-card-img">
      ${item.emoji}
      <div class="item-badges">${badges}</div>
    </div>
    <div class="item-card-body">
      <div class="item-name">${item.name}</div>
      <div class="item-cat-label">${CATEGORIES.find(c => c.id === item.category)?.name || item.category}</div>
      <div class="item-footer">
        <span class="item-price">${formatCurrency(item.price)}</span>
        ${item.available
      ? `<button class="btn-add" onclick="addToCart(${item.id})">Add +</button>`
      : `<span class="item-unavailable">Unavailable</span>`}
      </div>
    </div>
  </div>`;
}

function toggleCategory(catId) {
  if (menuState.collapsed.has(catId)) menuState.collapsed.delete(catId);
  else menuState.collapsed.add(catId);
  renderMenu();
}

function addToCart(itemId) {
  const item = menuManager.getAll().find(i => i.id === itemId);
  if (!item) return;
  cart.add(item);
  showToast(`${item.name} added to cart ✓`, 'success', 2000);
}

// ===== CATEGORY FILTER OPTIONS =====
function renderCategoryOptions() {
  const sel = document.getElementById('category-filter');
  if (!sel) return;
  sel.innerHTML = `<option value="all">All Categories</option>` +
    CATEGORIES.map(c => `<option value="${c.id}">${c.emoji} ${c.name}</option>`).join('');
}

// ===== CART SIDEBAR =====
function openCart() {
  const existing = document.getElementById('cart-overlay');
  if (existing) return;

  const overlay = document.createElement('div');
  overlay.className = 'cart-overlay';
  overlay.id = 'cart-overlay';
  overlay.onclick = (e) => { if (e.target === overlay) closeCart(); };

  const sidebar = document.createElement('div');
  sidebar.className = 'cart-sidebar';
  sidebar.id = 'cart-sidebar';
  overlay.appendChild(sidebar);
  document.body.appendChild(overlay);

  renderCartSidebar();
  cart.subscribe(() => { if (document.getElementById('cart-overlay')) renderCartSidebar(); });
}

function closeCart() {
  const overlay = document.getElementById('cart-overlay');
  if (overlay) overlay.remove();
}

let cartView = 'cart'; // 'cart' | 'order-form' | 'confirm'
let lastOrderId = null;

function renderCartSidebar() {
  const sidebar = document.getElementById('cart-sidebar');
  if (!sidebar) return;

  if (cartView === 'confirm') {
    sidebar.innerHTML = `
      <div class="cart-header">
        <h2>Order Placed! 🎉</h2>
        <button class="cart-close" onclick="closeCart()">✕</button>
      </div>
      <div class="cart-items">
        <div class="order-confirm">
          <div class="confirm-icon">✅</div>
          <h3>Thank You!</h3>
          <p>Your order has been received and is being prepared.</p>
          <div class="order-id-display">${lastOrderId}</div>
          <p style="font-size:0.8rem;color:var(--text-muted)">Please save your order ID for reference</p>
        </div>
      </div>
      <div class="cart-footer" style="flex-direction:column;gap:10px">
        <button class="btn-primary w-full" onclick="generateOrderReceipt(lastOrderId)">📄 Download Receipt</button>
        <button class="btn-ghost w-full" onclick="closeCart();cartView='cart';">Done</button>
      </div>`;
    return;
  }

  if (cartView === 'order-form') {
    renderOrderForm(sidebar);
    return;
  }

  // Default cart view
  const items = cart.getItems();
  sidebar.innerHTML = `
    <div class="cart-header">
      <h2>🛒 Your Cart</h2>
      <button class="cart-close" onclick="closeCart()">✕</button>
    </div>
    <div class="cart-items" id="cart-items-list">
      ${items.length === 0
      ? `<div class="cart-empty"><span class="empty-icon">🛒</span><p>Your cart is empty</p><p style="font-size:0.8rem;color:var(--text-muted);margin-top:4px">Add some items from the menu</p></div>`
      : items.map(renderCartItem).join('')}
    </div>
    ${items.length > 0 ? `
    <div class="cart-footer">
      <div class="cart-total">
        <span>Total</span>
        <span class="cart-total-price">${formatCurrency(cart.getTotal())}</span>
      </div>
      <button class="btn-primary w-full" onclick="cartView='order-form';renderCartSidebar();">Checkout →</button>
    </div>` : ''}`;
}

function renderCartItem(item) {
  return `
  <div class="cart-item" id="cart-item-${item.id}">
    <span class="cart-item-emoji">${item.emoji}</span>
    <div class="cart-item-info">
      <div class="cart-item-name">${item.name}</div>
      <div class="cart-item-price">${formatCurrency(item.price)} each</div>
      <div class="cart-item-controls">
        <button class="qty-btn" onclick="cart.update(${item.id}, ${item.qty - 1})">−</button>
        <span class="qty-display">${item.qty}</span>
        <button class="qty-btn" onclick="cart.update(${item.id}, ${item.qty + 1})">+</button>
        <span style="margin-left:auto;color:var(--amber);font-weight:600;font-size:0.9rem">${formatCurrency(item.price * item.qty)}</span>
      </div>
    </div>
    <button class="cart-remove" onclick="cart.remove(${item.id})">✕</button>
  </div>`;
}

function renderOrderForm(sidebar) {
  sidebar.innerHTML = `
    <div class="cart-header">
      <h2>📋 Your Details</h2>
      <button class="cart-close" onclick="closeCart();cartView='cart';">✕</button>
    </div>
    <div class="cart-items">
      <div class="order-form">
        <button class="form-back" onclick="cartView='cart';renderCartSidebar();">← Back to Cart</button>
        <h3>Complete Your Order</h3>
        <div class="form-group">
          <label>Full Name *</label>
          <input type="text" class="form-input" id="order-name" placeholder="e.g. Alice Johnson" />
        </div>
        <div class="form-group">
          <label>Phone Number * <span id="phone-len-hint" style="color:var(--text-muted);font-size:.72rem;float:right">0 / 10</span></label>
          <input type="tel" class="form-input" id="order-phone" placeholder="10-digit mobile number"
            maxlength="10" inputmode="numeric"
            oninput="this.value=this.value.replace(/[^0-9]/g,'');document.getElementById('phone-len-hint').textContent=this.value.length+' / 10';document.getElementById('phone-len-hint').style.color=this.value.length===10?'var(--success)':'var(--text-muted)'" />
        </div>
        <div class="form-group">
          <label>Order Type</label>
          <div class="form-radio-group">
            <div class="form-radio selected" id="type-dine" onclick="selectOrderType('dine-in')">🪑 Dine-In</div>
            <div class="form-radio" id="type-take" onclick="selectOrderType('takeaway')">🥡 Takeaway</div>
          </div>
        </div>
        <div style="height:1px;background:var(--brown-border);margin:16px 0"></div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:8px">Order Summary</div>
        ${cart.getItems().map(i => `
          <div style="display:flex;justify-content:space-between;font-size:0.85rem;padding:4px 0;color:var(--text-secondary)">
            <span>${i.name} × ${i.qty}</span>
            <span style="color:var(--amber)">${formatCurrency(i.price * i.qty)}</span>
          </div>`).join('')}
        <div style="display:flex;justify-content:space-between;font-weight:700;padding:10px 0;border-top:1px solid var(--brown-border);margin-top:8px">
          <span>Total</span>
          <span style="color:var(--amber)">${formatCurrency(cart.getTotal())}</span>
        </div>
      </div>
    </div>
    <div class="cart-footer">
      <button class="btn-primary w-full" onclick="submitOrder()">Place Order 🎉</button>
    </div>`;
}

let selectedOrderType = 'dine-in';
function selectOrderType(type) {
  selectedOrderType = type;
  document.getElementById('type-dine')?.classList.toggle('selected', type === 'dine-in');
  document.getElementById('type-take')?.classList.toggle('selected', type === 'takeaway');
}

function submitOrder() {
  const name = document.getElementById('order-name')?.value.trim();
  const phone = document.getElementById('order-phone')?.value.trim();
  if (!name) { showToast('Please enter your full name', 'error'); return; }
  if (!/^[0-9]{10}$/.test(phone)) { showToast('Please enter a valid 10-digit phone number', 'error'); document.getElementById('order-phone')?.focus(); return; }
  const order = ordersManager.add({
    customerName: name, phone, type: selectedOrderType,
    table: tableNumber || null,   // ← from QR code URL (?table=5)
    items: cart.getItems().map(i => ({ ...i })),
    total: cart.getTotal(),
    status: 'pending',
  });
  lastOrderId = order.id;
  cart.clear();
  cartView = 'confirm';
  renderCartSidebar();
  // Auto-open receipt PDF immediately
  setTimeout(() => generateOrderReceipt(order), 400);
}

// ===== CUSTOMER ORDER RECEIPT =====
function generateOrderReceipt(orderOrId) {
  const order = (typeof orderOrId === 'string')
    ? ordersManager.getAll().find(o => o.id === orderOrId)
    : orderOrId;
  if (!order) return;

  const now = new Date(order.timestamp || Date.now());
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const itemRows = order.items.map((item, i) =>
    `<tr>
      <td>${i + 1}</td>
      <td>${item.emoji} ${item.name}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:center">&#8377;${Math.round(item.price)}</td>
      <td style="text-align:right;color:#92400e;font-weight:600">&#8377;${Math.round(item.price * item.qty)}</td>
    </tr>`
  ).join('');

  const typeLabel = order.type === 'dine-in'
    ? `Dine-In${order.table ? ' - Table ' + order.table : ''}`
    : 'Takeaway';

  const win = window.open('', '_blank', 'width=520,height=740');
  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Order Receipt - ${order.id}</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Segoe UI',Arial,sans-serif; background:#fff; color:#1a1a1a; padding:28px 24px; max-width:480px; margin:0 auto; }
    .rcp-head { text-align:center; margin-bottom:20px; }
    .rcp-logo { font-size:2.8rem; margin-bottom:6px; }
    .rcp-brand { font-size:1.45rem; font-weight:700; letter-spacing:.03em; color:#92400e; }
    .rcp-tagline { font-size:.75rem; color:#888; margin-bottom:14px; }
    .rcp-badge { display:inline-block; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; border-radius:999px; padding:4px 18px; font-size:.8rem; font-weight:600; margin-bottom:14px; }
    .rcp-divider { border:none; border-top:1.5px dashed #d1d5db; margin:14px 0; }
    .rcp-order-id { font-family:monospace; font-size:1.1rem; font-weight:700; color:#d97706; background:#fef3c7; border:1px solid #fcd34d; border-radius:8px; padding:9px 16px; text-align:center; margin:12px 0; letter-spacing:.05em; }
    .rcp-meta { display:flex; justify-content:space-between; font-size:.79rem; color:#555; margin:4px 0; }
    .rcp-meta strong { color:#222; }
    table { width:100%; border-collapse:collapse; font-size:.83rem; margin:12px 0; }
    thead tr { background:#f9fafb; border-bottom:2px solid #e5e7eb; }
    th { padding:7px 8px; text-align:left; font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:#6b7280; }
    td { padding:7px 8px; border-bottom:1px solid #f3f4f6; color:#374151; }
    td:first-child { color:#9ca3af; font-size:.75rem; }
    tbody tr:last-child td { border-bottom:none; }
    .rcp-total { display:flex; justify-content:space-between; align-items:center; background:#fef3c7; border:1px solid #fcd34d; border-radius:10px; padding:10px 14px; margin-top:8px; font-weight:700; font-size:1.05rem; }
    .rcp-total span:last-child { color:#92400e; font-size:1.15rem; }
    .rcp-footer { text-align:center; margin-top:22px; padding-top:14px; border-top:1.5px dashed #d1d5db; }
    .rcp-thank { font-size:1rem; font-weight:700; color:#374151; margin-bottom:6px; }
    .rcp-show { font-size:.82rem; color:#d97706; font-weight:600; margin-top:8px; background:#fef3c7; border-radius:8px; padding:7px 14px; display:inline-block; }
    .rcp-note { font-size:.72rem; color:#9ca3af; margin-top:8px; }
    @media print { body { padding:8px; } @page { margin:8mm; size:A5 portrait; } }
  </style>
</head>
<body>
  <div class="rcp-head">
    <div class="rcp-logo">&#9749;</div>
    <div class="rcp-brand">Cafe De Trapeza</div>
    <div class="rcp-tagline">Artisan Brews &amp; Handcrafted Cuisine</div>
    <div class="rcp-badge">&#10003; Order Confirmed</div>
  </div>

  <div class="rcp-order-id">${order.id}</div>

  <div class="rcp-meta"><span><strong>Customer:</strong> ${order.customerName}</span><span><strong>Phone:</strong> ${order.phone}</span></div>
  <div class="rcp-meta"><span><strong>Date:</strong> ${dateStr}</span><span><strong>Time:</strong> ${timeStr}</span></div>
  <div class="rcp-meta" style="margin-top:3px"><span><strong>Order Type:</strong> ${typeLabel}</span></div>

  <hr class="rcp-divider">

  <table>
    <thead><tr><th>#</th><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:center">Rate</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${itemRows}</tbody>
  </table>

  <div class="rcp-total">
    <span>Order Total</span>
    <span>&#8377;${Math.round(order.total)}</span>
  </div>

  <div class="rcp-footer">
    <div class="rcp-thank">Thank you for your order! &#128591;</div>
    <div class="rcp-show">&#128203; Please show this receipt when collecting your order</div>
    <div class="rcp-note">This is a computer-generated receipt. No signature required.</div>
  </div>
</body>
</html>`);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 600);
}

// ===== MODALS =====
function openModal(html) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.innerHTML = `<div class="modal">${html}</div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}
function closeModal() {
  const m = document.getElementById('modal-overlay');
  if (m) m.remove();
}

// ===== ORDER DETAIL MODAL =====
function openOrderDetail(orderId) {
  const order = ordersManager.getAll().find(o => o.id === orderId);
  if (!order) return;
  openModal(`
    <div class="modal-header">
      <h2>Order ${order.id}</h2>
      <button class="cart-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <div class="order-detail-section">
        <h4>Customer Info</h4>
        <div class="order-detail-row"><span>Name</span><span>${order.customerName}</span></div>
        <div class="order-detail-row"><span>Phone</span><span>${order.phone}</span></div>
        <div class="order-detail-row"><span>Type</span><span style="text-transform:capitalize">${order.type}</span></div>
        ${order.table ? `<div class="order-detail-row"><span>Table</span><span>🪑 Table ${order.table}</span></div>` : ''}
        <div class="order-detail-row"><span>Date</span><span>${formatDateTime(order.timestamp)}</span></div>
      </div>
      <div class="order-detail-section">
        <h4>Items Ordered</h4>
        ${order.items.map(i => `
          <div class="order-detail-row">
            <span>${i.emoji} ${i.name} × ${i.qty}</span>
            <span>${formatCurrency(i.price * i.qty)}</span>
          </div>`).join('')}
        <div class="order-total-row"><span>Total</span><span class="price">${formatCurrency(order.total)}</span></div>
      </div>
      <div class="order-detail-section">
        <h4>Update Status</h4>
        <select class="status-select" id="status-select-${order.id}" onchange="updateOrderStatus('${order.id}',this.value)">
          ${['pending', 'preparing', 'completed', 'cancelled'].map(s =>
    `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
  ).join('')}
        </select>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn-ghost" onclick="closeModal()">Close</button>
      ${order.status === 'completed' ? `<button class="btn-primary" onclick="closeModal();setTimeout(()=>openBillModal('${order.id}'),100)" style="display:flex;align-items:center;gap:6px">🧾 Print Bill</button>` : ''}
    </div>`);
}

function updateOrderStatus(orderId, status) {
  ordersManager.updateStatus(orderId, status);
  showToast(`Order ${orderId} marked as ${status}`, 'success');
  closeModal();
  // Refresh whichever admin panel is currently visible
  const op = document.getElementById('admin-orders-page');
  if (op && op.style.display !== 'none' && op.innerHTML) renderAdminOrders();
  const dp = document.getElementById('admin-dashboard-page');
  if (dp && dp.style.display !== 'none' && dp.innerHTML) renderAdminDashboard();
  // Auto-open bill if order just completed
  if (status === 'completed') {
    setTimeout(() => openBillModal(orderId), 300);
  }
}

// ===== GST BILL MODAL =====
const GST_RATE = 0.18; // 18% GST (9% CGST + 9% SGST)

function openBillModal(orderId) {
  const order = ordersManager.getAll().find(o => o.id === orderId);
  if (!order) return;

  const subtotal = order.items.reduce((s, i) => s + i.price * i.qty, 0);
  const cgst = subtotal * (GST_RATE / 2);
  const sgst = subtotal * (GST_RATE / 2);
  const grandTotal = subtotal + cgst + sgst;

  const now = new Date();
  const billNo = `BILL-${order.id.replace('ORD-', '')}`;
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  openModal(`
    <div class="modal-header bill-modal-header">
      <h2>🧾 Generate Bill</h2>
      <button class="cart-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body" style="padding:0">
      <div class="bill-wrapper" id="bill-printable">
        <!-- Bill Header -->
        <div class="bill-head">
          <div class="bill-logo">☕</div>
          <div class="bill-brand">Cafe De Trapeza</div>
          <div class="bill-tagline">Artisan Brews &amp; Handcrafted Cuisine</div>
          <div class="bill-address">123, Coffee Lane, Mumbai – 400001 | GSTIN: 27AABCC1234D1Z5</div>
          <div class="bill-divider"></div>
          <div class="bill-meta-row">
            <span><strong>Bill No:</strong> ${billNo}</span>
            <span><strong>Date:</strong> ${dateStr}, ${timeStr}</span>
          </div>
          <div class="bill-meta-row">
            <span><strong>Customer:</strong> ${order.customerName}</span>
            <span><strong>Phone:</strong> ${order.phone}</span>
          </div>
          <div class="bill-meta-row">
            <span><strong>Order ID:</strong> ${order.id}</span>
            <span><strong>Type:</strong> ${order.type.charAt(0).toUpperCase() + order.type.slice(1)}${order.table ? ` · Table ${order.table}` : ''}</span>
          </div>
        </div>

        <!-- Items Table -->
        <div class="bill-items-section">
          <table class="bill-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate (₹)</th>
                <th>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map((item, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${item.emoji} ${item.name}</td>
                <td>${item.qty}</td>
                <td>${Math.round(item.price)}</td>
                <td>${Math.round(item.price * item.qty)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <!-- Totals -->
        <div class="bill-totals">
          <div class="bill-total-row">
            <span>Subtotal</span>
            <span>₹${Math.round(subtotal)}</span>
          </div>
          <div class="bill-total-row gst-row">
            <span>CGST (9%)</span>
            <span>₹${cgst.toFixed(2)}</span>
          </div>
          <div class="bill-total-row gst-row">
            <span>SGST (9%)</span>
            <span>₹${sgst.toFixed(2)}</span>
          </div>
          <div class="bill-divider"></div>
          <div class="bill-total-row grand-total-row">
            <span>Grand Total</span>
            <span>₹${Math.round(grandTotal)}</span>
          </div>
        </div>

        <!-- Footer -->
        <div class="bill-footer">
          <div class="bill-thank">Thank you for dining with us! 🙏</div>
          <div class="bill-note">This is a computer-generated bill. No signature required.</div>
          <div class="bill-gst-note">*GST @18% included (CGST 9% + SGST 9%)</div>
        </div>
      </div>
    </div>
    <div class="modal-footer bill-modal-footer">
      <button class="btn-ghost" onclick="closeModal()">Close</button>
      <button class="btn-primary" onclick="printBill()" style="display:flex;align-items:center;gap:8px">
        🖨️ Print Bill
      </button>
    </div>`);
}

function printBill() {
  const billEl = document.getElementById('bill-printable');
  if (!billEl) return;
  const printWin = window.open('', '_blank', 'width=420,height=700');
  printWin.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Bill – Cafe De Trapeza</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; background:#fff; color:#111; padding:24px; }
        .bill-head { text-align:center; margin-bottom:16px; }
        .bill-logo { font-size:2.5rem; margin-bottom:4px; }
        .bill-brand { font-size:1.4rem; font-weight:700; letter-spacing:.04em; }
        .bill-tagline { font-size:.78rem; color:#666; margin-bottom:4px; }
        .bill-address { font-size:.72rem; color:#888; margin-bottom:12px; }
        .bill-divider { border-top:1px dashed #bbb; margin:10px 0; }
        .bill-meta-row { display:flex; justify-content:space-between; font-size:.78rem; padding:2px 0; color:#333; }
        .bill-items-section { margin:12px 0; }
        .bill-table { width:100%; border-collapse:collapse; font-size:.82rem; }
        .bill-table th { background:#f4f4f4; padding:6px 8px; text-align:left; font-weight:600; border-bottom:2px solid #ddd; }
        .bill-table td { padding:5px 8px; border-bottom:1px solid #eee; }
        .bill-table th:last-child, .bill-table td:last-child { text-align:right; }
        .bill-table th:nth-child(3), .bill-table td:nth-child(3), .bill-table th:nth-child(4), .bill-table td:nth-child(4) { text-align:center; }
        .bill-totals { margin-top:8px; border-top:1px solid #ddd; padding-top:8px; }
        .bill-total-row { display:flex; justify-content:space-between; padding:3px 8px; font-size:.85rem; }
        .gst-row { color:#555; font-size:.8rem; }
        .grand-total-row { font-weight:700; font-size:1rem; padding:8px; background:#f9f6f0; border-radius:6px; margin-top:4px; }
        .bill-footer { text-align:center; margin-top:20px; font-size:.75rem; color:#888; }
        .bill-thank { font-size:.95rem; font-weight:600; color:#333; margin-bottom:4px; }
        .bill-gst-note { font-size:.7rem; color:#aaa; margin-top:4px; }
        @media print { body { padding:0 8px; } @page { margin:8mm; } }
      </style>
    </head>
    <body>${billEl.innerHTML}</body>
    </html>`);
  printWin.document.close();
  printWin.focus();
  setTimeout(() => { printWin.print(); printWin.close(); }, 500);
}

// ===== EXPORT XLSX (SheetJS) =====
function downloadXLSX(filename, rows, headers) {
  const wsData = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  // Auto column widths
  ws['!cols'] = headers.map((h, i) => ({
    wch: Math.min(Math.max(h.length, ...rows.map(r => String(r[i] ?? '').length)) + 4, 42)
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, filename);
}

function exportCSV(type) {
  const orders = ordersManager.getAll();
  if (type === 'all-orders') {
    const headers = ['Order ID', 'Date & Time', 'Customer', 'Phone', 'Type', 'Table', 'Items', 'Total (₹)', 'Status'];
    const rows = orders.map(o => [
      o.id, formatDateTime(o.timestamp), o.customerName, o.phone,
      o.type, o.table ? `Table ${o.table}` : '—', o.items.length, Math.round(o.total), o.status
    ]);
    downloadXLSX('cafe-de-trapeza-orders.xlsx', rows, headers);

  } else if (type === 'daily-summary') {
    const byDay = {};
    orders.forEach(o => {
      const d = new Date(o.timestamp).toLocaleDateString('en-IN');
      byDay[d] = byDay[d] || { orders: 0, revenue: 0 };
      byDay[d].orders++;
      byDay[d].revenue += o.total;
    });
    const headers = ['Date', 'Total Orders', 'Revenue (₹)'];
    const rows = Object.entries(byDay).map(([d, v]) => [d, v.orders, Math.round(v.revenue)]);
    downloadXLSX('cafe-de-trapeza-daily-summary.xlsx', rows, headers);

  } else if (type === 'menu-items') {
    const headers = ['ID', 'Name', 'Category', 'Price (₹)', 'Vegetarian', 'Specialty', 'Best Seller', 'Available'];
    const rows = menuManager.getAll().map(i => [
      i.id, i.name,
      CATEGORIES.find(c => c.id === i.category)?.name || i.category,
      Math.round(i.price),
      i.vegetarian ? 'Yes' : 'No', i.specialty ? 'Yes' : 'No',
      i.bestSeller ? 'Yes' : 'No', i.available ? 'Yes' : 'No'
    ]);
    downloadXLSX('cafe-de-trapeza-menu.xlsx', rows, headers);

  } else if (type === 'best-sellers') {
    const counts = {};
    orders.forEach(o => o.items.forEach(i => { counts[i.name] = (counts[i.name] || 0) + i.qty; }));
    const headers = ['Rank', 'Item Name', 'Quantity Sold'];
    const rows = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([n, q], idx) => [idx + 1, n, q]);
    downloadXLSX('cafe-de-trapeza-best-sellers.xlsx', rows, headers);
  }
  closeExportMenu();
  showToast('Excel file downloaded ✅', 'success');
}

function toggleExportMenu() {
  const menu = document.getElementById('export-dropdown-menu');
  if (menu) { menu.classList.toggle('hidden'); }
}
function closeExportMenu() {
  const menu = document.getElementById('export-dropdown-menu');
  if (menu) menu.classList.add('hidden');
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.export-dropdown')) closeExportMenu();
});

// ===== MENU ITEM FORM (Admin) =====
function openMenuItemForm(itemId = null) {
  const item = itemId ? menuManager.getAll().find(i => i.id === itemId) : null;
  const isEdit = !!item;
  const catOptions = CATEGORIES.map(c => `<option value="${c.id}" ${item?.category === c.id ? 'selected' : ''}>${c.emoji} ${c.name}</option>`).join('');

  openModal(`
    <div class="modal-header">
      <h2>${isEdit ? 'Edit' : 'Add New'} Menu Item</h2>
      <button class="cart-close" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      ${!isEdit ? `
      <div class="form-group">
        <label>Item Name *</label>
        <input type="text" class="form-input" id="fi-name" placeholder="e.g. Vanilla Latte" value="${item?.name || ''}" />
      </div>
      <div class="form-group">
        <label>Emoji (optional)</label>
        <input type="text" class="form-input" id="fi-emoji" placeholder="e.g. ☕" value="${item?.emoji || '🍽️'}" maxlength="4" style="font-size:1.2rem" />
      </div>
      <div class="form-group">
        <label>Description</label>
        <input type="text" class="form-input" id="fi-desc" placeholder="Brief description" value="${item?.description || ''}" />
      </div>
      ` : ''}
      <div class="form-group">
        <label>Price ($) *</label>
        <input type="number" class="form-input" id="fi-price" step="0.01" min="0" placeholder="0.00" value="${item?.price?.toFixed(2) || ''}" />
      </div>
      ${!isEdit ? `
      <div class="form-group">
        <label>Category *</label>
        <select class="form-input filter-select" id="fi-cat" style="width:100%">${catOptions}</select>
      </div>
      <div class="form-group">
        <label style="margin-bottom:10px">Properties</label>
        <div class="checkbox-group">
          <label class="checkbox-item"><input type="checkbox" id="fi-veg" ${item?.vegetarian ? 'checked' : ''}> <label for="fi-veg">🌿 Vegetarian</label></label>
          <label class="checkbox-item"><input type="checkbox" id="fi-spec" ${item?.specialty ? 'checked' : ''}> <label for="fi-spec">★ Specialty</label></label>
          <label class="checkbox-item"><input type="checkbox" id="fi-best" ${item?.bestSeller ? 'checked' : ''}> <label for="fi-best">🔥 Best Seller</label></label>
        </div>
      </div>
      ` : ''}
    </div>
    <div class="modal-footer">
      <button class="btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn-primary" onclick="saveMenuItem(${itemId || 'null'})">
        ${isEdit ? 'Save Changes' : 'Add Item'}
      </button>
    </div>`);
}

function saveMenuItem(itemId) {
  const price = parseFloat(document.getElementById('fi-price')?.value);
  if (!price || price <= 0) { showToast('Please enter a valid price', 'error'); return; }

  if (itemId) {
    // Edit – price only
    menuManager.update(itemId, { price });
    showToast('Item updated successfully', 'success');
  } else {
    const name = document.getElementById('fi-name')?.value.trim();
    const emoji = document.getElementById('fi-emoji')?.value.trim() || '🍽️';
    const description = document.getElementById('fi-desc')?.value.trim();
    const category = document.getElementById('fi-cat')?.value;
    if (!name || !category) { showToast('Name and category are required', 'error'); return; }
    menuManager.add({
      name, price, category, emoji,
      description: description || name,
      vegetarian: document.getElementById('fi-veg')?.checked || false,
      specialty: document.getElementById('fi-spec')?.checked || false,
      bestSeller: document.getElementById('fi-best')?.checked || false,
    });
    showToast('Item added successfully', 'success');
  }
  closeModal();
  if (document.getElementById('admin-menu-page')) renderAdminMenu();
}

function deleteMenuItem(itemId) {
  const item = menuManager.getAll().find(i => i.id === itemId);
  if (!item) return;
  if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
  menuManager.delete(itemId);
  showToast(`${item.name} deleted`, 'info');
  renderAdminMenu();
}

function toggleMenuItemAvail(itemId) {
  menuManager.toggleAvail(itemId);
  renderAdminMenu();
}
