// Format angka ke Rupiah
function formatRupiah(angka) {
    return 'Rp ' + parseInt(angka).toLocaleString('id-ID');
}

// Format tanggal
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Format waktu
function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Load dashboard data
async function loadDashboardData() {
    try {
        // Load summary data
        await loadSummary();
        
        // Load weekly sales
        await loadWeeklySales();
        
        // Load recent transactions
        await loadRecentTransactions();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showError('Gagal memuat data dashboard: ' + error.message);
    }
}

// Load summary data dengan fallback
async function loadSummary() {
try {
console.log('Memuat summary dashboard...');
const response = await fetch('api/api.php?action=get_dashboard_summary');

if (!response.ok) {
    // Jika endpoint tidak ada, gunakan fallback
    await loadSummaryFallback();
    return;
}

const text = await response.text();
console.log('Raw response summary:', text);

if (!text) {
    throw new Error('Response kosong dari server');
}

const result = JSON.parse(text);
console.log('Parsed summary result:', result);

if (result.success) {
    const data = result.data;
    document.getElementById('todayRevenue').textContent = formatRupiah(data.today_revenue);
    document.getElementById('todayTransactions').textContent = data.today_transactions;
    document.getElementById('weeklyTransactions').textContent = data.weekly_transactions;
} else {
    throw new Error(result.error || 'Gagal memuat summary dashboard');
}

} catch (error) {
console.error('Error loading summary:', error);
// Gunakan fallback
await loadSummaryFallback();
}
}

// Fallback untuk summary
async function loadSummaryFallback() {
try {
// Coba ambil data dari endpoint penjualan biasa
const response = await fetch('api/api.php?action=get_penjualan');

if (response.ok) {
    const result = await response.json();
    if (result.success) {
        const today = new Date().toISOString().split('T')[0];
        let todayRevenue = 0;
        let todayTransactions = 0;
        let weeklyTransactions = 0;
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        result.data.forEach(transaksi => {
            const transaksiDate = transaksi.TanggalPenjualan;
            if (transaksiDate === today) {
                todayRevenue += parseFloat(transaksi.TotalHarga || 0);
                todayTransactions++;
            }
            
            // Hitung transaksi 7 hari terakhir
            const transaksiDateTime = new Date(transaksiDate);
            if (transaksiDateTime >= oneWeekAgo) {
                weeklyTransactions++;
            }
        });
        
        document.getElementById('todayRevenue').textContent = formatRupiah(todayRevenue);
        document.getElementById('todayTransactions').textContent = todayTransactions;
        document.getElementById('weeklyTransactions').textContent = weeklyTransactions;
        return;
    }
}

// Jika semua gagal, set default values
document.getElementById('todayRevenue').textContent = 'Rp 0';
document.getElementById('todayTransactions').textContent = '0';
document.getElementById('weeklyTransactions').textContent = '0';

} catch (fallbackError) {
console.error('Fallback juga error:', fallbackError);
document.getElementById('todayRevenue').textContent = 'Rp 0';
document.getElementById('todayTransactions').textContent = '0';
document.getElementById('weeklyTransactions').textContent = '0';
}
}

// Load weekly sales data
async function loadWeeklySales() {
    try {
        const container = document.getElementById('weeklySalesContainer');
        
        // Generate last 7 days
        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const salesData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dayName = days[date.getDay()];
            // Simulasi data - dalam implementasi real, ambil dari API
            const revenue = Math.floor(Math.random() * 1000000) + 100000;
            salesData.push({ day: dayName, revenue: revenue });
        }

        let html = '<ul class="transaction-list">';
        salesData.forEach(item => {
            html += `
                <li class="transaction-item">
                    <span class="day-label">${item.day}</span>
                    <span class="transaction-amount">${formatRupiah(item.revenue)}</span>
                </li>
            `;
        });
        html += '</ul>';
        
        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading weekly sales:', error);
        document.getElementById('weeklySalesContainer').innerHTML = 
            '<div class="error">Gagal memuat data penjualan</div>';
    }
}

