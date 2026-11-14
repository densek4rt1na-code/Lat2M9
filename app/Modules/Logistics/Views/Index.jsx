import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';

export default function LogisticsIndex({ mitras = [] }) {
    const { auth } = usePage().props;
    const user = auth?.user || {};

    const [shipments, setShipments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [alert, setAlert] = useState(null);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDocOpen, setIsDocOpen] = useState(false);
    const [activeDoc, setActiveDoc] = useState(null);

    const [createErrors, setCreateErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const initialFormState = {
        sender_name: 'Kebun Hortikultura Cikole',
        receiver_name: 'Resto & Hotel Lembang Asri',
        commodity_info: 'Brokoli Hijau Super (50 kg)',
        weight_kg: 50,
        distance_km: 4.5,
        shipping_method: 'mitra_pengangkut',
        status: 'diproses',
        notes: 'Pengangkutan hasil panen segar pagi hari',
        mitra_id: user.role === 'mitra' ? user.id : (mitras[0]?.id || ''),
        document_file: null,
    };

    const [formData, setFormData] = useState(initialFormState);
    const [editData, setEditData] = useState(null);

    const calculateFee = (km, method) => {
        if (method === 'ambil_sendiri') return 0;
        if (method === 'antar_petani') return 25000;
        const dist = parseFloat(km) || 0;
        return 50000 + (dist * 5000);
    };

    const fetchShipments = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/logistics/api/data', {
                params: {
                    search,
                    status: statusFilter,
                },
            });
            if (res.data && res.data.data) {
                setShipments(res.data.data);
            }
        } catch (err) {
            showAlert('Gagal memuat data logistik dari server.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchShipments();
    }, [statusFilter]);

    const showAlert = (message, type = 'success') => {
        setAlert({ message, type });
        setTimeout(() => {
            setAlert(null);
        }, 5000);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        fetchShipments();
    };

    const handleResetSearch = () => {
        setSearch('');
        setStatusFilter('');
        setTimeout(() => {
            fetchShipments();
        }, 50);
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setCreateErrors({});
        setSubmitting(true);

        const payload = new FormData();
        Object.keys(formData).forEach((key) => {
            if (key === 'document_file') {
                if (formData.document_file) {
                    payload.append('document_file', formData.document_file);
                }
            } else if (formData[key] !== null && formData[key] !== undefined) {
                payload.append(key, formData[key]);
            }
        });

        try {
            const res = await axios.post('/logistics/api/store', payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (res.data?.success) {
                setIsCreateOpen(false);
                setFormData(initialFormState);
                showAlert(res.data.message || 'Penugasan armada berhasil disimpan via AJAX!', 'success');
                fetchShipments();
            }
        } catch (err) {
            if (err.response?.status === 422) {
                setCreateErrors(err.response.data.errors || {});
            } else {
                showAlert('Terjadi kesalahan saat menyimpan data.', 'danger');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenEdit = async (id) => {
        setEditErrors({});
        try {
            const res = await axios.get(`/logistics/api/${id}`);
            if (res.data?.data) {
                const item = res.data.data;
                setEditData({
                    id: item.id,
                    tracking_code: item.tracking_code,
                    sender_name: item.sender_name,
                    receiver_name: item.receiver_name,
                    commodity_info: item.commodity_info,
                    weight_kg: item.weight_kg,
                    distance_km: item.distance_km,
                    shipping_method: item.shipping_method || 'mitra_pengangkut',
                    status: item.status,
                    notes: item.notes || '',
                    mitra_id: item.mitra_id || '',
                    document_url: item.document_url,
                    document_file: null,
                });
                setIsEditOpen(true);
            }
        } catch (err) {
            showAlert('Gagal mengambil rincian data penugasan.', 'danger');
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!editData) return;
        setEditErrors({});
        setSubmitting(true);

        const payload = new FormData();
        Object.keys(editData).forEach((key) => {
            if (key === 'document_file') {
                if (editData.document_file) {
                    payload.append('document_file', editData.document_file);
                }
            } else if (key !== 'id' && key !== 'tracking_code' && key !== 'document_url') {
                if (editData[key] !== null && editData[key] !== undefined) {
                    payload.append(key, editData[key]);
                }
            }
        });

        try {
            const res = await axios.post(`/logistics/api/${editData.id}/update`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (res.data?.success) {
                setIsEditOpen(false);
                setEditData(null);
                showAlert(res.data.message || 'Data pengiriman berhasil diperbarui via AJAX!', 'success');
                fetchShipments();
            }
        } catch (err) {
            if (err.response?.status === 422) {
                setEditErrors(err.response.data.errors || {});
            } else {
                showAlert('Gagal memperbarui data pengiriman.', 'danger');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id, code) => {
        if (!confirm(`Hapus data pengiriman ${code} beserta berkas fisiknya secara asinkron via AJAX?`)) {
            return;
        }

        try {
            const res = await axios.delete(`/logistics/api/${id}`);
            if (res.data?.success) {
                setShipments(prev => prev.filter(item => item.id !== id));
                showAlert(res.data.message || `Penugasan ${code} berhasil dihapus!`, 'success');
            }
        } catch (err) {
            showAlert('Gagal menghapus data pengiriman via AJAX.', 'danger');
        }
    };

    const handleOpenDocument = (item) => {
        const isImage = item.document_url
            ? /\.(jpg|jpeg|png|webp)$/i.test(item.document_url)
            : false;

        setActiveDoc({
            id: item.id,
            tracking_code: item.tracking_code,
            url: item.document_url,
            isImage,
        });
        setIsDocOpen(true);
    };

    return (
        <div className="min-vh-100 bg-light pb-5">
            <Head title="Manajemen Distribusi Logistik (HMVC AJAX React)" />

            <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
                <div className="container">
                    <a className="navbar-brand fw-bold d-flex align-items-center gap-2" href="/dashboard">
                        <i className="fa-solid fa-truck-fast text-warning"></i>
                        <span>LembangFresh Logistics</span>
                    </a>
                    <div className="d-flex align-items-center gap-3">
                        <span className="text-white small">
                            <i className="fa-solid fa-user-circle me-1"></i>
                            {user.name} ({user.role})
                        </span>
                        <a href="/dashboard" className="btn btn-sm btn-outline-light">
                            <i className="fa-solid fa-arrow-left me-1"></i> Dashboard
                        </a>
                        {['admin', 'petani'].includes(user.role) && (
                            <a href="/harvests" className="btn btn-sm btn-success fw-semibold">
                                <i className="fa-solid fa-seedling me-1"></i> Modul Panen (Inertia)
                            </a>
                        )}
                    </div>
                </div>
            </nav>

            <div className="container mt-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                    <div>
                        <div className="badge bg-warning text-dark mb-1 text-uppercase px-2 py-1 fw-bold">
                            Modul HMVC 2: Logistics (CRUD AJAX Asynchronous React)
                        </div>
                        <h2 className="fw-bold mb-1">Distribusi Armada Mitra Pengangkut</h2>
                        <p className="text-muted small mb-0">
                            Pengelolaan surat jalan dan armada pickup Lembang secara asinkron (SPA) tanpa reload peramban.
                        </p>
                    </div>
                    <div>
                        <button
                            type="button"
                            className="btn btn-warning fw-bold px-3 py-2 shadow-sm"
                            onClick={() => {
                                setFormData(initialFormState);
                                setCreateErrors({});
                                setIsCreateOpen(true);
                            }}
                        >
                            <i className="fa-solid fa-plus-circle me-2"></i> Tambah Pengiriman (AJAX)
                        </button>
                    </div>
                </div>

                {alert && (
                    <div className={`alert alert-${alert.type} alert-dismissible fade show shadow-sm`} role="alert">
                        <i className={`fa-solid ${alert.type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'} me-2`}></i>
                        {alert.message}
                        <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
                    </div>
                )}

                <div className="row g-3 mb-4">
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-warning">
                            <div className="small text-muted text-uppercase fw-semibold">Total Pengiriman</div>
                            <div className="fs-3 fw-bold text-dark">{shipments.length} Penugasan</div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-primary">
                            <div className="small text-muted text-uppercase fw-semibold">Sedang Diproses</div>
                            <div className="fs-3 fw-bold text-primary">
                                {shipments.filter(s => ['diproses', 'diambil', 'menunggu'].includes(s.status)).length} Armada
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-info">
                            <div className="small text-muted text-uppercase fw-semibold">Dalam Perjalanan</div>
                            <div className="fs-3 fw-bold text-info">
                                {shipments.filter(s => s.status === 'dikirim').length} Pengantaran
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-success">
                            <div className="small text-muted text-uppercase fw-semibold">Selesai / Sampai</div>
                            <div className="fs-3 fw-bold text-success">
                                {shipments.filter(s => ['sampai_tujuan', 'selesai'].includes(s.status)).length} Selesai
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-custom p-3 mb-4">
                    <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
                        <div className="col-md-5">
                            <div className="input-group">
                                <span className="input-group-text bg-white"><i className="fa-solid fa-search text-muted"></i></span>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Cari kode tracking, pengirim, penerima, atau komoditas..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-4">
                            <select
                                className="form-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">Semua Status Pengiriman</option>
                                <option value="menunggu">Menunggu</option>
                                <option value="diproses">Diproses</option>
                                <option value="diambil">Diambil</option>
                                <option value="dikirim">Dikirim</option>
                                <option value="sampai_tujuan">Sampai Tujuan</option>
                                <option value="selesai">Selesai</option>
                            </select>
                        </div>
                        <div className="col-md-3 d-flex gap-2">
                            <button type="submit" className="btn btn-dark flex-grow-1">
                                <i className="fa-solid fa-filter me-1"></i> Cari
                            </button>
                            <button type="button" onClick={handleResetSearch} className="btn btn-outline-secondary">
                                Reset
                            </button>
                        </div>
                    </form>
                </div>

                <div className="card-custom overflow-hidden">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-dark">
                                <tr>
                                    <th className="ps-3">Kode Tracking</th>
                                    <th>Pengirim & Penerima</th>
                                    <th>Komoditas & Muatan</th>
                                    <th>Jarak & Ongkir GIS</th>
                                    <th>Status</th>
                                    <th>Berkas Surat Jalan</th>
                                    <th className="text-end pe-3" style={{ width: '150px' }}>Aksi (AJAX)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-5 text-muted">
                                            <div className="spinner-border text-warning spinner-border-sm me-2" role="status"></div>
                                            Memuat data distribusi via AJAX...
                                        </td>
                                    </tr>
                                ) : shipments.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-5 text-muted">
                                            <i className="fa-solid fa-truck-ramp-box fs-1 d-block mb-2 text-secondary opacity-50"></i>
                                            Belum ada data penugasan armada yang terdaftar.
                                        </td>
                                    </tr>
                                ) : (
                                    shipments.map((item) => (
                                        <tr key={item.id}>
                                            <td className="ps-3">
                                                <span className="badge bg-dark font-monospace px-2 py-1">
                                                    {item.tracking_code}
                                                </span>
                                                <div className="small text-muted mt-1">
                                                    {item.mitra ? (
                                                        <span><i className="fa-solid fa-truck-pickup me-1"></i>{item.mitra.name}</span>
                                                    ) : (
                                                        <span className="text-secondary">Armada Umum</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="fw-bold text-dark">{item.sender_name}</div>
                                                <div className="small text-muted">
                                                    <i className="fa-solid fa-arrow-right text-success me-1"></i>
                                                    {item.receiver_name}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="fw-semibold">{item.commodity_info}</div>
                                                <span className="badge bg-light text-dark border">
                                                    {item.weight_kg} kg
                                                </span>
                                            </td>
                                            <td>
                                                <div className="fw-bold text-success">
                                                    Rp {Number(item.shipping_cost).toLocaleString('id-ID')}
                                                </div>
                                                <div className="small text-muted">
                                                    <i className="fa-solid fa-route me-1"></i>
                                                    {item.distance_km} km
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge ${
                                                    item.status === 'selesai' || item.status === 'sampai_tujuan'
                                                        ? 'bg-success'
                                                        : item.status === 'dikirim'
                                                        ? 'bg-primary'
                                                        : 'bg-warning text-dark'
                                                }`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td>
                                                {item.document_url ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-dark d-flex align-items-center gap-1"
                                                        onClick={() => handleOpenDocument(item)}
                                                    >
                                                        <i className="fa-solid fa-file-invoice text-primary"></i>
                                                        <span>Buka Berkas</span>
                                                    </button>
                                                ) : (
                                                    <span className="small text-muted">Tanpa berkas</span>
                                                )}
                                            </td>
                                            <td className="text-end pe-3">
                                                <div className="btn-group btn-group-sm">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-primary"
                                                        title="Ubah via AJAX"
                                                        onClick={() => handleOpenEdit(item.id)}
                                                    >
                                                        <i className="fa-solid fa-pen"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger"
                                                        title="Hapus via AJAX"
                                                        onClick={() => handleDelete(item.id, item.tracking_code)}
                                                    >
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {isCreateOpen && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handleCreateSubmit}>
                                <div className="modal-header bg-dark text-white">
                                    <h5 className="modal-title fw-bold">
                                        <i className="fa-solid fa-truck-ramp-box text-warning me-2"></i>
                                        Tambah Penugasan Distribusi (AJAX Upload)
                                    </h5>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        onClick={() => setIsCreateOpen(false)}
                                    ></button>
                                </div>
                                <div className="modal-body p-4">
                                    {Object.keys(createErrors).length > 0 && (
                                        <div className="alert alert-danger py-2 mb-3">
                                            <div className="fw-bold small mb-1">
                                                <i className="fa-solid fa-triangle-exclamation me-1"></i> Validasi Galat (HTTP 422):
                                            </div>
                                            <ul className="mb-0 small ps-3">
                                                {Object.entries(createErrors).map(([key, errArr]) => (
                                                    <li key={key}>{errArr[0]}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Nama Pengirim / Kebun</label>
                                            <input
                                                type="text"
                                                className={`form-control ${createErrors.sender_name ? 'is-invalid' : ''}`}
                                                value={formData.sender_name}
                                                onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Nama Penerima / Tujuan</label>
                                            <input
                                                type="text"
                                                className={`form-control ${createErrors.receiver_name ? 'is-invalid' : ''}`}
                                                value={formData.receiver_name}
                                                onChange={(e) => setFormData({ ...formData, receiver_name: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Deskripsi Muatan Komoditas</label>
                                            <input
                                                type="text"
                                                className={`form-control ${createErrors.commodity_info ? 'is-invalid' : ''}`}
                                                value={formData.commodity_info}
                                                onChange={(e) => setFormData({ ...formData, commodity_info: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold">Berat (Kg)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className={`form-control ${createErrors.weight_kg ? 'is-invalid' : ''}`}
                                                value={formData.weight_kg}
                                                onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold">Jarak GIS (Km)</label>
                                            <input
                                                type="number"
                                                step="0.1"
                                                min="0.1"
                                                className={`form-control ${createErrors.distance_km ? 'is-invalid' : ''}`}
                                                value={formData.distance_km}
                                                onChange={(e) => setFormData({ ...formData, distance_km: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Metode Pengiriman</label>
                                            <select
                                                className="form-select"
                                                value={formData.shipping_method}
                                                onChange={(e) => setFormData({ ...formData, shipping_method: e.target.value })}
                                            >
                                                <option value="mitra_pengangkut">Diantar Mitra Pengangkut (Pickup)</option>
                                                <option value="antar_petani">Diantar Petani Langsung</option>
                                                <option value="ambil_sendiri">Ambil Sendiri ke Kebun</option>
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Status Pengiriman</label>
                                            <select
                                                className="form-select"
                                                value={formData.status}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            >
                                                <option value="menunggu">Menunggu</option>
                                                <option value="diproses">Diproses</option>
                                                <option value="diambil">Diambil</option>
                                                <option value="dikirim">Dikirim</option>
                                                <option value="sampai_tujuan">Sampai Tujuan</option>
                                                <option value="selesai">Selesai</option>
                                            </select>
                                        </div>

                                        <div className="col-12">
                                            <div className="p-3 bg-light rounded border border-warning d-flex justify-content-between align-items-center">
                                                <div>
                                                    <div className="small text-muted">Kalkulasi Ongkos Kirim GIS Otomatis:</div>
                                                    <div className="fw-bold text-dark">
                                                        Rumus: Rp 50.000 + ({formData.distance_km} km &times; Rp 5.000)
                                                    </div>
                                                </div>
                                                <div className="fs-4 fw-bold text-success">
                                                    Rp {calculateFee(formData.distance_km, formData.shipping_method).toLocaleString('id-ID')}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-bold text-dark">
                                                <i className="fa-solid fa-file-upload text-warning me-1"></i>
                                                Unggah Berkas Surat Jalan / Dokumen Bukti (Wajib)
                                            </label>
                                            <input
                                                type="file"
                                                className={`form-control ${createErrors.document_file ? 'is-invalid' : ''}`}
                                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                                onChange={(e) => setFormData({ ...formData, document_file: e.target.files[0] })}
                                                required
                                            />
                                            <div className="form-text small">
                                                Format: PDF, JPG, PNG, WEBP (Maksimal 3 MB). Berkas diunggah via AJAX dengan objek <code>FormData</code>.
                                            </div>
                                            {createErrors.document_file && (
                                                <div className="invalid-feedback">{createErrors.document_file[0]}</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer bg-light">
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary"
                                        onClick={() => setIsCreateOpen(false)}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-warning fw-bold px-4"
                                        disabled={submitting}
                                    >
                                        {submitting ? 'Mengirimkan...' : 'Kirim via AJAX'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {isEditOpen && editData && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={handleEditSubmit}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title fw-bold">
                                        <i className="fa-solid fa-pen-to-square me-2"></i>
                                        Ubah Pengiriman via AJAX: {editData.tracking_code}
                                    </h5>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        onClick={() => setIsEditOpen(false)}
                                    ></button>
                                </div>
                                <div className="modal-body p-4">
                                    {Object.keys(editErrors).length > 0 && (
                                        <div className="alert alert-danger py-2 mb-3">
                                            <div className="fw-bold small mb-1">
                                                <i className="fa-solid fa-triangle-exclamation me-1"></i> Validasi Galat (HTTP 422):
                                            </div>
                                            <ul className="mb-0 small ps-3">
                                                {Object.entries(editErrors).map(([key, errArr]) => (
                                                    <li key={key}>{errArr[0]}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Pengirim</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={editData.sender_name}
                                                onChange={(e) => setEditData({ ...editData, sender_name: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Penerima</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={editData.receiver_name}
                                                onChange={(e) => setEditData({ ...editData, receiver_name: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Informasi Komoditas</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={editData.commodity_info}
                                                onChange={(e) => setEditData({ ...editData, commodity_info: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold">Berat (Kg)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className="form-control"
                                                value={editData.weight_kg}
                                                onChange={(e) => setEditData({ ...editData, weight_kg: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold">Jarak (Km)</label>
                                            <input
                                                type="number"
                                                step="0.1"
                                                min="0.1"
                                                className="form-control"
                                                value={editData.distance_km}
                                                onChange={(e) => setEditData({ ...editData, distance_km: e.target.value })}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Status Pengiriman</label>
                                            <select
                                                className="form-select"
                                                value={editData.status}
                                                onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                                            >
                                                <option value="menunggu">Menunggu</option>
                                                <option value="diproses">Diproses</option>
                                                <option value="diambil">Diambil</option>
                                                <option value="dikirim">Dikirim</option>
                                                <option value="sampai_tujuan">Sampai Tujuan</option>
                                                <option value="selesai">Selesai</option>
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Ganti Berkas Surat Jalan (Opsional)</label>
                                            <input
                                                type="file"
                                                className="form-control"
                                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                                onChange={(e) => setEditData({ ...editData, document_file: e.target.files[0] })}
                                            />
                                            {editData.document_url && (
                                                <div className="form-text small text-muted">
                                                    Berkas lama tersimpan. Unggah berkas baru untuk menggantikannya.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer bg-light">
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary"
                                        onClick={() => setIsEditOpen(false)}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary px-4"
                                        disabled={submitting}
                                    >
                                        {submitting ? 'Menyimpan...' : 'Perbarui via AJAX'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {isDocOpen && activeDoc && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
                    <div className="modal-dialog modal-xl modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-dark text-white">
                                <h5 className="modal-title fw-bold">
                                    <i className="fa-solid fa-file-lines text-warning me-2"></i>
                                    Pratinjau Berkas Dokumen: {activeDoc.tracking_code}
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setIsDocOpen(false)}
                                ></button>
                            </div>
                            <div className="modal-body p-4 text-center bg-light">
                                {activeDoc.url ? (
                                    activeDoc.isImage ? (
                                        <div className="p-2 bg-white rounded shadow-sm d-inline-block">
                                            <img
                                                src={activeDoc.url}
                                                alt="Pratinjau Dokumen"
                                                className="img-fluid rounded border"
                                                style={{ maxHeight: '520px' }}
                                            />
                                        </div>
                                    ) : (
                                        <div className="rounded overflow-hidden shadow-sm border bg-white">
                                            <iframe
                                                src={activeDoc.url}
                                                title="Dokumen PDF"
                                                style={{ width: '100%', height: '550px' }}
                                                frameBorder="0"
                                            ></iframe>
                                        </div>
                                    )
                                ) : (
                                    <div className="py-5 text-muted">
                                        <i className="fa-solid fa-file-circle-xmark fs-1 d-block mb-2"></i>
                                        Berkas fisik tidak ditemukan.
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer bg-white d-flex justify-content-between">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setIsDocOpen(false)}
                                >
                                    Tutup Pratinjau
                                </button>
                                <div className="d-flex gap-2">
                                    {activeDoc.url && (
                                        <a
                                            href={activeDoc.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-outline-primary"
                                        >
                                            <i className="fa-solid fa-arrow-up-right-from-square me-1"></i> Buka di Tab Baru
                                        </a>
                                    )}
                                    <a
                                        href={`/logistics/${activeDoc.id}/download`}
                                        className="btn btn-warning fw-bold"
                                    >
                                        <i className="fa-solid fa-download me-1"></i> Unduh Berkas Fisik
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

