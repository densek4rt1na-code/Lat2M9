import React, { useState } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';

export default function HarvestIndex({ harvests, filters = {} }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user || {};

    const [search, setSearch] = useState(filters.search || '');
    const [gradeFilter, setGradeFilter] = useState(filters.grade || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [selectedHarvest, setSelectedHarvest] = useState(null);

    const createForm = useForm({
        commodity: '',
        grade: 'A',
        quantity: '',
        price_per_kg: '',
        harvest_date: new Date().toISOString().split('T')[0],
        location_village: user.address || 'Desa Kayuambon, Lembang',
        photo: null,
    });

    const editForm = useForm({
        commodity: '',
        grade: 'A',
        quantity: '',
        price_per_kg: '',
        harvest_date: '',
        location_village: '',
        status: 'tersedia',
        photo: null,
    });

    const getMarketingChannel = (grade) => {
        if (grade === 'A') return 'Pasar Modern / Supermarket (Ekspor & Retail)';
        if (grade === 'B') return 'Pasar Tradisional / Grosir Lokal';
        return 'Industri Pengolahan / Olahan Pangan Lembang';
    };

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/harvests', {
            search,
            grade: gradeFilter,
            status: statusFilter,
        }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleReset = () => {
        setSearch('');
        setGradeFilter('');
        setStatusFilter('');
        router.get('/harvests');
    };

    const handleOpenEdit = (item) => {
        setSelectedHarvest(item);
        editForm.setData({
            commodity: item.commodity,
            grade: item.grade,
            quantity: item.quantity,
            price_per_kg: item.price_per_kg,
            harvest_date: item.harvest_date,
            location_village: item.location_village,
            status: item.status,
            photo: null,
        });
        setIsEditOpen(true);
    };

    const submitCreate = (e) => {
        e.preventDefault();
        createForm.post('/harvests', {
            forceFormData: true,
            onSuccess: () => {
                createForm.reset();
                setIsCreateOpen(false);
            },
        });
    };

    const submitEdit = (e) => {
        e.preventDefault();
        if (!selectedHarvest) return;

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('commodity', editForm.data.commodity);
        formData.append('grade', editForm.data.grade);
        formData.append('quantity', editForm.data.quantity);
        formData.append('price_per_kg', editForm.data.price_per_kg);
        formData.append('harvest_date', editForm.data.harvest_date);
        formData.append('location_village', editForm.data.location_village);
        formData.append('status', editForm.data.status);
        if (editForm.data.photo) {
            formData.append('photo', editForm.data.photo);
        }

        router.post(`/harvests/${selectedHarvest.id}`, formData, {
            forceFormData: true,
            onSuccess: () => {
                setIsEditOpen(false);
                setSelectedHarvest(null);
            },
        });
    };

    const handleDelete = (id, name) => {
        if (confirm(`Apakah Anda yakin ingin menghapus data hasil panen "${name}" beserta berkas fotonya?`)) {
            router.delete(`/harvests/${id}`);
        }
    };

    const items = harvests?.data || [];

    return (
        <div className="min-vh-100 bg-light pb-5">
            <Head title="Manajemen Hasil Panen (HMVC Inertia React)" />

            <nav className="navbar navbar-expand-lg navbar-dark bg-forest shadow-sm">
                <div className="container">
                    <a className="navbar-brand fw-bold d-flex align-items-center gap-2" href="/dashboard">
                        <i className="fa-solid fa-seedling"></i>
                        <span>LembangFresh</span>
                    </a>
                    <div className="d-flex align-items-center gap-3">
                        <span className="text-white small">
                            <i className="fa-solid fa-user-circle me-1"></i>
                            {user.name} ({user.role})
                        </span>
                        <a href="/dashboard" className="btn btn-sm btn-outline-light">
                            <i className="fa-solid fa-arrow-left me-1"></i> Dashboard
                        </a>
                        {['admin', 'mitra'].includes(user.role) && (
                            <a href="/logistics" className="btn btn-sm btn-warning fw-semibold">
                                <i className="fa-solid fa-truck-fast me-1"></i> Modul Logistik (AJAX)
                            </a>
                        )}
                    </div>
                </div>
            </nav>

            <div className="container mt-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                    <div>
                        <div className="badge bg-forest mb-1 text-uppercase px-2 py-1">
                            Modul HMVC 1: Harvest (CRUD Inertia.js React)
                        </div>
                        <h2 className="fw-bold mb-1">Katalog Hasil Panen Hortikultura</h2>
                        <p className="text-muted small mb-0">
                            Pengelolaan komoditas panen petani Lembang terintegrasi penentuan grade mutu otomatis (Grade A/B/C).
                        </p>
                    </div>
                    <div>
                        <button
                            type="button"
                            className="btn btn-forest px-3 py-2 fw-semibold shadow-sm"
                            onClick={() => setIsCreateOpen(true)}
                        >
                            <i className="fa-solid fa-plus-circle me-2"></i> Tambah Hasil Panen
                        </button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="alert alert-success alert-dismissible fade show shadow-sm" role="alert">
                        <i className="fa-solid fa-circle-check me-2"></i>
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="alert alert-danger alert-dismissible fade show shadow-sm" role="alert">
                        <i className="fa-solid fa-circle-exclamation me-2"></i>
                        {flash.error}
                    </div>
                )}

                <div className="row g-3 mb-4">
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-success">
                            <div className="small text-muted text-uppercase fw-semibold">Total Komoditas</div>
                            <div className="fs-3 fw-bold text-dark">{harvests?.total || items.length} Item</div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-primary">
                            <div className="small text-muted text-uppercase fw-semibold">Grade A (Supermarket)</div>
                            <div className="fs-3 fw-bold text-primary">
                                {items.filter(i => i.grade === 'A').length} Komoditas
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-info">
                            <div className="small text-muted text-uppercase fw-semibold">Grade B (Pasar Lokal)</div>
                            <div className="fs-3 fw-bold text-info">
                                {items.filter(i => i.grade === 'B').length} Komoditas
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card-custom p-3 border-start border-4 border-warning">
                            <div className="small text-muted text-uppercase fw-semibold">Grade C (Pengolahan)</div>
                            <div className="fs-3 fw-bold text-warning">
                                {items.filter(i => i.grade === 'C').length} Komoditas
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-custom p-3 mb-4">
                    <form onSubmit={handleSearch} className="row g-2 align-items-center">
                        <div className="col-md-4">
                            <div className="input-group">
                                <span className="input-group-text bg-white"><i className="fa-solid fa-search text-muted"></i></span>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Cari komoditas sayur / buah..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={gradeFilter}
                                onChange={(e) => setGradeFilter(e.target.value)}
                            >
                                <option value="">Semua Grade Mutu</option>
                                <option value="A">Grade A (Pasar Modern / Ekspor)</option>
                                <option value="B">Grade B (Pasar Tradisional / Grosir)</option>
                                <option value="C">Grade C (Industri Pengolahan)</option>
                            </select>
                        </div>
                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">Semua Status Stok</option>
                                <option value="tersedia">Tersedia</option>
                                <option value="habis">Habis</option>
                            </select>
                        </div>
                        <div className="col-md-2 d-flex gap-2">
                            <button type="submit" className="btn btn-forest flex-grow-1">Filter</button>
                            <button type="button" onClick={handleReset} className="btn btn-outline-secondary">Reset</button>
                        </div>
                    </form>
                </div>

                <div className="card-custom overflow-hidden">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th className="ps-3" style={{ width: '80px' }}>Foto</th>
                                    <th>Komoditas & Petani</th>
                                    <th>Grade & Saluran Pemasaran</th>
                                    <th>Kuantitas</th>
                                    <th>Harga / kg</th>
                                    <th>Tanggal Panen</th>
                                    <th>Status</th>
                                    <th className="text-end pe-3" style={{ width: '140px' }}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="text-center py-5 text-muted">
                                            <i className="fa-solid fa-seedling fs-1 d-block mb-2 text-secondary opacity-50"></i>
                                            Tidak ada data hasil panen yang sesuai filter.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item) => (
                                        <tr key={item.id}>
                                            <td className="ps-3">
                                                {item.photo_url ? (
                                                    <img
                                                        src={item.photo_url}
                                                        alt={item.commodity}
                                                        className="rounded shadow-sm object-fit-cover"
                                                        style={{ width: '56px', height: '56px' }}
                                                    />
                                                ) : (
                                                    <div
                                                        className="rounded bg-secondary-subtle d-flex align-items-center justify-content-center text-secondary small"
                                                        style={{ width: '56px', height: '56px' }}
                                                    >
                                                        <i className="fa-solid fa-image"></i>
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                <div className="fw-bold text-dark">{item.commodity}</div>
                                                <div className="small text-muted">
                                                    <i className="fa-solid fa-user me-1"></i>
                                                    {item.farmer?.name || 'Petani Lembang'} &bull; {item.location_village}
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge me-2 ${
                                                    item.grade === 'A' ? 'bg-success' : item.grade === 'B' ? 'bg-primary' : 'bg-warning text-dark'
                                                }`}>
                                                    Grade {item.grade}
                                                </span>
                                                <div className="small text-secondary mt-1">{item.marketing_channel}</div>
                                            </td>
                                            <td>
                                                <span className="fw-semibold">{item.quantity}</span> <span className="small text-muted">kg</span>
                                            </td>
                                            <td className="fw-semibold text-forest">
                                                Rp {Number(item.price_per_kg).toLocaleString('id-ID')}
                                            </td>
                                            <td className="small text-muted">
                                                {item.harvest_date}
                                            </td>
                                            <td>
                                                <span className={`badge ${item.status === 'tersedia' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="text-end pe-3">
                                                <div className="btn-group btn-group-sm">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-primary"
                                                        title="Ubah Data"
                                                        onClick={() => handleOpenEdit(item)}
                                                    >
                                                        <i className="fa-solid fa-pen"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger"
                                                        title="Hapus Data"
                                                        onClick={() => handleDelete(item.id, item.commodity)}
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
                            <form onSubmit={submitCreate}>
                                <div className="modal-header bg-forest text-white">
                                    <h5 className="modal-title fw-bold">
                                        <i className="fa-solid fa-plus-circle me-2"></i> Tambah Hasil Panen (Inertia Form)
                                    </h5>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        onClick={() => setIsCreateOpen(false)}
                                    ></button>
                                </div>
                                <div className="modal-body p-4">
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Nama Komoditas Hortikultura</label>
                                            <input
                                                type="text"
                                                className={`form-control ${createForm.errors.commodity ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: Wortel Brastagi Super"
                                                value={createForm.data.commodity}
                                                onChange={(e) => createForm.setData('commodity', e.target.value)}
                                                required
                                            />
                                            {createForm.errors.commodity && (
                                                <div className="invalid-feedback">{createForm.errors.commodity}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Grade Mutu Hasil Panen</label>
                                            <select
                                                className={`form-select ${createForm.errors.grade ? 'is-invalid' : ''}`}
                                                value={createForm.data.grade}
                                                onChange={(e) => createForm.setData('grade', e.target.value)}
                                                required
                                            >
                                                <option value="A">Grade A (Ukuran Sempurna, Tanpa Cacat)</option>
                                                <option value="B">Grade B (Bentuk Standar, Segar)</option>
                                                <option value="C">Grade C (Ukuran Kecil / Bentuk Tak Beraturan)</option>
                                            </select>
                                        </div>

                                        <div className="col-12">
                                            <div className="p-2 rounded bg-light border border-dashed text-muted small">
                                                <i className="fa-solid fa-circle-info text-forest me-1"></i>
                                                <strong>Saluran Pemasaran Terpilih: </strong>
                                                <span className="text-dark fw-semibold">{getMarketingChannel(createForm.data.grade)}</span>
                                            </div>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Kuantitas Stok (Kg)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className={`form-control ${createForm.errors.quantity ? 'is-invalid' : ''}`}
                                                placeholder="100"
                                                value={createForm.data.quantity}
                                                onChange={(e) => createForm.setData('quantity', e.target.value)}
                                                required
                                            />
                                            {createForm.errors.quantity && (
                                                <div className="invalid-feedback">{createForm.errors.quantity}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Harga Jual per Kg (Rp)</label>
                                            <input
                                                type="number"
                                                min="500"
                                                className={`form-control ${createForm.errors.price_per_kg ? 'is-invalid' : ''}`}
                                                placeholder="15000"
                                                value={createForm.data.price_per_kg}
                                                onChange={(e) => createForm.setData('price_per_kg', e.target.value)}
                                                required
                                            />
                                            {createForm.errors.price_per_kg && (
                                                <div className="invalid-feedback">{createForm.errors.price_per_kg}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Tanggal Panen</label>
                                            <input
                                                type="date"
                                                className={`form-control ${createForm.errors.harvest_date ? 'is-invalid' : ''}`}
                                                value={createForm.data.harvest_date}
                                                onChange={(e) => createForm.setData('harvest_date', e.target.value)}
                                                required
                                            />
                                            {createForm.errors.harvest_date && (
                                                <div className="invalid-feedback">{createForm.errors.harvest_date}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Lokasi Kebun / Desa</label>
                                            <input
                                                type="text"
                                                className={`form-control ${createForm.errors.location_village ? 'is-invalid' : ''}`}
                                                placeholder="Desa Cikole / Cibodas / Kayuambon"
                                                value={createForm.data.location_village}
                                                onChange={(e) => createForm.setData('location_village', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">Unggah Foto Komoditas</label>
                                            <input
                                                type="file"
                                                className={`form-control ${createForm.errors.photo ? 'is-invalid' : ''}`}
                                                accept="image/*"
                                                onChange={(e) => createForm.setData('photo', e.target.files[0])}
                                            />
                                            <div className="form-text small">Maksimal 2 MB (JPG, PNG, JPEG). Berkas disimpan di storage server.</div>
                                            {createForm.errors.photo && (
                                                <div className="invalid-feedback">{createForm.errors.photo}</div>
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
                                        className="btn btn-forest px-4"
                                        disabled={createForm.processing}
                                    >
                                        {createForm.processing ? 'Menyimpan...' : 'Simpan Data Panen'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {isEditOpen && selectedHarvest && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content">
                            <form onSubmit={submitEdit}>
                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title fw-bold">
                                        <i className="fa-solid fa-pen-to-square me-2"></i> Ubah Data Panen: {selectedHarvest.commodity}
                                    </h5>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        onClick={() => setIsEditOpen(false)}
                                    ></button>
                                </div>
                                <div className="modal-body p-4">
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Nama Komoditas</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={editForm.data.commodity}
                                                onChange={(e) => editForm.setData('commodity', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Grade Mutu</label>
                                            <select
                                                className="form-select"
                                                value={editForm.data.grade}
                                                onChange={(e) => editForm.setData('grade', e.target.value)}
                                                required
                                            >
                                                <option value="A">Grade A (Supermarket / Modern)</option>
                                                <option value="B">Grade B (Pasar Tradisional / Grosir)</option>
                                                <option value="C">Grade C (Olahan Industri)</option>
                                            </select>
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Kuantitas (Kg)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                className="form-control"
                                                value={editForm.data.quantity}
                                                onChange={(e) => editForm.setData('quantity', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Harga per Kg (Rp)</label>
                                            <input
                                                type="number"
                                                min="500"
                                                className="form-control"
                                                value={editForm.data.price_per_kg}
                                                onChange={(e) => editForm.setData('price_per_kg', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Status Ketersediaan</label>
                                            <select
                                                className="form-select"
                                                value={editForm.data.status}
                                                onChange={(e) => editForm.setData('status', e.target.value)}
                                            >
                                                <option value="tersedia">Tersedia</option>
                                                <option value="habis">Habis</option>
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Tanggal Panen</label>
                                            <input
                                                type="date"
                                                className="form-control"
                                                value={editForm.data.harvest_date}
                                                onChange={(e) => editForm.setData('harvest_date', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Lokasi Kebun</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={editForm.data.location_village}
                                                onChange={(e) => editForm.setData('location_village', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">Ganti Foto (Opsional)</label>
                                            {selectedHarvest.photo_url && (
                                                <div className="mb-2 d-flex align-items-center gap-2">
                                                    <img
                                                        src={selectedHarvest.photo_url}
                                                        alt="Foto lama"
                                                        style={{ width: '48px', height: '48px' }}
                                                        className="rounded border"
                                                    />
                                                    <span className="small text-muted">Foto saat ini. Pilih berkas baru untuk menggantinya.</span>
                                                </div>
                                            )}
                                            <input
                                                type="file"
                                                className="form-control"
                                                accept="image/*"
                                                onChange={(e) => editForm.setData('photo', e.target.files[0])}
                                            />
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
                                    >
                                        Perbarui Data Panen
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

