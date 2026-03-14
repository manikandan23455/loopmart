let currentPage = 1;
let currentFilters = {};

const loadCategories = async () => {
  try {
    const categories = await fetchAPI('/categories');
    const select = document.getElementById('filter-category');
    if (select) {
      categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat._id;
        option.textContent = cat.name;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Failed to load categories:', error);
  }
};

const renderProductCard = (product) => {
  const image = product.images && product.images.length > 0 ? product.images[0] : '';
  const imgSrc = image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOWNhM2FmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+';
  return `
    <div class="card product-card">
      <img src="${imgSrc}" alt="${product.title}" class="card-img" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOWNhM2FmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+'">
      <div class="card-body">
        <span class="badge badge-${product.condition === 'new' ? 'success' : 'warning'}">${product.condition}</span>
        <h3 class="card-title mt-1">${product.title}</h3>
        <p class="card-text">${product.description.substring(0, 80)}${product.description.length > 80 ? '...' : ''}</p>
        <div class="d-flex justify-content-between align-items-center mt-2">
          <span class="price">${formatCurrency(product.price)}</span>
          <span class="text-muted small">Stock: ${product.stock}</span>
        </div>
        <div class="d-flex gap-1 mt-2">
          <a href="/product-detail.html?id=${product._id}" class="btn btn-outline btn-sm">Details</a>
          <button onclick="addToCart('${product._id}')" class="btn btn-primary btn-sm" ${product.stock < 1 ? 'disabled' : ''}>
            ${product.stock < 1 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  `;
};

const loadProducts = async (page = 1) => {
  const grid = document.getElementById('products-grid');
  const pagination = document.getElementById('pagination');
  if (!grid) return;

  grid.innerHTML = '<div class="loading">Loading products</div>';

  const params = new URLSearchParams({ page, limit: 12, ...currentFilters });

  try {
    const data = await fetchAPI(`/products?${params}`);
    if (data.products.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No products found</h3><p>Try adjusting your filters</p></div>';
      if (pagination) pagination.innerHTML = '';
      return;
    }
    grid.innerHTML = data.products.map(renderProductCard).join('');

    if (pagination && data.pages > 1) {
      let pages = '';
      for (let i = 1; i <= data.pages; i++) {
        pages += `<button class="btn ${i === data.page ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="loadProducts(${i})">${i}</button>`;
      }
      pagination.innerHTML = pages;
    } else if (pagination) {
      pagination.innerHTML = '';
    }
    currentPage = page;
  } catch (error) {
    grid.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
  }
};

const addToCart = async (productId) => {
  const user = getUser();
  if (!user) {
    window.location.href = '/login.html';
    return;
  }
  try {
    await fetchAPI('/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity: 1 })
    });
    showAlert('Product added to cart!', 'success');
    updateCartCount();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const updateCartCount = async () => {
  const user = getUser();
  if (!user) return;
  try {
    const cart = await fetchAPI('/cart');
    const countEl = document.getElementById('cart-count');
    if (countEl) countEl.textContent = cart.items ? cart.items.length : 0;
  } catch (e) {}
};

// Load product detail
const loadProductDetail = async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) return;

  try {
    const product = await fetchAPI(`/products/${id}`);

    document.title = `${product.title} - LoopMart`;
    const titleEl = document.getElementById('product-title');
    if (titleEl) titleEl.textContent = product.title;

    const priceEl = document.getElementById('product-price');
    if (priceEl) priceEl.textContent = formatCurrency(product.price);

    const descEl = document.getElementById('product-description');
    if (descEl) descEl.textContent = product.description;

    const conditionEl = document.getElementById('product-condition');
    if (conditionEl) conditionEl.textContent = product.condition;

    const stockEl = document.getElementById('product-stock');
    if (stockEl) stockEl.textContent = product.stock > 0 ? `${product.stock} available` : 'Out of stock';

    const sellerEl = document.getElementById('product-seller');
    if (sellerEl && product.seller) sellerEl.textContent = product.seller.name;

    const categoryEl = document.getElementById('product-category');
    if (categoryEl && product.category) categoryEl.textContent = product.category.name;

    const imgContainer = document.getElementById('product-images');
    if (imgContainer) {
      if (product.images && product.images.length > 0) {
        imgContainer.innerHTML = `<img src="${product.images[0]}" alt="${product.title}" class="main-image">`;
      } else {
        imgContainer.innerHTML = '<div class="no-image-placeholder">No Image Available</div>';
      }
    }

    const cartBtn = document.getElementById('add-to-cart-btn');
    if (cartBtn) {
      cartBtn.disabled = product.stock < 1;
      cartBtn.textContent = product.stock < 1 ? 'Out of Stock' : 'Add to Cart';
      cartBtn.onclick = () => addToCart(product._id);
    }
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

// Filter form handlers
const filterForm = document.getElementById('filter-form');
if (filterForm) {
  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    currentFilters = {
      q: document.getElementById('search-q')?.value || '',
      category: document.getElementById('filter-category')?.value || '',
      minPrice: document.getElementById('min-price')?.value || '',
      maxPrice: document.getElementById('max-price')?.value || '',
      sort: document.getElementById('sort-by')?.value || '',
      condition: document.getElementById('filter-condition')?.value || ''
    };
    Object.keys(currentFilters).forEach(k => !currentFilters[k] && delete currentFilters[k]);
    loadProducts(1);
  });

  document.getElementById('clear-filters')?.addEventListener('click', () => {
    filterForm.reset();
    currentFilters = {};
    loadProducts(1);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('products-grid')) {
    loadCategories();
    loadProducts();
    updateCartCount();
  }
  if (document.getElementById('product-title') && window.location.pathname.includes('product-detail')) {
    loadProductDetail();
    updateCartCount();
  }
});
