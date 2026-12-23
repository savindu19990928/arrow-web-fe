import { useState } from 'react';
import { BoxIcon, PlusIcon, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatLKR, isValidHex } from '../../utils/format';
import { cleanSeoAeoPayload, emptySeoAeo, extractSeoAeo, slugify } from '../../utils/seoAeo';
import type { SeoAeoFormState } from '../../utils/seoAeo';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import { SeoAeoFields } from './SeoAeoFields';
import type { AdminProduct, AdminVariant, Brand, Category, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

const emptyProductForm = {
  name: '',
  slug: '',
  sku: '',
  category: '',
  brand: '',
  short_description: '',
  description: '',
  price: '',
  compare_at_price: '',
  cost_price: '',
  stock_quantity: '0',
  low_stock_threshold: '5',
  warranty_information: '',
  estimated_arrival_days: '3',
  is_featured: false,
  is_active: true
};

const emptyVariantForm = {
  sku: '',
  name: '',
  color: '',
  color_hex: '#1A1A1A',
  size: '',
  model_variant: '',
  battery_capacity: '',
  wheel_size: '',
  configuration: '',
  price_override: '',
  stock_quantity: '0',
  is_active: true,
  model_3d_format: 'GLB',
  camera_orbit: '0deg 75deg 105%',
  field_of_view: '30deg',
  auto_rotate: true,
  allow_zoom: true,
  environment_preset: 'neutral',
  model_3d_file: null as File | null,
  model_3d_poster: null as File | null
};

export function AdminProducts() {
  const { can } = useAuth();
  const canCreate = can('products', 'create');
  const canUpdate = can('products', 'update');
  const canViewCats = can('categories', 'view');
  const canViewBrands = can('brands', 'view');

  const [filters, setFilters] = useState({ search: '', is_active: '', has_3d_model: '', is_featured: '', category: '', brand: '', ordering: '-created_at' });
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [seo, setSeo] = useState<SeoAeoFormState>(emptySeoAeo());
  const [productBusy, setProductBusy] = useState(false);

  // Spec & Variant state when editing an existing product
  const [specForm, setSpecForm] = useState({ group: 'General', key: '', value: '', display_order: '0' });
  const [specBusy, setSpecBusy] = useState(false);

  const [editingVariant, setEditingVariant] = useState<AdminVariant | 'new' | null>(null);
  const [variantForm, setVariantForm] = useState(emptyVariantForm);
  const [variantBusy, setVariantBusy] = useState(false);

  const { data, loading, error, reload } = useApi(
    () =>
      api<Paginated<AdminProduct>>('/api/admin/catalog/products/', {
        query: {
          search: filters.search || undefined,
          is_active: filters.is_active || undefined,
          has_3d_model: filters.has_3d_model || undefined,
          is_featured: filters.is_featured || undefined,
          category: filters.category || undefined,
          brand: filters.brand || undefined,
          ordering: filters.ordering,
          page,
          page_size: PAGE_SIZE
        }
      }),
    [filters.search, filters.is_active, filters.has_3d_model, filters.is_featured, filters.category, filters.brand, filters.ordering, page]
  );

  const { data: catData } = useApi(
    () => api<Paginated<Category> | Category[]>(canViewCats ? '/api/admin/catalog/categories/' : '/api/catalog/categories/', { query: { page_size: 100 } }),
    [canViewCats]
  );
  const { data: brandData } = useApi(
    () => api<Paginated<Brand> | Brand[]>(canViewBrands ? '/api/admin/catalog/brands/' : '/api/catalog/brands/', { query: { page_size: 100 } }),
    [canViewBrands]
  );
  const categories = asList(catData);
  const brands = asList(brandData);

  const activeProductId = typeof editingId === 'number' ? editingId : null;
  const { data: detail, loading: detailLoading, reload: reloadDetail } = useApi(
    () => api<AdminProduct>(`/api/admin/catalog/products/${activeProductId}/`),
    [activeProductId],
    activeProductId !== null
  );
  const { data: variantsData, reload: reloadVariants } = useApi(
    () => api<Paginated<AdminVariant> | AdminVariant[]>('/api/admin/catalog/variants/', { query: { product: activeProductId, page_size: 100 } }),
    [activeProductId],
    activeProductId !== null
  );
  const productVariants = asList(variantsData);

  const products = asList(data);

  const setFilter = (k: keyof typeof filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const startNew = () => {
    setEditingId('new');
    setProductForm(emptyProductForm);
    setSeo(emptySeoAeo());
    setEditingVariant(null);
  };

  const startEdit = async (p: AdminProduct) => {
    setEditingId(p.id);
    setEditingVariant(null);
    try {
      const full = await api<AdminProduct>(`/api/admin/catalog/products/${p.id}/`);
      setProductForm({
        name: full.name,
        slug: full.slug,
        sku: full.sku,
        category: full.category?.id ? String(full.category.id) : '',
        brand: full.brand?.id ? String(full.brand.id) : '',
        short_description: full.short_description ?? '',
        description: full.description ?? '',
        price: full.price ?? '',
        compare_at_price: full.compare_at_price ?? '',
        cost_price: full.cost_price ?? '',
        stock_quantity: String(full.stock_quantity ?? 0),
        low_stock_threshold: String(full.low_stock_threshold ?? 5),
        warranty_information: full.warranty_information ?? '',
        estimated_arrival_days: String(full.estimated_arrival_days ?? 3),
        is_featured: Boolean(full.is_featured),
        is_active: full.is_active !== false
      });
      setSeo(extractSeoAeo(full));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductBusy(true);
    try {
      const body: Record<string, unknown> = {
        name: productForm.name.trim(),
        slug: productForm.slug.trim() || slugify(productForm.name),
        sku: productForm.sku.trim(),
        category: Number(productForm.category),
        brand: productForm.brand ? Number(productForm.brand) : null,
        short_description: productForm.short_description.trim(),
        description: productForm.description.trim(),
        price: productForm.price.trim(),
        compare_at_price: productForm.compare_at_price.trim() || null,
        cost_price: productForm.cost_price.trim() || null,
        stock_quantity: Number(productForm.stock_quantity) || 0,
        low_stock_threshold: Number(productForm.low_stock_threshold) || 5,
        warranty_information: productForm.warranty_information.trim(),
        estimated_arrival_days: Number(productForm.estimated_arrival_days) || 3,
        is_featured: productForm.is_featured,
        is_active: productForm.is_active,
        ...cleanSeoAeoPayload(seo)
      };

      if (editingId === 'new') {
        const created = await api<AdminProduct>('/api/admin/catalog/products/', { method: 'POST', body });
        toast.success('Product created.');
        setEditingId(created.id);
      } else if (editingId) {
        await api(`/api/admin/catalog/products/${editingId}/`, { method: 'PATCH', body });
        toast.success('Product updated. Existing orders keep their checkout price snapshot.');
        reloadDetail();
      }
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setProductBusy(false);
    }
  };

  const toggleProductActive = async (p: AdminProduct) => {
    const active = p.is_active !== false;
    const action = active ? 'deactivate' : 'activate';
    setProductBusy(true);
    try {
      await api(`/api/admin/catalog/products/${p.id}/${action}/`, { method: 'POST' });
      toast.success(`Product ${active ? 'deactivated' : 'activated'}.`);
      reload();
      if (activeProductId === p.id) reloadDetail();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setProductBusy(false);
    }
  };

  const addSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProductId) return;
    setSpecBusy(true);
    try {
      await api(`/api/admin/catalog/products/${activeProductId}/add-specification/`, {
        method: 'POST',
        body: {
          group: specForm.group.trim() || 'General',
          key: specForm.key.trim(),
          value: specForm.value.trim(),
          display_order: Number(specForm.display_order) || 0
        }
      });
      toast.success('Specification added.');
      setSpecForm({ group: specForm.group, key: '', value: '', display_order: String((Number(specForm.display_order) || 0) + 1) });
      reloadDetail();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSpecBusy(false);
    }
  };

  const startNewVariant = () => {
    setEditingVariant('new');
    setVariantForm(emptyVariantForm);
  };

  const startEditVariant = (v: AdminVariant) => {
    setEditingVariant(v);
    setVariantForm({
      sku: v.sku,
      name: v.name,
      color: v.color ?? '',
      color_hex: v.color_hex && isValidHex(v.color_hex) ? v.color_hex.toUpperCase() : '#1A1A1A',
      size: v.size ?? '',
      model_variant: v.model_variant ?? '',
      battery_capacity: v.battery_capacity ?? '',
      wheel_size: v.wheel_size ?? '',
      configuration: v.configuration ?? '',
      price_override: v.price_override ?? '',
      stock_quantity: String(v.stock_quantity ?? 0),
      is_active: v.is_active !== false,
      model_3d_format: v.model_3d_format ?? 'GLB',
      camera_orbit: v.camera_orbit ?? '0deg 75deg 105%',
      field_of_view: v.field_of_view ?? '30deg',
      auto_rotate: v.auto_rotate !== false,
      allow_zoom: v.allow_zoom !== false,
      environment_preset: v.environment_preset ?? 'neutral',
      model_3d_file: null,
      model_3d_poster: null
    });
  };

  const saveVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProductId || !editingVariant) return;
    if (variantForm.model_3d_file && variantForm.model_3d_file.size > 20 * 1024 * 1024) {
      toast.error('3D model file must be 20 MB or smaller.');
      return;
    }
    if (variantForm.model_3d_poster && variantForm.model_3d_poster.size > 10 * 1024 * 1024) {
      toast.error('3D poster image must be 10 MB or smaller.');
      return;
    }
    setVariantBusy(true);
    try {
      const hasFiles = Boolean(variantForm.model_3d_file || variantForm.model_3d_poster);
      const url =
        editingVariant === 'new'
          ? `/api/admin/catalog/products/${activeProductId}/add-variant/`
          : `/api/admin/catalog/variants/${editingVariant.id}/`;
      const method = editingVariant === 'new' ? 'POST' : 'PATCH';

      if (hasFiles) {
        const fd = new FormData();
        if (editingVariant === 'new') fd.append('product', String(activeProductId));
        fd.append('sku', variantForm.sku.trim());
        fd.append('name', variantForm.name.trim());
        if (variantForm.color.trim()) fd.append('color', variantForm.color.trim());
        if (variantForm.color_hex.trim() && isValidHex(variantForm.color_hex)) fd.append('color_hex', variantForm.color_hex.trim().toUpperCase());
        if (variantForm.size.trim()) fd.append('size', variantForm.size.trim());
        if (variantForm.model_variant.trim()) fd.append('model_variant', variantForm.model_variant.trim());
        if (variantForm.battery_capacity.trim()) fd.append('battery_capacity', variantForm.battery_capacity.trim());
        if (variantForm.wheel_size.trim()) fd.append('wheel_size', variantForm.wheel_size.trim());
        if (variantForm.configuration.trim()) fd.append('configuration', variantForm.configuration.trim());
        if (variantForm.price_override.trim()) fd.append('price_override', variantForm.price_override.trim());
        fd.append('stock_quantity', String(Number(variantForm.stock_quantity) || 0));
        fd.append('is_active', String(variantForm.is_active));
        fd.append('model_3d_format', variantForm.model_3d_format);
        fd.append('camera_orbit', variantForm.camera_orbit.trim() || '0deg 75deg 105%');
        fd.append('field_of_view', variantForm.field_of_view.trim() || '30deg');
        fd.append('auto_rotate', String(variantForm.auto_rotate));
        fd.append('allow_zoom', String(variantForm.allow_zoom));
        fd.append('environment_preset', variantForm.environment_preset.trim() || 'neutral');
        if (variantForm.model_3d_file) fd.append('model_3d_file', variantForm.model_3d_file);
        if (variantForm.model_3d_poster) fd.append('model_3d_poster', variantForm.model_3d_poster);
        await api(url, { method, form: fd });
      } else {
        const body: Record<string, unknown> = {
          sku: variantForm.sku.trim(),
          name: variantForm.name.trim(),
          color: variantForm.color.trim() || null,
          color_hex: variantForm.color_hex.trim() && isValidHex(variantForm.color_hex) ? variantForm.color_hex.trim().toUpperCase() : null,
          size: variantForm.size.trim() || null,
          model_variant: variantForm.model_variant.trim() || null,
          battery_capacity: variantForm.battery_capacity.trim() || null,
          wheel_size: variantForm.wheel_size.trim() || null,
          configuration: variantForm.configuration.trim() || null,
          price_override: variantForm.price_override.trim() || null,
          stock_quantity: Number(variantForm.stock_quantity) || 0,
          is_active: variantForm.is_active,
          model_3d_format: variantForm.model_3d_format,
          camera_orbit: variantForm.camera_orbit.trim() || '0deg 75deg 105%',
          field_of_view: variantForm.field_of_view.trim() || '30deg',
          auto_rotate: variantForm.auto_rotate,
          allow_zoom: variantForm.allow_zoom,
          environment_preset: variantForm.environment_preset.trim() || 'neutral'
        };
        if (editingVariant === 'new') body.product = activeProductId;
        await api(url, { method, body });
      }

      toast.success(editingVariant === 'new' ? 'Variant added.' : 'Variant updated.');
      setEditingVariant(null);
      setVariantForm(emptyVariantForm);
      reloadVariants();
      reloadDetail();
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setVariantBusy(false);
    }
  };

  const toggleVariantActive = async (v: AdminVariant) => {
    const active = v.is_active !== false;
    const action = active ? 'deactivate' : 'activate';
    setVariantBusy(true);
    try {
      await api(`/api/admin/catalog/variants/${v.id}/${action}/`, { method: 'POST' });
      toast.success(`Variant ${active ? 'deactivated' : 'activated'}.`);
      reloadVariants();
      reloadDetail();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setVariantBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Products &amp; Variants</h2>
          <p className="text-sm text-muted">Manage pricing, SEO/AEO, specs, and variant 3D models. Products &amp; variants are deactivated, never deleted.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={startNew} className="btn-primary !px-4 !py-2.5 !text-sm">
            <PlusIcon className="h-4 w-4" aria-hidden="true" /> New product
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('search', searchInput.trim());
          }}
          className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink sm:col-span-2">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
            placeholder="Name, SKU, description…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </form>
        <select className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Category filter">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.brand} onChange={(e) => setFilter('brand', e.target.value)} aria-label="Brand filter">
          <option value="">All brands</option>
          {brands.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
        </select>
        <select className="input" value={filters.is_active} onChange={(e) => setFilter('is_active', e.target.value)} aria-label="Active filter">
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <select className="input" value={filters.has_3d_model} onChange={(e) => setFilter('has_3d_model', e.target.value)} aria-label="3D model filter">
          <option value="">3D: Any</option>
          <option value="true">Has 3D model</option>
          <option value="false">No 3D model</option>
        </select>
      </div>

      {editingId !== null && (editingId === 'new' ? canCreate : canUpdate) && (
        <div className="space-y-6 rounded-2xl border border-line bg-surface p-5">
          <form onSubmit={saveProduct} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold">{editingId === 'new' ? 'Create product' : `Edit product #${editingId}`}</h3>
              <button type="button" onClick={() => setEditingId(null)} className="text-xs font-semibold underline">Close</button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label" htmlFor="p-name">Name *</label>
                <input
                  id="p-name"
                  required
                  className="input"
                  value={productForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setProductForm((f) => ({ ...f, name, slug: editingId === 'new' && (!f.slug || f.slug === slugify(f.name)) ? slugify(name) : f.slug }));
                  }}
                />
              </div>
              <div>
                <label className="label" htmlFor="p-slug">Slug</label>
                <input id="p-slug" className="input font-mono text-sm" value={productForm.slug} onChange={(e) => setProductForm((f) => ({ ...f, slug: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-sku">SKU *</label>
                <input id="p-sku" required className="input font-mono text-sm" value={productForm.sku} onChange={(e) => setProductForm((f) => ({ ...f, sku: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-cat">Category *</label>
                <select id="p-cat" required className="input" value={productForm.category} onChange={(e) => setProductForm((f) => ({ ...f, category: e.target.value }))}>
                  <option value="">Select category…</option>
                  {categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="p-brand">Brand</label>
                <select id="p-brand" className="input" value={productForm.brand} onChange={(e) => setProductForm((f) => ({ ...f, brand: e.target.value }))}>
                  <option value="">No brand</option>
                  {brands.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="p-price">Price (LKR) *</label>
                <input id="p-price" required type="number" min="0" step="0.01" className="input" value={productForm.price} onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))} />
                <p className="mt-1 text-[11px] text-muted">Does not change already placed order prices.</p>
              </div>
              <div>
                <label className="label" htmlFor="p-cmp">Compare-at price</label>
                <input id="p-cmp" type="number" min="0" step="0.01" className="input" value={productForm.compare_at_price} onChange={(e) => setProductForm((f) => ({ ...f, compare_at_price: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-cost">Cost price</label>
                <input id="p-cost" type="number" min="0" step="0.01" className="input" value={productForm.cost_price} onChange={(e) => setProductForm((f) => ({ ...f, cost_price: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-stock">Stock quantity</label>
                <input id="p-stock" type="number" min="0" className="input" value={productForm.stock_quantity} onChange={(e) => setProductForm((f) => ({ ...f, stock_quantity: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-low">Low stock threshold</label>
                <input id="p-low" type="number" min="0" className="input" value={productForm.low_stock_threshold} onChange={(e) => setProductForm((f) => ({ ...f, low_stock_threshold: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-eta">Est. arrival days</label>
                <input id="p-eta" type="number" min="1" className="input" value={productForm.estimated_arrival_days} onChange={(e) => setProductForm((f) => ({ ...f, estimated_arrival_days: e.target.value }))} />
              </div>
              <div>
                <label className="label" htmlFor="p-war">Warranty info</label>
                <input id="p-war" className="input" value={productForm.warranty_information} onChange={(e) => setProductForm((f) => ({ ...f, warranty_information: e.target.value }))} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="label" htmlFor="p-short">Short description</label>
                <input id="p-short" className="input" value={productForm.short_description} onChange={(e) => setProductForm((f) => ({ ...f, short_description: e.target.value }))} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="label" htmlFor="p-desc">Description</label>
                <textarea id="p-desc" className="input min-h-[100px]" value={productForm.description} onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-ink" checked={productForm.is_featured} onChange={(e) => setProductForm((f) => ({ ...f, is_featured: e.target.checked }))} />
                Featured product
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-ink" checked={productForm.is_active} onChange={(e) => setProductForm((f) => ({ ...f, is_active: e.target.checked }))} />
                Active (visible on storefront)
              </label>
            </div>
            <p className="text-xs text-muted">Note: Upload product-level raster images and product-level 3D files via Django Admin (/admin/). Variant 3D models (.glb/.gltf/.obj/.usdz, max 20 MB) can be uploaded directly below.</p>
            <SeoAeoFields value={seo} onChange={setSeo} computedSeo={detail?.seo} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={productBusy}>{productBusy ? 'Saving…' : 'Save product'}</button>
              <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditingId(null)}>Cancel</button>
            </div>
          </form>

          {activeProductId !== null && (
            <div className="grid grid-cols-1 gap-6 border-t border-line pt-6 lg:grid-cols-2">
              {/* Specifications */}
              <div className="min-w-0 space-y-3 rounded-2xl border border-line bg-white p-4">
                <h4 className="font-semibold">Specifications ({detail?.specifications?.length ?? 0})</h4>
                {detailLoading ? (
                  <Spinner className="py-4" />
                ) : detail?.specifications?.length ? (
                  <ul className="max-h-56 divide-y divide-line overflow-y-auto text-xs">
                    {detail.specifications.map((s) => (
                      <li key={s.id} className="flex justify-between gap-3 py-2">
                        <span className="text-muted"><strong className="text-ink">{s.group}</strong> · {s.key}</span>
                        <span className="text-right font-medium">{s.value}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">No specifications added yet.</p>
                )}
                {canUpdate && (
                  <form onSubmit={addSpec} className="grid grid-cols-1 gap-2 border-t border-line pt-3 sm:grid-cols-2">
                    <input className="input" placeholder="Group (e.g. Motor)" value={specForm.group} onChange={(e) => setSpecForm((f) => ({ ...f, group: e.target.value }))} />
                    <input className="input" required placeholder="Key (e.g. Power)" value={specForm.key} onChange={(e) => setSpecForm((f) => ({ ...f, key: e.target.value }))} />
                    <input className="input" required placeholder="Value (e.g. 500W)" value={specForm.value} onChange={(e) => setSpecForm((f) => ({ ...f, value: e.target.value }))} />
                    <button type="submit" disabled={specBusy} className="btn-outline !px-4 !py-2 !text-xs">
                      {specBusy ? 'Adding…' : 'Add specification'}
                    </button>
                  </form>
                )}
              </div>

              {/* Variants & 3D Models */}
              <div className="min-w-0 space-y-3 rounded-2xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold">Variants &amp; 3D Models ({productVariants.length})</h4>
                  {canUpdate && (
                    <button type="button" onClick={startNewVariant} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                      <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" /> Add variant
                    </button>
                  )}
                </div>

                {productVariants.length === 0 ? (
                  <p className="text-xs text-muted">No variants yet.</p>
                ) : (
                  <ul className="max-h-60 divide-y divide-line overflow-y-auto text-xs">
                    {productVariants.map((v) => (
                      <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-semibold">
                            {v.color_hex && isValidHex(v.color_hex) && (
                              <span className="inline-block h-3 w-3 shrink-0 rounded-full border border-black/20" style={{ backgroundColor: v.color_hex }} />
                            )}
                            <span className="truncate">{v.name}</span>
                            {v.has_3d_model && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold">
                                <BoxIcon className="h-2.5 w-2.5" aria-hidden="true" /> 3D
                              </span>
                            )}
                          </p>
                          <p className="text-muted">{v.sku} · {formatLKR(v.final_price)} · Stock: {v.stock_quantity}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={v.is_active ? 'ACTIVE' : 'INACTIVE'} />
                          {canUpdate && (
                            <>
                              <button type="button" onClick={() => startEditVariant(v)} className="font-semibold underline">Edit</button>
                              <button type="button" disabled={variantBusy} onClick={() => toggleVariantActive(v)} className={`font-semibold underline ${v.is_active ? 'text-sale' : 'text-eco'}`}>
                                {v.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {editingVariant !== null && canUpdate && (
                  <form onSubmit={saveVariant} className="space-y-3 border-t border-line pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold">{editingVariant === 'new' ? 'New variant' : `Edit ${editingVariant.name}`}</p>
                      <button type="button" onClick={() => setEditingVariant(null)} className="text-xs underline">Cancel</button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input className="input" required placeholder="SKU *" value={variantForm.sku} onChange={(e) => setVariantForm((f) => ({ ...f, sku: e.target.value }))} />
                      <input className="input" required placeholder="Variant name *" value={variantForm.name} onChange={(e) => setVariantForm((f) => ({ ...f, name: e.target.value }))} />
                      <input className="input" placeholder="Color name" value={variantForm.color} onChange={(e) => setVariantForm((f) => ({ ...f, color: e.target.value }))} />
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-0.5"
                          value={isValidHex(variantForm.color_hex) ? variantForm.color_hex : '#1A1A1A'}
                          onChange={(e) => setVariantForm((f) => ({ ...f, color_hex: e.target.value.toUpperCase() }))}
                          aria-label="Color swatch picker"
                        />
                        <input
                          className="input min-w-0 flex-1 font-mono uppercase"
                          placeholder="#1A1A1A"
                          value={variantForm.color_hex}
                          onChange={(e) => setVariantForm((f) => ({ ...f, color_hex: e.target.value }))}
                        />
                      </div>
                      <input className="input" placeholder="Size (e.g. 26&quot;)" value={variantForm.size} onChange={(e) => setVariantForm((f) => ({ ...f, size: e.target.value }))} />
                      <input className="input" placeholder="Model variant" value={variantForm.model_variant} onChange={(e) => setVariantForm((f) => ({ ...f, model_variant: e.target.value }))} />
                      <input className="input" placeholder="Battery capacity" value={variantForm.battery_capacity} onChange={(e) => setVariantForm((f) => ({ ...f, battery_capacity: e.target.value }))} />
                      <input className="input" placeholder="Wheel size" value={variantForm.wheel_size} onChange={(e) => setVariantForm((f) => ({ ...f, wheel_size: e.target.value }))} />
                      <input className="input sm:col-span-2" placeholder="Configuration" value={variantForm.configuration} onChange={(e) => setVariantForm((f) => ({ ...f, configuration: e.target.value }))} />
                      <input className="input" type="number" min="0" step="0.01" placeholder="Price override" value={variantForm.price_override} onChange={(e) => setVariantForm((f) => ({ ...f, price_override: e.target.value }))} />
                      <input className="input" type="number" min="0" placeholder="Stock qty" value={variantForm.stock_quantity} onChange={(e) => setVariantForm((f) => ({ ...f, stock_quantity: e.target.value }))} />
                    </div>

                    <div className="space-y-2 rounded-xl border border-line bg-surface/50 p-3">
                      <p className="text-xs font-semibold">3D Model Settings (max 20 MB for .glb/.gltf/.obj/.usdz)</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select className="input" value={variantForm.model_3d_format} onChange={(e) => setVariantForm((f) => ({ ...f, model_3d_format: e.target.value }))}>
                          {['GLB', 'GLTF', 'OBJ', 'USDZ'].map((fmt) => <option key={fmt} value={fmt}>{fmt}</option>)}
                        </select>
                        <input className="input" placeholder="Environment preset" value={variantForm.environment_preset} onChange={(e) => setVariantForm((f) => ({ ...f, environment_preset: e.target.value }))} />
                        <input className="input" placeholder="Camera orbit (0deg 75deg 105%)" value={variantForm.camera_orbit} onChange={(e) => setVariantForm((f) => ({ ...f, camera_orbit: e.target.value }))} />
                        <input className="input" placeholder="FOV (30deg)" value={variantForm.field_of_view} onChange={(e) => setVariantForm((f) => ({ ...f, field_of_view: e.target.value }))} />
                        <label className="text-xs sm:col-span-2">
                          <span className="font-semibold">3D Model file</span>
                          <input
                            type="file"
                            accept=".glb,.gltf,.obj,.usdz"
                            className="mt-1 block w-full text-xs"
                            onChange={(e) => setVariantForm((f) => ({ ...f, model_3d_file: e.target.files?.[0] ?? null }))}
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="font-semibold">3D Poster image (optional, max 10 MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="mt-1 block w-full text-xs"
                            onChange={(e) => setVariantForm((f) => ({ ...f, model_3d_poster: e.target.files?.[0] ?? null }))}
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs">
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" className="h-3.5 w-3.5 accent-ink" checked={variantForm.auto_rotate} onChange={(e) => setVariantForm((f) => ({ ...f, auto_rotate: e.target.checked }))} />
                          Auto-rotate
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" className="h-3.5 w-3.5 accent-ink" checked={variantForm.allow_zoom} onChange={(e) => setVariantForm((f) => ({ ...f, allow_zoom: e.target.checked }))} />
                          Allow zoom
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" className="h-3.5 w-3.5 accent-ink" checked={variantForm.is_active} onChange={(e) => setVariantForm((f) => ({ ...f, is_active: e.target.checked }))} />
                          Active
                        </label>
                      </div>
                    </div>

                    <button type="submit" disabled={variantBusy} className="btn-primary !px-4 !py-2 !text-xs">
                      {variantBusy ? 'Uploading / Saving…' : editingVariant === 'new' ? 'Save variant' : 'Update variant'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : products.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No products match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Price</th>
                <th className="px-4 py-3 text-right font-semibold">Stock</th>
                <th className="px-4 py-3 font-semibold">3D</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => {
                const active = p.is_active !== false;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{p.name}</p>
                      <p className="font-mono text-xs text-muted">{p.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">{p.category?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatLKR(p.price)}</td>
                    <td className="px-4 py-3 text-right">{p.stock_quantity}</td>
                    <td className="px-4 py-3 text-xs">{p.has_3d_model ? 'Yes' : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={active ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td className="px-4 py-3 text-right">
                      {canUpdate && (
                        <div className="inline-flex items-center gap-3">
                          <button type="button" onClick={() => startEdit(p)} className="text-xs font-semibold underline underline-offset-2">Edit</button>
                          <button
                            type="button"
                            disabled={productBusy}
                            onClick={() => toggleProductActive(p)}
                            className={`text-xs font-semibold underline underline-offset-2 ${active ? 'text-sale' : 'text-eco'}`}>
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} total={data?.count ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
    </div>
  );
}
