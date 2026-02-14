function openImageModal(src) {
  try {
    const modalImage = document.getElementById("modalImage");
    const imageModal = document.getElementById("imageModal");
    if (modalImage && imageModal) {
      modalImage.src = sanitizeUrl(src);
      imageModal.style.display = "block";
    }
  } catch (error) {
    console.error('Error opening image modal:', error);
  }
}

function sanitizeUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return url;
    }
  } catch (e) {
    console.error('Invalid URL:', url);
  }
  return 'https://via.placeholder.com/400';
}

function sanitizeText(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
