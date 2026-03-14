let currentFilters = {};

const loadRentals = async () => {
  const grid = document.getElementById('rentals-grid');
  if (!grid) return;

  grid.innerHTML = '<div class="loading">Loading rentals</div>';

  const params = new URLSearchParams(currentFilters || {});

  try {
    const data = await fetchAPI(`/rentals?${params}`);

    if (!data.rentals || data.rentals.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No rental listings found</h3><p>Try adjusting your search</p></div>';
      return;
    }

    grid.innerHTML = data.rentals.map(r => {
      const image = r.images && r.images.length > 0 ? r.images[0] : '';
      const imgSrc = image || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOWNhM2FmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+';
      return `
        <div class="card rental-card">
          <img src="${imgSrc}" alt="${r.title}" class="card-img"
            onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOWNhM2FmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+'">
          <div class="card-body">
            <span class="badge badge-${r.isAvailable ? 'success' : 'warning'}">${r.isAvailable ? 'Available' : 'Booked'}</span>
            <h3 class="card-title mt-1">${r.title}</h3>
            <p class="card-text">${r.description.substring(0, 80)}${r.description.length > 80 ? '...' : ''}</p>
            <div class="rental-prices mt-2">
              <span><strong>${formatCurrency(r.pricePerDay)}</strong> <span class="text-muted">/day</span></span>
              ${r.pricePerWeek ? `<span class="small text-muted"> · ${formatCurrency(r.pricePerWeek)}/week</span>` : ''}
            </div>
            <p class="text-muted small mt-1">Deposit: ${formatCurrency(r.securityDeposit)}</p>
            <a href="/rental-detail.html?id=${r._id}" class="btn btn-secondary btn-block mt-2">View &amp; Book</a>
          </div>
        </div>`;
    }).join('');
  } catch (error) {
    grid.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
  }
};

const filterForm = document.getElementById('rental-filter-form');
if (filterForm) {
  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    currentFilters = {
      q: document.getElementById('search-q')?.value || '',
      category: document.getElementById('filter-category')?.value || '',
      minPrice: document.getElementById('min-price')?.value || '',
      maxPrice: document.getElementById('max-price')?.value || ''
    };
    Object.keys(currentFilters).forEach(k => !currentFilters[k] && delete currentFilters[k]);
    loadRentals();
  });

  document.getElementById('clear-rental-filters')?.addEventListener('click', () => {
    filterForm.reset();
    currentFilters = {};
    loadRentals();
  });
}

// Rental detail page
const loadRentalDetail = async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) return;

  try {
    const rental = await fetchAPI(`/rentals/${id}`);

    document.title = `${rental.title} - LoopMart Rentals`;

    const setEl = (elId, value) => {
      const el = document.getElementById(elId);
      if (el) el.textContent = value;
    };

    setEl('rental-title', rental.title);
    setEl('rental-description', rental.description);
    setEl('rental-price-day', formatCurrency(rental.pricePerDay));
    setEl('rental-price-week', rental.pricePerWeek ? formatCurrency(rental.pricePerWeek) : 'N/A');
    setEl('rental-price-month', rental.pricePerMonth ? formatCurrency(rental.pricePerMonth) : 'N/A');
    setEl('rental-deposit', formatCurrency(rental.securityDeposit));
    setEl('rental-condition', rental.condition || 'Good');
    setEl('rental-owner', rental.owner ? rental.owner.name : 'N/A');

    const imgContainer = document.getElementById('rental-images');
    if (imgContainer) {
      if (rental.images && rental.images.length > 0) {
        imgContainer.innerHTML = `<img src="${rental.images[0]}" alt="${rental.title}" class="main-image">`;
      } else {
        imgContainer.innerHTML = '<div class="no-image-placeholder">No Image Available</div>';
      }
    }

    window.currentRental = rental;

    const startDate = document.getElementById('booking-start-date');
    const endDate = document.getElementById('booking-end-date');
    const durationType = document.getElementById('duration-type');

    const calculateTotal = () => {
      if (!startDate || !endDate || !startDate.value || !endDate.value) return;
      const start = new Date(startDate.value);
      const end = new Date(endDate.value);
      const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      if (diffDays < 1) return;

      let total;
      const type = durationType ? durationType.value : 'daily';
      if (type === 'monthly' && rental.pricePerMonth) {
        total = Math.ceil(diffDays / 30) * rental.pricePerMonth;
      } else if (type === 'weekly' && rental.pricePerWeek) {
        total = Math.ceil(diffDays / 7) * rental.pricePerWeek;
      } else {
        total = diffDays * rental.pricePerDay;
      }

      const totalEl = document.getElementById('booking-total');
      if (totalEl) totalEl.textContent = `Total: ${formatCurrency(total)} + ${formatCurrency(rental.securityDeposit)} deposit`;
    };

    if (startDate) startDate.addEventListener('change', calculateTotal);
    if (endDate) endDate.addEventListener('change', calculateTotal);
    if (durationType) durationType.addEventListener('change', calculateTotal);

    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    if (startDate) startDate.min = today;
    if (endDate) endDate.min = today;

  } catch (error) {
    showAlert(error.message, 'error');
  }
};

// Booking form handler
const bookingForm = document.getElementById('booking-form');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = getUser();
    if (!user) {
      window.location.href = '/login.html';
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const rentalId = params.get('id');

    const startDate = document.getElementById('booking-start-date').value;
    const endDate = document.getElementById('booking-end-date').value;
    const durationType = document.getElementById('duration-type')?.value || 'daily';
    const notes = document.getElementById('booking-notes')?.value || '';

    const btn = bookingForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Booking...';

    try {
      await fetchAPI(`/rentals/${rentalId}/book`, {
        method: 'POST',
        body: JSON.stringify({ startDate, endDate, durationType, notes })
      });
      showAlert('Rental booked successfully!', 'success');
      setTimeout(() => window.location.href = '/rentals.html', 2000);
    } catch (error) {
      showAlert(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Book Now';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('rentals-grid')) {
    loadRentals();
  }
  if (document.getElementById('rental-title')) {
    loadRentalDetail();
  }
});
