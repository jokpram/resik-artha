import { useState, useEffect } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, XCircle, History, Upload, User as UserIcon, Wallet, Weight, Home, LayoutDashboard, ArrowUpFromLine, Store, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/Sidebar';
import { useNavigate } from 'react-router-dom';

interface WasteType {
    id_jenis: string;
    nama_jenis: string;
    satuan: string;
    nilai_per_unit: string;
}

interface WasteRecord {
    id_catat: string;
    berat: number;
    total_nilai: string;
    foto_url: string;
    status: 'MENUNGGU_VALIDASI' | 'TERVALIDASI' | 'DIBATALKAN';
    created_at: string;
    jenis_sampah: {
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
}

interface UserProfile {
    nama: string;
    email: string; // added
    alamat: string;
    no_hp: string;
    dusun: string; // added
    rt: string; // added
    total_berat: number; // Raw sum, might be mixed units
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
    items: OrderItem[];
}

export default function DashboardUser() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [types, setTypes] = useState<WasteType[]>([]);
    const [records, setRecords] = useState<WasteRecord[]>([]);
    const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
    const [wasteStats, setWasteStats] = useState<WasteStat[]>([]);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(false);

    // Form State
    const [items, setItems] = useState<{ id_jenis: string, berat: string }[]>([{ id_jenis: '', berat: '' }]);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [message, setMessage] = useState('');

    // Marketplace Order Form State
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
    const [buyQuantity, setBuyQuantity] = useState(1);
    const [paymentMethod, setPaymentMethod] = useState<'SALDO' | 'COD'>('SALDO');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

    const addItem = () => {
        setItems([...items, { id_jenis: '', berat: '' }]);
    };

    const removeItem = (index: number) => {
        const newItems = items.filter((_, i) => i !== index);
        setItems(newItems);
    };

    const updateItem = (index: number, field: 'id_jenis' | 'berat', value: string) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    const calculateTotal = () => {
        return items.reduce((sum, item) => {
            const type = types.find(t => t.id_jenis === item.id_jenis);
            const val = type ? parseFloat(type.nilai_per_unit) : 0;
            const w = parseFloat(item.berat) || 0;
            return sum + (val * w);
        }, 0);
    };

    // Withdrawal Form State
    const [withdrawAmount, setWithdrawAmount] = useState('');

    // Profile Form State
    const [pNama, setPNama] = useState('');
    const [pEmail, setPEmail] = useState('');
    const [pAlamat, setPAlamat] = useState('');
    const [pNoHp, setPNoHp] = useState('');
    const [pDusun, setPDusun] = useState('');
    const [pRt, setPRt] = useState('');
    const [pMsg, setPMsg] = useState('');

