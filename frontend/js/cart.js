const loadCart = async () => {
  const cartContainer = document.getElementById('cart-items');
  const summaryContainer = document.getElementById('cart-summary');
  if (!cartContainer) return;

  try {
    const cart = await fetchAPI('/cart');

    if (!cart.items || cart.items.length === 0) {
      cartContainer.innerHTML = `
        <div class="empty-state">
          <h3>Your cart is empty</h3>
          <p>Browse our products and add items to your cart</p>
          <a href="/products.html" class="btn btn-primary">Shop Now</a>
        </div>`;
      if (summaryContainer) summaryContainer.innerHTML = '';
      return;
    }

    let total = 0;
    cartContainer.innerHTML = cart.items.map(item => {
      if (!item.product) return '';
      const itemTotal = item.product.price * item.quantity;
      total += itemTotal;
      const image = item.product.images && item.product.images.length > 0 ? item.product.images[0] : '';
      const imgSrc = image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjZjNmNGY2Ii8+PC9zdmc+';
      return `
        <div class="cart-item" data-product-id="${item.product._id}">
          <img src="${imgSrc}" alt="${item.product.title}" class="cart-item-image"
            onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjZjNmNGY2Ii8+PC9zdmc+'">
          <div class="cart-item-info">
            <h4>${item.product.title}</h4>
            <p class="text-muted small">${formatCurrency(item.product.price)} each</p>
          </div>
          <div class="cart-item-controls">
            <button class="btn btn-outline btn-sm" onclick="updateQuantity('${item.product._id}', ${item.quantity - 1})">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="btn btn-outline btn-sm" onclick="updateQuantity('${item.product._id}', ${item.quantity + 1})">+</button>
          </div>
          <div class="cart-item-price">${formatCurrency(itemTotal)}</div>
          <button class="btn btn-danger btn-sm" onclick="removeFromCart('${item.product._id}')">Remove</button>
        </div>`;
    }).join('');

    if (summaryContainer) {
      summaryContainer.innerHTML = `
        <div class="card">
          <div class="card-body">
            <h3>Order Summary</h3>
            <div class="d-flex justify-content-between mb-2 mt-2">
              <span>Subtotal (${cart.items.length} items)</span>
              <strong>${formatCurrency(total)}</strong>
            </div>
            <div class="d-flex justify-content-between mb-2">
              <span>Shipping</span>
              <span class="text-success">Free</span>
            </div>
            <hr>
            <div class="d-flex justify-content-between mb-3">
              <strong>Total</strong>
              <strong class="price">${formatCurrency(total)}</strong>
            </div>
            <a href="/checkout.html" class="btn btn-primary btn-block">Proceed to Checkout</a>
            <a href="/products.html" class="btn btn-outline btn-block mt-2">Continue Shopping</a>
          </div>
        </div>`;
    }
  } catch (error) {
    cartContainer.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
  }
};

const updateQuantity = async (productId, quantity) => {
  if (quantity < 1) {
    await removeFromCart(productId);
    return;
  }
  try {
    await fetchAPI('/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity })
    });
    loadCart();
    updateCartCount();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

const removeFromCart = async (productId) => {
  try {
    await fetchAPI(`/cart/${productId}`, { method: 'DELETE' });
    showAlert('Item removed from cart', 'success');
    loadCart();
    updateCartCount();
  } catch (error) {
    showAlert(error.message, 'error');
  }
};

// Checkout form handler
const checkoutForm = document.getElementById('checkout-form');
if (checkoutForm) {
  const loadCheckoutSummary = async () => {
    try {
      const cart = await fetchAPI('/cart');
      const summaryEl = document.getElementById('checkout-summary');
      if (!cart.items || cart.items.length === 0) {
        window.location.href = '/cart.html';
        return;
      }
      let total = 0;
      let html = '';
      cart.items.forEach(item => {
        if (!item.product) return;
        const itemTotal = item.product.price * item.quantity;
        total += itemTotal;
        html += `<div class="d-flex justify-content-between mb-1">
          <span>${item.product.title} x${item.quantity}</span>
          <strong>${formatCurrency(itemTotal)}</strong>
        </div>`;
      });
      html += `<hr><div class="d-flex justify-content-between"><strong>Total</strong><strong class="price">${formatCurrency(total)}</strong></div>`;
      if (summaryEl) summaryEl.innerHTML = html;
    } catch (e) {}
  };

  loadCheckoutSummary();

  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const shippingAddress = document.getElementById('shipping-address').value;
    const paymentMethod = document.getElementById('payment-method').value;
    const btn = checkoutForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Placing Order...';
    try {
      const order = await fetchAPI('/orders', {
        method: 'POST',
        body: JSON.stringify({ shippingAddress, paymentMethod })
      });
      showAlert('Order placed successfully!', 'success');
      setTimeout(() => window.location.href = '/products.html', 2000);
    } catch (error) {
      showAlert(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Place Order';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user) {
    window.location.href = '/login.html';
    return;
  }
  if (document.getElementById('cart-items')) {
    loadCart();
    updateCartCount();
  }
});