// Load revenue statistics
async function loadRevenueStats() {
    try {
        const container = document.getElementById('revenueStatsContainer');
        
        // Data sample untuk statistik
        const statsData = [
            { period: 'Hari Ini', amount: 'Rp 369.000' },
            { period: 'Minggu Ini', amount: 'Rp 2.500.000' },
            { period: 'Bulan Ini', amount: 'Rp 8.750.000' },
            { period: 'Tahun Ini', amount: 'Rp 95.000.000' }
        ];

        let html = '<ul class="transaction-list">';
        statsData.forEach(stat => {
            html += `
                <li class="transaction-item">
                    <span>${stat.period}</span>
                    <span class="transaction-amount">${stat.amount}</span>
                </li>
            `;
        });
        html += '</ul>';
        
        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading revenue stats:', error);
        document.getElementById('revenueStatsContainer').innerHTML = 
            '<div class="error">Gagal memuat statistik pendapatan</div>';
    }
}

// Load recent transactions dengan fallback
async function loadRecentTransactions() {
try {
const container = document.getElementById('recentTransactionsContainer');
container.innerHTML = '<div class="loading">Memuat transaksi terbaru...</div>';

console.log('Memuat transaksi terbaru...');
const response = await fetch('api/api.php?action=get_penjualan_terbaru');

if (!response.ok) {
    // Jika endpoint tidak ada, gunakan fallback
    await loadRecentTransactionsFallback();
    return;
}

const text = await response.text();
console.log('Raw response transactions:', text);

if (!text) {
    throw new Error('Response kosong dari server');
}

const result = JSON.parse(text);
console.log('Parsed transactions result:', result);

let transactions = [];

if (result.success && result.data) {
    transactions = result.data.slice(0, 5);
} else {
    throw new Error(result.error || 'Gagal memuat transaksi terbaru');
}

displayTransactionsTable(transactions, container);

} catch (error) {
console.error('Error loading recent transactions:', error);
// Gunakan fallback
await loadRecentTransactionsFallback();
}
}

// Fallback untuk recent transactions
async function loadRecentTransactionsFallback() {
try {
const container = document.getElementById('recentTransactionsContainer');
const response = await fetch('api/api.php?action=get_penjualan');

if (response.ok) {
    const result = await response.json();
    if (result.success && result.data) {
        const transactions = result.data.slice(0, 5);
        displayTransactionsTable(transactions, container);
        return;
    }
}

// Jika semua gagal, tampilkan pesan
container.innerHTML = '<div class="loading">Belum ada transaksi</div>';

} catch (fallbackError) {
console.error('Fallback juga error:', fallbackError);
container.innerHTML = '<div class="error">Gagal memuat transaksi</div>';
}
}

// Helper function untuk menampilkan tabel transaksi
function displayTransactionsTable(transactions, container) {
if (transactions.length === 0) {
container.innerHTML = '<div class="loading">Belum ada transaksi hari ini</div>';
return;
}

let html = `
<table>
    <thead>
        <tr>
            <th>Waktu</th>
            <th>No. Nota</th>
            <th>Pelanggan</th>
            <th>Total</th>
        </tr>
    </thead>
    <tbody>
`;

transactions.forEach(transaksi => {
let waktu = '00:00';
if (transaksi.TanggalPenjualan) {
    if (transaksi.TanggalPenjualan.includes(' ')) {
        waktu = formatTime(transaksi.TanggalPenjualan);
    } else {
        waktu = '10:00';
    }
}

html += `
    <tr>
        <td><span class="time-badge">${waktu}</span></td>
        <td>${transaksi.PenjualanID || 'N/A'}</td>
        <td class="customer-name">${transaksi.NamaPelanggan || 'Pelanggan Umum'}</td>
        <td>${formatRupiah(transaksi.TotalHarga || 0)}</td>
    </tr>
`;
});

html += '</tbody></table>';
container.innerHTML = html;
}

// Tampilkan error
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = message;
    document.querySelector('.container').appendChild(errorDiv);
    
    // Hapus error setelah 5 detik
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

// Load data saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    loadDashboardData();
    loadRevenueStats();
    
    // Auto refresh setiap 30 detik
    setInterval(() => {
        loadDashboardData();
    }, 30000);
});