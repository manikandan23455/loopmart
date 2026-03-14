let editingProductId = null;

const loadSellerStats = async () => {
  try {
    const products = await fetchAPI('/products/seller/my-products');
    const approved = products.filter(p => p.status === 'approved').length;
    const pending = products.filter(p => p.status === 'pending').length;

    const totalEl = document.getElementById('total-products');
    const approvedEl = document.getElementById('approved-products');
    const pendingEl = document.getElementById('pending-products');
    if (totalEl) totalEl.textContent = products.length;
    if (approvedEl) approvedEl.textContent = approved;
    if (pendingEl) pendingEl.textContent = pending;

    renderProductsTable(products);
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const renderProductsTable = (products) => {
  const tbody = document.getElementById('products-tbody');
  if (!tbody) return;

  if (products.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">No products yet. Add your first product!</td></tr>';
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td>${p.title}</td>
      <td>${p.category ? p.category.name : 'N/A'}</td>
      <td>${formatCurrency(p.price)}</td>
      <td>${p.stock}</td>
      <td><span class="badge badge-${p.status === 'approved' ? 'success' : p.status === 'pending' ? 'warning' : 'error'}">${p.status}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="editProduct('${p._id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p._id}')">Delete</button>
      </td>
    </tr>
  `).join('');
};

const loadCategories = async () => {
  try {
    const categories = await fetchAPI('/categories');
    const select = document.getElementById('product-category');
    if (select) {
      select.innerHTML = '<option value="">Select Category</option>' +
        categories.map(c => `<option value="${c._id}">${c.name}</option>`).join('');
    }
  } catch (error) {
    console.error('Failed to load categories');
  }
};

const openModal = () => {
  const modal = document.getElementById('product-modal');
  if (modal) modal.style.display = 'flex';
  const titleEl = document.getElementById('modal-title');
  if (titleEl) titleEl.textContent = editingProductId ? 'Edit Product' : 'Add New Product';
};

const closeModal = () => {
  const modal = document.getElementById('product-modal');
  if (modal) modal.style.display = 'none';
  const form = document.getElementById('product-form');
  if (form) form.reset();
  editingProductId = null;
};

const editProduct = async (id) => {
  try {
    const product = await fetchAPI(`/products/${id}`);
    editingProductId = id;
    document.getElementById('product-title').value = product.title;
    document.getElementById('product-description').value = product.description;
    document.getElementById('product-price').value = product.price;
    document.getElementById('product-stock').value = product.stock;
    document.getElementById('product-condition').value = product.condition;
    document.getElementById('product-category').value = product.category ? product.category._id : '';
    openModal();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const deleteProduct = async (id) => {
  if (!confirm('Are you sure you want to delete this product?')) return;
  try {
    await fetchAPI(`/products/${id}`, { method: 'DELETE' });
    showAlert('Product deleted successfully', 'success');
    loadSellerStats();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const productForm = document.getElementById('product-form');
if (productForm) {
  productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', document.getElementById('product-title').value);
    formData.append('description', document.getElementById('product-description').value);
    formData.append('price', document.getElementById('product-price').value);
    formData.append('stock', document.getElementById('product-stock').value);
    formData.append('condition', document.getElementById('product-condition').value);
    formData.append('category', document.getElementById('product-category').value);

    const imageFiles = document.getElementById('product-images').files;
    for (const file of imageFiles) {
      formData.append('images', file);
    }

    const btn = productForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      if (editingProductId) {
        await fetchAPI(`/products/${editingProductId}`, { method: 'PUT', body: formData });
        showAlert('Product updated successfully', 'success');
      } else {
        await fetchAPI('/products', { method: 'POST', body: formData });
        showAlert('Product submitted for approval', 'success');
      }
      closeModal();
      loadSellerStats();
    } catch (error) {
      showAlert(error.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Product';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const user = requireRole(['seller', 'admin']);
  if (!user) return;

  const welcomeEl = document.getElementById('seller-name');
  if (welcomeEl) welcomeEl.textContent = user.name;

  loadCategories();
  loadSellerStats();

  document.getElementById('add-product-btn')?.addEventListener('click', () => {
    editingProductId = null;
    openModal();
  });
  document.getElementById('close-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-modal')?.addEventListener('click', closeModal);
});
