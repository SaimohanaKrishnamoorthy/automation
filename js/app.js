let allProducts = [];
let categories = {};
let currentPage = 1;
const productsPerPage = 20;

fetch("products.json")
  .then(response => {
    if (!response.ok) throw new Error('Failed to load products');
    return response.json();
  })
  .then(products => {
    if (!Array.isArray(products)) throw new Error('Invalid products data');
    allProducts = products;
    extractCategories(products);
    populateCategoryFilter();
    filterProducts();
    updateCartBadge();
  })
  .catch(error => {
    console.error('Error loading products:', error);
    const container = document.getElementById("products");
    if (container) container.innerHTML = '<p>Error loading products. Please refresh.</p>';
  });

function extractCategories(products) {
  products.forEach(p => {
    if (!categories[p.category]) {
      categories[p.category] = new Set();
    }
    categories[p.category].add(p.subCategory);
  });
}

function populateCategoryFilter() {
  const catFilter = document.getElementById("categoryFilter");
  if (!catFilter) return;

  Object.keys(categories).sort().forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    catFilter.appendChild(opt);
  });
}

function updateSubCategories() {
  const catFilter = document.getElementById("categoryFilter");
  const subCatFilter = document.getElementById("subCategoryFilter");
  if (!catFilter || !subCatFilter) return;

  const selectedCat = catFilter.value;
  subCatFilter.innerHTML = '<option value="all">All Sub-Categories</option>';

  if (selectedCat !== "all" && categories[selectedCat]) {
    Array.from(categories[selectedCat]).sort().forEach(sub => {
      const opt = document.createElement("option");
      opt.value = sub;
      opt.textContent = sub;
      subCatFilter.appendChild(opt);
    });
  }
}

function filterProducts() {
  const search = document.getElementById("searchInput")?.value.toLowerCase() || "";
  const sort = document.getElementById("sortSelect")?.value || "featured";
  const cat = document.getElementById("categoryFilter")?.value || "all";
  const subCat = document.getElementById("subCategoryFilter")?.value || "all";
  const availability = document.getElementById("availabilityFilter")?.value || "all";
  const priceRange = document.getElementById("priceRangeFilter")?.value || "all";

  let filtered = allProducts.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search) || 
                          p.tags.some(t => t.toLowerCase().includes(search)) ||
                          (p.description && p.description.toLowerCase().includes(search)) ||
                          p.category.toLowerCase().includes(search);
    const matchesCat = cat === "all" || p.category === cat;
    const matchesSubCat = subCat === "all" || p.subCategory === subCat;
    const matchesAvail = availability === "all" || p.availability === availability;
    
    let matchesPrice = true;
    if (priceRange !== "all") {
      if (priceRange === "0-500") matchesPrice = p.price < 500;
      else if (priceRange === "500-1000") matchesPrice = p.price >= 500 && p.price < 1000;
      else if (priceRange === "1000-2000") matchesPrice = p.price >= 1000 && p.price < 2000;
      else if (priceRange === "2000-5000") matchesPrice = p.price >= 2000 && p.price < 5000;
      else if (priceRange === "5000+") matchesPrice = p.price >= 5000;
    }

    return matchesSearch && matchesCat && matchesSubCat && matchesAvail && matchesPrice;
  });

  
  if (sort === "priceLowHigh") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === "priceHighLow") {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sort === "newest") {
    filtered.sort((a, b) => {
      const dateA = new Date(a.dateAdded || "2000-01-01");
      const dateB = new Date(b.dateAdded || "2000-01-01");
      return dateB - dateA;
    });
  } else if (sort === "featured") {
    filtered.sort((a, b) => (b.featured === a.featured) ? 0 : b.featured ? 1 : -1);
  }

  displayProducts(filtered);
}

