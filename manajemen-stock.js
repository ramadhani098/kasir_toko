let products = [];

        // Format angka ke Rupiah
        function formatRupiah(angka) {
            return 'Rp ' + parseInt(angka).toLocaleString('id-ID');
        }

        // Load produk dari database
        async function loadProducts() {
            try {
                showLoading('Memuat data produk...');
                const response = await fetch('api/api.php?action=get_produk');
                const result = await response.json();
                
                if (result.success) {
                    products = result.data;
                    displayProducts();
                } else {
                    showError('Gagal memuat produk: ' + result.error);
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Terjadi kesalahan saat memuat produk: ' + error.message);
            }
        }

        // Tampilkan produk dalam tabel
        function displayProducts() {
            const container = document.getElementById('productsTableContainer');
            
            if (products.length === 0) {
                container.innerHTML = '<div class="loading">Tidak ada produk. Tambahkan produk baru.</div>';
                return;
            }

            let html = `
                <table class="product-table">
                    <thead>
                        <tr>
                            <th>Nama Produk</th>
                            <th>Harga</th>
                            <th>Stok Saat ini</th>
                            <th>Ubah Stok</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            products.forEach(product => {
                const stockClass = getStockClass(product.Stok);
                html += `
                    <tr>
                        <td>${product.NamaProduk}</td>
                        <td class="product-price">${formatRupiah(product.Harga)}</td>
                        <td><span class="stock-badge ${stockClass}">${product.Stok}</span></td>
                        <td>
                            <input type="number" 
                                   class="stock-input" 
                                   value="${product.Stok}" 
                                   min="0"
                                   id="stock-${product.ProdukID}">
                        </td>
                        <td>
                            <button class="action-button" onclick="updateStock(${product.ProdukID})">
                                Simpan
                            </button>
                        </td>
                    </tr>
                `;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        }

        // Tambah produk baru
        async function addProduct() {
            const nameInput = document.getElementById('productName');
            const priceInput = document.getElementById('productPrice');
            const stockInput = document.getElementById('productStock');
            
            const name = nameInput.value.trim();
            const price = priceInput.value;
            const stock = stockInput.value;

            // Validasi client-side
            if (!name) {
                alert('Nama produk harus diisi!');
                nameInput.focus();
                return;
            }

            if (!price || parseFloat(price) <= 0) {
                alert('Harga harus lebih dari 0!');
                priceInput.focus();
                return;
            }

            if (!stock || parseInt(stock) < 0) {
                alert('Stok tidak boleh negatif!');
                stockInput.focus();
                return;
            }

            const productData = {
                NamaProduk: name,
                Harga: parseFloat(price),
                Stok: parseInt(stock)
            };

            console.log('Mengirim data:', productData);

            try {
                showLoading('Menambah produk...');
                
                const response = await fetch('api/api.php?action=add_produk', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(productData)
                });

                const result = await response.json();
                console.log('Response dari server:', result);
                
                if (result.success) {
                    // Reset form
                    nameInput.value = '';
                    priceInput.value = '';
                    stockInput.value = '';
                    
                    alert('Produk berhasil ditambahkan!');
                    loadProducts(); // Reload daftar produk
                } else {
                    alert('Gagal menambah produk: ' + (result.error || 'Unknown error'));
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Terjadi kesalahan saat menambah produk: ' + error.message);
            }
        }

        // Update stok produk
        async function updateStock(productID) {
            const stockInput = document.getElementById(`stock-${productID}`);
            const newStock = parseInt(stockInput.value);

            if (isNaN(newStock) || newStock < 0) {
                alert('Stok harus berupa angka positif!');
                stockInput.focus();
                return;
            }

            try {
                const product = products.find(p => p.ProdukID === productID);
                if (!product) {
                    alert('Produk tidak ditemukan!');
                    return;
                }

                const updateData = {
                    ProdukID: productID,
                    NamaProduk: product.NamaProduk,
                    Harga: product.Harga,
                    Stok: newStock
                };

                const response = await fetch('api/api.php?action=update_produk', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(updateData)
                });

                const result = await response.json();
                
                if (result.success) {
                    alert('Stok berhasil diperbarui!');
                    loadProducts(); // Reload daftar produk
                } else {
                    alert('Gagal memperbarui stok: ' + (result.error || 'Unknown error'));
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Terjadi kesalahan saat memperbarui stok: ' + error.message);
            }
        }

        // Klasifikasi stok
        function getStockClass(stock) {
            if (stock === 0) return 'stock-low';
            if (stock < 10) return 'stock-medium';
            return 'stock-high';
        }

        // Tampilkan loading
        function showLoading(message) {
            const container = document.getElementById('productsTableContainer');
            container.innerHTML = `<div class="loading">${message}</div>`;
        }

        // Tampilkan error
        function showError(message) {
            const container = document.getElementById('productsTableContainer');
            container.innerHTML = `<div class="loading" style="color: #ff6b6b;">${message}</div>`;
        }

        // Load data saat halaman dimuat
        document.addEventListener('DOMContentLoaded', function() {
            loadProducts();
        });