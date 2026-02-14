let adminProducts = [];
let adminOrders = [];

function handleCredentialResponse(response) {
  try {
    console.log("Encoded JWT ID token: " + response.credential);
    showAdmin();
  } catch (error) {
    console.error('Authentication error:', error);
    showToast('Authentication failed', 'error');
  }
}

function bypassLogin() {
  try {
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    
    if (username === CONFIG.ADMIN_USERNAME && password === CONFIG.ADMIN_PASSWORD) {
      showAdmin();
    } else {
      showToast(`Invalid credentials! Use: ${CONFIG.ADMIN_USERNAME} / ${CONFIG.ADMIN_PASSWORD}`, 'error');
    }
  } catch (error) {
    console.error('Login error:', error);
    showToast('Login failed', 'error');
  }
}

function showAdmin() {
  document.getElementById("loginSection").style.display = "none";
  document.getElementById("adminContent").style.display = "block";
  loadAdminData();
}

function logout() {
  document.getElementById("loginSection").style.display = "block";
  document.getElementById("adminContent").style.display = "none";
}

function showSection(id) {
  const sections = ['productsSection', 'categoriesSection', 'ordersSection', 'invoicesSection'];
  sections.forEach(s => {
    document.getElementById(s).style.display = (s === id + 'Section') ? 'block' : 'none';
  });
}

function loadAdminData() {
  fetch("products.json")
    .then(res => {
      if (!res.ok) throw new Error('Failed to load products');
      return res.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('Invalid products data');
      adminProducts = data;
      renderProducts();
    })
    .catch(error => {
      console.error('Error loading admin data:', error);
      showToast('Failed to load products', 'error');
    });
  
  
  adminOrders = [
    { id: "ORD001", customer: "John Doe", total: 1200, status: "New" }
  ];
  renderOrders();
}

