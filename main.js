let cart = [];
let products = [];
let customers = [];
let currentTransaction = null;

// Format angka ke Rupiah
function formatRupiah(angka) {
    return 'Rp ' + parseInt(angka).toLocaleString('id-ID');
}

// Load produk dari database
async function loadProducts() {
    try {
        const response = await fetch('api/api.php?action=get_produk');
        const result = await response.json();
        
        if (result.success) {
            products = result.data;
            displayProducts();
        } else {
            console.error('Gagal memuat produk:', result.error);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Load pelanggan dari database
async function loadCustomers() {
    try {
        const response = await fetch('api/api.php?action=get_pelanggan');
        const result = await response.json();
        
        if (result.success) {
            customers = result.data;
            displayCustomers();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Tampilkan produk
function displayProducts() {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';

    if (products.length === 0) {
        productsGrid.innerHTML = '<div class="empty-state"><p>Tidak ada produk. Tambahkan produk di halaman Management Stok.</p></div>';
        return;
    }

    products.forEach(product => {
        const stockClass = getStockClass(product.Stok);
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.onclick = () => addToCart(product);
        productCard.innerHTML = `
            <h3>${product.NamaProduk}</h3>
            <div class="product-price">${formatRupiah(product.Harga)}</div>
            <div class="product-stock ${stockClass}">Stok: ${product.Stok}</div>
        `;
        productsGrid.appendChild(productCard);
    });
}

// Tampilkan pelanggan
function displayCustomers() {
    const customerSelect = document.getElementById('customerSelect');
    customers.forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.PelangganID;
        option.textContent = customer.NamaPelanggan;
        customerSelect.appendChild(option);
    });
}

// Klasifikasi stok
function getStockClass(stock) {
    if (stock === 0) return 'stock-low';
    if (stock < 10) return 'stock-medium';
    return 'stock-high';
}

// Tambah ke keranjang
function addToCart(product) {
    if (product.Stok === 0) {
        alert('Stok produk habis!');
        return;
    }

    const existingItem = cart.find(item => item.ProdukID === product.ProdukID);
    
    if (existingItem) {
        if (existingItem.quantity >= product.Stok) {
            alert('Stok tidak mencukupi!');
            return;
        }
        existingItem.quantity++;
        existingItem.subtotal = existingItem.quantity * product.Harga;
    } else {
        cart.push({
            ProdukID: product.ProdukID,
            NamaProduk: product.NamaProduk,
            Harga: product.Harga,
            quantity: 1,
            subtotal: product.Harga
        });
    }

    updateCartDisplay();
}

// Update tampilan keranjang
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const totalAmount = document.querySelector('.total-amount');
    const payButton = document.getElementById('payButton');

    if (cart.length === 0) {
        cartItems.innerHTML = '<div class="empty-cart">Keranjang kosong.</div>';
        cartTotal.style.display = 'none';
        payButton.disabled = true;
        return;
    }

    let total = 0;
    cartItems.innerHTML = '';

    cart.forEach((item, index) => {
        total += item.subtotal;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-name">${item.NamaProduk}</div>
                <div class="cart-item-details">
                    <span class="cart-item-price">${formatRupiah(item.Harga)}</span> x ${item.quantity}
                </div>
            </div>
            <div class="cart-item-actions">
                <div class="quantity-control">
                    <button class="quantity-btn" onclick="changeQuantity(${index}, -1)">-</button>
                    <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="${getMaxQuantity(item.ProdukID)}" onchange="updateQuantity(${index}, this.value)">
                    <button class="quantity-btn" onclick="changeQuantity(${index}, 1)">+</button>
                </div>
                <button class="remove-btn" onclick="removeFromCart(${index})">Hapus</button>
            </div>
        `;
        cartItems.appendChild(cartItem);
    });

    totalAmount.textContent = formatRupiah(total);
    cartTotal.style.display = 'block';
    payButton.disabled = false;
}

// Dapatkan jumlah maksimum berdasarkan stok
function getMaxQuantity(produkID) {
    const product = products.find(p => p.ProdukID === produkID);
    return product ? product.Stok : 0;
}

// Ubah quantity
function changeQuantity(index, change) {
    const item = cart[index];
    const newQuantity = item.quantity + change;
    
    if (newQuantity < 1) {
        removeFromCart(index);
        return;
    }

    if (newQuantity > getMaxQuantity(item.ProdukID)) {
        alert('Stok tidak mencukupi!');
        return;
    }

    item.quantity = newQuantity;
    item.subtotal = item.quantity * item.Harga;
    updateCartDisplay();
}

// Update quantity dari input
function updateQuantity(index, value) {
    const quantity = parseInt(value);
    if (isNaN(quantity) || quantity < 1) {
        removeFromCart(index);
        return;
    }

    const item = cart[index];
    if (quantity > getMaxQuantity(item.ProdukID)) {
        alert('Stok tidak mencukupi!');
        item.quantity = 1;
    } else {
        item.quantity = quantity;
    }

    item.subtotal = item.quantity * item.Harga;
    updateCartDisplay();
}

// Hapus dari keranjang
function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartDisplay();
}

// Proses pembayaran dengan error handling yang lebih baik
async function processPayment() {
    if (cart.length === 0) return;

    const payButton = document.getElementById('payButton');
    const originalText = payButton.textContent;
    
    try {
        // Disable button dan show loading
        payButton.disabled = true;
        payButton.textContent = 'Memproses...';

        const customerSelect = document.getElementById('customerSelect');
        const customerID = customerSelect.value || null;

        const totalHarga = cart.reduce((sum, item) => sum + item.subtotal, 0);

        // Validasi stok sebelum transaksi
        for (const item of cart) {
            const product = products.find(p => p.ProdukID === item.ProdukID);
            if (!product) {
                throw new Error(`Produk tidak ditemukan: ${item.NamaProduk}`);
            }
            if (product.Stok < item.quantity) {
                throw new Error(`Stok ${product.NamaProduk} tidak mencukupi! Stok tersedia: ${product.Stok}, diminta: ${item.quantity}`);
            }
        }

        const penjualanData = {
            TanggalPenjualan: new Date().toISOString().split('T')[0],
            TotalHarga: totalHarga,
            PelangganID: customerID
        };

        console.log('Mengirim data penjualan:', penjualanData);

        // Simpan penjualan
        const response = await fetch('api/api.php?action=add_penjualan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(penjualanData)
        });

        const result = await response.json();
        console.log('Response penjualan:', result);
        
        if (!result.success) {
            throw new Error(result.error || 'Gagal menyimpan penjualan');
        }

        const penjualanID = result.PenjualanID;
        
        // Simpan detail penjualan dan update stok
        const detailPromises = cart.map(async (item) => {
            const detailData = {
                PenjualanID: penjualanID,
                ProdukID: item.ProdukID,
                JumlahProduk: item.quantity,
                Subtotal: item.subtotal
            };

            console.log('Mengirim detail:', detailData);

            const detailResponse = await fetch('api/api.php?action=add_detail_penjualan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(detailData)
            });

            const detailResult = await detailResponse.json();
            console.log('Response detail:', detailResult);
            
            if (!detailResult.success) {
                throw new Error(`Gagal menyimpan ${item.NamaProduk}: ${detailResult.error}`);
            }

            return detailResult;
        });

        // Tunggu semua detail selesai
        await Promise.all(detailPromises);

        // Simpan data transaksi untuk struk
        currentTransaction = {
            penjualanID: penjualanID,
            tanggal: new Date().toLocaleString('id-ID'),
            items: [...cart],
            total: totalHarga,
            customer: customerID ? customers.find(c => c.PelangganID == customerID)?.NamaPelanggan : 'Pelanggan Umum'
        };

        // Tampilkan struk OTOMATIS
        showReceipt();
        
        // Reset keranjang
        cart = [];
        updateCartDisplay();
        
        // Reload produk untuk update stok
        await loadProducts();

    } catch (error) {
        console.error('Error dalam proses pembayaran:', error);
        alert('Error: ' + error.message);
    } finally {
        // Reset button state
        payButton.disabled = cart.length === 0;
        payButton.textContent = originalText;
    }
}

// Tampilkan struk
function showReceipt() {
    if (!currentTransaction) return;

    const receiptContent = document.getElementById('receiptContent');
    const customerName = currentTransaction.customer;
    const tanggal = currentTransaction.tanggal;
    
    let receiptHTML = `
        <div class="receipt-header">
            <h3>TOKO KASIR PRO</h3>
            <p>Struk Pembayaran</p>
            <p>${tanggal}</p>
            <p>No: ${currentTransaction.penjualanID}</p>
            <p>Pelanggan: ${customerName}</p>
        </div>
        <div class="receipt-items">
    `;

    currentTransaction.items.forEach(item => {
        receiptHTML += `
            <div class="receipt-item">
                <span>${item.NamaProduk} x${item.quantity}</span>
                <span>${formatRupiah(item.subtotal)}</span>
            </div>
        `;
    });

    receiptHTML += `
        </div>
        <div class="receipt-total">
            <span>TOTAL:</span>
            <span>${formatRupiah(currentTransaction.total)}</span>
        </div>
        <div style="text-align: center; margin-top: 15px; font-size: 0.8em;">
            <p>Terima kasih atas kunjungan Anda!</p>
            <p>*** LUNAS ***</p>
        </div>
    `;

    receiptContent.innerHTML = receiptHTML;
    document.getElementById('receiptModal').style.display = 'block';
}

// Print struk
function printReceipt() {
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Struk Pembayaran</title>
            <style>
                body { 
                    font-family: 'Courier New', monospace; 
                    margin: 0; 
                    padding: 20px;
                    font-size: 12px;
                }
                .receipt-header { 
                    text-align: center; 
                    margin-bottom: 15px; 
                    border-bottom: 1px solid #000;
                    padding-bottom: 10px;
                }
                .receipt-item { 
                    display: flex; 
                    justify-content: space-between; 
                    margin-bottom: 3px;
                }
                .receipt-total { 
                    border-top: 2px solid #000; 
                    margin-top: 10px; 
                    padding-top: 10px; 
                    font-weight: bold; 
                    display: flex; 
                    justify-content: space-between;
                }
                @media print {
                    body { margin: 0; padding: 10px; }
                }
            </style>
        </head>
        <body>
            ${receiptContent}
            <script>
                window.onload = function() {
                    window.print();
                    setTimeout(function() {
                        window.close();
                    }, 500);
                }
            <\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
}

// Tutup modal struk
function closeReceipt() {
    document.getElementById('receiptModal').style.display = 'none';
    currentTransaction = null;
}

// Event listeners
document.getElementById('payButton').addEventListener('click', processPayment);

// Load data saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    loadCustomers();
});

// Initialize user info in navbar
function initializeUserInfo() {
    const user = getCurrentUser();
    const userWelcome = document.getElementById('userWelcome');
    
    if (user && userWelcome) {
        userWelcome.textContent = `Selamat datang, ${user.NamaLengkap} (${user.Role})`;
    }
}

// Update initializeNavbar function
function initializeNavbar() {
    const currentPage = window.location.pathname.split('/').pop();
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
    
    initializeUserInfo();
}