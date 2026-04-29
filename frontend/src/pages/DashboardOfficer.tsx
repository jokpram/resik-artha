import { useState, useEffect } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, XCircle, Users, List, Home, LayoutDashboard, FileText, Eye, Edit2, Wallet, Settings, Trash2, Store, ShoppingBag } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { History } from 'lucide-react';

interface WasteRecord {
    id_catat: string;
    berat: number;
    total_nilai: string;
    foto_url: string;
    status: 'MENUNGGU_VALIDASI' | 'TERVALIDASI' | 'DIBATALKAN';
    created_at: string;
    id_petugas: string | null;
    pengguna: {
        nama: string;
        email: string;
        dusun?: string;
        rt?: string;
        alamat?: string;
    };
    jenis_sampah: {
        id_jenis: string;
        nama_jenis: string;
        satuan: string;
        nilai_per_unit: string;
    };
}

interface Withdrawal {
    id_penarikan: string;
    jumlah: string;
    status: 'MENUNGGU_VALIDASI' | 'BERHASIL' | 'DIBATALKAN';
    created_at: string;
    pengguna: {
        nama: string;
        email: string;
        dusun?: string;
        rt?: string;
    };
}

interface OfficerWithdrawal {
    id_penarikan: string;
    jumlah: string;
    status: string;
    created_at: string;
}

interface UserData {
    id_pengguna: string;
    nama: string;
    email: string;
    no_hp: string;
    alamat: string;
    dusun: string;
    rt: string;
    total_berat: number;
    total_nilai: string;
    saldo: string;
}

interface WasteStat {
    id_jenis: string;
    total_berat: string;
    total_nilai: string;
    jenis_sampah: {
        nama_jenis: string;
        satuan: string;
    };
}

interface Product {
    id_produk: string;
    nama_produk: string;
    harga: string;
    stok: number;
    foto_url: string | null;
}

interface OrderItem {
    id_item: string;
    kuantitas: number;
    harga_satuan: string;
    produk: {
        nama_produk: string;
        foto_url: string | null;
    };
}

interface Order {
    id_pesanan: string;
    total_harga: string;
    status: 'MENUNGGU_DIPROSES' | 'DIPROSES' | 'SELESAI' | 'DIBATALKAN';
    metode_pembayaran: 'SALDO' | 'COD';
    created_at: string;
    pengguna: {
        nama: string;
        email: string;
        alamat: string;
        no_hp: string;
        dusun?: string;
        rt?: string;
    };
    items: OrderItem[];
}

