let currentPage = 1;
        const itemsPerPage = 10;
        let totalTransactions = 0;
        let allTransactions = [];
        let customers = [];

        // Format angka ke Rupiah
        function formatRupiah(angka) {
            return 'Rp ' + parseInt(angka).toLocaleString('id-ID');
        }

        // Format tanggal
        function formatDate(dateString) {
            const date = new Date(dateString);
            return date.toLocaleDateString('id-ID', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }).replace(',', '');
        }

        // Format tanggal untuk input date
        function formatDateForInput(dateString) {
            const date = new Date(dateString);
            return date.toISOString().split('T')[0];
        }

        // Load data saat halaman dimuat
        document.addEventListener('DOMContentLoaded', function() {
            // Set tanggal default (7 hari terakhir)
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - 7);
            
            document.getElementById('startDate').value = formatDateForInput(startDate);
            document.getElementById('endDate').value = formatDateForInput(endDate);
            
            loadCustomers();
            loadTransactions();
        });

        // Load daftar pelanggan untuk filter
        async function loadCustomers() {
            try {
                const response = await fetch('api/api.php?action=get_pelanggan');
                if (response.ok) {
                    const result = await response.json();
                    if (result.success) {
                        customers = result.data;
                        const customerSelect = document.getElementById('customerFilter');
                        
                        customers.forEach(customer => {
                            const option = document.createElement('option');
                            option.value = customer.PelangganID;
                            option.textContent = customer.NamaPelanggan;
                            customerSelect.appendChild(option);
                        });
                    }
                }
            } catch (error) {
                console.error('Error loading customers:', error);
            }
        }

        // Load transaksi
        async function loadTransactions() {
            try {
                const container = document.getElementById('transactionsTableContainer');
                container.innerHTML = '<div class="loading">Memuat riwayat transaksi...</div>';
                
                const startDate = document.getElementById('startDate').value;
                const endDate = document.getElementById('endDate').value;
                const customerID = document.getElementById('customerFilter').value;
                
                // Untuk simplicity, kita akan filter di client side
                // Dalam implementasi real, buat API dengan parameter filter
                const response = await fetch('api/api.php?action=get_penjualan');
                
                if (!response.ok) {
                    throw new Error('Gagal memuat data transaksi');
                }
                
                const result = await response.json();
                
                if (result.success) {
                    allTransactions = result.data;
                    
                    // Filter data berdasarkan kriteria
                    let filteredTransactions = allTransactions.filter(transaksi => {
                        let include = true;
                        
                        // Filter tanggal
                        if (startDate && transaksi.TanggalPenjualan < startDate) {
                            include = false;
                        }
                        if (endDate && transaksi.TanggalPenjualan > endDate) {
                            include = false;
                        }
                        
                        // Filter pelanggan
                        if (customerID && transaksi.PelangganID != customerID) {
                            include = false;
                        }
                        
                        return include;
                    });
                    
                    // Sort by tanggal terbaru
                    filteredTransactions.sort((a, b) => new Date(b.TanggalPenjualan) - new Date(a.TanggalPenjualan));
                    
                    totalTransactions = filteredTransactions.length;
                    displayTransactions(filteredTransactions);
                    updatePagination();
                } else {
                    throw new Error(result.error || 'Gagal memuat transaksi');
                }
            } catch (error) {
                console.error('Error loading transactions:', error);
                document.getElementById('transactionsTableContainer').innerHTML = 
                    '<div class="error">Gagal memuat riwayat transaksi: ' + error.message + '</div>';
            }
        }

        // Tampilkan transaksi dalam tabel
        function displayTransactions(transactions) {
            const container = document.getElementById('transactionsTableContainer');
            
            if (transactions.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <p>Tidak ada transaksi ditemukan</p>
                        <p>Ubah filter pencarian atau lakukan transaksi baru</p>
                    </div>
                `;
                return;
            }

            // Pagination
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            const paginatedTransactions = transactions.slice(startIndex, endIndex);

            let html = `
                <table>
                    <thead>
                        <tr>
                            <th>No. Nota</th>
                            <th>Tanggal</th>
                            <th>Pelanggan</th>
                            <th>Total</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            paginatedTransactions.forEach(transaksi => {
                html += `
                    <tr>
                        <td>${transaksi.PenjualanID}</td>
                        <td>${formatDate(transaksi.TanggalPenjualan)}</td>
                        <td class="customer-name">${transaksi.NamaPelanggan || 'Pelanggan Umum'}</td>
                        <td class="transaction-amount">${formatRupiah(transaksi.TotalHarga)}</td>
                        <td>
                            <button class="action-btn" onclick="showDetail(${transaksi.PenjualanID})">
                                Detail
                            </button>
                        </td>
                    </tr>
                `;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        }

        // Update pagination
        function updatePagination() {
            const totalPages = Math.ceil(totalTransactions / itemsPerPage);
            const startItem = totalTransactions === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
            const endItem = Math.min(currentPage * itemsPerPage, totalTransactions);
            
            document.getElementById('paginationInfo').textContent = 
                `Menampilkan ${startItem}-${endItem} dari ${totalTransactions} transaksi | Halaman ${currentPage} dari ${totalPages}`;
            
            const controls = document.getElementById('paginationControls');
            controls.innerHTML = '';
            
            // Tombol previous
            if (currentPage > 1) {
                const prevBtn = document.createElement('button');
                prevBtn.className = 'pagination-btn';
                prevBtn.textContent = '←';
                prevBtn.onclick = () => changePage(currentPage - 1);
                controls.appendChild(prevBtn);
            }
            
            // Tombol halaman
            for (let i = 1; i <= totalPages; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
                pageBtn.textContent = i;
                pageBtn.onclick = () => changePage(i);
                controls.appendChild(pageBtn);
            }
            
            // Tombol next
            if (currentPage < totalPages) {
                const nextBtn = document.createElement('button');
                nextBtn.className = 'pagination-btn';
                nextBtn.textContent = '→';
                nextBtn.onclick = () => changePage(currentPage + 1);
                controls.appendChild(nextBtn);
            }
        }

        // Ganti halaman
        function changePage(page) {
            currentPage = page;
            loadTransactions();
        }

        // Tampilkan detail transaksi
        async function showDetail(penjualanID) {
            try {
                // Dalam implementasi real, buat API get_detail_penjualan
                // Untuk sekarang, kita tampilkan info dasar
                const transaksi = allTransactions.find(t => t.PenjualanID === penjualanID);
                
                if (!transaksi) {
                    alert('Transaksi tidak ditemukan');
                    return;
                }
                
                const modal = document.getElementById('detailModal');
                const content = document.getElementById('detailContent');
                
                let detailHTML = `
                    <div class="receipt-header">
                        <h3>TOKO KASIR PRO</h3>
                        <p>Detail Transaksi</p>
                        <p>No: ${transaksi.PenjualanID}</p>
                        <p>Tanggal: ${formatDate(transaksi.TanggalPenjualan)}</p>
                        <p>Pelanggan: ${transaksi.NamaPelanggan || 'Pelanggan Umum'}</p>
                    </div>
                    <div class="receipt-items">
                        <div class="receipt-item">
                            <span>Total Transaksi</span>
                            <span>${formatRupiah(transaksi.TotalHarga)}</span>
                        </div>
                    </div>
                    <div class="receipt-total">
                        <span>TOTAL:</span>
                        <span>${formatRupiah(transaksi.TotalHarga)}</span>
                    </div>
                    <div style="text-align: center; margin-top: 15px; font-size: 0.8em;">
                        <p>*** DETAIL TRANSAKSI ***</p>
                        <p>Fitur detail item akan tersedia soon</p>
                    </div>
                `;
                
                content.innerHTML = detailHTML;
                modal.style.display = 'block';
                
            } catch (error) {
                console.error('Error showing detail:', error);
                alert('Gagal memuat detail transaksi');
            }
        }

        // Print detail
        function printDetail() {
            const detailContent = document.getElementById('detailContent').innerHTML;
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Detail Transaksi</title>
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
                    ${detailContent}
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

        // Tutup modal detail
        function closeDetail() {
            document.getElementById('detailModal').style.display = 'none';
        }

        // Style untuk modal (ditambahkan inline di JavaScript)
        const modalStyle = `
            .modal {
                display: none;
                position: fixed;
                z-index: 1000;
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0,0,0,0.5);
            }
            .modal-content {
                background-color: white;
                margin: 5% auto;
                padding: 30px;
                border-radius: 15px;
                width: 80%;
                max-width: 500px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            }
            .receipt {
                font-family: 'Courier New', monospace;
                background: white;
                padding: 20px;
                border: 2px dashed #ccc;
                border-radius: 10px;
                margin-bottom: 20px;
            }
            .receipt-header {
                text-align: center;
                margin-bottom: 15px;
                border-bottom: 1px solid #eee;
                padding-bottom: 10px;
            }
            .receipt-item {
                display: flex;
                justify-content: space-between;
                margin-bottom: 5px;
                font-size: 0.9em;
            }
            .receipt-total {
                border-top: 2px solid #000;
                margin-top: 10px;
                padding-top: 10px;
                font-weight: bold;
                display: flex;
                justify-content: space-between;
            }
            .modal-buttons {
                display: flex;
                gap: 10px;
                justify-content: center;
                margin-top: 20px;
            }
            .print-btn, .close-btn {
                padding: 12px 25px;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 600;
            }
            .print-btn {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
            }
            .close-btn {
                background: #6c757d;
                color: white;
            }
        `;

        // Tambahkan style modal ke document
        const styleSheet = document.createElement("style");
        styleSheet.innerText = modalStyle;
        document.head.appendChild(styleSheet);