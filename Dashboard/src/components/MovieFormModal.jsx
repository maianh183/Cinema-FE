import { numericFields } from '@/utils/formNumbers';
import { ConfirmModal } from './ui/confirm-modal';
import { useEffect, useRef, useState } from 'react';
import { catalogService } from '@/services/catalogService';
import { X, Loader2, Film, Clock, Calendar, Plus, Trash2, Layers } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/movie_dialog';
import { toast } from 'sonner';
import FileUpload from './FileUpload';
export default function MovieFormModal({ isOpen, onClose, onSave, initialData }) {
  const [formData, setFormData] = useState({
    title: '',
    duration: 0,
    genreIds: [],
    formatIds: [],
    posterUrl: '',
    trailerUrl: '',
    releaseDate: '',
    closingDate: '',
    ageRating: 'T13',
    description: '',
    actorIds: [],
    isDub: false,
    isSub: true,
  });
  const [allGenres, setAllGenres] = useState([]);
  const [allActors, setAllActors] = useState([]);
  const [allFormats, setAllFormats] = useState([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        setIsLoadingCatalog(true);
        const [genres, actors, formats] = await Promise.all([
          catalogService.getAllGenres(),
          catalogService.getAllActors(),
          catalogService.getAllFormats(),
        ]);
        setAllGenres(genres);
        setAllActors(actors);
        setAllFormats(formats);
      } catch (e) {
        toast.error(e.message || 'Không thể tải danh mục phim.');
      } finally {
        setIsLoadingCatalog(false);
      }
    };
    if (isOpen) fetchCatalog();
    if (initialData) {
      setFormData({
        title: initialData.mName,
        duration: initialData.runTime,
        genreIds: initialData.genres || [],
        formatIds: initialData.formats || [],
        posterUrl: initialData.posterUrl || '',
        trailerUrl: initialData.trailerUrl || '',
        releaseDate: initialData.releaseDate || '',
        closingDate: initialData.closingDate || '',
        ageRating: initialData.ageRating || 'T13',
        description: initialData.descript || '',
        actorIds: initialData.actors || [],
        isDub: initialData.isDub || false,
        isSub: initialData.isSub || false,
      });
    } else {
      setFormData({
        title: '',
        duration: '',
        genreIds: [],
        formatIds: [],
        posterUrl: '',
        trailerUrl: '',
        releaseDate: '',
        closingDate: '',
        ageRating: 'T13',
        description: '',
        actorIds: [],
        isDub: false,
        isSub: true,
      });
    }
  }, [initialData, isOpen]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    const values = numericFields(formData, ['duration']);
    if (isSaving || isUploading) return;
    if (
      !values.title.trim() ||
      !Number.isInteger(values.duration) ||
      values.duration < 1 ||
      values.duration > 600 ||
      !values.releaseDate ||
      !values.closingDate ||
      values.closingDate < values.releaseDate
    ) {
      toast.error('Nhập tên phim, thời lượng 1–600 phút và ngày kết thúc không trước khởi chiếu.');
      return;
    }
    setIsSaving(true);
    try {
      const requestData = {
        mName: values.title,
        descript: values.description,
        runTime: values.duration,
        isDub: values.isDub,
        isSub: values.isSub,
        releaseDate: values.releaseDate,
        closingDate: values.closingDate,
        ageRating: values.ageRating,
        posterUrl: values.posterUrl,
        trailerUrl: values.trailerUrl,
        genreIds: values.genreIds,
        formatIds: values.formatIds,
        actorIds: values.actorIds,
      };
      await onSave(requestData);
      onClose();
    } catch (error) {
      toast.error('Lỗi khi lưu thông tin.');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSaving && !isUploading) onClose();
      }}
    >
      <DialogContent
        onEscapeKeyDown={(event) => {
          if (event.target.closest('[data-catalog-open="true"]')) event.preventDefault();
        }}
        className="max-w-3xl overflow-y-auto max-h-[90vh] custom-scrollbar"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
            <Film className="w-6 h-6 text-indigo-600" />
            {initialData ? 'Cập nhật phim' : 'Thêm phim mới'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 mt-4">
          {/* Cột trái: Upload Poster */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Poster phim
            </label>
            <FileUpload
              folderName="movies"
              onUploadingChange={setIsUploading}
              initialPreviewUrl={formData.posterUrl}
              onUploadSuccess={(url) => setFormData((prev) => ({ ...prev, posterUrl: url }))}
              className="rounded-3xl"
            />
          </div>

          {/* Cột phải: Thông tin phim */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Tên phim
              </label>
              <input
                aria-label="Tên phim"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Thời lượng (phút)
                </label>
                <input
                  aria-label="Thời lượng (phút)"
                  type="number"
                  required
                  min="1"
                  max="600"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  Phân loại tuổi
                </label>
                <select
                  aria-label="Phân loại tuổi"
                  value={formData.ageRating}
                  onChange={(e) => setFormData({ ...formData, ageRating: e.target.value })}
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="K">K (Mọi lứa tuổi)</option>
                  <option value="T13">T13 (Trên 13 tuổi)</option>
                  <option value="T16">T16 (Trên 16 tuổi)</option>
                  <option value="T18">T18 (Trên 18 tuổi)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-[10px] font-black text-gray-500 uppercase">Lồng tiếng</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.isDub}
                  aria-label="Lồng tiếng"
                  onClick={() => setFormData({ ...formData, isDub: !formData.isDub })}
                  className={`w-10 h-5 rounded-full relative transition-all ${formData.isDub ? 'bg-indigo-600' : 'bg-gray-300'}`}
                >
                  <div
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${formData.isDub ? 'right-1' : 'left-1'}`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <span className="text-[10px] font-black text-gray-500 uppercase">Phụ đề</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.isSub}
                  aria-label="Phụ đề"
                  onClick={() => setFormData({ ...formData, isSub: !formData.isSub })}
                  className={`w-10 h-5 rounded-full relative transition-all ${formData.isSub ? 'bg-indigo-600' : 'bg-gray-300'}`}
                >
                  <div
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${formData.isSub ? 'right-1' : 'left-1'}`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                <Layers className="w-3 h-3" /> Định dạng phim
              </label>
              <CatalogSelector
                items={allFormats.map((f) => f.fName)}
                selectedItems={formData.formatIds}
                onSelect={(id) =>
                  setFormData({ ...formData, formatIds: [...formData.formatIds, id] })
                }
                onRemove={(id) =>
                  setFormData({
                    ...formData,
                    formatIds: formData.formatIds.filter((fid) => fid !== id),
                  })
                }
                onCreate={async (val) => {
                  const newFormat = await catalogService.createFormat(val);
                  setAllFormats([...allFormats, newFormat]);
                  setFormData({ ...formData, formatIds: [...formData.formatIds, newFormat.fName] });
                }}
                onDelete={async (val) => {
                  await catalogService.deleteFormat(val);
                  setAllFormats(allFormats.filter((f) => f.fName !== val));
                  setFormData({
                    ...formData,
                    formatIds: formData.formatIds.filter((fid) => fid !== val),
                  });
                }}
                placeholder="2D, 3D, IMAX..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Thể loại
              </label>
              <CatalogSelector
                items={allGenres.map((g) => g.genre)}
                selectedItems={formData.genreIds}
                onSelect={(id) =>
                  setFormData({ ...formData, genreIds: [...formData.genreIds, id] })
                }
                onRemove={(id) =>
                  setFormData({
                    ...formData,
                    genreIds: formData.genreIds.filter((gid) => gid !== id),
                  })
                }
                onCreate={async (val) => {
                  const newGenre = await catalogService.createGenre(val);
                  setAllGenres([...allGenres, newGenre]);
                  setFormData({ ...formData, genreIds: [...formData.genreIds, newGenre.genre] });
                }}
                onDelete={async (val) => {
                  await catalogService.deleteGenre(val);
                  setAllGenres(allGenres.filter((g) => g.genre !== val));
                  setFormData({
                    ...formData,
                    genreIds: formData.genreIds.filter((gid) => gid !== val),
                  });
                }}
                placeholder="Chọn hoặc thêm thể loại..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Ngày khởi chiếu
                </label>
                <input
                  aria-label="Ngày khởi chiếu"
                  type="date"
                  required
                  value={formData.releaseDate}
                  onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Ngày kết thúc
                </label>
                <input
                  aria-label="Ngày kết thúc"
                  type="date"
                  required
                  value={formData.closingDate}
                  onChange={(e) => setFormData({ ...formData, closingDate: e.target.value })}
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Liên kết trailer (YouTube)
              </label>
              <input
                aria-label="Liên kết trailer (YouTube)"
                type="url"
                placeholder="https://youtube.com/watch?v=..."
                value={formData.trailerUrl}
                onChange={(e) => setFormData({ ...formData, trailerUrl: e.target.value })}
                className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Hàng dưới: Diễn viên & Mô tả */}
          <div className="col-span-2 space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Dàn diễn viên
              </label>
              <CatalogSelector
                items={allActors.map((a) => a.fullName)}
                selectedItems={formData.actorIds}
                onSelect={(id) =>
                  setFormData({ ...formData, actorIds: [...formData.actorIds, id] })
                }
                onRemove={(id) =>
                  setFormData({
                    ...formData,
                    actorIds: formData.actorIds.filter((aid) => aid !== id),
                  })
                }
                onCreate={async (val) => {
                  const newActor = await catalogService.createActor(val);
                  setAllActors([...allActors, newActor]);
                  setFormData({ ...formData, actorIds: [...formData.actorIds, newActor.fullName] });
                }}
                onDelete={async (val) => {
                  await catalogService.deleteActor(val);
                  setAllActors(allActors.filter((a) => a.fullName !== val));
                  setFormData({
                    ...formData,
                    actorIds: formData.actorIds.filter((aid) => aid !== val),
                  });
                }}
                placeholder="Chọn hoặc thêm diễn viên..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Mô tả phim
              </label>
              <textarea
                aria-label="Mô tả phim"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-medium text-gray-600 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
          </div>

          <div className="md:col-span-2 flex gap-4 pt-4 pb-8 -mb-8 sticky bottom-0 bg-white border-t border-gray-100 z-10">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black hover:bg-gray-200 transition-all uppercase tracking-widest text-xs"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-2"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {initialData ? 'Cập nhật phim' : 'Thêm vào Catalog'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function CatalogSelector({
  items,
  selectedItems,
  onSelect,
  onRemove,
  onCreate,
  onDelete,
  placeholder,
}) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef(null);
  const [deleteItem, setDeleteItem] = useState(null);
  useEffect(() => {
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const filtered = items.filter(
    (item) => item.toLowerCase().includes(query.toLowerCase()) && !selectedItems.includes(item),
  );
  return (
    <div
      className="relative"
      ref={root}
      data-catalog-open={isOpen}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(false);
        }
      }}
    >
      <div className="flex flex-wrap gap-2 mb-2">
        {selectedItems.map((item) => (
          <span
            key={item}
            className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[11px] font-black flex items-center gap-1 border border-indigo-100"
          >
            {item}
            <button type="button" aria-label={`Bỏ ${item}`} onClick={() => onRemove(item)}>
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="relative">
        <input
          aria-label={placeholder}
          aria-expanded={isOpen}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full bg-gray-50 border-none rounded-xl pl-4 pr-10 py-3 text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="button"
          aria-label={isOpen ? 'Đóng danh sách' : 'Mở danh sách'}
          onClick={() => setIsOpen(!isOpen)}
          className="absolute right-3 top-3"
        >
          {isOpen ? '×' : '▾'}
        </button>
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 z-[100] max-h-60 overflow-y-auto custom-scrollbar">
            {filtered.map((item) => (
              <div
                key={item}
                className="px-4 py-3 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors"
              >
                <button
                  type="button"
                  className="text-sm font-bold text-gray-600 flex-1 text-left"
                  onClick={() => {
                    onSelect(item);
                    setQuery('');
                    setIsOpen(false);
                  }}
                >
                  {item}
                </button>
                <button
                  type="button"
                  aria-label={`Xóa ${item} khỏi danh mục`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteItem(item);
                    setIsOpen(false);
                  }}
                  className="p-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-rose-50 rounded-lg text-rose-500 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {query && !items.includes(query) && (
              <button
                type="button"
                className="px-4 py-3 hover:bg-indigo-50 cursor-pointer flex items-center gap-2 text-indigo-600 transition-colors"
                onClick={() => {
                  onCreate(query).catch((e) => toast.error(e.message));
                  setQuery('');
                  setIsOpen(false);
                }}
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-black italic">Thêm mới: "{query}"</span>
              </button>
            )}
            {filtered.length === 0 && !query && (
              <div className="px-4 py-8 text-center text-gray-300 font-bold uppercase text-[10px] tracking-widest">
                Không còn lựa chọn nào
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={!!deleteItem}
        title="Xóa mục danh mục"
        description={`Xóa “${deleteItem}” khỏi danh mục dùng chung?`}
        onClose={() => setDeleteItem(null)}
        onConfirm={async () => {
          await onDelete(deleteItem);
          setDeleteItem(null);
        }}
      />
    </div>
  );
}
