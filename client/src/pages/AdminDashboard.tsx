import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBasket,
  Tags,
  Users,
  UserCog,
  ClipboardList,
  Boxes,
  TicketPercent,
  Truck,
  MessageSquare,
  BarChart3,
  Settings,
  ShieldAlert,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Download,
  Check,
  X,
  Store,
  ShoppingBag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, resolveImageUrl } from '../services/api';
import { useProducts } from '../context/ProductContext';
import { Category, EcoBadge, Order, Product, User } from '../types';
import { ManagerDashboard } from './ManagerDashboard';
import { CustomerDashboard } from './CustomerDashboard';

type ViewMode = 'admin' | 'manager' | 'customer';
type AdminTab =
  | 'overview'
  | 'groceries'
  | 'categories'
  | 'users'
  | 'orders'
  | 'inventory'
  | 'coupons'
  | 'delivery'
  | 'community'
  | 'reports'
  | 'settings'
  | 'audit';

const PIE_COLORS = ['#16a34a', '#84cc16', '#f97316', '#0ea5e9', '#ef4444', '#eab308', '#8b5cf6'];

export const AdminDashboard: React.FC = () => {
  const { categories, refreshProducts, refreshCategories, refreshSettings, settings } = useProducts();
  const currency = settings?.currencySymbol || '₹';

  const [viewMode, setViewMode] = useState<ViewMode>('admin');
  const [tab, setTab] = useState<AdminTab>('overview');

  // Data states
  const [analytics, setAnalytics] = useState<{
    kpis: Record<string, number>;
    charts: {
      revenueSeries: { date: string; revenue: number; orders: number }[];
      categorySales: { name: string; value: number; units: number }[];
      customerGrowth: { date: string; customers: number }[];
    };
    topProducts: Product[];
    recentOrders: Order[];
    lowStockProducts: Product[];
    auditLogs: { _id: string; actorName: string; action: string; resourceType: string; createdAt: string }[];
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<User[]>([]);
  const [managers, setManagers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<
    { _id: string; code: string; discountType: string; discountValue: number; usedCount: number; usageLimit: number; expiresAt: string; isActive: boolean }[]
  >([]);
  const [restockReqs, setRestockReqs] = useState<
    { _id: string; quantityChange: number; reason: string; product?: { name: string }; performedBy?: { name: string } }[]
  >([]);
  const [subscribers, setSubscribers] = useState<{ _id: string; email: string; subscribedAt: string }[]>([]);
  const [reviews, setReviews] = useState<{ _id: string; rating: number; comment: string; isApproved: boolean; product?: { name: string }; user?: { name: string } }[]>([]);
  const [tickets, setTickets] = useState<{ _id: string; ticketNumber: string; subject: string; status: string }[]>([]);

  // Grocery Create/Edit Form State
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pDiscount, setPDiscount] = useState('0');
  const [pUnit, setPUnit] = useState('kg');
  const [pStock, setPStock] = useState('25');
  const [pCarbon, setPCarbon] = useState('0.5');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pFiles, setPFiles] = useState<FileList | null>(null);
  const [pPreview, setPPreview] = useState<string>('');
  const [pBadges, setPBadges] = useState<EcoBadge[]>(['organic', 'plastic_free']);
  const [pTags, setPTags] = useState('');
  const [pExpiry, setPExpiry] = useState('');
  const [pFeatured, setPFeatured] = useState(true);
  const [pDeal, setPDeal] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  // Category Form
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cIcon, setCIcon] = useState('Leaf');
  const [cColor, setCColor] = useState('#22c55e');

  // Manager Form
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mPassword, setMPassword] = useState('');

  // Coupon Form
  const [cpCode, setCpCode] = useState('');
  const [cpType, setCpType] = useState<'percentage' | 'fixed'>('percentage');
  const [cpValue, setCpValue] = useState('15');
  const [cpMin, setCpMin] = useState('200');
  const [cpExpiry, setCpExpiry] = useState('');

  // Date range for reports
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Store Settings Form
  const [sHeadline, setSHeadline] = useState(settings?.heroHeadline || '');
  const [sTax, setSTax] = useState(String(settings?.taxPercent ?? 5));
  const [sShip, setSShip] = useState(String(settings?.shippingFee ?? 30));
  const [sFreeShip, setSFreeShip] = useState(String(settings?.freeShippingThreshold ?? 500));
  const [sZones, setSZones] = useState((settings?.deliveryZones || []).join(', '));
  const [sSlots, setSSlots] = useState((settings?.deliverySlots || []).join(', '));

  const loadAll = async () => {
    try {
      const [anRes, prRes, cuRes, maRes, orRes, cpRes, invRes, subRes, revRes, tktRes] =
        await Promise.all([
          api.get('/analytics/dashboard', { params: { startDate, endDate } }),
          api.get('/products', { params: { includeInactive: 'true', limit: 100 } }),
          api.get('/users'),
          api.get('/managers'),
          api.get('/orders'),
          api.get('/coupons'),
          api.get('/inventory'),
          api.get('/newsletter'),
          api.get('/reviews', { params: { all: 'true' } }),
          api.get('/tickets'),
        ]);
      setAnalytics(anRes.data);
      setProducts(prRes.data.products || []);
      setCustomers(cuRes.data.users || []);
      setManagers(maRes.data.managers || []);
      setOrders(orRes.data.orders || []);
      setCoupons(cpRes.data.coupons || []);
      setRestockReqs(invRes.data.pendingRequests || []);
      setSubscribers(subRes.data.subscribers || []);
      setReviews(revRes.data.reviews || []);
      setTickets(tktRes.data.tickets || []);
    } catch {
      toast.error('Error loading admin data');
    }
  };

  useEffect(() => {
    loadAll();
  }, [startDate, endDate]);

  useEffect(() => {
    if (categories.length > 0 && !pCat) {
      setPCat(categories[0]._id);
    }
  }, [categories, pCat]);

  const resetProductForm = () => {
    setEditingProdId(null);
    setPName('');
    setPDesc('');
    setPPrice('');
    setPDiscount('0');
    setPStock('25');
    setPImageUrl('');
    setPFiles(null);
    setPPreview('');
    setPTags('');
    setPExpiry('');
    setPFeatured(true);
    setPDeal(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pDesc.trim() || !pCat || !pPrice) {
      toast.error('Please fill product name, description, category, and price.');
      return;
    }

    setSavingProd(true);
    try {
      const fd = new FormData();
      fd.append('name', pName.trim());
      fd.append('description', pDesc.trim());
      fd.append('category', pCat);
      fd.append('price', pPrice);
      fd.append('discountPercent', pDiscount);
      fd.append('unit', pUnit);
      fd.append('stock', pStock);
      fd.append('carbonSavedKg', pCarbon);
      fd.append('ecoBadges', JSON.stringify(pBadges));
      fd.append('tags', pTags);
      fd.append('isFeatured', String(pFeatured));
      fd.append('isDealOfTheDay', String(pDeal));
      if (pExpiry) fd.append('expiryDate', pExpiry);
      if (pImageUrl.trim()) fd.append('imageUrls', pImageUrl.trim());
      if (pFiles) {
        Array.from(pFiles).forEach((file) => fd.append('images', file));
      }

      if (editingProdId) {
        await api.put(`/products/${editingProdId}`, fd);
        toast.success('Product updated live!');
      } else {
        await api.post('/products', fd);
        toast.success('Product created & pushed live to Home + Customer Dashboard!');
      }
      resetProductForm();
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to save product';
      toast.error(msg);
    } finally {
      setSavingProd(false);
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      toast.error('CSV must contain a header row and at least one product row.');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const items = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] || '';
      });
      return obj;
    });
    try {
      const { data } = await api.post('/products/bulk-import', { items });
      toast.success(data.message);
      loadAll();
      refreshProducts();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'CSV import failed';
      toast.error(msg);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product permanently?')) return;
    await api.delete(`/products/${id}`);
    toast.success('Product deleted');
    loadAll();
    refreshProducts();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', { name: cName, description: cDesc, icon: cIcon, color: cColor });
      toast.success('Category created!');
      setCName('');
      setCDesc('');
      refreshCategories();
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/managers', {
        name: mName,
        email: mEmail,
        phone: mPhone,
        password: mPassword,
      });
      toast.success('Store Manager account created!');
      setMName('');
      setMEmail('');
      setMPhone('');
      setMPassword('');
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/coupons', {
        code: cpCode,
        discountType: cpType,
        discountValue: Number(cpValue),
        minOrderAmount: Number(cpMin),
        expiresAt: cpExpiry || new Date(Date.now() + 30 * 86400000).toISOString(),
      });
      toast.success('Coupon created!');
      setCpCode('');
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put('/settings', {
      heroHeadline: sHeadline,
      taxPercent: Number(sTax),
      shippingFee: Number(sShip),
      freeShippingThreshold: Number(sFreeShip),
      deliveryZones: sZones.split(',').map((s) => s.trim()).filter(Boolean),
      deliverySlots: sSlots.split(',').map((s) => s.trim()).filter(Boolean),
    });
    toast.success('Store settings saved!');
    refreshSettings();
  };

  const sidebarItems: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview & KPIs', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'groceries', label: 'Groceries (Create)', icon: <ShoppingBasket className="w-4 h-4" /> },
    { key: 'categories', label: 'Categories', icon: <Tags className="w-4 h-4" /> },
    { key: 'users', label: 'Users & Managers', icon: <Users className="w-4 h-4" /> },
    { key: 'orders', label: 'Orders & Refunds', icon: <ClipboardList className="w-4 h-4" /> },
    { key: 'inventory', label: 'Inventory & Restock', icon: <Boxes className="w-4 h-4" /> },
    { key: 'coupons', label: 'Coupons & Offers', icon: <TicketPercent className="w-4 h-4" /> },
    { key: 'delivery', label: 'Delivery Zones/Slots', icon: <Truck className="w-4 h-4" /> },
    { key: 'community', label: 'Reviews & Newsletter', icon: <MessageSquare className="w-4 h-4" /> },
    { key: 'reports', label: 'Reports & Export', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
    { key: 'audit', label: 'Audit Logs', icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Role View Switcher */}
      <div className="glass-card rounded-2xl p-3 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-extrabold text-xl eco-text-gradient">
            Admin Control Center
          </h1>
          <p className="text-xs text-slate-500">
            Full Admin powers + instant access to Store Manager & Customer portals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMode('admin')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              viewMode === 'admin' ? 'eco-gradient text-white shadow' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <UserCog className="w-4 h-4" /> Admin Suite
          </button>
          <button
            type="button"
            onClick={() => setViewMode('manager')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              viewMode === 'manager' ? 'eco-gradient text-white shadow' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <Store className="w-4 h-4" /> Store Manager View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('customer')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              viewMode === 'customer' ? 'eco-gradient text-white shadow' : 'bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" /> Customer View
          </button>
        </div>
      </div>

      {viewMode === 'manager' ? (
        <ManagerDashboard embedded />
      ) : viewMode === 'customer' ? (
        <CustomerDashboard />
      ) : (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="lg:w-60 shrink-0">
            <div className="glass-card rounded-3xl p-3 sticky top-20 space-y-1">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    tab === item.key
                      ? 'bg-leaf-600 text-white shadow'
                      : 'hover:bg-leaf-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0 space-y-6">
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Revenue', val: `${currency}${(analytics?.kpis.totalRevenue || 0).toFixed(0)}`, color: 'text-leaf-600' },
                    { label: 'Orders', val: analytics?.kpis.totalOrders || 0, color: 'text-skyeco' },
                    { label: 'Customers', val: analytics?.kpis.totalCustomers || 0, color: 'text-emerald-600' },
                    { label: 'Products', val: analytics?.kpis.totalProducts || 0, color: 'text-carrot' },
                    { label: 'Low Stock', val: analytics?.kpis.lowStockCount || 0, color: 'text-tomato' },
                  ].map((k) => (
                    <div key={k.label} className="glass-card rounded-2xl p-4">
                      <p className="text-xs text-slate-500 font-semibold">{k.label}</p>
                      <p className={`text-2xl font-heading font-extrabold mt-1 ${k.color}`}>{k.val}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-card rounded-3xl p-5">
                    <h3 className="font-heading font-bold mb-4">Revenue & Orders Trend</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={analytics?.charts.revenueSeries || []}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={3} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="glass-card rounded-3xl p-5">
                    <h3 className="font-heading font-bold mb-4">Category-wise Sales</h3>
                    <div className="h-64">
                      {analytics?.charts.categorySales?.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={analytics.charts.categorySales}
                              dataKey="value"
                              nameKey="name"
                              outerRadius={85}
                              label
                            >
                              {analytics.charts.categorySales.map((_, i) => (
                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-sm text-slate-400">
                          No sales data yet.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* GROCERY MANAGEMENT (ADMIN ONLY CREATE) */}
            {tab === 'groceries' && (
              <div className="space-y-6">
                <form onSubmit={handleSaveProduct} className="glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-heading font-bold text-lg flex items-center gap-2">
                      <Plus className="w-5 h-5 text-leaf-600" />
                      {editingProdId ? 'Edit Grocery Product' : 'Create New Grocery Product (Live)'}
                    </h3>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" /> Import CSV
                        <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.get('/products/export-csv', { responseType: 'blob' });
                          const url = window.URL.createObjectURL(new Blob([res.data]));
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'greencart-products.csv';
                          a.click();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" /> Export CSV
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <input
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Product Name *"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <select
                      required
                      value={pCat}
                      onChange={(e) => setPCat(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                    <select
                      value={pUnit}
                      onChange={(e) => setPUnit(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {['kg', 'g', 'litre', 'ml', 'pack', 'piece', 'dozen'].map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    required
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Freshness description, farm origin..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                    <input
                      required
                      type="number"
                      step="0.01"
                      value={pPrice}
                      onChange={(e) => setPPrice(e.target.value)}
                      placeholder={`Price (${currency}) *`}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="number"
                      min={0}
                      max={95}
                      value={pDiscount}
                      onChange={(e) => setPDiscount(e.target.value)}
                      placeholder="Discount %"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      required
                      type="number"
                      min={0}
                      value={pStock}
                      onChange={(e) => setPStock(e.target.value)}
                      placeholder="Stock Qty"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={pCarbon}
                      onChange={(e) => setPCarbon(e.target.value)}
                      placeholder="CO2 Saved (kg)"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="date"
                      value={pExpiry}
                      onChange={(e) => setPExpiry(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <input
                      value={pImageUrl}
                      onChange={(e) => {
                        setPImageUrl(e.target.value);
                        setPPreview(e.target.value);
                      }}
                      placeholder="Image URL fallback (Unsplash/Pexels)"
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                          setPFiles(e.target.files);
                          if (e.target.files?.[0]) {
                            setPPreview(URL.createObjectURL(e.target.files[0]));
                          }
                        }}
                        className="text-xs"
                      />
                      {pPreview && (
                        <img src={pPreview} alt="Preview" className="w-10 h-10 rounded-lg object-cover" />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    {(['organic', 'plastic_free', 'locally_sourced', 'carbon_neutral'] as EcoBadge[]).map(
                      (b) => (
                        <label key={b} className="flex items-center gap-1.5 cursor-pointer capitalize">
                          <input
                            type="checkbox"
                            checked={pBadges.includes(b)}
                            onChange={(e) =>
                              setPBadges((prev) =>
                                e.target.checked ? [...prev, b] : prev.filter((x) => x !== b)
                              )
                            }
                          />
                          {b.replace('_', ' ')}
                        </label>
                      )
                    )}
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-leaf-600">
                      <input
                        type="checkbox"
                        checked={pFeatured}
                        onChange={(e) => setPFeatured(e.target.checked)}
                      />
                      Featured
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer font-bold text-carrot">
                      <input
                        type="checkbox"
                        checked={pDeal}
                        onChange={(e) => setPDeal(e.target.checked)}
                      />
                      Deal of the Day
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingProd}
                      className="px-6 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm shadow"
                    >
                      {savingProd
                        ? 'Publishing...'
                        : editingProdId
                        ? 'Update Product'
                        : 'Publish Grocery Live'}
                    </button>
                    {editingProdId && (
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>

                {/* Product List */}
                <div className="glass-card rounded-3xl p-5 space-y-3">
                  <h3 className="font-heading font-bold">All Groceries ({products.length})</h3>
                  <div className="space-y-2">
                    {products.map((p) => (
                      <div
                        key={p._id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(p.images[0])}
                            alt=""
                            className="w-12 h-12 rounded-xl object-cover"
                          />
                          <div>
                            <p className="font-bold text-sm">{p.name}</p>
                            <p className="text-xs text-slate-500">
                              {currency}{p.price} / {p.unit} • Stock: {p.stock}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProdId(p._id);
                              setPName(p.name);
                              setPDesc(p.description);
                              setPCat(typeof p.category === 'object' ? p.category._id : p.category);
                              setPPrice(String(p.price));
                              setPDiscount(String(p.discountPercent));
                              setPUnit(p.unit);
                              setPStock(String(p.stock));
                              setPCarbon(String(p.carbonSavedKg));
                              setPImageUrl(p.images.join(', '));
                              setPPreview(resolveImageUrl(p.images[0]));
                              setPBadges(p.ecoBadges);
                              setPFeatured(p.isFeatured);
                              setPDeal(p.isDealOfTheDay);
                            }}
                            className="p-2 rounded-xl bg-sky-100 text-sky-700"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p._id)}
                            className="p-2 rounded-xl bg-rose-100 text-tomato"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CATEGORIES */}
            {tab === 'categories' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateCategory} className="glass-card rounded-3xl p-6 space-y-3">
                  <h3 className="font-heading font-bold text-lg">Create Category</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
                    <input
                      required
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      placeholder="Category Name"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      value={cDesc}
                      onChange={(e) => setCDesc(e.target.value)}
                      placeholder="Description"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <select
                      value={cIcon}
                      onChange={(e) => setCIcon(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {['Leaf', 'Apple', 'Carrot', 'Milk', 'Croissant', 'Wheat', 'Coffee', 'Cookie', 'Sprout', 'Sparkles'].map((i) => (
                        <option key={i} value={i}>{i}</option>
                      ))}
                    </select>
                    <input
                      type="color"
                      value={cColor}
                      onChange={(e) => setCColor(e.target.value)}
                      className="w-full h-10 rounded-xl cursor-pointer"
                    />
                  </div>
                  <button type="submit" className="px-5 py-2 rounded-xl eco-gradient text-white font-bold text-sm">
                    Add Category
                  </button>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {categories.map((c: Category) => (
                    <div key={c._id} className="glass-card rounded-2xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-4 h-4 rounded-full" style={{ backgroundColor: c.color }} />
                        <div>
                          <p className="font-bold text-sm">{c.name}</p>
                          <p className="text-xs text-slate-500">{c.productCount || 0} products</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.delete(`/categories/${c._id}`);
                            toast.success('Category deleted');
                            refreshCategories();
                          } catch (err: unknown) {
                            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Cannot delete';
                            toast.error(msg);
                          }
                        }}
                        className="text-tomato p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* USERS & STORE MANAGERS */}
            {tab === 'users' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateManager} className="glass-card rounded-3xl p-6 space-y-3">
                  <h3 className="font-heading font-bold text-lg">Create Store Manager Account</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
                    <input
                      required
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                      placeholder="Manager Name"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      required
                      type="email"
                      value={mEmail}
                      onChange={(e) => setMEmail(e.target.value)}
                      placeholder="Manager Email"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      value={mPhone}
                      onChange={(e) => setMPhone(e.target.value)}
                      placeholder="Phone"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={mPassword}
                      onChange={(e) => setMPassword(e.target.value)}
                      placeholder="Password"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <button type="submit" className="px-5 py-2 rounded-xl eco-gradient text-white font-bold text-sm">
                    Create Store Manager
                  </button>
                </form>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-card rounded-3xl p-5 space-y-2">
                    <h4 className="font-heading font-bold">Store Managers ({managers.length})</h4>
                    {managers.map((m) => (
                      <div key={m._id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                        <div>
                          <p className="font-bold">{m.name}</p>
                          <p className="text-slate-500">{m.email}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.put(`/managers/${m._id}`, { isActive: !m.isActive });
                              loadAll();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold ${
                              m.isActive ? 'bg-amber-100 text-amber-800' : 'bg-leaf-100 text-leaf-800'
                            }`}
                          >
                            {m.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.delete(`/managers/${m._id}`);
                              loadAll();
                            }}
                            className="p-1.5 text-tomato"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="glass-card rounded-3xl p-5 space-y-2">
                    <h4 className="font-heading font-bold">Customers ({customers.length})</h4>
                    {customers.map((c) => (
                      <div key={c._id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                        <div>
                          <p className="font-bold">{c.name}</p>
                          <p className="text-slate-500">{c.email}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.put(`/users/${c._id}/block`, { isBlocked: !c.isBlocked });
                              loadAll();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold ${
                              c.isBlocked ? 'bg-leaf-100 text-leaf-800' : 'bg-rose-100 text-tomato'
                            }`}
                          >
                            {c.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.delete(`/users/${c._id}`);
                              loadAll();
                            }}
                            className="p-1.5 text-tomato"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ORDERS & REFUNDS */}
            {tab === 'orders' && (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o._id} className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-sm">#{o.orderNumber} — {currency}{o.totalAmount.toFixed(2)}</p>
                      <p className="text-slate-500">
                        {typeof o.user === 'object' ? o.user.email : ''} • Status: {o.status} • Payment: {o.paymentStatus}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await api.put(`/orders/${o._id}/status`, { status: e.target.value });
                          loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                      >
                        {['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {!o.isRefunded && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.put(`/orders/${o._id}/status`, {
                              isRefunded: true,
                              refundReason: 'Admin refund to customer wallet',
                            });
                            toast.success('Refund credited to customer wallet');
                            loadAll();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-bold"
                        >
                          Refund to Wallet
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* INVENTORY & RESTOCK APPROVALS */}
            {tab === 'inventory' && (
              <div className="space-y-4">
                <div className="glass-card rounded-3xl p-5 space-y-3">
                  <h3 className="font-heading font-bold">
                    Pending Store Manager Restock Requests ({restockReqs.length})
                  </h3>
                  {restockReqs.length === 0 ? (
                    <p className="text-xs text-slate-500">No pending restock requests.</p>
                  ) : (
                    restockReqs.map((r) => (
                      <div key={r._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                        <span>
                          <strong>{r.product?.name}</strong> (+{r.quantityChange}) — {r.reason} (by {r.performedBy?.name})
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.put(`/inventory/${r._id}/resolve`, { decision: 'approved' });
                              toast.success('Restock approved!');
                              loadAll();
                            }}
                            className="p-1.5 rounded-lg bg-leaf-600 text-white"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.put(`/inventory/${r._id}/resolve`, { decision: 'rejected' });
                              toast.success('Restock rejected');
                              loadAll();
                            }}
                            className="p-1.5 rounded-lg bg-rose-500 text-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <ManagerDashboard embedded />
              </div>
            )}

            {/* COUPONS & OFFERS */}
            {tab === 'coupons' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateCoupon} className="glass-card rounded-3xl p-6 space-y-3">
                  <h3 className="font-heading font-bold text-lg">Create Discount Coupon</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                    <input
                      required
                      value={cpCode}
                      onChange={(e) => setCpCode(e.target.value.toUpperCase())}
                      placeholder="Code (e.g. ECO20)"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <select
                      value={cpType}
                      onChange={(e) => setCpType(e.target.value as 'percentage' | 'fixed')}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="percentage">Percentage %</option>
                      <option value="fixed">Fixed Amount</option>
                    </select>
                    <input
                      type="number"
                      value={cpValue}
                      onChange={(e) => setCpValue(e.target.value)}
                      placeholder="Value"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="number"
                      value={cpMin}
                      onChange={(e) => setCpMin(e.target.value)}
                      placeholder="Min Order"
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="date"
                      value={cpExpiry}
                      onChange={(e) => setCpExpiry(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <button type="submit" className="px-5 py-2 rounded-xl eco-gradient text-white font-bold text-sm">
                    Create Coupon
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {coupons.map((cp) => (
                    <div key={cp._id} className="glass-card rounded-2xl p-4 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-extrabold text-base text-leaf-700">{cp.code}</p>
                        <p>
                          {cp.discountValue}
                          {cp.discountType === 'percentage' ? '%' : currency} off • Used {cp.usedCount}/{cp.usageLimit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/coupons/${cp._id}`);
                          loadAll();
                        }}
                        className="text-tomato"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DELIVERY ZONES & SLOTS */}
            {tab === 'delivery' && (
              <form onSubmit={handleSaveSettings} className="glass-card rounded-3xl p-6 space-y-4">
                <h3 className="font-heading font-bold text-lg">Delivery Zones & Slots</h3>
                <div>
                  <label className="text-xs font-bold block mb-1">Delivery Zones (comma separated)</label>
                  <input
                    value={sZones}
                    onChange={(e) => setSZones(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Delivery Slots (comma separated)</label>
                  <input
                    value={sSlots}
                    onChange={(e) => setSSlots(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
                  Save Delivery Config
                </button>
              </form>
            )}

            {/* COMMUNITY: REVIEWS, SUBSCRIBERS, TICKETS */}
            {tab === 'community' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-card rounded-3xl p-5 space-y-3">
                  <h4 className="font-heading font-bold">Reviews Moderation ({reviews.length})</h4>
                  {reviews.map((r) => (
                    <div key={r._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex justify-between items-center">
                      <div>
                        <p className="font-bold">{r.product?.name} ({r.rating}★)</p>
                        <p>{r.comment}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.put(`/reviews/${r._id}/moderate`, { isApproved: !r.isApproved });
                          loadAll();
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold ${
                          r.isApproved ? 'bg-leaf-100 text-leaf-800' : 'bg-rose-100 text-tomato'
                        }`}
                      >
                        {r.isApproved ? 'Approved' : 'Hidden'}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="glass-card rounded-3xl p-5">
                    <h4 className="font-heading font-bold mb-2">
                      Newsletter Subscribers ({subscribers.length})
                    </h4>
                    <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                      {subscribers.map((s) => (
                        <p key={s._id} className="py-1 border-b border-slate-100 dark:border-slate-800">
                          {s.email} — {new Date(s.subscribedAt).toLocaleDateString()}
                        </p>
                      ))}
                    </div>
                  </div>
                  <div className="glass-card rounded-3xl p-5">
                    <h4 className="font-heading font-bold mb-2">Support Tickets ({tickets.length})</h4>
                    {tickets.map((t) => (
                      <div key={t._id} className="flex justify-between text-xs py-1.5">
                        <span>#{t.ticketNumber} {t.subject}</span>
                        <select
                          value={t.status}
                          onChange={async (e) => {
                            await api.put(`/tickets/${t._id}/status`, { status: e.target.value });
                            loadAll();
                          }}
                          className="border rounded px-2 py-0.5 bg-transparent"
                        >
                          {['open', 'in_progress', 'resolved', 'closed'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* REPORTS & ANALYTICS */}
            {tab === 'reports' && (
              <div className="space-y-6">
                <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await api.get('/analytics/export', { responseType: 'blob' });
                        const url = window.URL.createObjectURL(new Blob([res.data]));
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'greencart-analytics.csv';
                        a.click();
                      }}
                      className="px-4 py-2 rounded-xl eco-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Export Excel/CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      Print PDF Report
                    </button>
                  </div>
                </div>

                <div className="glass-card rounded-3xl p-6">
                  <h4 className="font-heading font-bold mb-4">Customer Growth & Eco-Impact</h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.charts.customerGrowth || []}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="customers" fill="#22c55e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* STORE SETTINGS */}
            {tab === 'settings' && (
              <form onSubmit={handleSaveSettings} className="glass-card rounded-3xl p-6 space-y-4">
                <h3 className="font-heading font-bold text-lg">Store Profile, Tax & Banners</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold block mb-1">Hero Headline</label>
                    <input
                      value={sHeadline}
                      onChange={(e) => setSHeadline(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold block mb-1">Tax %</label>
                    <input
                      type="number"
                      value={sTax}
                      onChange={(e) => setSTax(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold block mb-1">Shipping Fee</label>
                    <input
                      type="number"
                      value={sShip}
                      onChange={(e) => setSShip(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold block mb-1">Free Shipping Threshold</label>
                    <input
                      type="number"
                      value={sFreeShip}
                      onChange={(e) => setSFreeShip(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                  </div>
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
                  Save Settings
                </button>
              </form>
            )}

            {/* AUDIT LOGS */}
            {tab === 'audit' && (
              <div className="glass-card rounded-3xl p-6 space-y-2">
                <h3 className="font-heading font-bold text-lg mb-3">Admin & Staff Audit Trail</h3>
                {(analytics?.auditLogs || []).map((log) => (
                  <div key={log._id} className="flex justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800">
                    <span>
                      <strong>{log.actorName}</strong> performed{' '}
                      <span className="text-leaf-600 font-bold">{log.action}</span> on {log.resourceType}
                    </span>
                    <span className="text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
};
