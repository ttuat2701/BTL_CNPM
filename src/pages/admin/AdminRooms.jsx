import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '../../components/Modal';
import RatingStars from '../../components/RatingStars';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconAlert,
  IconCheck,
  IconChevronDown,
  IconEdit,
  IconPlus,
  IconSearch,
  IconStar,
  IconTrash,
  IconX
} from '../../components/Icons';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { ALL_AMENITIES, ROOM_TYPES, getRoomRating, getStatusTone } from '../../utils/booking';
import { formatCurrency } from '../../utils/format';
import { ROOM_IMAGE_LIBRARY, toRoomImagePath } from '../../utils/roomImages';

const MAX_IMAGES = 6;
const MAX_UPLOAD_SIZE = 2 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const EMPTY_FORM = {
  name: '',
  type: 'Standard',
  price: 1500000,
  size: 30,
  bed: '1 giường King',
  maxAdults: 2,
  maxChildren: 1,
  maxGuests: 3,
  floor: 'Tầng 3',
  view: 'Hướng thành phố',
  shortDescription: '',
  description: '',
  amenities: ['Wifi', 'Điều hòa', 'TV thông minh', 'Két an toàn', 'Minibar', 'Dịch vụ phòng 24/7'],
  images: [],
  status: 'Hoạt động',
  featured: false
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminRooms() {
  const { notify } = useToast();
  const fileInputRef = useRef(null);

  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roomList, reviewList] = await Promise.all([api.getRooms(), api.getReviews()]);
      setRooms(roomList);
      setReviews(reviewList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách phòng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      all: rooms.length,
      active: rooms.filter((room) => room.status === 'Hoạt động').length,
      maintenance: rooms.filter((room) => room.status !== 'Hoạt động').length
    }),
    [rooms]
  );

  const filteredRooms = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (statusFilter !== 'all' && room.status !== statusFilter) return false;
      if (!keyword) return true;
      return [room.name, room.type, room.floor, room.view, room.bed].join(' ').toLowerCase().includes(keyword);
    });
  }, [rooms, search, statusFilter]);

  const openCreateForm = () => {
    setEditingRoom(null);
    setForm({ ...EMPTY_FORM, amenities: [...EMPTY_FORM.amenities], images: [] });
    setFormErrors({});
    setLibraryOpen(false);
    setFormOpen(true);
  };

  const openEditForm = (room) => {
    setEditingRoom(room);
    setForm({
      ...EMPTY_FORM,
      ...room,
      price: Number(room.price),
      size: Number(room.size),
      maxAdults: Number(room.maxAdults),
      maxChildren: Number(room.maxChildren),
      maxGuests: Number(room.maxGuests),
      amenities: [...(room.amenities || [])],
      images: [...(room.images || [])],
      featured: Boolean(room.featured)
    });
    setFormErrors({});
    setLibraryOpen(false);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingRoom(null);
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (formErrors[field]) setFormErrors((current) => ({ ...current, [field]: '' }));
  };

  const updateCapacity = (field, value) => {
    const numeric = Math.max(0, Number(value) || 0);
    setForm((current) => {
      const nextAdults = field === 'maxAdults' ? Math.max(1, numeric) : Number(current.maxAdults) || 1;
      const nextChildren = field === 'maxChildren' ? numeric : Number(current.maxChildren) || 0;
      return { ...current, [field]: field === 'maxAdults' ? Math.max(1, numeric) : numeric, maxGuests: nextAdults + nextChildren };
    });
    if (formErrors[field]) setFormErrors((current) => ({ ...current, [field]: '' }));
  };

  const toggleAmenity = (amenity) => {
    setForm((current) => ({
      ...current,
      amenities: current.amenities.includes(amenity)
        ? current.amenities.filter((item) => item !== amenity)
        : [...current.amenities, amenity]
    }));
    if (formErrors.amenities) setFormErrors((current) => ({ ...current, amenities: '' }));
  };

  const removeImage = (index) => {
    setForm((current) => ({ ...current, images: current.images.filter((_, itemIndex) => itemIndex !== index) }));
    if (formErrors.images) setFormErrors((current) => ({ ...current, images: '' }));
  };

  const toggleLibraryImage = (fileName) => {
    const path = toRoomImagePath(fileName);
    setForm((current) => {
      if (current.images.includes(path)) {
        return { ...current, images: current.images.filter((image) => image !== path) };
      }
      if (current.images.length >= MAX_IMAGES) {
        notify(`Mỗi phòng tối đa ${MAX_IMAGES} ảnh. Vui lòng xóa bớt ảnh trước khi thêm.`, 'info');
        return current;
      }
      return { ...current, images: [...current.images, path] };
    });
    if (formErrors.images) setFormErrors((current) => ({ ...current, images: '' }));
  };

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    let available = MAX_IMAGES - form.images.length;
    if (available <= 0) {
      notify(`Mỗi phòng tối đa ${MAX_IMAGES} ảnh. Vui lòng xóa bớt ảnh trước khi tải lên.`, 'error');
      return;
    }

    const accepted = [];
    let skipped = 0;
    for (const file of files) {
      if (accepted.length >= available) {
        skipped += 1;
        continue;
      }
      if (!ALLOWED_UPLOAD_TYPES.includes(file.type) || file.size > MAX_UPLOAD_SIZE) {
        skipped += 1;
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
          accepted.push(dataUrl);
        } else {
          skipped += 1;
        }
      } catch (readError) {
        skipped += 1;
      }
    }

    if (accepted.length > 0) {
      setForm((current) => ({ ...current, images: [...current.images, ...accepted].slice(0, MAX_IMAGES) }));
      setFormErrors((current) => ({ ...current, images: '' }));
      notify(`Đã thêm ${accepted.length} ảnh từ máy tính vào phòng.`, 'success');
    }
    if (skipped > 0) {
      notify(`${skipped} tệp bị bỏ qua. Chỉ nhận ảnh JPG, PNG, WEBP, GIF dưới 2MB và tối đa ${MAX_IMAGES} ảnh mỗi phòng.`, 'error');
    }
    available = 0;
  };

  const validateForm = () => {
    const errors = {};
    if (form.name.trim().length < 3) errors.name = 'Tên phòng cần ít nhất 3 ký tự.';
    if (!ROOM_TYPES.includes(form.type)) errors.type = 'Loại phòng không hợp lệ.';
    if (!(Number(form.price) > 0)) errors.price = 'Giá phòng phải lớn hơn 0 ₫.';
    if (!(Number(form.size) > 0)) errors.size = 'Diện tích phải lớn hơn 0 m².';
    if (!form.bed.trim()) errors.bed = 'Vui lòng nhập loại giường.';
    if (!(Number(form.maxAdults) >= 1)) errors.maxAdults = 'Cần ít nhất 1 người lớn.';
    if (Number(form.maxChildren) < 0) errors.maxChildren = 'Số trẻ em không hợp lệ.';
    if (!form.floor.trim()) errors.floor = 'Vui lòng nhập tầng hoặc khu vực.';
    if (!form.view.trim()) errors.view = 'Vui lòng nhập tầm nhìn.';
    if (form.shortDescription.trim().length < 10) errors.shortDescription = 'Mô tả ngắn cần ít nhất 10 ký tự.';
    if (form.description.trim().length < 20) errors.description = 'Mô tả chi tiết cần ít nhất 20 ký tự.';
    if (form.amenities.length === 0) errors.amenities = 'Vui lòng chọn ít nhất 1 tiện ích.';
    if (form.images.length === 0) errors.images = 'Vui lòng chọn ít nhất 1 ảnh cho phòng.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      notify('Vui lòng kiểm tra lại các trường thông tin còn thiếu.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      type: form.type,
      price: Number(form.price),
      size: Number(form.size),
      bed: form.bed.trim(),
      maxAdults: Number(form.maxAdults),
      maxChildren: Number(form.maxChildren),
      maxGuests: Number(form.maxAdults) + Number(form.maxChildren),
      floor: form.floor.trim(),
      view: form.view.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      amenities: form.amenities,
      images: form.images,
      status: form.status,
      featured: Boolean(form.featured)
    };
    try {
      if (editingRoom) {
        const updated = await api.updateRoom(editingRoom.id, payload);
        setRooms((current) => current.map((room) => (Number(room.id) === Number(updated.id) ? updated : room)));
        notify(`Đã cập nhật thông tin phòng ${updated.name}.`, 'success');
      } else {
        const created = await api.createRoom({ ...payload, createdAt: new Date().toISOString() });
        setRooms((current) => [...current, created]);
        notify(`Đã thêm phòng mới ${created.name}.`, 'success');
      }
      setFormOpen(false);
      setEditingRoom(null);
    } catch (saveError) {
      notify(saveError.message || 'Không thể lưu thông tin phòng.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (room) => {
    const nextStatus = room.status === 'Hoạt động' ? 'Bảo trì' : 'Hoạt động';
    setTogglingId(room.id);
    try {
      const updated = await api.updateRoom(room.id, { status: nextStatus });
      setRooms((current) => current.map((item) => (Number(item.id) === Number(updated.id) ? updated : item)));
      notify(
        nextStatus === 'Bảo trì'
          ? `Đã chuyển phòng ${room.name} sang trạng thái Bảo trì. Phòng sẽ tạm ẩn khỏi trang khách hàng.`
          : `Đã kích hoạt lại phòng ${room.name}.`,
        'success'
      );
    } catch (toggleError) {
      notify(toggleError.message || 'Không thể đổi trạng thái phòng.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      const freshBookings = await api.getBookings();
      const relatedBookings = freshBookings.filter((booking) => Number(booking.roomId) === Number(deleteTarget.id));
      if (relatedBookings.length > 0) {
        notify(
          `Không thể xóa phòng ${deleteTarget.name} vì đang có ${relatedBookings.length} đơn đặt phòng liên quan. Hãy chuyển phòng sang trạng thái Bảo trì để ẩn khỏi website và giữ lại lịch sử đơn.`,
          'error'
        );
        setDeleteTarget(null);
        return;
      }
      await api.deleteRoom(deleteTarget.id);
      setRooms((current) => current.filter((room) => Number(room.id) !== Number(deleteTarget.id)));
      setReviews((current) => current.filter((review) => Number(review.roomId) !== Number(deleteTarget.id)));
      notify(`Đã xóa phòng ${deleteTarget.name} khỏi hệ thống.`, 'success');
      setDeleteTarget(null);
    } catch (deleteError) {
      notify(deleteError.message || 'Không thể xóa phòng.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) return <LoadingState label="Đang tải danh sách phòng..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-rooms">
      <div className="admin-page-head">
        <div>
          <h2>Danh sách phòng nghỉ</h2>
          <p>Thêm, chỉnh sửa, thay đổi trạng thái hoặc xóa phòng. Ảnh có thể chọn từ thư viện local hoặc tải lên từ máy tính.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={openCreateForm}>
          <IconPlus size={18} /> Thêm phòng mới
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="status-tabs">
            <button type="button" className={statusFilter === 'all' ? 'is-active' : ''} onClick={() => setStatusFilter('all')}>
              Tất cả <span>{counts.all}</span>
            </button>
            <button
              type="button"
              className={statusFilter === 'Hoạt động' ? 'is-active' : ''}
              onClick={() => setStatusFilter('Hoạt động')}
            >
              Hoạt động <span>{counts.active}</span>
            </button>
            <button
              type="button"
              className={statusFilter === 'Bảo trì' ? 'is-active' : ''}
              onClick={() => setStatusFilter('Bảo trì')}
            >
              Bảo trì <span>{counts.maintenance}</span>
            </button>
          </div>
          <div className="input-with-icon admin-toolbar__search">
            <IconSearch size={17} />
            <input
              type="search"
              className="input"
              placeholder="Tìm theo tên phòng, hạng, tầng..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {filteredRooms.length === 0 ? (
          <EmptyState
            title="Không tìm thấy phòng phù hợp"
            description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái."
            action={
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
              >
                Xóa bộ lọc
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table admin-table--rooms">
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Hạng</th>
                  <th>Giá / đêm</th>
                  <th>Sức chứa</th>
                  <th>Đánh giá</th>
                  <th>Trạng thái</th>
                  <th className="is-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map((room) => {
                  const rating = getRoomRating(room.id, reviews);
                  const isActive = room.status === 'Hoạt động';
                  return (
                    <tr key={room.id}>
                      <td>
                        <div className="room-cell">
                          <img src={room.images?.[0] || '/images/banners/rooms-banner.jpg'} alt={room.name} />
                          <div>
                            <strong>
                              {room.name}
                              {room.featured ? <IconStar size={14} className="room-cell__featured" /> : null}
                            </strong>
                            <span>
                              {room.floor} • {room.view}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pill pill--soft">{room.type}</span>
                      </td>
                      <td>
                        <strong className="cell-price">{formatCurrency(room.price)}</strong>
                        <span className="cell-sub">{room.size} m² • {room.images?.length || 0} ảnh</span>
                      </td>
                      <td>
                        <span className="cell-main">{room.maxGuests} khách</span>
                        <span className="cell-sub">
                          {room.maxAdults} NL, {room.maxChildren} TE
                        </span>
                      </td>
                      <td>
                        {rating.count > 0 ? (
                          <RatingStars value={rating.average} size={14} showValue count={rating.count} />
                        ) : (
                          <span className="cell-sub">Chưa có đánh giá</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge badge--${getStatusTone(room.status)}`}>{room.status}</span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="icon-btn icon-btn--edit" onClick={() => openEditForm(room)} title="Sửa phòng" aria-label={`Sửa phòng ${room.name}`}>
                            <IconEdit size={17} />
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--xs"
                            onClick={() => handleToggleStatus(room)}
                            disabled={togglingId === room.id}
                          >
                            {togglingId === room.id ? 'Đang lưu...' : isActive ? 'Bảo trì' : 'Kích hoạt'}
                          </button>
                          <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(room)} title="Xóa phòng" aria-label={`Xóa phòng ${room.name}`}>
                            <IconTrash size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editingRoom ? `Chỉnh sửa phòng: ${editingRoom.name}` : 'Thêm phòng mới'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={closeForm} disabled={saving}>
              Hủy
            </button>
            <button type="submit" form="room-form" className="btn btn--primary" disabled={saving}>
              {saving ? 'Đang lưu...' : editingRoom ? 'Lưu thay đổi' : 'Thêm phòng'}
            </button>
          </>
        }
      >
        <form id="room-form" className="room-form" onSubmit={handleSave} noValidate>
          <div className="form-section">
            <h4 className="form-section__title">Thông tin cơ bản</h4>
            <div className="form-grid">
              <div className="form-group form-group--full">
                <label htmlFor="room-name">Tên phòng *</label>
                <input
                  id="room-name"
                  type="text"
                  className={`input${formErrors.name ? ' is-invalid' : ''}`}
                  value={form.name}
                  onChange={(event) => updateForm('name', event.target.value)}
                  placeholder="Ví dụ: Deluxe Ocean Breeze"
                />
                {formErrors.name ? <p className="form-error">{formErrors.name}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-type">Hạng phòng *</label>
                <div className="select-wrap">
                  <select id="room-type" className="input" value={form.type} onChange={(event) => updateForm('type', event.target.value)}>
                    {ROOM_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <IconChevronDown size={16} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="room-status">Trạng thái *</label>
                <div className="select-wrap">
                  <select id="room-status" className="input" value={form.status} onChange={(event) => updateForm('status', event.target.value)}>
                    <option value="Hoạt động">Hoạt động</option>
                    <option value="Bảo trì">Bảo trì</option>
                  </select>
                  <IconChevronDown size={16} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="room-price">Giá mỗi đêm (₫) *</label>
                <input
                  id="room-price"
                  type="number"
                  min="0"
                  step="50000"
                  className={`input${formErrors.price ? ' is-invalid' : ''}`}
                  value={form.price}
                  onChange={(event) => updateForm('price', event.target.value)}
                />
                {formErrors.price ? <p className="form-error">{formErrors.price}</p> : <small className="form-hint">{formatCurrency(form.price)}</small>}
              </div>

              <div className="form-group">
                <label htmlFor="room-size">Diện tích (m²) *</label>
                <input
                  id="room-size"
                  type="number"
                  min="1"
                  className={`input${formErrors.size ? ' is-invalid' : ''}`}
                  value={form.size}
                  onChange={(event) => updateForm('size', event.target.value)}
                />
                {formErrors.size ? <p className="form-error">{formErrors.size}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-bed">Loại giường *</label>
                <input
                  id="room-bed"
                  type="text"
                  className={`input${formErrors.bed ? ' is-invalid' : ''}`}
                  value={form.bed}
                  onChange={(event) => updateForm('bed', event.target.value)}
                  placeholder="Ví dụ: 1 giường King"
                />
                {formErrors.bed ? <p className="form-error">{formErrors.bed}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-floor">Tầng / Khu vực *</label>
                <input
                  id="room-floor"
                  type="text"
                  className={`input${formErrors.floor ? ' is-invalid' : ''}`}
                  value={form.floor}
                  onChange={(event) => updateForm('floor', event.target.value)}
                  placeholder="Ví dụ: Tầng 7"
                />
                {formErrors.floor ? <p className="form-error">{formErrors.floor}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-view">Tầm nhìn *</label>
                <input
                  id="room-view"
                  type="text"
                  className={`input${formErrors.view ? ' is-invalid' : ''}`}
                  value={form.view}
                  onChange={(event) => updateForm('view', event.target.value)}
                  placeholder="Ví dụ: Hướng biển"
                />
                {formErrors.view ? <p className="form-error">{formErrors.view}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-adults">Số người lớn tối đa *</label>
                <input
                  id="room-adults"
                  type="number"
                  min="1"
                  max="10"
                  className={`input${formErrors.maxAdults ? ' is-invalid' : ''}`}
                  value={form.maxAdults}
                  onChange={(event) => updateCapacity('maxAdults', event.target.value)}
                />
                {formErrors.maxAdults ? <p className="form-error">{formErrors.maxAdults}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="room-children">Số trẻ em tối đa *</label>
                <input
                  id="room-children"
                  type="number"
                  min="0"
                  max="8"
                  className={`input${formErrors.maxChildren ? ' is-invalid' : ''}`}
                  value={form.maxChildren}
                  onChange={(event) => updateCapacity('maxChildren', event.target.value)}
                />
                {formErrors.maxChildren ? <p className="form-error">{formErrors.maxChildren}</p> : null}
              </div>

              <div className="form-group form-group--full">
                <div className="capacity-summary">
                  Tổng sức chứa tối đa: <strong>{Number(form.maxAdults) + Number(form.maxChildren)} khách</strong>
                  <span>({Number(form.maxAdults) || 0} người lớn + {Number(form.maxChildren) || 0} trẻ em)</span>
                </div>
                <label className="checkbox-row">
                  <input type="checkbox" checked={form.featured} onChange={(event) => updateForm('featured', event.target.checked)} />
                  <span>Hiển thị phòng này trong mục “Phòng nổi bật” ở trang chủ</span>
                </label>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4 className="form-section__title">Mô tả phòng</h4>
            <div className="form-grid">
              <div className="form-group form-group--full">
                <label htmlFor="room-short">Mô tả ngắn (hiển thị trên thẻ phòng) *</label>
                <textarea
                  id="room-short"
                  className={`input${formErrors.shortDescription ? ' is-invalid' : ''}`}
                  rows="2"
                  maxLength={200}
                  value={form.shortDescription}
                  onChange={(event) => updateForm('shortDescription', event.target.value)}
                />
                <small className="form-counter">{form.shortDescription.length}/200 ký tự</small>
                {formErrors.shortDescription ? <p className="form-error">{formErrors.shortDescription}</p> : null}
              </div>
              <div className="form-group form-group--full">
                <label htmlFor="room-description">Mô tả chi tiết *</label>
                <textarea
                  id="room-description"
                  className={`input${formErrors.description ? ' is-invalid' : ''}`}
                  rows="4"
                  maxLength={1200}
                  value={form.description}
                  onChange={(event) => updateForm('description', event.target.value)}
                />
                <small className="form-counter">{form.description.length}/1200 ký tự</small>
                {formErrors.description ? <p className="form-error">{formErrors.description}</p> : null}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4 className="form-section__title">Tiện ích phòng</h4>
            {formErrors.amenities ? <p className="form-error">{formErrors.amenities}</p> : null}
            <div className="amenity-checks">
              {ALL_AMENITIES.map((amenity) => (
                <label className="checkbox-row checkbox-row--pill" key={amenity}>
                  <input type="checkbox" checked={form.amenities.includes(amenity)} onChange={() => toggleAmenity(amenity)} />
                  <span>{amenity}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section__head">
              <h4 className="form-section__title">Hình ảnh phòng ({form.images.length}/{MAX_IMAGES})</h4>
              <div className="image-actions">
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setLibraryOpen((open) => !open)}>
                  {libraryOpen ? 'Ẩn thư viện ảnh' : 'Chọn ảnh có sẵn'}
                </button>
                <button type="button" className="btn btn--gold btn--sm" onClick={() => fileInputRef.current?.click()}>
                  Upload từ máy tính
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  className="sr-only"
                  onChange={handleUpload}
                />
              </div>
            </div>
            {formErrors.images ? <p className="form-error">{formErrors.images}</p> : null}

            <div className="image-manager">
              {form.images.length === 0 ? (
                <div className="image-manager__empty">
                  <IconAlert size={20} />
                  <span>Chưa có ảnh nào. Hãy chọn ảnh có sẵn trong thư viện hoặc tải ảnh lên từ máy tính.</span>
                </div>
              ) : (
                form.images.map((image, index) => (
                  <div className="image-manager__item" key={`${image.slice(0, 60)}-${index}`}>
                    <img src={image} alt={`Ảnh phòng ${index + 1}`} />
                    <span className="image-manager__tag">{image.startsWith('data:') ? 'Ảnh tải lên' : 'Ảnh local'}</span>
                    <button type="button" onClick={() => removeImage(index)} aria-label={`Xóa ảnh ${index + 1}`} title="Xóa ảnh">
                      <IconX size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {libraryOpen ? (
              <div className="image-library">
                <div className="image-library__head">
                  <strong>Thư viện ảnh local</strong>
                  <span>Nhấn vào ảnh để thêm hoặc bỏ chọn. Ảnh được lưu theo đường dẫn tương đối trong /images/rooms/.</span>
                </div>
                <div className="image-library__grid">
                  {ROOM_IMAGE_LIBRARY.map((fileName) => {
                    const path = toRoomImagePath(fileName);
                    const selected = form.images.includes(path);
                    return (
                      <button
                        key={fileName}
                        type="button"
                        className={`image-library__item${selected ? ' is-selected' : ''}`}
                        onClick={() => toggleLibraryImage(fileName)}
                        title={fileName}
                        aria-pressed={selected}
                      >
                        <img src={path} alt={fileName} loading="lazy" />
                        {selected ? (
                          <span className="image-library__check">
                            <IconCheck size={15} />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <p className="form-hint">
              Hỗ trợ JPG, PNG, WEBP, GIF — mỗi ảnh tối đa 2MB, tối đa {MAX_IMAGES} ảnh mỗi phòng. Ảnh tải lên được chuyển sang Base64 bằng
              FileReader và lưu trực tiếp vào db.json.
            </p>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!actionBusy) setDeleteTarget(null);
        }}
        title="Xác nhận xóa phòng"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeleteTarget(null)} disabled={actionBusy}>
              Giữ lại
            </button>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={actionBusy}>
              {actionBusy ? 'Đang xóa...' : 'Xóa phòng'}
            </button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="confirm-body">
            <span className="confirm-icon confirm-icon--danger">
              <IconTrash size={26} />
            </span>
            <p>
              Bạn có chắc muốn xóa phòng <strong>{deleteTarget.name}</strong> khỏi hệ thống?
            </p>
            <p className="confirm-note">
              Phòng sẽ bị xóa khỏi db.json và không còn hiển thị trên website. Chỉ có thể xóa phòng chưa phát sinh đơn đặt phòng;
              các đánh giá gắn với phòng cũng sẽ bị xóa theo. Nếu phòng đã có đơn, hãy chuyển sang trạng thái Bảo trì.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
