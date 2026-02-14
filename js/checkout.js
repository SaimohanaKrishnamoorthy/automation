function checkout() {
  try {
    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const email = document.getElementById("email").value.trim();

    if (!name || name.length < 2) {
      showToast("Please enter a valid name", "error");
      return;
    }

    if (!phone || !/^\d{10,15}$/.test(phone)) {
      showToast("Please enter a valid phone number (10-15 digits)", "error");
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast("Please enter a valid email address", "error");
      return;
    }

    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    if (cart.length === 0) {
      showToast("Cart is empty!", "error");
      return;
    }

    let total = 0;
    let itemDetails = "Order Details:\n";
    
    cart.forEach(item => {
      const subtotal = item.price * item.qty;
      total += subtotal;
      itemDetails += `- ${item.name} (x${item.qty}): ₹${subtotal}\n`;
    });

    itemDetails += `\nTotal: ₹${total}\n\nCustomer Details:\n- Name: ${name}\n- Phone: ${phone}\n- Email: ${email}`;

    const orderData = {
      name: name,
      phone: phone,
      email: email,
      items: cart,
      total: total,
      date: new Date().toLocaleString()
    };

    fetch(CONFIG.API_URL, {
      method: "POST",
      body: JSON.stringify({action: 'logOrder', ...orderData}),
      headers: {
        "Content-Type": "application/json"
      }
    }).then(res => {
        if (!res.ok) throw new Error('Network response was not ok');
        return res.json();
    }).then(data => {
        console.log("Order logged successfully:", data);
    }).catch(err => {
        console.error("Logging failed:", err);
    });

    const encodedMsg = encodeURIComponent(itemDetails);
    const waUrl = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodedMsg}`;
    
    localStorage.removeItem("cart");
    window.location.href = waUrl;
  } catch (error) {
    console.error('Checkout error:', error);
    showToast('Checkout failed. Please try again.', 'error');
  }
}

