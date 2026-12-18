import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ImagePlus, LockKeyhole, Trash2, Upload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CATEGORY_LANES } from '../data.js';

export default function AdminPanel() {
  const navigate = useNavigate();
  const [categoryId, setCategoryId] = useState(CATEGORY_LANES[0].id);
  const [productId, setProductId] = useState(CATEGORY_LANES[0].items[0].id);
  const [images, setImages] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const category = useMemo(
    () => CATEGORY_LANES.find((lane) => lane.id === categoryId) || CATEGORY_LANES[0],
    [categoryId]
  );

  const loadImages = async (id = categoryId) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/categories/${id}/images`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to load images');
      setImages(result.images || []);
    } catch (err) {
      setError(err.message);
      setImages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImages(categoryId);
  }, [categoryId]);

  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)), [previews]);

  const selectCategory = (id) => {
    const lane = CATEGORY_LANES.find((item) => item.id === id);
    setCategoryId(id);
    setProductId(lane?.items[0]?.id || '');
  };

  const handleFiles = (fileList) => {
    previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    const files = Array.from(fileList).filter((file) => /^image\/(jpeg|png|webp|gif)$/.test(file.type));
    setSelectedFiles(files);
    setPreviews(files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })));
  };

  const clearSelection = () => {
    previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    setSelectedFiles([]);
    setPreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadFiles = async () => {
    if (!selectedFiles.length) return;
    setUploading(true);
    setError('');
    try {
      for (const file of selectedFiles) {
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const response = await fetch(`/api/categories/${categoryId}/images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, name: file.name, mimeType: file.type, data })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Failed to upload ${file.name}`);
      }
      clearSelection();
      await loadImages(categoryId);
      window.localStorage.setItem('vardhman-product-images-updated', String(Date.now()));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const deleteImage = async (image) => {
    if (!window.confirm(`Delete ${image.originalName}?`)) return;
    setError('');
    try {
      const response = await fetch(`/api/images/${image._id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to delete image');
      setImages((current) => current.filter((item) => item._id !== image._id));
      window.localStorage.setItem('vardhman-product-images-updated', String(Date.now()));
    } catch (err) {
      setError(err.message);
    }
  };

  const setPrimaryImage = async (image) => {
    setError('');
    try {
      const response = await fetch(`/api/images/${image._id}/primary`, { method: 'PATCH' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to set primary image');
      setImages((current) => current.map((item) => ({
        ...item,
        isPrimary: item.productId === image.productId
          ? item._id === image._id
          : item.isPrimary
      })));
      window.localStorage.setItem('vardhman-product-images-updated', String(Date.now()));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section id="admin" className="relative z-10 py-20 sm:py-28 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="glass-white-strong rounded-[36px] overflow-hidden border border-white/90">
        <div className="px-5 sm:px-8 py-6 border-b border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button type="button" onClick={() => navigate('/')} className="mt-0.5 w-10 h-10 shrink-0 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600" aria-label="Back to showroom">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#9A7245] mb-2"><LockKeyhole className="w-3.5 h-3.5" />Showroom Control</div>
              <h2 className="font-display font-extrabold text-3xl text-slate-900">Product Image Manager</h2>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100/80 rounded-full px-3 py-2 self-start">{images.length} saved images</span>
        </div>

        <div className="p-5 sm:p-8">
          {error && <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <div className="grid lg:grid-cols-[240px_1fr] gap-6">
            <aside className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">Category</label>
                <select value={categoryId} onChange={(event) => selectCategory(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#B48A5A]/40">
                  {CATEGORY_LANES.map((lane) => <option key={lane.id} value={lane.id}>{lane.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">Product</label>
                <select value={productId} onChange={(event) => setProductId(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#B48A5A]/40">
                  {category.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>

              <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full rounded-2xl border-2 border-dashed border-[#CBB18F] bg-[#FBF8F3] px-4 py-8 text-center hover:border-[#9A7245] transition-colors">
                <ImagePlus className="w-7 h-7 mx-auto text-[#9A7245] mb-2" />
                <span className="block text-sm font-bold text-slate-800">Choose images</span>
                <span className="block text-xs text-slate-500 mt-1">JPEG, PNG, WEBP or GIF</span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={(event) => handleFiles(event.target.files)} />
            </aside>

            <div className="min-w-0">
              {previews.length > 0 && (
                <div className="mb-6 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-bold text-slate-800">{previews.length} selected</p>
                    <button type="button" onClick={clearSelection} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500" aria-label="Clear selected images"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                    {previews.map((preview) => <img key={preview.url} src={preview.url} alt={preview.name} className="w-full aspect-square object-cover rounded-2xl" />)}
                  </div>
                  <button type="button" onClick={uploadFiles} disabled={uploading} className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B48A5A] to-[#9A7245] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">
                    <Upload className="w-4 h-4" />{uploading ? 'Uploading...' : 'Upload images'}
                  </button>
                </div>
              )}

              {loading ? (
                <div className="py-16 text-center text-sm text-slate-500">Loading images...</div>
              ) : images.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-slate-200 py-16 text-center">
                  <ImagePlus className="w-8 h-8 mx-auto text-slate-300 mb-3" />
                  <p className="text-sm font-semibold text-slate-600">No saved images in {category.label}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                  {images.map((image) => (
                    <article key={image._id} className="group rounded-[20px] overflow-hidden border border-slate-200 bg-white">
                      <div className="relative aspect-square bg-slate-100">
                        <img src={`/api/images/${image.gridFsId}`} alt={image.originalName} className="w-full h-full object-cover" />
                        <button type="button" onClick={() => deleteImage(image)} className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/95 text-rose-600 border border-white flex items-center justify-center shadow-lg" aria-label={`Delete ${image.originalName}`}><Trash2 className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setPrimaryImage(image)} className={`absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-bold border ${image.isPrimary ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white/95 border-white text-slate-700'}`} aria-label={`Set ${image.originalName} as primary`}>
                          <Check className="w-3 h-3" />{image.isPrimary ? 'Main image' : 'Set main'}
                        </button>
                      </div>
                      <div className="px-3 py-2.5">
                        <p className="text-xs font-bold text-slate-700 truncate">{image.originalName}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{Math.round(image.size / 1024)} KB</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