    const fetchData = async () => {
        try {
            const results = await Promise.allSettled([
                client.get('/waste/types'),
                client.get('/waste'),
                client.get('/users/profile'),
                client.get('/waste/stats'),
                client.get('/withdrawals'),
                client.get('/marketplace/products'),
                client.get('/marketplace/orders')
            ]);

            if (results[0].status === 'fulfilled') setTypes(results[0].value.data);
            if (results[1].status === 'fulfilled') setRecords(results[1].value.data);

            if (results[2].status === 'fulfilled') {
                const profData = results[2].value.data;
                setProfile(profData);
                setPNama(profData.nama || '');
                setPEmail(profData.email || '');
                setPAlamat(profData.alamat || '');
                setPNoHp(profData.no_hp || '');
                setPDusun(profData.dusun || '');
                setPRt(profData.rt || '');
            }

            if (results[3].status === 'fulfilled') setWasteStats(results[3].value.data);
            if (results[4].status === 'fulfilled') setWithdrawals(results[4].value.data);
            if (results[5].status === 'fulfilled') setProducts(results[5].value.data);
            if (results[6].status === 'fulfilled') setOrders(results[6].value.data);

        } catch (e) {
            console.error('Error fetching dashboard data:', e);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const f = e.target.files[0];
            setFile(f);
            setPreview(URL.createObjectURL(f));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage('');
        const validItems = items.filter(i => i.id_jenis && i.berat);

        if (!file || validItems.length === 0) {
            setMessage('Mohon lengkapi data dan foto bukti');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('items', JSON.stringify(validItems));
        formData.append('foto', file);

        try {
            await client.post('/waste', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            toast.success('Sampah berhasil dicatat!');
            setFile(null);
            setPreview(null);
            setItems([{ id_jenis: '', berat: '' }]);
            fetchData();
            setActiveTab('history');
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Gagal mencatat sampah';
            setMessage(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleWithdraw = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await client.post('/withdrawals', { jumlah: withdrawAmount });
            toast.success('Permintaan penarikan dikirim');
            setWithdrawAmount('');
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal mengirim permintaan');
        } finally {
            setLoading(false);
        }
    };

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await client.put('/users/profile', {
                nama: pNama,
                email: pEmail,
                alamat: pAlamat,
                no_hp: pNoHp,
                dusun: pDusun,
                rt: pRt
            });
            toast.success('Profil berhasil diperbarui');
            setPMsg('Profil berhasil diperbarui');
            fetchData();
        } catch (err: any) {
            toast.error('Gagal memperbarui profil');
            setPMsg('Gagal memperbarui profil');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleTabChange = (id: string) => {
        if (id === 'home') {
            navigate('/');
        } else {
            setActiveTab(id);
        }
    };

    const menuItems = [
        { id: 'home', icon: Home, label: 'Beranda' },
        { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { id: 'record', icon: PlusCircle, label: 'Setor Sampah' },
        { id: 'withdraw', icon: ArrowUpFromLine, label: 'Penarikan' },
        { id: 'history', icon: History, label: 'Riwayat' },
        { id: 'marketplace', icon: Store, label: 'Marketplace' },
        { id: 'orders', icon: ShoppingBag, label: 'Pesanan Saya' },
        { id: 'profile', icon: UserIcon, label: 'Profil' }
    ];

    const getStatusParams = (status: string) => {
        // ... (existing)
        if (status === 'TERVALIDASI' || status === 'BERHASIL' || status === 'SELESAI') return { bg: '#ECFDF5', color: '#047857', label: 'SUKSES' };
        if (status === 'DIBATALKAN') return { bg: '#FEF2F2', color: '#B91C1C', label: 'BATAL' };
        if (status === 'DIPROSES') return { bg: '#DBEAFE', color: '#1D4ED8', label: 'DIPROSES' };
        return { bg: '#FEF3C7', color: '#D97706', label: 'MENUNGGU' };
    };

    const handleBuyProduct = async () => {
        if (!selectedProduct) return;
        setLoading(true);
        try {
            await client.post('/marketplace/orders', {
                items: [{ id_produk: selectedProduct.id_produk, kuantitas: buyQuantity }],
                metode_pembayaran: paymentMethod
            });
            toast.success(paymentMethod === 'SALDO' ? 'Pesanan berhasil dibuat! Saldo Anda telah dipotong.' : 'Pesanan COD berhasil dibuat!');
            setIsBuyModalOpen(false);
            setBuyQuantity(1);
            setPaymentMethod('SALDO');
            setSelectedProduct(null);
            fetchData();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Gagal membuat pesanan');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', minHeight: 'calc(100vh - 64px)' }}>
            <Sidebar menuItems={menuItems} activeTab={activeTab} setActiveTab={handleTabChange} />

            <div style={{ flex: 1, padding: '2rem', background: '#F8FAFC' }}>
                <header style={{ marginBottom: '2rem' }}>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>Dashboard Nasabah</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Hai, {profile?.nama || user?.email}. Selamat datang kembali!</p>
                </header>

                {activeTab === 'dashboard' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ padding: '0.75rem', background: '#ECFDF5', borderRadius: '50%', color: '#059669' }}>
                                    <Wallet size={24} />
                                </div>
                                <div>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Saldo Saat Ini</p>
                                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#059669' }}>
                                        Rp {parseFloat(profile?.saldo || '0').toLocaleString('id-ID')}
                                    </p>
                                    {records.some(r => r.status === 'MENUNGGU_VALIDASI') && (
                                        <p style={{ fontSize: '0.75rem', color: '#D97706', marginTop: '0.25rem' }}>
                                            + Rp {records.filter(r => r.status === 'MENUNGGU_VALIDASI').reduce((sum, r) => sum + parseFloat(r.total_nilai), 0).toLocaleString('id-ID')} (Menunggu Validasi)
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ padding: '0.75rem', background: '#EFF6FF', borderRadius: '50%', color: '#2563EB' }}>
                                    <Weight size={24} />
                                </div>
                                <div>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total Berat Sampah</p>
                                    <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#2563EB' }}>
                                        {profile?.total_berat || 0}
                                    </p>
                                    {records.some(r => r.status === 'MENUNGGU_VALIDASI') && (
                                        <p style={{ fontSize: '0.75rem', color: '#D97706', marginTop: '0.25rem' }}>
                                            + {records.filter(r => r.status === 'MENUNGGU_VALIDASI').reduce((sum, r) => sum + parseFloat(r.berat.toString()), 0).toFixed(1)} (Menunggu)
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="card">
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>Statistik Jenis Sampah</h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                                {wasteStats.map(stat => (
                                    <div key={stat.id_jenis} style={{ padding: '1rem', border: '1px solid #E5E7EB', borderRadius: '0.5rem', background: '#FAFAFA' }}>
                                        <p style={{ fontWeight: 'bold', fontSize: '1rem', marginBottom: '0.5rem' }}>{stat.jenis_sampah.nama_jenis}</p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                                            <span style={{ color: '#6B7280' }}>Berat:</span>
                                            <span style={{ fontWeight: '600' }}>{parseFloat(stat.total_berat).toLocaleString('id-ID')} {stat.jenis_sampah.satuan}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                            <span style={{ color: '#6B7280' }}>Nilai:</span>
                                            <span style={{ fontWeight: '600', color: '#059669' }}>Rp {parseFloat(stat.total_nilai).toLocaleString('id-ID')}</span>
                                        </div>
                                    </div>
                                ))}
                                {/* If no stats yet, but we have pending records, show them as 'In Progress' stats maybe? or just keep the empty message */}
                                {wasteStats.length === 0 && records.length > 0 && (
                                    <p style={{ color: '#D97706', fontStyle: 'italic' }}>
                                        Menunggu validasi {records.filter(r => r.status === 'MENUNGGU_VALIDASI').length} setoran untuk masuk ke statistik.
                                    </p>
                                )}
                                {wasteStats.length === 0 && records.length === 0 && <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Belum ada data setoran.</p>}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'withdraw' && (
                    <div className="form-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Penarikan Saldo</h2>
                        <div style={{ textAlign: 'center', marginBottom: '2rem', padding: '1rem', background: '#F0FDF4', borderRadius: '8px', border: '1px solid #BBF7D0' }}>
                            <p>Saldo Tersedia</p>
                            <h1 style={{ color: '#166534', fontSize: '2rem', fontWeight: 'bold' }}>Rp {parseFloat(profile?.saldo || '0').toLocaleString('id-ID')}</h1>
                        </div>
                        <form onSubmit={handleWithdraw}>
                            <div className="form-group">
                                <label className="form-label">Jumlah Penarikan (Rp)</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={withdrawAmount}
                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                    placeholder="Contoh: 50000"
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                                {loading ? 'Memproses...' : 'Ajukan Penarikan'}
                            </button>
                        </form>

                        <div style={{ marginTop: '3rem' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Riwayat Penarikan</h3>
                            {withdrawals.length === 0 ? <p style={{ color: '#6B7280' }}>Belum ada riwayat.</p> : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {withdrawals.map(w => {
                                        const status = getStatusParams(w.status);
                                        return (
                                            <div key={w.id_penarikan} style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', background: 'white', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                                                <div>
                                                    <p style={{ fontWeight: 'bold' }}>Rp {parseFloat(w.jumlah).toLocaleString('id-ID')}</p>
                                                    <p style={{ fontSize: '0.8rem', color: '#6B7280' }}>{new Date(w.created_at).toLocaleString('id-ID')}</p>
                                                </div>
                                                <div>
                                                    <span style={{ background: status.bg, color: status.color, padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>{status.label}</span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'profile' && (
                    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                        {/* Profile Preview Card */}
                        <div className="card" style={{ height: 'fit-content' }}>
                            <div style={{ textAlign: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #E5E7EB' }}>
                                <div style={{ width: '80px', height: '80px', background: '#DBEAFE', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#2563EB' }}>
                                    <UserIcon size={40} />
                                </div>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{profile?.nama}</h2>
                                <p style={{ color: 'var(--text-muted)' }}>Nasabah</p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Email</p>
                                    <p style={{ fontWeight: '500' }}>{profile?.email || '-'}</p>
                                </div>
                                <div>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nomor HP</p>
                                    <p style={{ fontWeight: '500' }}>{profile?.no_hp || '-'}</p>
                                </div>
                                <div>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Lokasi</p>
                                    <p style={{ fontWeight: '500' }}>{profile?.dusun || '-'}, {profile?.rt || '-'}</p>
                                </div>
                                <div>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Alamat Lengkap</p>
                                    <p style={{ fontWeight: '500' }}>{profile?.alamat || '-'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Edit Form */}
                        <div className="form-card">
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Edit Data Profil</h2>
                            {pMsg && <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#EFF6FF', color: '#1E40AF', borderRadius: '0.5rem' }}>{pMsg}</div>}
                            <form onSubmit={handleProfileUpdate}>
                                <div className="form-group">
                                    <label className="form-label">Nama Lengkap</label>
                                    <input type="text" className="form-input" value={pNama} onChange={(e) => setPNama(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email</label>
                                    <input type="email" className="form-input" value={pEmail} onChange={(e) => setPEmail(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Nomor HP</label>
                                    <input type="text" className="form-input" value={pNoHp} onChange={(e) => setPNoHp(e.target.value)} />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className="form-group">
                                        <label className="form-label">Dusun</label>
                                        <select
                                            className="form-input"
                                            value={pDusun}
                                            onChange={(e) => setPDusun(e.target.value)}
                                        >
                                            <option value="">Pilih Dusun</option>
                                            {[1, 2, 3, 4, 5].map(i => (
                                                <option key={i} value={`Dusun ${i}`}>Dusun {i}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">RT</label>
                                        <select
                                            className="form-input"
                                            value={pRt}
                                            onChange={(e) => setPRt(e.target.value)}
                                        >
                                            <option value="">Pilih RT</option>
                                            {Array.from({ length: 20 }, (_, i) => i + 1).map(i => (
                                                <option key={i} value={`RT ${i}`}>RT {i}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Alamat Lengkap</label>
                                    <textarea className="form-input" rows={3} value={pAlamat} onChange={(e) => setPAlamat(e.target.value)} />
                                </div>
                                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                                    {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {activeTab === 'record' && (
                    <div className="form-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Form Setor Sampah</h2>
                        {message && <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#ECFDF5', color: '#047857', borderRadius: '0.5rem' }}>{message}</div>}

                        <form onSubmit={handleSubmit}>
                            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Identitas Sampah</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {items.map((item, index) => (
                                    <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '1rem', background: '#F9FAFB', borderRadius: '0.5rem', border: '1px solid #E5E7EB' }}>
                                        <div style={{ flex: 1 }}>
                                            <label className="form-label" style={{ fontSize: '0.8rem' }}>Jenis</label>
                                            <select
                                                className="form-input"
                                                value={item.id_jenis}
                                                onChange={(e) => updateItem(index, 'id_jenis', e.target.value)}
                                                required
                                            >
                                                <option value="">Pilih Jenis</option>
                                                {types.map(t => (
                                                    <option key={t.id_jenis} value={t.id_jenis}>{t.nama_jenis} (Rp {t.nilai_per_unit}/{t.satuan})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div style={{ width: '100px' }}>
                                            <label className="form-label" style={{ fontSize: '0.8rem' }}>
                                                {(() => {
                                                    const t = types.find(type => type.id_jenis === item.id_jenis);
                                                    return t ? `Jumlah (${t.satuan})` : 'Jumlah (Kg/Satuan)';
                                                })()}
                                            </label>
                                            <input
                                                type="number"
                                                step="0.1"
                                                className="form-input"
                                                value={item.berat}
                                                onChange={(e) => updateItem(index, 'berat', e.target.value)}
                                                required
                                                placeholder="0.0"
                                            />
                                        </div>
                                        {items.length > 1 && (
                                            <button type="button" onClick={() => removeItem(index)} style={{ marginTop: '1.7rem', color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer' }}>
                                                <XCircle size={20} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <button type="button" onClick={addItem} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', background: 'none', border: 'none', color: '#2563EB', cursor: 'pointer', fontWeight: '500' }}>
                                <PlusCircle size={18} /> Tambah Jenis Lain
                            </button>

                            <div className="form-group" style={{ marginTop: '1.5rem' }}>
                                <label className="form-label">Foto Bukti (Semua item)</label>
                                <div
                                    style={{
                                        border: '2px dashed var(--border)',
                                        borderRadius: 'var(--radius)',
                                        padding: '2rem',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        backgroundColor: '#F9FAFB'
                                    }}
                                    onClick={() => document.getElementById('file-upload')?.click()}
                                >
                                    {preview ? (
                                        <img src={preview} alt="Preview" style={{ maxHeight: '200px', margin: '0 auto', borderRadius: '0.5rem' }} />
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                                            <Upload size={32} />
                                            <span>Klik untuk upload foto</span>
                                        </div>
                                    )}
                                    <input
                                        id="file-upload"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        style={{ display: 'none' }}
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '1rem', padding: '1rem', background: '#F3F4F6', borderRadius: '0.5rem' }}>
                                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Estimasi Total Nilai:</p>
                                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                                    Rp {calculateTotal().toLocaleString('id-ID')}
                                </p>
                            </div>

                            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
                                {loading ? 'Mengirim...' : 'Kirim Setoran'}
                            </button>
                        </form>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="records-grid">
                        {records.length === 0 ? (
                            <p style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Belum ada riwayat setoran.</p>
                        ) : (
                            records.map(record => {
                                const status = getStatusParams(record.status);
                                return (
                                    <div key={record.id_catat} className="card">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                            <span style={{
                                                background: status.bg,
                                                color: status.color,
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '999px',
                                                fontSize: '0.75rem',
                                                fontWeight: 'bold'
                                            }}>
                                                {status.label}
                                            </span>
                                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                {new Date(record.created_at).toLocaleString('id-ID')}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: '1rem' }}>
                                            <div style={{ width: '4rem', height: '4rem', background: '#f3f4f6', borderRadius: '0.5rem', overflow: 'hidden' }}>
                                                <img
                                                    src={`${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${record.foto_url}`}
                                                    alt="Foto"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                    onError={(e) => { (e.target as HTMLImageElement).style.backgroundColor = '#ccc' }}
                                                />
                                            </div>
                                            <div>
                                                <h3 style={{ fontWeight: 'bold' }}>{record.jenis_sampah?.nama_jenis || 'Sampah'}</h3>
                                                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{record.berat} {record.jenis_sampah?.satuan} x {record.jenis_sampah?.nilai_per_unit || 0}</p>
                                                <p style={{ fontWeight: 'bold', color: 'var(--primary)', marginTop: '0.25rem' }}>Rp {parseFloat(record.total_nilai).toLocaleString('id-ID')}</p>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                )}

                {activeTab === 'marketplace' && (
                    <div>
                        <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Toko Resik Artha</h2>
                            <div style={{ background: '#ECFDF5', color: '#059669', padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 'bold', border: '1px solid #A7F3D0' }}>
                                Saldo: Rp {parseFloat(profile?.saldo || '0').toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.5rem' }}>
                            {products.filter(p => p.stok > 0).map(p => (
                                <div key={p.id_produk} style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column' }}>
                                    <img src={p.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${p.foto_url}` : 'https://via.placeholder.com/220?text=Produk'} alt={p.nama_produk} style={{ width: '100%', height: '180px', objectFit: 'cover' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/220?text=Produk')} />
                                    <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#1F2937' }}>{p.nama_produk}</h3>
                                        <p style={{ color: '#059669', fontWeight: '800', fontSize: '1.25rem', marginBottom: '0.5rem' }}>Rp {parseFloat(p.harga).toLocaleString('id-ID')}</p>
                                        <p style={{ color: '#6B7280', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Tersisa: {p.stok} unit</p>
                                        <div style={{ marginTop: 'auto' }}>
                                            <button
                                                onClick={() => { setSelectedProduct(p); setBuyQuantity(1); setIsBuyModalOpen(true); }}
                                                style={{ width: '100%', padding: '0.75rem', background: '#2563EB', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', transition: 'background 0.2s' }}
                                                onMouseOver={(e) => e.currentTarget.style.background = '#1D4ED8'}
                                                onMouseOut={(e) => e.currentTarget.style.background = '#2563EB'}
                                            >
                                                Beli Sekarang
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {products.filter(p => p.stok > 0).length === 0 && (
                                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: '#6B7280', background: 'white', borderRadius: '12px', border: '1px dashed #D1D5DB' }}>
                                    <Store size={48} style={{ margin: '0 auto 1rem', opacity: 0.2 }} />
                                    <p>Maaf, saat ini belum ada produk yang tersedia.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'orders' && (
                    <div className="card">
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Pesanan Saya</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {orders.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>Belum ada pesanan.</div>
                            ) : (
                                orders.map(order => {
                                    const status = getStatusParams(order.status);
                                    return (
                                        <div key={order.id_pesanan} style={{ border: '1px solid #E5E7EB', borderRadius: '8px', padding: '1.5rem', background: 'white' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px dashed #E5E7EB' }}>
                                                <div>
                                                    <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>{new Date(order.created_at).toLocaleString('id-ID')}</p>
                                                    <p style={{ fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'monospace' }}>ID: {order.id_pesanan.split('-')[0]}</p>
                                                </div>
                                                <span style={{ background: status.bg, color: status.color, padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>{status.label}</span>
                                            </div>

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {order.items.map(item => (
                                                    <div key={item.id_item} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                        <img src={item.produk.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${item.produk.foto_url}` : 'https://via.placeholder.com/60?text=Produk'} alt={item.produk.nama_produk} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #E5E7EB' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/60?text=Produk')} />
                                                        <div style={{ flex: 1 }}>
                                                            <p style={{ fontWeight: 'bold', color: '#1F2937' }}>{item.produk.nama_produk}</p>
                                                            <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>{item.kuantitas} x Rp {parseFloat(item.harga_satuan).toLocaleString('id-ID')}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                    <button onClick={() => { setSelectedOrder(order); setIsOrderModalOpen(true); }} style={{ background: 'none', border: 'none', color: '#2563EB', fontWeight: '500', cursor: 'pointer', padding: '0' }}>Lihat Detail</button>
                                                    <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: order.metode_pembayaran === 'COD' ? '#FEF3C7' : '#E0E7FF', color: order.metode_pembayaran === 'COD' ? '#D97706' : '#4338CA', borderRadius: '4px', fontWeight: 'bold' }}>
                                                        {order.metode_pembayaran === 'COD' ? 'Cash on Delivery (COD)' : 'Bayar via Saldo'}
                                                    </span>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>Total Belanja</p>
                                                    <p style={{ fontWeight: 'bold', color: '#059669', fontSize: '1.1rem' }}>Rp {parseFloat(order.total_harga).toLocaleString('id-ID')}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Buy Product Modal */}
            {isBuyModalOpen && selectedProduct && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '12px', maxWidth: '400px', width: '90%' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Beli Produk</h2>

                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                            <img src={selectedProduct.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${selectedProduct.foto_url}` : 'https://via.placeholder.com/80?text=Produk'} alt={selectedProduct.nama_produk} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/80?text=Produk')} />
                            <div>
                                <h3 style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedProduct.nama_produk}</h3>
                                <p style={{ color: '#059669', fontWeight: 'bold' }}>Rp {parseFloat(selectedProduct.harga).toLocaleString('id-ID')}</p>
                                <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>Sisa stok: {selectedProduct.stok}</p>
                            </div>
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.9rem', color: '#4B5563', marginBottom: '0.5rem' }}>Kuantitas</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <button type="button" onClick={() => setBuyQuantity(Math.max(1, buyQuantity - 1))} style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid #D1D5DB', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>-</button>
                                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', minWidth: '40px', textAlign: 'center' }}>{buyQuantity}</span>
                                <button type="button" onClick={() => setBuyQuantity(Math.min(selectedProduct.stok, buyQuantity + 1))} style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid #D1D5DB', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>+</button>
                            </div>
                        </div>

                        <div style={{ padding: '1rem', background: '#F9FAFB', borderRadius: '8px', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#4B5563' }}>
                                <span>Total Harga</span>
                                <span style={{ fontWeight: 'bold', color: '#1F2937' }}>Rp {(parseFloat(selectedProduct.harga) * buyQuantity).toLocaleString('id-ID')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#4B5563', marginBottom: '1rem' }}>
                                <span>Saldo Anda</span>
                                <span style={{ fontWeight: 'bold', color: '#059669' }}>Rp {parseFloat(profile?.saldo || '0').toLocaleString('id-ID')}</span>
                            </div>

                            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '1rem' }}>
                                <label style={{ display: 'block', fontSize: '0.9rem', color: '#4B5563', marginBottom: '0.5rem', fontWeight: 'bold' }}>Metode Pembayaran</label>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <input type="radio" name="payment" value="SALDO" checked={paymentMethod === 'SALDO'} onChange={() => setPaymentMethod('SALDO')} />
                                        <span style={{ fontSize: '0.9rem' }}>Potong Saldo</span>
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <input type="radio" name="payment" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                                        <span style={{ fontSize: '0.9rem' }}>Cash on Delivery (COD)</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {paymentMethod === 'SALDO' && parseFloat(profile?.saldo || '0') < (parseFloat(selectedProduct.harga) * buyQuantity) && (
                            <div style={{ padding: '0.75rem', background: '#FEF2F2', color: '#DC2626', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                                <XCircle size={16} style={{ marginTop: '0.1rem' }} />
                                <span>Saldo Anda tidak mencukupi untuk pembayaran ini. Silakan pilih COD.</span>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button onClick={() => setIsBuyModalOpen(false)} style={{ flex: 1, padding: '0.75rem', background: '#F3F4F6', color: '#4B5563', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                            <button
                                onClick={handleBuyProduct}
                                disabled={loading || (paymentMethod === 'SALDO' && parseFloat(profile?.saldo || '0') < (parseFloat(selectedProduct.harga) * buyQuantity))}
                                style={{ flex: 1, padding: '0.75rem', background: '#059669', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', opacity: (loading || (paymentMethod === 'SALDO' && parseFloat(profile?.saldo || '0') < (parseFloat(selectedProduct.harga) * buyQuantity))) ? 0.5 : 1 }}
                            >
                                {loading ? 'Memproses...' : 'Buat Pesanan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Order Detail Modal */}
            {isOrderModalOpen && selectedOrder && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '12px', maxWidth: '500px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Detail Pesanan</h2>
                            {(() => {
                                const status = getStatusParams(selectedOrder.status);
                                return <span style={{ background: status.bg, color: status.color, padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>{status.label}</span>;
                            })()}
                        </div>

                        <div style={{ marginBottom: '1.5rem', fontSize: '0.9rem', color: '#4B5563' }}>
                            <p><strong>Tanggal:</strong> {new Date(selectedOrder.created_at).toLocaleString('id-ID')}</p>
                            <p><strong>ID Pesanan:</strong> {selectedOrder.id_pesanan}</p>
                        </div>

                        <div style={{ border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden', marginBottom: '1.5rem' }}>
                            {selectedOrder.items.map(item => (
                                <div key={item.id_item} style={{ display: 'flex', gap: '1rem', padding: '1rem', borderBottom: '1px solid #E5E7EB', alignItems: 'center' }}>
                                    <img src={item.produk.foto_url ? `${import.meta.env.VITE_API_BASE_URL?.replace('/api', '')}/uploads/${item.produk.foto_url}` : 'https://via.placeholder.com/60?text=Produk'} alt={item.produk.nama_produk} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/60?text=Produk')} />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontWeight: 'bold', color: '#1F2937' }}>{item.produk.nama_produk}</p>
                                        <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>{item.kuantitas} x Rp {parseFloat(item.harga_satuan).toLocaleString('id-ID')}</p>
                                    </div>
                                    <div style={{ fontWeight: 'bold', color: '#1F2937' }}>
                                        Rp {(item.kuantitas * parseFloat(item.harga_satuan)).toLocaleString('id-ID')}
                                    </div>
                                </div>
                            ))}
                            <div style={{ padding: '1rem', background: '#F9FAFB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', color: '#4B5563' }}>Total Dibayar (Dari Saldo)</span>
                                <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#059669' }}>Rp {parseFloat(selectedOrder.total_harga).toLocaleString('id-ID')}</span>
                            </div>
                        </div>

                        <button onClick={() => setIsOrderModalOpen(false)} style={{ width: '100%', padding: '0.75rem', background: '#F3F4F6', color: '#4B5563', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Tutup</button>
                    </div>
                </div>
            )}
        </div>
    );
}
