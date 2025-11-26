let customers = [];
let currentPage = 1;
const itemsPerPage = 10;

// Load pelanggan dari database - PERBAIKI PATH
async function loadCustomers() {
    try {
        showLoading('Memuat data pelanggan...');
        const response = await fetch('api/api.php?action=get_pelanggan');
        const result = await response.json();
        
        if (result.success) {
            customers = result.data;
            displayCustomers();
            updatePagination();
        } else {
            showError('Gagal memuat pelanggan: ' + result.error);
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Terjadi kesalahan saat memuat pelanggan: ' + error.message);
    }
}

// Tampilkan pelanggan dalam tabel
function displayCustomers() {
    const container = document.getElementById('customersTableContainer');
    
    if (customers.length === 0) {
        container.innerHTML = '<div class="loading">Tidak ada pelanggan. Tambahkan pelanggan baru.</div>';
        return;
    }

    // Pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedCustomers = customers.slice(startIndex, endIndex);

    let html = `
        <table class="customer-table">
            <thead>
                <tr>
                    <th>Nama Pelanggan</th>
                    <th>Alamat</th>
                    <th>Nomor Telepon</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
    `;

    paginatedCustomers.forEach(customer => {
        const initials = getInitials(customer.NamaPelanggan);
        html += `
            <tr>
                <td>
                    <div class="customer-name">
                        <div class="customer-avatar">${initials}</div>
                        ${customer.NamaPelanggan}
                    </div>
                </td>
                <td>${customer.Alamat}</td>
                <td>${customer.NomorTelepon}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-edit" onclick="editCustomer(${customer.PelangganID})">Edit</button>
                        <button class="btn-delete" onclick="deleteCustomer(${customer.PelangganID})">Hapus</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

// Tambah pelanggan baru - PERBAIKI PATH
async function addCustomer() {
    const nameInput = document.getElementById('customerName');
    const addressInput = document.getElementById('customerAddress');
    const phoneInput = document.getElementById('customerPhone');
    
    const name = nameInput.value.trim();
    const address = addressInput.value.trim();
    const phone = phoneInput.value.trim();

    if (!name || !address || !phone) {
        alert('Semua field harus diisi!');
        return;
    }

    const customerData = {
        NamaPelanggan: name,
        Alamat: address,
        NomorTelepon: phone
    };

    try {
        const response = await fetch('api/api.php?action=add_pelanggan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(customerData)
        });

        const result = await response.json();
        
        if (result.success) {
            // Reset form
            nameInput.value = '';
            addressInput.value = '';
            phoneInput.value = '';
            
            alert('Pelanggan berhasil ditambahkan!');
            loadCustomers(); // Reload daftar pelanggan
        } else {
            alert('Gagal menambah pelanggan: ' + result.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Terjadi kesalahan saat menambah pelanggan');
    }
}

// Edit pelanggan (placeholder)
function editCustomer(customerID) {
    alert('Fitur edit pelanggan akan segera tersedia!');
}

// Hapus pelanggan (placeholder)
function deleteCustomer(customerID) {
    if (confirm('Apakah Anda yakin ingin menghapus pelanggan ini?')) {
        alert('Fitur hapus pelanggan akan segera tersedia!');
    }
}

// Dapatkan inisial nama
function getInitials(name) {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().substring(0, 2);
}

// Update pagination info
function updatePagination() {
    const totalItems = customers.length;
    const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);
    
    document.getElementById('paginationInfo').textContent = 
        `Showing ${startItem} to ${endItem} of ${totalItems} entries`;
}

// Previous page
function previousPage() {
    if (currentPage > 1) {
        currentPage--;
        displayCustomers();
        updatePagination();
    }
}

// Next page
function nextPage() {
    const totalPages = Math.ceil(customers.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        displayCustomers();
        updatePagination();
    }
}

// Tampilkan loading
function showLoading(message) {
    const container = document.getElementById('customersTableContainer');
    container.innerHTML = `<div class="loading">${message}</div>`;
}

// Tampilkan error
function showError(message) {
    const container = document.getElementById('customersTableContainer');
    container.innerHTML = `<div class="loading" style="color: #ff6b6b;">${message}</div>`;
}

// Load data saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    loadCustomers();
});