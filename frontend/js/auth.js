const updateNavbar = () => {
  const user = getUser();
  const navAuth = document.getElementById('nav-auth');
  const navUser = document.getElementById('nav-user');
  const navSeller = document.getElementById('nav-seller');
  const navAdmin = document.getElementById('nav-admin');

  if (user) {
    if (navAuth) navAuth.style.display = 'none';
    if (navUser) {
      navUser.style.display = 'flex';
      const nameEl = document.getElementById('nav-user-name');
      if (nameEl) nameEl.textContent = user.name;
    }
    if (navSeller) navSeller.style.display = user.role === 'seller' || user.role === 'admin' ? 'block' : 'none';
    if (navAdmin) navAdmin.style.display = user.role === 'admin' ? 'block' : 'none';
  } else {
    if (navAuth) navAuth.style.display = 'flex';
    if (navUser) navUser.style.display = 'none';
    if (navSeller) navSeller.style.display = 'none';
    if (navAdmin) navAdmin.style.display = 'none';
  }
};

const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
};

const requireAuth = () => {
  const user = getUser();
  if (!user) {
    window.location.href = '/login.html';
    return false;
  }
  return user;
};

const requireRole = (role) => {
  const user = requireAuth();
  if (!user) return false;
  if (Array.isArray(role) ? !role.includes(user.role) : user.role !== role) {
    window.location.href = '/index.html';
    return false;
  }
  return user;
};

// Toggle dropdown menu
document.addEventListener('click', (e) => {
  const toggle = e.target.closest('.user-menu-toggle');
  const menu = document.querySelector('.dropdown-menu');
  if (toggle && menu) {
    menu.classList.toggle('show');
    e.stopPropagation();
  } else if (menu) {
    menu.classList.remove('show');
  }
});

// Login form handler
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const btn = loginForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Logging in...';
    try {
      const data = await fetchAPI('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({ _id: data._id, name: data.name, email: data.email, role: data.role }));
      showAlert('Login successful! Redirecting...', 'success');
      setTimeout(() => {
        if (data.role === 'admin') window.location.href = '/admin/dashboard.html';
        else if (data.role === 'seller') window.location.href = '/seller-dashboard.html';
        else window.location.href = '/products.html';
      }, 1000);
    } catch (error) {
      showAlert(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Login';
    }
  });
}

// Register form handler
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const role = document.getElementById('role').value;

    if (password !== confirmPassword) {
      showAlert('Passwords do not match', 'error');
      return;
    }

    const btn = registerForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Registering...';

    try {
      const data = await fetchAPI('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role })
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({ _id: data._id, name: data.name, email: data.email, role: data.role }));
      showAlert('Registration successful!', 'success');
      setTimeout(() => {
        if (data.role === 'seller') window.location.href = '/seller-dashboard.html';
        else window.location.href = '/products.html';
      }, 1000);
    } catch (error) {
      showAlert(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Register';
    }
  });
}

document.addEventListener('DOMContentLoaded', updateNavbar);