function renderProducts() {
  try {
    const list = document.getElementById("productList");
    if (!list) return;
    list.innerHTML = "";
    adminProducts.forEach(p => {
      const div = document.createElement('div');
      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${sanitizeText(p.name)} - ₹${sanitizeText(p.price.toString())} [${sanitizeText(p.availability)}] `;
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      div.appendChild(nameSpan);
      div.appendChild(editBtn);
      list.appendChild(div);
    });
  } catch (error) {
    console.error('Error rendering products:', error);
  }
}

function renderOrders() {
  try {
    const list = document.getElementById("orderList");
    if (!list) return;
    list.innerHTML = "";
    adminOrders.forEach(o => {
      const div = document.createElement('div');
      const orderSpan = document.createElement('span');
      orderSpan.textContent = `${sanitizeText(o.id)}: ${sanitizeText(o.customer)} - ₹${sanitizeText(o.total.toString())} [${sanitizeText(o.status)}] `;
      const viewBtn = document.createElement('button');
      viewBtn.textContent = 'View';
      div.appendChild(orderSpan);
      div.appendChild(viewBtn);
      list.appendChild(div);
    });
  } catch (error) {
    console.error('Error rendering orders:', error);
  }
}

function generateJSON() {
    showToast("Triggering JSON generation from Google Sheets...", "info");
    const lastGenEl = document.getElementById("lastGenerated");
    if (lastGenEl) lastGenEl.innerText = "Last generated: " + new Date().toLocaleString();
}

let invoiceItemCount = 0;
function addInvoiceItem() {
    try {
        const container = document.getElementById("invoiceItems");
        if (!container) return;
        const id = `item_${invoiceItemCount++}`;
        const div = document.createElement("div");
        div.id = id;
        
        const select = document.createElement('select');
        select.onchange = (e) => updateInvoicePrice(id, e.target.value);
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = 'Select Product';
        select.appendChild(defaultOpt);
        
        adminProducts.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = sanitizeText(p.name);
            select.appendChild(opt);
        });
        
        const qtyInput = document.createElement('input');
        qtyInput.type = 'number';
        qtyInput.placeholder = 'Qty';
        qtyInput.value = '1';
        qtyInput.onchange = () => calculateInvoiceTotal();
        
        const priceSpan = document.createElement('span');
        priceSpan.textContent = '₹0';
        
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.textContent = 'X';
        removeBtn.onclick = () => {
            div.remove();
            calculateInvoiceTotal();
        };
        
        div.appendChild(select);
        div.appendChild(qtyInput);
        div.appendChild(priceSpan);
        div.appendChild(removeBtn);
        container.appendChild(div);
    } catch (error) {
        console.error('Error adding invoice item:', error);
    }
}

function updateInvoicePrice(rowId, productId) {
    try {
        const product = adminProducts.find(p => p.id === productId);
        const row = document.getElementById(rowId);
        if (!row) return;
        const priceSpan = row.querySelector("span");
        if (priceSpan) {
            priceSpan.innerText = product ? `₹${product.price}` : "₹0";
        }
        calculateInvoiceTotal();
    } catch (error) {
        console.error('Error updating invoice price:', error);
    }
}

function calculateInvoiceTotal() {
    try {
        let total = 0;
        const itemsContainer = document.getElementById("invoiceItems");
        if (!itemsContainer) return;
        const items = itemsContainer.children;
        for (let item of items) {
            const productId = item.querySelector("select")?.value;
            const qty = parseInt(item.querySelector("input")?.value) || 0;
            const product = adminProducts.find(p => p.id === productId);
            if (product) total += product.price * qty;
        }
        const totalEl = document.getElementById("invoiceTotal");
        if (totalEl) totalEl.innerText = total;
    } catch (error) {
        console.error('Error calculating invoice total:', error);
    }
}

document.getElementById("invoiceForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    
    try {
        const customerName = document.getElementById('custName').value.trim();
        const customerPhone = document.getElementById('custPhone').value.trim();
        const customerEmail = document.getElementById('custEmail').value.trim();
        const location = document.getElementById('custLocation')?.value.trim() || '';
        
        if (!customerName || !customerPhone || !customerEmail) {
            showToast('Please fill all required fields', 'error');
            return;
        }
        
        const itemsContainer = document.getElementById('invoiceItems');
        const items = [];
        for (let item of itemsContainer.children) {
            if (item.id && item.id.startsWith('item_')) {
                const productId = item.querySelector('select')?.value;
                const qty = parseInt(item.querySelector('input')?.value) || 0;
                const product = adminProducts.find(p => p.id === productId);
                if (product && qty > 0) {
                    items.push({
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        qty: qty
                    });
                }
            }
        }
        
        if (items.length === 0) {
            showToast('Please add at least one item', 'error');
            return;
        }
        
        const invoiceData = {
            action: 'createInvoice',
            customerName: customerName,
            customerPhone: customerPhone,
            customerEmail: customerEmail,
            location: location,
            items: items
        };
        
        if (typeof CONFIG === 'undefined' || !CONFIG.API_URL) {
            showToast('Configuration error: Please set up config.js with your API_URL', 'error');
            return;
        }
        
        showToast('Generating invoice...', 'info');
        
        fetch(CONFIG.API_URL, {
            method: 'POST',
            body: JSON.stringify(invoiceData),
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast(`Invoice ${data.invoiceNumber} generated and emailed successfully!`, 'success');
                document.getElementById('invoiceForm').reset();
                document.getElementById('invoiceItems').innerHTML = '<h4>Items</h4>';
                document.getElementById('invoiceTotal').innerText = '0';
            } else {
                showToast('Invoice generation failed: ' + (data.error || 'Unknown error'), 'error');
            }
        })
        .catch(error => {
            console.error('Invoice error:', error);
            showToast('Failed to generate invoice. Check console for details.', 'error');
        });
    } catch (error) {
        console.error('Form submission error:', error);
        showToast('Error submitting form', 'error');
    }
});