function displayProducts(products) {
  const container = document.getElementById("products");
  const pagination = document.getElementById("pagination");
  if (!container) return;
  container.innerHTML = "";

  if (products.length === 0) {
    container.innerHTML = "<p>No products available</p>";
    if (pagination) pagination.innerHTML = "";
    return;
  }

  const totalPages = Math.ceil(products.length / productsPerPage);
  const start = (currentPage - 1) * productsPerPage;
  const end = start + productsPerPage;
  const paginatedProducts = products.slice(start, end);

  paginatedProducts.forEach(product => {
    const div = document.createElement("div");
    div.className = "product-card";
    
    const img = document.createElement('img');
    img.src = sanitizeUrl(product.images[0]);
    img.alt = sanitizeText(product.name);
    
    const productInfo = document.createElement('div');
    productInfo.className = 'product-info';
    
    const availSpan = document.createElement('span');
    availSpan.className = `availability ${product.availability === 'In Stock' ? 'avail-stock' : 'avail-out'}`;
    availSpan.textContent = sanitizeText(product.availability);
    
    const h3 = document.createElement('h3');
    h3.textContent = sanitizeText(product.name);
    
    const priceP = document.createElement('p');
    priceP.className = 'price';
    priceP.textContent = `₹${sanitizeText(product.price.toString())}`;
    
    const btnDiv = document.createElement('div');
    btnDiv.style.cssText = 'display: flex; gap: 10px;';
    
    const detailsLink = document.createElement('a');
    detailsLink.href = `product.html?id=${encodeURIComponent(product.id)}`;
    detailsLink.className = 'btn';
    detailsLink.style.cssText = 'background: #eee; color: #333; flex: 1;';
    detailsLink.textContent = 'Details';
    
    const addBtn = document.createElement('button');
    addBtn.className = 'btn btn-primary';
    addBtn.style.flex = '1';
    addBtn.textContent = 'Add';
    addBtn.onclick = () => addToCart(product.id);
    
    btnDiv.appendChild(detailsLink);
    btnDiv.appendChild(addBtn);
    productInfo.appendChild(availSpan);
    productInfo.appendChild(h3);
    productInfo.appendChild(priceP);
    productInfo.appendChild(btnDiv);
    div.appendChild(img);
    div.appendChild(productInfo);
    container.appendChild(div);
  });

  if (pagination && totalPages > 1) {
    const prevBtn = document.createElement('button');
    prevBtn.className = 'btn';
    prevBtn.textContent = 'Previous';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => changePage(currentPage - 1);
    
    const pageSpan = document.createElement('span');
    pageSpan.style.margin = '0 1rem';
    pageSpan.textContent = `Page ${currentPage} of ${totalPages}`;
    
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn';
    nextBtn.textContent = 'Next';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => changePage(currentPage + 1);
    
    pagination.innerHTML = '';
    pagination.appendChild(prevBtn);
    pagination.appendChild(pageSpan);
    pagination.appendChild(nextBtn);
  }
}

function addToCart(productId) {
  try {
    const product = allProducts.find(p => p.id === productId);
    if (!product) {
      showToast("Product not found", "error");
      return;
    }

    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    const existing = cart.find(item => item.id === productId);

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        qty: 1
      });
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    showToast("Added to cart", "success");
    updateCartBadge();
    if (typeof loadCart === "function") loadCart();
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast("Failed to add to cart", "error");
  }
}

function loadCart() {
  try {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const container = document.getElementById("cartItems");
    const totalDiv = document.getElementById("total");

    if (!container) return;

    container.innerHTML = "";
    let total = 0;

    if (cart.length === 0) {
      container.innerHTML = "<p>Your cart is empty</p>";
      if (totalDiv) totalDiv.innerText = "";
      return;
    }

    cart.forEach(item => {
      total += item.price * item.qty;
      const div = document.createElement("div");
      div.className = "cart-item";
      
      const p = document.createElement('p');
      p.textContent = `${sanitizeText(item.name)} - ₹${sanitizeText(item.price.toString())} x `;
      
      const qtyInput = document.createElement('input');
      qtyInput.type = 'number';
      qtyInput.value = item.qty;
      qtyInput.min = '1';
      qtyInput.onchange = (e) => updateQty(item.id, e.target.value);
      
      const totalSpan = document.createElement('span');
      totalSpan.textContent = ` = ₹${item.price * item.qty} `;
      
      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove';
      removeBtn.onclick = () => removeFromCart(item.id);
      
      p.appendChild(qtyInput);
      p.appendChild(totalSpan);
      p.appendChild(removeBtn);
      div.appendChild(p);
      container.appendChild(div);
    });

    if (totalDiv) totalDiv.innerText = "Total: ₹" + total;
  } catch (error) {
    console.error('Error loading cart:', error);
    const container = document.getElementById("cartItems");
    if (container) container.innerHTML = '<p>Error loading cart</p>';
  }
}

function updateQty(id, qty) {
  try {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    const item = cart.find(i => i.id === id);
    if (item) {
      item.qty = parseInt(qty) || 1;
      localStorage.setItem("cart", JSON.stringify(cart));
      loadCart();
    }
  } catch (error) {
    console.error('Error updating quantity:', error);
  }
}

function removeFromCart(id) {
  try {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart = cart.filter(i => i.id !== id);
    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
    updateCartBadge();
  } catch (error) {
    console.error('Error removing from cart:', error);
  }
}

function changePage(page) {
  currentPage = page;
  filterProducts();
  window.scrollTo(0, 0);
}

function clearFilters() {
  if (document.getElementById("searchInput")) document.getElementById("searchInput").value = "";
  if (document.getElementById("sortSelect")) document.getElementById("sortSelect").value = "featured";
  if (document.getElementById("categoryFilter")) document.getElementById("categoryFilter").value = "all";
  if (document.getElementById("subCategoryFilter")) document.getElementById("subCategoryFilter").value = "all";
  if (document.getElementById("availabilityFilter")) document.getElementById("availabilityFilter").value = "all";
  if (document.getElementById("priceRangeFilter")) document.getElementById("priceRangeFilter").value = "all";
  currentPage = 1;
  filterProducts();
}

function updateCartBadge() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById("cartBadge");
  if (badge) {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'inline-block' : 'none';
  }
}

// Initialize cart if on cart page
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("cartItems")) {
    loadCart();
  }
  updateCartBadge();
});