export default function DashboardOfficer() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [records, setRecords] = useState<WasteRecord[]>([]);
    const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
    const [officerWithdrawals, setOfficerWithdrawals] = useState<OfficerWithdrawal[]>([]);
    const [users, setUsers] = useState<UserData[]>([]);
    const [wasteStats, setWasteStats] = useState<WasteStat[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [activeTab, setActiveTab] = useState('records');
    const [loading, setLoading] = useState(false);

    // Modals
    const [selectedRecord, setSelectedRecord] = useState<WasteRecord | null>(null);
    const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isUserDetailOpen, setIsUserDetailOpen] = useState(false);
    const [isWithdrawConfirmOpen, setIsWithdrawConfirmOpen] = useState(false);
    const [withdrawAmount, setWithdrawAmount] = useState('');

    // Edit Form State
    const [editWeight, setEditWeight] = useState('');
    const [editType, setEditType] = useState('');
    const [wasteTypes, setWasteTypes] = useState<any[]>([]);

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const [actionMeta, setActionMeta] = useState<{ id: string, type: 'waste' | 'withdrawal' } | null>(null);
    const [cancelReason, setCancelReason] = useState('');
    const [priceEdits, setPriceEdits] = useState<{ [key: string]: string }>({});
    const [newType, setNewType] = useState({ nama: '', satuan: 'kg', harga: '', kategori: 'ANORGANIK' });
    const [filterRange, setFilterRange] = useState('all'); // '1w', '1m', '6m', '1y'

    // Type Edit
    const [selectedType, setSelectedType] = useState<any>(null);
    const [isTypeEditOpen, setIsTypeEditOpen] = useState(false);
    const [typeEditForm, setTypeEditForm] = useState({ nama: '', satuan: '', harga: '', kategori: '' });

    // Marketplace modals
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [productForm, setProductForm] = useState({ nama: '', harga: '', stok: '', foto: null as File | null });
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

    // Type Delete
    const [isDeleteTypeOpen, setIsDeleteTypeOpen] = useState(false);
    const [typeToDelete, setTypeToDelete] = useState<any>(null);

    const openDeleteType = (type: any) => {
        setTypeToDelete(type);
        setIsDeleteTypeOpen(true);
    };

    const handleDeleteType = async () => {
        if (!typeToDelete) return;
        try {
            await client.delete(`/waste/types/${typeToDelete.id_jenis}`);
            toast.success('Jenis sampah dihapus');
            setIsDeleteTypeOpen(false);
            fetchData();
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal menghapus jenis sampah');
            setIsDeleteTypeOpen(false);
        }
    };

    const openTypeEdit = (type: any) => {
        setSelectedType(type);
        setTypeEditForm({
            nama: type.nama_jenis,
            satuan: type.satuan,
            harga: type.nilai_per_unit,
            kategori: type.kategori || 'ANORGANIK'
        });
        setIsTypeEditOpen(true);
    };

    const handleUpdateType = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedType) return;
        try {
            await client.put(`/waste/types/${selectedType.id_jenis}`, {
                nama_jenis: typeEditForm.nama,
                satuan: typeEditForm.satuan,
                nilai_per_unit: typeEditForm.harga,
                kategori: typeEditForm.kategori
            });
            toast.success('Jenis sampah diperbarui');
            setIsTypeEditOpen(false);
            fetchData();
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal memperbarui');
        }
    };

    const handlePriceChange = (id: string, val: string) => {
        setPriceEdits(prev => ({ ...prev, [id]: val }));
    };

    const handleAddType = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await client.post('/waste/types', {
                nama_jenis: newType.nama,
                satuan: newType.satuan,
                nilai_per_unit: newType.harga,
                kategori: newType.kategori
            });
            toast.success('Jenis sampah berhasil ditambahkan');
            setNewType({ nama: '', satuan: 'kg', harga: '', kategori: 'ANORGANIK' });
            fetchData();
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal menambah jenis sampah');
        }
    };

    const savePrice = async (id: string) => {
        try {
            const price = priceEdits[id];
            if (!price) return;
            await client.put(`/waste/types/${id}`, { nilai_per_unit: price });
            toast.success('Harga diperbarui');
            fetchData(); // Refresh data
            setPriceEdits(prev => {
                const newEdits = { ...prev };
                delete newEdits[id];
                return newEdits;
            });
        } catch (e: any) {
            toast.error('Gagal update harga');
        }
    };

    const handleOfficerWithdraw = async () => {
        setIsWithdrawConfirmOpen(false);
        try {
            const res = await client.post('/auth/officer/withdraw', { jumlah: withdrawAmount });
            toast.success(`Berhasil menarik Rp ${res.data.amount.toLocaleString('id-ID')}`);
            fetchData();
            setTimeout(() => window.location.reload(), 1500);
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal menarik saldo');
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const [recRes, userRes, statRes, withRes, typeRes, offWithRes, prodRes, ordRes] = await Promise.all([
                client.get('/waste'),
                client.get('/users'),
                client.get('/waste/stats'),
                client.get('/withdrawals'),
                client.get('/waste/types'),
                client.get('/auth/officer/withdrawals'),
                client.get('/marketplace/products'),
                client.get('/marketplace/orders')
            ]);
            setRecords(recRes.data);
            setUsers(userRes.data);
            setWasteStats(statRes.data);
            setWithdrawals(withRes.data);
            setWasteTypes(typeRes.data);
            setOfficerWithdrawals(offWithRes.data);
            setProducts(prodRes.data);
            setOrders(ordRes.data);
        } catch (e) {
            console.error(e);
            toast.error('Gagal memuat data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleValidate = (id: string, type: 'waste' | 'withdrawal') => {
        setActionMeta({ id, type });
        setIsConfirmOpen(true);
    };

    const executeValidate = async () => {
        if (!actionMeta) return;
        try {
            const endpoint = actionMeta.type === 'waste' ? `/waste/${actionMeta.id}/validate` : `/withdrawals/${actionMeta.id}/validate`;
            await client.patch(endpoint);
            toast.success('Berhasil divalidasi');
            fetchData();
            setIsConfirmOpen(false);
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal memvalidasi');
        }
    };

    const handleCancel = (id: string, type: 'waste' | 'withdrawal') => {
        setActionMeta({ id, type });
        setCancelReason('');
        setIsCancelOpen(true);
    };

    const executeCancel = async () => {
        if (!actionMeta || !cancelReason) return;
        try {
            const endpoint = actionMeta.type === 'waste' ? `/waste/${actionMeta.id}/cancel` : `/withdrawals/${actionMeta.id}/cancel`;
            await client.patch(endpoint, { keterangan: cancelReason });
            toast.success('Berhasil dibatalkan');
            fetchData();
            setIsCancelOpen(false);
        } catch (e: any) {
            toast.error(e.response?.data?.message || 'Gagal membatalkan');
        }
    };

    const handleDownloadPDF = async () => {
        try {
            const response = await client.get(`/reports/pdf?range=${filterRange}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'laporan_setoran.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (e) {
            toast.error('Gagal mengunduh PDF');
        }
    };

    const handleDownloadWithdrawalPDF = async () => {
        try {
            const response = await client.get(`/reports/withdrawals-pdf?range=${filterRange}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'laporan_penarikan.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (e) {
            toast.error('Gagal mengunduh PDF');
        }
    };

    const handleDownloadOfficerWithdrawalPDF = async () => {
        try {
            const response = await client.get(`/reports/officer-withdrawals-pdf?range=${filterRange}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'laporan_penarikan_admin.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (e) {
            toast.error('Gagal mengunduh PDF');
        }
    };

    const openEdit = (record: WasteRecord) => {
        setSelectedRecord(record);
        setEditWeight(record.berat.toString());
        setEditType(record.jenis_sampah.id_jenis);
        setIsEditOpen(true);
    };

    const handleUpdateRecord = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedRecord) return;
        try {
            const formData = new FormData();
            formData.append('berat', editWeight);
            formData.append('id_jenis', editType);

            await client.put(`/waste/${selectedRecord.id_catat}`, formData);
            toast.success('Catatan diperbarui');
            setIsEditOpen(false);
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal memperbarui');
        }
    };

    const menuItems = [
        { id: 'home', icon: Home, label: 'Beranda' },
        { id: 'stats', icon: LayoutDashboard, label: 'Statistik' },
        { id: 'records', icon: List, label: 'Catatan Sampah' },
        { id: 'withdrawals', icon: Wallet, label: 'Penarikan Saldo' },
        { id: 'users', icon: Users, label: 'Data Nasabah' },
        { id: 'admin_withdrawals', icon: History, label: 'Riwayat Saldo Admin' },
        { id: 'manage_waste', icon: Settings, label: 'Kelola Harga' },
        { id: 'marketplace_products', icon: Store, label: 'Kelola Toko' },
        { id: 'marketplace_orders', icon: ShoppingBag, label: 'Pesanan Masuk' },
    ];

    // Marketplace Handlers
    const handleProductSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('nama_produk', productForm.nama);
            formData.append('harga', productForm.harga);
            formData.append('stok', productForm.stok);
            if (productForm.foto) {
                formData.append('foto', productForm.foto);
            }

            if (editProduct) {
                await client.put(`/marketplace/products/${editProduct.id_produk}`, formData);
                toast.success('Produk berhasil diperbarui');
            } else {
                await client.post('/marketplace/products', formData);
                toast.success('Produk berhasil ditambahkan');
            }

            setIsProductModalOpen(false);
            setEditProduct(null);
            setProductForm({ nama: '', harga: '', stok: '', foto: null });
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal menyimpan produk');
        }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!confirm('Apakah Anda yakin ingin menghapus produk ini?')) return;
        try {
            await client.delete(`/marketplace/products/${id}`);
            toast.success('Produk berhasil dihapus');
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal menghapus produk');
        }
    };

    const handleUpdateOrderStatus = async (id: string, status: string) => {
        try {
            await client.patch(`/marketplace/orders/${id}/status`, { status });
            toast.success(`Status pesanan diperbarui menjadi ${status.replace('_', ' ')}`);
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal memperbarui status pesanan');
        }
    };

    const getStatusBadge = (status: string) => {
        let color = '#D97706';
        let bg = '#FEF3C7';
        if (status === 'TERVALIDASI' || status === 'BERHASIL') {
            color = '#059669';
            bg = '#ECFDF5';
        } else if (status === 'DIBATALKAN') {
            color = '#DC2626';
            bg = '#FEF2F2';
        }
        return (
            <span style={{
                background: bg, color: color, padding: '0.25rem 0.75rem',
                borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold'
            }}>
                {status.replace('_', ' ')}
            </span>
        );
    };

    return (
        <div style={{ display: 'flex', minHeight: 'calc(100vh - 64px)' }}>
            <Sidebar menuItems={menuItems} activeTab={activeTab} setActiveTab={(id) => id === 'home' ? navigate('/') : setActiveTab(id)} title="Menu Petugas" />

            <div style={{ flex: 1, padding: '2rem', background: '#F8FAFC', position: 'relative' }}>
                <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>Dashboard Petugas</h1>
                        <p style={{ color: 'var(--text-muted)' }}>Halo, {user?.email}.</p>
                    </div>
                    {/* Admin Savings Display */}
                    <div style={{ background: '#059669', color: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div>
                            <p style={{ fontSize: '0.875rem', opacity: 0.9 }}>Saldo Tabungan Admin (5%)</p>
                            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Rp {parseFloat((user as any)?.saldo || '0').toLocaleString('id-ID')}</p>
                        </div>
                        {parseFloat((user as any)?.saldo || '0') > 0 && (
                            <button onClick={() => { setWithdrawAmount((user as any)?.saldo || '0'); setIsWithdrawConfirmOpen(true); }} style={{ background: 'white', color: '#059669', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                Tarik Dana
                            </button>
                        )}
                    </div>
                </header>

                {loading && <div className="spinner"></div>}

                {/* Records Tab */}
                {!loading && activeTab === 'records' && (
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                            <h2>Catatan Sampah</h2>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <select value={filterRange} onChange={e => setFilterRange(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}>
                                    <option value="all">Semua Waktu</option>
                                    <option value="1w">1 Minggu Terakhir</option>
                                    <option value="1m">1 Bulan Terakhir</option>
                                    <option value="6m">6 Bulan Terakhir</option>
                                    <option value="1y">1 Tahun Terakhir</option>
                                </select>
                                <button onClick={handleDownloadPDF} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#DC2626', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
                                    <FileText size={16} /> Unduh PDF
                                </button>
                            </div>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#F3F4F6' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Tanggal</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Nasabah</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Lokasi</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Sampah</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Berat</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Nilai</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'center' }}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {records.map(r => (
                                        <tr key={r.id_catat} style={{ borderBottom: '1px solid #E5E7EB' }}>
                                            <td style={{ padding: '0.75rem' }}>{new Date(r.created_at).toLocaleString('id-ID')}</td>
                                            <td style={{ padding: '0.75rem' }}>{r.pengguna?.nama}</td>
                                            <td style={{ padding: '0.75rem' }}>
                                                {r.pengguna?.dusun ? `${r.pengguna.dusun}, ${r.pengguna.rt}` : '-'}
                                            </td>
                                            <td style={{ padding: '0.75rem' }}>{r.jenis_sampah?.nama_jenis}</td>
                                            <td style={{ padding: '0.75rem' }}>{r.berat} {r.jenis_sampah?.satuan}</td>
                                            <td style={{ padding: '0.75rem' }}>Rp {parseFloat(r.total_nilai).toLocaleString()}</td>
                                            <td style={{ padding: '0.75rem' }}>{getStatusBadge(r.status)}</td>
                                            <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                <button onClick={() => { setSelectedRecord(r); setIsDetailOpen(true); }} title="Detail Transaksi" style={{ color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer' }}><Eye size={18} /></button>
                                                {r.status === 'MENUNGGU_VALIDASI' && (
                                                    <>
                                                        <button onClick={() => openEdit(r)} title="Edit" style={{ color: '#D97706', background: 'none', border: 'none', cursor: 'pointer' }}><Edit2 size={18} /></button>
                                                        <button onClick={() => handleValidate(r.id_catat, 'waste')} title="Validasi" style={{ color: '#059669', background: 'none', border: 'none', cursor: 'pointer' }}><CheckCircle size={18} /></button>
                                                        <button onClick={() => handleCancel(r.id_catat, 'waste')} title="Batalkan" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer' }}><XCircle size={18} /></button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Withdrawals Tab */}
                {!loading && activeTab === 'withdrawals' && (
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                            <h2>Permintaan Penarikan Saldo</h2>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <select value={filterRange} onChange={e => setFilterRange(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}>
                                    <option value="all">Semua Waktu</option>
                                    <option value="1w">1 Minggu Terakhir</option>
                                    <option value="1m">1 Bulan Terakhir</option>
                                    <option value="6m">6 Bulan Terakhir</option>
                                    <option value="1y">1 Tahun Terakhir</option>
                                </select>
                                <button onClick={handleDownloadWithdrawalPDF} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#DC2626', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
                                    <FileText size={16} /> Unduh PDF
                                </button>
                            </div>
                        </div>
                        <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#F3F4F6' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Tanggal</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Nasabah</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Lokasi</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Jumlah</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'center' }}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {withdrawals.map(w => (
                                        <tr key={w.id_penarikan} style={{ borderBottom: '1px solid #E5E7EB' }}>
                                            <td style={{ padding: '0.75rem' }}>{new Date(w.created_at).toLocaleString('id-ID')}</td>
                                            <td style={{ padding: '0.75rem' }}>{w.pengguna?.nama}</td>
                                            <td style={{ padding: '0.75rem' }}>
                                                {w.pengguna?.dusun ? `${w.pengguna?.dusun}, ${w.pengguna?.rt}` : '-'}
                                            </td>
                                            <td style={{ padding: '0.75rem' }}>Rp {parseFloat(w.jumlah).toLocaleString()}</td>
                                            <td style={{ padding: '0.75rem' }}>{getStatusBadge(w.status)}</td>
                                            <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                {w.status === 'MENUNGGU_VALIDASI' && (
                                                    <>
                                                        <button onClick={() => handleValidate(w.id_penarikan, 'withdrawal')} title="Validasi" style={{ color: '#059669', background: 'none', border: 'none', cursor: 'pointer' }}><CheckCircle size={18} /></button>
                                                        <button onClick={() => handleCancel(w.id_penarikan, 'withdrawal')} title="Batalkan" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer' }}><XCircle size={18} /></button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Admin Withdrawals Tab */}
                {!loading && activeTab === 'admin_withdrawals' && (
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                            <h2>Riwayat Penarikan Saldo Admin</h2>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <select value={filterRange} onChange={e => setFilterRange(e.target.value)} style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}>
                                    <option value="all">Semua Waktu</option>
                                    <option value="1w">1 Minggu Terakhir</option>
                                    <option value="1m">1 Bulan Terakhir</option>
                                    <option value="6m">6 Bulan Terakhir</option>
                                    <option value="1y">1 Tahun Terakhir</option>
                                </select>
                                <button onClick={handleDownloadOfficerWithdrawalPDF} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#DC2626', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
                                    <FileText size={16} /> Unduh PDF
                                </button>
                            </div>
                        </div>
                        <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#F3F4F6' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Tanggal</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Jumlah</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {officerWithdrawals.map(w => (
                                        <tr key={w.id_penarikan} style={{ borderBottom: '1px solid #E5E7EB' }}>
                                            <td style={{ padding: '0.75rem' }}>{new Date(w.created_at).toLocaleString('id-ID')}</td>
                                            <td style={{ padding: '0.75rem' }}>Rp {parseFloat(w.jumlah).toLocaleString()}</td>
                                            <td style={{ padding: '0.75rem' }}>{getStatusBadge(w.status)}</td>
                                        </tr>
                                    ))}
                                    {officerWithdrawals.length === 0 && (
                                        <tr>
                                            <td colSpan={3} style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>Belum ada riwayat penarikan.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Users Tab */}
                {!loading && activeTab === 'users' && (
                    <div className="card">
                        <h2>Data Nasabah</h2>
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                            <thead>
                                <tr style={{ background: '#F3F4F6' }}>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Nama</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Dusun/RT</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Saldo</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'center' }}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id_pengguna} style={{ borderBottom: '1px solid #E5E7EB' }}>
                                        <td style={{ padding: '0.75rem' }}>
                                            <div style={{ fontWeight: '500' }}>{u.nama}</div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.email}</div>
                                        </td>
                                        <td style={{ padding: '0.75rem' }}>
                                            {u.dusun ? `${u.dusun}, ${u.rt}` : '-'}
                                        </td>
                                        <td style={{ padding: '0.75rem' }}>Rp {parseFloat(u.saldo || '0').toLocaleString()}</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                                            <button
                                                onClick={() => { setSelectedUser(u); setIsUserDetailOpen(true); }}
                                                style={{ background: '#EFF6FF', color: '#2563EB', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}
                                            >
                                                Lihat Profil
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Stats Tab (Simplified) */}
                {!loading && activeTab === 'stats' && (
                    <div className="card">
                        <h2>Statistik</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                            {wasteStats.map(s => (
                                <div key={s.id_jenis} style={{ padding: '1rem', border: '1px solid #eee', borderRadius: '8px' }}>
                                    <h3>{s.jenis_sampah.nama_jenis}</h3>
                                    <p>Total: {s.total_berat} {s.jenis_sampah.satuan}</p>
                                    <p style={{ color: 'green', fontWeight: 'bold' }}>Rp {parseFloat(s.total_nilai).toLocaleString()}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Manage Waste Prices Tab */}
                {!loading && activeTab === 'manage_waste' && (
                    <div className="card">
                        <h2>Kelola Harga Sampah</h2>
                        <p style={{ marginTop: '0.5rem', color: '#666' }}>Update harga beli sampah per kg atau tambah jenis baru.</p>

                        {/* Add New Type Form */}
                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#F8F9FA', borderRadius: '8px', border: '1px solid #E9ECEF' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Tambah Jenis Baru</h3>
                            <form onSubmit={handleAddType} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                                <div style={{ flex: 1, minWidth: '200px' }}>
                                    <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Nama Jenis</label>
                                    <input
                                        type="text"
                                        required
                                        value={newType.nama}
                                        onChange={e => setNewType({ ...newType, nama: e.target.value })}
                                        placeholder="Contoh: Daun Kering"
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                    />
                                </div>
                                <div style={{ width: '120px' }}>
                                    <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Kategori</label>
                                    <select
                                        value={newType.kategori}
                                        onChange={e => setNewType({ ...newType, kategori: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                    >
                                        <option value="ANORGANIK">Anorganik</option>
                                        <option value="ORGANIK">Organik</option>
                                    </select>
                                </div>
                                <div style={{ width: '100px' }}>
                                    <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Satuan</label>
                                    <input
                                        type="text"
                                        required
                                        value={newType.satuan}
                                        onChange={e => setNewType({ ...newType, satuan: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                    />
                                </div>
                                <div style={{ width: '150px' }}>
                                    <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Harga (Rp)</label>
                                    <input
                                        type="number"
                                        required
                                        value={newType.harga}
                                        onChange={e => setNewType({ ...newType, harga: e.target.value })}
                                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                    />
                                </div>
                                <button type="submit" style={{ padding: '0.5rem 1rem', background: '#2563EB', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', height: '38px' }}>
                                    Tambah
                                </button>
                            </form>
                        </div>

                        <div style={{ marginTop: '2rem' }}>
                            <h3 style={{ marginBottom: '1rem', borderBottom: '2px solid #ddd', paddingBottom: '0.5rem' }}>Organik</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                                {wasteTypes.filter(t => t.kategori === 'ORGANIK').map(t => (
                                    <div key={t.id_jenis} style={{ padding: '1rem', border: '1px solid #eee', borderRadius: '8px', background: '#f9fff9' }}>
                                        <div style={{ fontWeight: 'bold' }}>{t.nama_jenis}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>Satuan: {t.satuan}</div>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <span>Rp</span>
                                            <input
                                                type="number"
                                                value={priceEdits[t.id_jenis] !== undefined ? priceEdits[t.id_jenis] : t.nilai_per_unit}
                                                onChange={(e) => handlePriceChange(t.id_jenis, e.target.value)}
                                                style={{ padding: '0.25rem', border: '1px solid #ccc', borderRadius: '4px', width: '100px' }}
                                            />
                                            {priceEdits[t.id_jenis] !== undefined && priceEdits[t.id_jenis] != t.nilai_per_unit && (
                                                <button onClick={() => savePrice(t.id_jenis)} style={{ padding: '0.25rem 0.5rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                                    Simpan
                                                </button>
                                            )}
                                            <button onClick={() => openTypeEdit(t)} title="Edit Detail" style={{ padding: '0.25rem', color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}>
                                                <Edit2 size={16} />
                                            </button>
                                            <button onClick={() => openDeleteType(t)} title="Hapus Jenis" style={{ padding: '0.25rem', color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer' }}>
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {wasteTypes.filter(t => t.kategori === 'ORGANIK').length === 0 && <p>Belum ada data sampah organik.</p>}
                            </div>

                            <h3 style={{ marginTop: '2rem', marginBottom: '1rem', borderBottom: '2px solid #ddd', paddingBottom: '0.5rem' }}>Anorganik</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                                {wasteTypes.filter(t => t.kategori !== 'ORGANIK').map(t => (
                                    <div key={t.id_jenis} style={{ padding: '1rem', border: '1px solid #eee', borderRadius: '8px' }}>
                                        <div style={{ fontWeight: 'bold' }}>{t.nama_jenis}</div>
                                        <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>Satuan: {t.satuan}</div>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            <span>Rp</span>
                                            <input
                                                type="number"
                                                value={priceEdits[t.id_jenis] !== undefined ? priceEdits[t.id_jenis] : t.nilai_per_unit}
                                                onChange={(e) => handlePriceChange(t.id_jenis, e.target.value)}
                                                style={{ padding: '0.25rem', border: '1px solid #ccc', borderRadius: '4px', width: '100px' }}
                                            />
                                            {priceEdits[t.id_jenis] !== undefined && priceEdits[t.id_jenis] != t.nilai_per_unit && (
                                                <button onClick={() => savePrice(t.id_jenis)} style={{ padding: '0.25rem 0.5rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                                    Simpan
                                                </button>
                                            )}
                                            <button onClick={() => openTypeEdit(t)} title="Edit Detail" style={{ padding: '0.25rem', color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}>
                                                <Edit2 size={16} />
                                            </button>
                                            <button onClick={() => openDeleteType(t)} title="Hapus Jenis" style={{ padding: '0.25rem', color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer' }}>
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Marketplace Products Tab */}
                {!loading && activeTab === 'marketplace_products' && (
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                            <h2>Kelola Toko (Produk Turunan)</h2>
                            <button onClick={() => { setEditProduct(null); setProductForm({ nama: '', harga: '', stok: '', foto: null }); setIsProductModalOpen(true); }} style={{ background: '#2563EB', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
                                + Tambah Produk
                            </button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '1rem' }}>
                            {products.map(p => (
                                <div key={p.id_produk} style={{ border: '1px solid #eee', borderRadius: '8px', overflow: 'hidden', background: 'white' }}>
                                    <img src={p.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${p.foto_url}` : 'https://via.placeholder.com/250?text=No+Image'} alt={p.nama_produk} style={{ width: '100%', height: '150px', objectFit: 'cover' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/250?text=No+Image')} />
                                    <div style={{ padding: '1rem' }}>
                                        <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{p.nama_produk}</h3>
                                        <p style={{ color: '#059669', fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.5rem' }}>Rp {parseFloat(p.harga).toLocaleString('id-ID')}</p>
                                        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>Stok: {p.stok}</p>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button onClick={() => { setEditProduct(p); setProductForm({ nama: p.nama_produk, harga: parseFloat(p.harga).toString(), stok: p.stok.toString(), foto: null }); setIsProductModalOpen(true); }} style={{ flex: 1, padding: '0.5rem', background: '#F3F4F6', color: '#374151', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Edit</button>
                                            <button onClick={() => handleDeleteProduct(p.id_produk)} style={{ flex: 1, padding: '0.5rem', background: '#FEE2E2', color: '#DC2626', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hapus</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {products.length === 0 && <p style={{ color: '#666' }}>Belum ada produk. Tambahkan produk pertama Anda.</p>}
                        </div>
                    </div>
                )}

                {/* Marketplace Orders Tab */}
                {!loading && activeTab === 'marketplace_orders' && (
                    <div className="card">
                        <h2>Pesanan Masuk</h2>
                        <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#F3F4F6' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Tanggal/ID</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Pembeli</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Alamat</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Total Bayar</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'center' }}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map(o => (
                                        <tr key={o.id_pesanan} style={{ borderBottom: '1px solid #E5E7EB' }}>
                                            <td style={{ padding: '0.75rem' }}>
                                                {new Date(o.created_at).toLocaleString('id-ID')}
                                                <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{o.id_pesanan.split('-')[0]}</div>
                                            </td>
                                            <td style={{ padding: '0.75rem' }}>
                                                {o.pengguna.nama}
                                                <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>{o.pengguna.no_hp}</div>
                                            </td>
                                            <td style={{ padding: '0.75rem' }}>{o.pengguna.alamat} ({o.pengguna.dusun}, {o.pengguna.rt})</td>
                                            <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>
                                                Rp {parseFloat(o.total_harga).toLocaleString('id-ID')}
                                                <div style={{ marginTop: '0.25rem' }}>
                                                    <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', background: o.metode_pembayaran === 'COD' ? '#FEF3C7' : '#E0E7FF', color: o.metode_pembayaran === 'COD' ? '#D97706' : '#4338CA', borderRadius: '4px', fontWeight: 'bold' }}>
                                                        {o.metode_pembayaran === 'COD' ? 'COD' : 'Saldo'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '0.75rem' }}>{getStatusBadge(o.status)}</td>
                                            <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                <button onClick={() => { setSelectedOrder(o); setIsOrderModalOpen(true); }} style={{ padding: '0.4rem 0.8rem', background: '#EFF6FF', color: '#2563EB', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>Detail</button>
                                                {o.status === 'MENUNGGU_DIPROSES' && (
                                                    <button onClick={() => handleUpdateOrderStatus(o.id_pesanan, 'DIPROSES')} style={{ padding: '0.4rem 0.8rem', background: '#FEF3C7', color: '#D97706', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>Proses</button>
                                                )}
                                                {o.status === 'DIPROSES' && (
                                                    <button onClick={() => handleUpdateOrderStatus(o.id_pesanan, 'SELESAI')} style={{ padding: '0.4rem 0.8rem', background: '#ECFDF5', color: '#059669', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>Selesai</button>
                                                )}
                                                {o.status !== 'SELESAI' && o.status !== 'DIBATALKAN' && (
                                                    <button onClick={() => { if (confirm('Batalkan pesanan ini dan kembalikan saldo nasabah?')) handleUpdateOrderStatus(o.id_pesanan, 'DIBATALKAN'); }} style={{ padding: '0.4rem 0.8rem', background: '#FEE2E2', color: '#DC2626', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>Batal</button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {orders.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '1rem', color: '#666' }}>Belum ada pesanan</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Waste Detail Modal */}
            {isDetailOpen && selectedRecord && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '500px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h2>Detail Setoran</h2>
                        <img src={`${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${selectedRecord.foto_url}`} alt="Bukti" style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', margin: '1rem 0', borderRadius: '8px' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/300?text=No+Image')} />
                        <p><strong>Nasabah:</strong> {selectedRecord.pengguna?.nama} ({selectedRecord.pengguna?.email})</p>
                        <p><strong>Lokasi:</strong> {selectedRecord.pengguna?.dusun || '-'}, {selectedRecord.pengguna?.rt || '-'}</p>
                        <p><strong>Alamat:</strong> {selectedRecord.pengguna?.alamat || '-'}</p>
                        <p><strong>Jenis:</strong> {selectedRecord.jenis_sampah?.nama_jenis}</p>
                        <p><strong>Berat/Jumlah:</strong> {selectedRecord.berat} {selectedRecord.jenis_sampah?.satuan}</p>
                        <p><strong>Nilai:</strong> Rp {parseFloat(selectedRecord.total_nilai).toLocaleString()}</p>
                        <p><strong>Status:</strong> {selectedRecord.status}</p>
                        <button onClick={() => setIsDetailOpen(false)} style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: '#374151', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Tutup</button>
                    </div>
                </div>
            )}

            {/* User Profile Modal */}
            {isUserDetailOpen && selectedUser && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '500px', width: '90%' }}>
                        <h2>Profil Nasabah Lengkap</h2>
                        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <p><strong>Nama:</strong> {selectedUser.nama}</p>
                            <p><strong>Email:</strong> {selectedUser.email}</p>
                            <p><strong>No. HP:</strong> {selectedUser.no_hp}</p>
                            <p><strong>Dusun:</strong> {selectedUser.dusun || '-'}</p>
                            <p><strong>RT:</strong> {selectedUser.rt || '-'}</p>
                            <p><strong>Alamat Lengkap:</strong> {selectedUser.alamat || '-'}</p>
                            <hr style={{ margin: '1rem 0', borderTop: '1px solid #eee' }} />
                            <p><strong>Total Sampah:</strong> {selectedUser.total_berat} (Total Akumulasi)</p>
                            <p><strong>Total Pendapatan:</strong> Rp {parseFloat(selectedUser.total_nilai).toLocaleString()}</p>
                            <p><strong>Saldo Saat Ini:</strong> Rp {parseFloat(selectedUser.saldo).toLocaleString()}</p>
                        </div>
                        <button onClick={() => setIsUserDetailOpen(false)} style={{ marginTop: '1.5rem', padding: '0.5rem 1rem', background: '#374151', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', width: '100%' }}>Tutup</button>
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            {isConfirmOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h3>Konfirmasi Validasi</h3>
                        <p style={{ margin: '1rem 0', color: '#4B5563' }}>Apakah Anda yakin ingin memvalidasi permintaan ini?</p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => setIsConfirmOpen(false)} style={{ padding: '0.5rem 1rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Batal</button>
                            <button onClick={executeValidate} style={{ padding: '0.5rem 1rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Ya, Validasi</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Cancel Reason Modal */}
            {isCancelOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h3>Pembatalan</h3>
                        <p style={{ margin: '1rem 0 0.5rem', color: '#4B5563' }}>Masukkan alasan pembatalan:</p>
                        <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Contoh: Berat tidak sesuai"
                            style={{ width: '100%', padding: '0.5rem', border: '1px solid #D1D5DB', borderRadius: '4px', marginBottom: '1.5rem' }}
                        />
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => setIsCancelOpen(false)} style={{ padding: '0.5rem 1rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Batal</button>
                            <button
                                onClick={executeCancel}
                                disabled={!cancelReason}
                                style={{ padding: '0.5rem 1rem', background: '#DC2626', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', opacity: !cancelReason ? 0.5 : 1 }}
                            >
                                Batalkan Permintaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {isEditOpen && selectedRecord && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h2>Edit Setoran</h2>
                        <form onSubmit={handleUpdateRecord}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Jenis Sampah</label>
                                <select value={editType} onChange={e => setEditType(e.target.value)} style={{ width: '100%', padding: '0.5rem' }}>
                                    {wasteTypes.map(t => (
                                        <option key={t.id_jenis} value={t.id_jenis}>{t.nama_jenis} ({t.nilai_per_unit}/kg)</option>
                                    ))}
                                </select>
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label>
                                    {(() => {
                                        const t = wasteTypes.find(type => type.id_jenis === editType);
                                        return t ? `Jumlah (${t.satuan})` : 'Jumlah';
                                    })()}
                                </label>
                                <input type="number" step="0.1" value={editWeight} onChange={e => setEditWeight(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                                <button type="button" onClick={() => setIsEditOpen(false)} style={{ padding: '0.5rem 1rem', background: '#ccc', border: 'none', borderRadius: '4px' }}>Batal</button>
                                <button type="submit" style={{ padding: '0.5rem 1rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px' }}>Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Waste Type Modal */}
            {isTypeEditOpen && selectedType && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h2>Edit Jenis Sampah</h2>
                        <form onSubmit={handleUpdateType}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Nama Jenis</label>
                                <input
                                    type="text"
                                    value={typeEditForm.nama}
                                    onChange={e => setTypeEditForm({ ...typeEditForm, nama: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Kategori</label>
                                <select
                                    value={typeEditForm.kategori}
                                    onChange={e => setTypeEditForm({ ...typeEditForm, kategori: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                >
                                    <option value="ANORGANIK">Anorganik</option>
                                    <option value="ORGANIK">Organik</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Satuan</label>
                                <input
                                    type="text"
                                    value={typeEditForm.satuan}
                                    onChange={e => setTypeEditForm({ ...typeEditForm, satuan: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Harga (Rp)</label>
                                <input
                                    type="number"
                                    value={typeEditForm.harga}
                                    onChange={e => setTypeEditForm({ ...typeEditForm, harga: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                                <button type="button" onClick={() => setIsTypeEditOpen(false)} style={{ padding: '0.5rem 1rem', background: '#ccc', border: 'none', borderRadius: '4px' }}>Batal</button>
                                <button type="submit" style={{ padding: '0.5rem 1rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px' }}>Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Type Confirmation Modal */}
            {isDeleteTypeOpen && typeToDelete && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h3>Hapus Jenis Sampah?</h3>
                        <p style={{ margin: '1rem 0', color: '#4B5563' }}>
                            Apakah Anda yakin ingin menghapus <strong>{typeToDelete.nama_jenis}</strong>?
                            <br />
                            <small style={{ color: '#DC2626' }}>Tindakan ini tidak dapat dibatalkan.</small>
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => setIsDeleteTypeOpen(false)} style={{ padding: '0.5rem 1rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Batal</button>
                            <button onClick={handleDeleteType} style={{ padding: '0.5rem 1rem', background: '#DC2626', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hapus</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Admin Withdraw Confirmation Modal */}
            {isWithdrawConfirmOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '400px', width: '90%' }}>
                        <h3>Penarikan Saldo Admin</h3>
                        <p style={{ margin: '1rem 0 0.5rem', color: '#4B5563' }}>Masukkan nominal yang ingin ditarik:</p>
                        <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
                            <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }}>Rp</span>
                            <input
                                type="number"
                                value={withdrawAmount}
                                onChange={(e) => setWithdrawAmount(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.5rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '1.125rem' }}
                                placeholder="0"
                            />
                        </div>
                        <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '1.5rem' }}>Saldo saat ini: Rp {parseFloat((user as any)?.saldo || '0').toLocaleString('id-ID')}</p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => setIsWithdrawConfirmOpen(false)} style={{ padding: '0.5rem 1rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Batal</button>
                            <button onClick={handleOfficerWithdraw} disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0 || parseFloat(withdrawAmount) > parseFloat((user as any)?.saldo || '0')} style={{ padding: '0.5rem 1rem', background: '#059669', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', opacity: (!withdrawAmount || parseFloat(withdrawAmount) <= 0 || parseFloat(withdrawAmount) > parseFloat((user as any)?.saldo || '0')) ? 0.5 : 1 }}>Tarik Dana</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Product Modal */}
            {isProductModalOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '500px', width: '90%' }}>
                        <h2>{editProduct ? 'Edit Produk' : 'Tambah Produk Baru'}</h2>
                        <form onSubmit={handleProductSubmit} style={{ marginTop: '1rem' }}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Nama Produk</label>
                                <input type="text" value={productForm.nama} onChange={e => setProductForm({ ...productForm, nama: e.target.value })} required style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }} />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Harga (Rp)</label>
                                <input type="number" min="0" value={productForm.harga} onChange={e => setProductForm({ ...productForm, harga: e.target.value })} required style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }} />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Stok Tersedia</label>
                                <input type="number" min="0" value={productForm.stok} onChange={e => setProductForm({ ...productForm, stok: e.target.value })} required style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }} />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Foto Produk</label>
                                <input type="file" accept="image/*" onChange={e => setProductForm({ ...productForm, foto: e.target.files ? e.target.files[0] : null })} style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: '4px' }} />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                                <button type="button" onClick={() => setIsProductModalOpen(false)} style={{ padding: '0.5rem 1rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Batal</button>
                                <button type="submit" style={{ padding: '0.5rem 1rem', background: '#2563EB', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Simpan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Order Detail Modal */}
            {isOrderModalOpen && selectedOrder && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <div>
                                <h2>Detail Pesanan</h2>
                                <span style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem', background: selectedOrder.metode_pembayaran === 'COD' ? '#FEF3C7' : '#E0E7FF', color: selectedOrder.metode_pembayaran === 'COD' ? '#D97706' : '#4338CA', borderRadius: '4px', fontWeight: 'bold', display: 'inline-block', marginTop: '0.5rem' }}>
                                    {selectedOrder.metode_pembayaran === 'COD' ? 'Pembayaran: COD' : 'Pembayaran: Saldo'}
                                </span>
                            </div>
                            {getStatusBadge(selectedOrder.status)}
                        </div>

                        <div style={{ background: '#F9FAFB', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Informasi Pembeli</h3>
                            <p><strong>Nama:</strong> {selectedOrder.pengguna.nama}</p>
                            <p><strong>No. HP:</strong> {selectedOrder.pengguna.no_hp}</p>
                            <p><strong>Alamat:</strong> {selectedOrder.pengguna.alamat} ({selectedOrder.pengguna.dusun}, {selectedOrder.pengguna.rt})</p>
                        </div>

                        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Item Pesanan</h3>
                        <div style={{ border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden' }}>
                            {selectedOrder.items.map(item => (
                                <div key={item.id_item} style={{ display: 'flex', gap: '1rem', padding: '1rem', borderBottom: '1px solid #E5E7EB', alignItems: 'center' }}>
                                    <img src={item.produk.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${item.produk.foto_url}` : 'https://via.placeholder.com/60?text=Barang'} alt={item.produk.nama_produk} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/60?text=Barang')} />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontWeight: 'bold' }}>{item.produk.nama_produk}</p>
                                        <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>{item.kuantitas} x Rp {parseFloat(item.harga_satuan).toLocaleString('id-ID')}</p>
                                    </div>
                                    <div style={{ fontWeight: 'bold' }}>
                                        Rp {(item.kuantitas * parseFloat(item.harga_satuan)).toLocaleString('id-ID')}
                                    </div>
                                </div>
                            ))}
                            <div style={{ padding: '1rem', background: '#F9FAFB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold' }}>Total Pembayaran ({selectedOrder.metode_pembayaran === 'COD' ? 'Tagih Saat COD' : 'Dari Saldo'}):</span>
                                <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#059669' }}>Rp {parseFloat(selectedOrder.total_harga).toLocaleString('id-ID')}</span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                            <button onClick={() => setIsOrderModalOpen(false)} style={{ padding: '0.5rem 1rem', background: '#374151', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Tutup</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
