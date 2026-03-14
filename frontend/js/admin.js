const loadAdminStats = async () => {
  try {
    const stats = await fetchAPI('/admin/stats');
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('total-users', stats.totalUsers);
    set('total-products', stats.totalProducts);
    set('total-orders', stats.totalOrders);
    set('total-rentals', stats.totalRentals);
    set('total-bookings', stats.totalBookings || 0);
    set('total-revenue', formatCurrency(stats.revenue));
    set('pending-products', stats.pendingProducts);
    set('pending-rentals', stats.pendingRentals);
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const loadAdminUsers = async () => {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  try {
    const users = await fetchAPI('/admin/users');
    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge badge-${u.role === 'admin' ? 'error' : u.role === 'seller' ? 'warning' : 'primary'}">${u.role}</span></td>
        <td><span class="badge badge-${u.isActive ? 'success' : 'error'}">${u.isActive ? 'Active' : 'Inactive'}</span></td>
        <td>${formatDate(u.createdAt)}</td>
        <td>
          <button class="btn btn-${u.isActive ? 'danger' : 'success'} btn-sm"
            onclick="toggleUserStatus('${u._id}', ${!u.isActive})">
            ${u.isActive ? 'Deactivate' : 'Activate'}
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center">${error.message}</td></tr>`;
  }
};

const toggleUserStatus = async (userId, isActive) => {
  try {
    await fetchAPI(`/admin/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ isActive })
    });
    showAlert(`User ${isActive ? 'activated' : 'deactivated'} successfully`, 'success');
    loadAdminUsers();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const loadAdminProducts = async (status = '') => {
  const tbody = document.getElementById('products-tbody');
  if (!tbody) return;
  try {
    const url = status ? `/admin/products?status=${status}` : '/admin/products';
    const products = await fetchAPI(url);
    tbody.innerHTML = products.length === 0
      ? '<tr><td colspan="6" class="text-center">No products found</td></tr>'
      : products.map(p => `
        <tr>
          <td>${p.title}</td>
          <td>${p.seller ? p.seller.name : 'N/A'}</td>
          <td>${p.category ? p.category.name : 'N/A'}</td>
          <td>${formatCurrency(p.price)}</td>
          <td><span class="badge badge-${p.status === 'approved' ? 'success' : p.status === 'pending' ? 'warning' : 'error'}">${p.status}</span></td>
          <td>
            ${p.status === 'pending' ? `
              <button class="btn btn-success btn-sm" onclick="updateProductStatus('${p._id}', 'approved')">Approve</button>
              <button class="btn btn-danger btn-sm" onclick="updateProductStatus('${p._id}', 'rejected')">Reject</button>
            ` : `<span class="text-muted small">—</span>`}
          </td>
        </tr>
      `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center">${error.message}</td></tr>`;
  }
};

const updateProductStatus = async (productId, status) => {
  try {
    await fetchAPI(`/admin/products/${productId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showAlert(`Product ${status} successfully`, 'success');
    loadAdminProducts();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const loadAdminRentals = async (status = '') => {
  const tbody = document.getElementById('rentals-tbody');
  if (!tbody) return;
  try {
    const url = status ? `/admin/rentals?status=${status}` : '/admin/rentals';
    const rentals = await fetchAPI(url);
    tbody.innerHTML = rentals.length === 0
      ? '<tr><td colspan="5" class="text-center">No rental listings found</td></tr>'
      : rentals.map(r => `
        <tr>
          <td>${r.title}</td>
          <td>${r.owner ? r.owner.name : 'N/A'}</td>
          <td>${formatCurrency(r.pricePerDay)}/day</td>
          <td><span class="badge badge-${r.status === 'approved' ? 'success' : r.status === 'pending' ? 'warning' : 'error'}">${r.status}</span></td>
          <td>
            ${r.status === 'pending' ? `
              <button class="btn btn-success btn-sm" onclick="updateRentalStatus('${r._id}', 'approved')">Approve</button>
              <button class="btn btn-danger btn-sm" onclick="updateRentalStatus('${r._id}', 'rejected')">Reject</button>
            ` : `<span class="text-muted small">—</span>`}
          </td>
        </tr>
      `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center">${error.message}</td></tr>`;
  }
};

const updateRentalStatus = async (rentalId, status) => {
  try {
    await fetchAPI(`/admin/rentals/${rentalId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showAlert(`Rental ${status} successfully`, 'success');
    loadAdminRentals();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const loadAdminTransactions = async () => {
  const ordersTbody = document.getElementById('orders-tbody');
  const bookingsTbody = document.getElementById('bookings-tbody');

  if (ordersTbody) {
    try {
      const orders = await fetchAPI('/admin/orders');
      ordersTbody.innerHTML = orders.length === 0
        ? '<tr><td colspan="6" class="text-center">No orders found</td></tr>'
        : orders.map(o => `
          <tr>
            <td class="small text-muted">${o._id.substring(0, 8)}…</td>
            <td>${o.buyer ? o.buyer.name : 'N/A'}</td>
            <td>${formatCurrency(o.totalAmount)}</td>
            <td><span class="badge badge-${o.orderStatus === 'delivered' ? 'success' : o.orderStatus === 'cancelled' ? 'error' : 'warning'}">${o.orderStatus}</span></td>
            <td><span class="badge badge-${o.paymentStatus === 'paid' ? 'success' : 'warning'}">${o.paymentStatus}</span></td>
            <td>${formatDate(o.createdAt)}</td>
          </tr>
        `).join('');
    } catch (error) {
      ordersTbody.innerHTML = `<tr><td colspan="6" class="text-center">${error.message}</td></tr>`;
    }
  }

  if (bookingsTbody) {
    try {
      const bookings = await fetchAPI('/admin/bookings');
      bookingsTbody.innerHTML = bookings.length === 0
        ? '<tr><td colspan="6" class="text-center">No bookings found</td></tr>'
        : bookings.map(b => `
          <tr>
            <td class="small text-muted">${b._id.substring(0, 8)}…</td>
            <td>${b.renter ? b.renter.name : 'N/A'}</td>
            <td>${b.rentalListing ? b.rentalListing.title : 'N/A'}</td>
            <td>${formatCurrency(b.totalPrice)}</td>
            <td><span class="badge badge-${b.status === 'returned' ? 'success' : b.status === 'cancelled' ? 'error' : 'warning'}">${b.status}</span></td>
            <td>${formatDate(b.createdAt)}</td>
          </tr>
        `).join('');
    } catch (error) {
      bookingsTbody.innerHTML = `<tr><td colspan="6" class="text-center">${error.message}</td></tr>`;
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const user = requireRole('admin');
  if (!user) return;

  if (document.getElementById('total-users')) loadAdminStats();
  if (document.getElementById('users-tbody')) loadAdminUsers();
  if (document.getElementById('products-tbody') && document.querySelector('[data-page="admin-products"]')) loadAdminProducts();
  if (document.getElementById('rentals-tbody') && document.querySelector('[data-page="admin-rentals"]')) loadAdminRentals();
  if (document.getElementById('orders-tbody') || document.getElementById('bookings-tbody')) loadAdminTransactions();

  document.querySelectorAll('[data-status-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-status-filter]').forEach(b => b.classList.remove('btn-primary'));
      btn.classList.add('btn-primary');
      const status = btn.dataset.statusFilter;
      const page = document.querySelector('[data-page]')?.dataset.page;
      if (page === 'admin-products') loadAdminProducts(status);
      else if (page === 'admin-rentals') loadAdminRentals(status);
    });
  });
});
