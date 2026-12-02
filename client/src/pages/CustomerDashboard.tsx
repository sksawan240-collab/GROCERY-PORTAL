import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  ShoppingBag,
  ShoppingCart,
  Package,
  Heart,
  Repeat,
  Award,
  User as UserIcon,
  LifeBuoy,
  Search,
  List,
  Grid,
  Leaf,
  Trash2,
  Plus,
  Minus,
  Download,
  RefreshCw,
  CheckCircle2,
  Tag,
  Copy,
  Send,
  ChevronDown,
  MessageCircle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { Order, Product } from '../types';
import { ProductCard, ProductSkeleton } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';

type TabKey =
  | 'overview'
  | 'shop'
  | 'cart'
  | 'orders'
  | 'wishlist'
  | 'subscriptions'
  | 'rewards'
  | 'profile'
  | 'support';

interface TicketItem {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  status: string;
  messages: { senderName: string; senderRole: string; message: string; createdAt: string }[];
}

interface SubscriptionItem {
  _id: string;
  frequency: string;
  status: string;
  nextDeliveryDate: string;
  deliverySlot: string;
  items: { product: Product; quantity: number }[];
}

export const CustomerDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'overview';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  const { user, refreshUser } = useAuth();
  const {
    cart,
    wishlistProducts,
    addToCart,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    refreshCart,
  } = useCart();
  const { products, categories, settings, loading: prodLoading } = useProducts();
  const currency = settings?.currencySymbol || '₹';

  // Sync URL query param tab
  useEffect(() => {
    const t = searchParams.get('tab') as TabKey;
    if (t && t !== activeTab) setActiveTab(t);
  }, [searchParams, activeTab]);

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Shop filters
  const [shopSearch, setShopSearch] = useState(searchParams.get('search') || '');
  const [catFilter, setCatFilter] = useState(searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Orders & checkout
  const [orders, setOrders] = useState<Order[]>([]);
  const [couponInput, setCouponInput] = useState('');
  const [deliverySlot, setDeliverySlot] = useState(
    settings?.deliverySlots?.[0] || 'Morning (8 AM - 11 AM)'
  );
  const [deliveryZone, setDeliveryZone] = useState(
    settings?.deliveryZones?.[0] || 'Central Eco Zone'
  );
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'stripe_test' | 'razorpay_test' | 'wallet'>('cod');
  const [addrStreet, setAddrStreet] = useState(user?.addresses?.[0]?.street || '');
  const [addrCity, setAddrCity] = useState(user?.addresses?.[0]?.city || '');
  const [addrState, setAddrState] = useState(user?.addresses?.[0]?.state || '');
  const [addrPin, setAddrPin] = useState(user?.addresses?.[0]?.postalCode || '');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderSuccessData, setOrderSuccessData] = useState<Order | null>(null);

  // Subscriptions, Tickets, Profile
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [subProductId, setSubProductId] = useState('');
  const [subQty, setSubQty] = useState(1);
  const [subFreq, setSubFreq] = useState<'daily' | 'weekly' | 'biweekly' | 'monthly'>('weekly');

  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [tktSubject, setTktSubject] = useState('');
  const [tktCategory, setTktCategory] = useState('order');
  const [tktMsg, setTktMsg] = useState('');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [chatWidgetOpen, setChatWidgetOpen] = useState(false);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const loadOrders = () => {
    api
      .get('/orders/my')
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => {});
  };

  const loadSubscriptions = () => {
    api
      .get('/subscriptions')
      .then(({ data }) => setSubscriptions(data.subscriptions || []))
      .catch(() => {});
  };

  const loadTickets = () => {
    api
      .get('/tickets')
      .then(({ data }) => setTickets(data.tickets || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadOrders();
    loadSubscriptions();
    loadTickets();
  }, []);

  useEffect(() => {
    if (user?.addresses?.[0] && !addrStreet) {
      setAddrStreet(user.addresses[0].street);
      setAddrCity(user.addresses[0].city);
      setAddrState(user.addresses[0].state);
      setAddrPin(user.addresses[0].postalCode);
    }
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone || '');
    }
  }, [user]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (shopSearch.trim()) {
          const q = shopSearch.toLowerCase();
          if (
            !p.name.toLowerCase().includes(q) &&
            !p.description.toLowerCase().includes(q) &&
            !p.tags.some((t) => t.toLowerCase().includes(q))
          ) {
            return false;
          }
        }
        if (catFilter !== 'all') {
          const cid = typeof p.category === 'object' ? p.category._id : p.category;
          if (cid !== catFilter) return false;
        }
        if (p.price > maxPrice) return false;
        if (organicOnly && !p.ecoBadges.includes('organic')) return false;
        if (inStockOnly && p.stock <= 0) return false;
        if (minRating > 0 && p.ratingAvg < minRating) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [products, shopSearch, catFilter, maxPrice, organicOnly, inStockOnly, minRating, sortBy]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !addrState.trim() || !addrPin.trim()) {
      toast.error('Please complete your delivery address.');
      return;
    }
    setPlacingOrder(true);
    try {
      const { data } = await api.post('/orders', {
        deliveryAddress: {
          label: 'Home',
          street: addrStreet.trim(),
          city: addrCity.trim(),
          state: addrState.trim(),
          postalCode: addrPin.trim(),
          country: 'India',
        },
        deliverySlot,
        deliveryZone,
        paymentMethod,
      });
      setOrderSuccessData(data.order);
      await refreshCart();
      await refreshUser();
      loadOrders();
      toast.success('Order placed successfully!');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Checkout failed';
      toast.error(msg);
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleDownloadInvoice = async (orderId: string, orderNumber: string) => {
    try {
      const res = await api.get(`/orders/${orderId}/invoice`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `GreenCart-Invoice-${orderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error('Failed to download invoice.');
    }
  };

  const handleReorder = async (order: Order) => {
    for (const item of order.items) {
      await addToCart(item.product, item.quantity);
    }
    switchTab('cart');
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await api.put(`/orders/${orderId}/cancel`, { reason: 'Cancelled by customer' });
      toast.success('Order cancelled');
      loadOrders();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Cannot cancel';
      toast.error(msg);
    }
  };

  const handleCreateSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subProductId) {
      toast.error('Select a grocery product');
      return;
    }
    try {
      await api.post('/subscriptions', {
        items: [{ product: subProductId, quantity: subQty }],
        frequency: subFreq,
        deliverySlot,
        deliveryAddress: {
          street: addrStreet || 'Default Street',
          city: addrCity || 'Green City',
          state: addrState || 'Eco State',
          postalCode: addrPin || '10001',
          country: 'India',
        },
      });
      toast.success('Recurring subscription created!');
      loadSubscriptions();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/me', {
        name: profileName,
        phone: profilePhone,
        addresses: [
          {
            label: 'Home',
            street: addrStreet,
            city: addrCity,
            state: addrState,
            postalCode: addrPin,
            country: 'India',
            isDefault: true,
          },
        ],
      });
      await refreshUser();
      toast.success('Profile & address saved!');
    } catch {
      toast.error('Failed to update profile');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', { currentPassword: currPw, newPassword: newPw });
      toast.success('Password updated!');
      setCurrPw('');
      setNewPw('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/tickets', { subject: tktSubject, category: tktCategory, message: tktMsg });
      toast.success('Support ticket raised!');
      setTktSubject('');
      setTktMsg('');
      loadTickets();
    } catch {
      toast.error('Failed to raise ticket');
    }
  };

  const handleReplyTicket = async (id: string) => {
    const msg = replyMap[id];
    if (!msg?.trim()) return;
    await api.post(`/tickets/${id}/messages`, { message: msg });
    setReplyMap((prev) => ({ ...prev, [id]: '' }));
    loadTickets();
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutGrid className="w-4 h-4" /> },
    { key: 'shop', label: 'Shop Groceries', icon: <ShoppingBag className="w-4 h-4" /> },
    {
      key: 'cart',
      label: 'Cart & Checkout',
      icon: <ShoppingCart className="w-4 h-4" />,
      badge: cart.items.reduce((a, b) => a + b.quantity, 0),
    },
    { key: 'orders', label: 'My Orders', icon: <Package className="w-4 h-4" />, badge: orders.length },
    { key: 'wishlist', label: 'Wishlist', icon: <Heart className="w-4 h-4" />, badge: wishlistProducts.length },
    { key: 'subscriptions', label: 'Subscriptions', icon: <Repeat className="w-4 h-4" /> },
    { key: 'rewards', label: 'Eco Rewards', icon: <Award className="w-4 h-4" /> },
    { key: 'profile', label: 'Profile & Address', icon: <UserIcon className="w-4 h-4" /> },
    { key: 'support', label: 'Support & FAQ', icon: <LifeBuoy className="w-4 h-4" /> },
  ];

  const activeOrdersCount = orders.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.status)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0">
          <div className="glass-card rounded-3xl p-4 sticky top-20 space-y-1.5">
            <div className="px-3 py-3 mb-2 rounded-2xl eco-gradient text-white">
              <p className="text-xs opacity-90">Welcome back,</p>
              <p className="font-heading font-extrabold text-lg truncate">{user?.name}</p>
              <p className="text-[11px] opacity-90 flex items-center gap-1 mt-1">
                <Leaf className="w-3.5 h-3.5" /> {user?.loyaltyPoints || 0} Green Points
              </p>
            </div>
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => switchTab(item.key)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === item.key
                    ? 'bg-leaf-600 text-white shadow-md shadow-leaf-500/25'
                    : 'hover:bg-leaf-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      activeTab === item.key
                        ? 'bg-white text-leaf-700'
                        : 'bg-leaf-100 text-leaf-800 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-3xl eco-gradient p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-heading font-extrabold">
                    Your Green Impact Dashboard
                  </h1>
                  <p className="text-emerald-50 text-sm mt-1">
                    Track live organic groceries, active deliveries, and carbon savings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('shop')}
                  className="px-5 py-2.5 rounded-xl bg-white text-leaf-700 font-bold text-sm shadow hover:scale-105 transition"
                >
                  Browse Fresh Groceries
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Active Orders', val: activeOrdersCount, color: 'text-skyeco' },
                  { label: 'Green Points', val: user?.loyaltyPoints || 0, color: 'text-leaf-600' },
                  {
                    label: 'CO₂ Saved (kg)',
                    val: (user?.carbonSavedKg || 0).toFixed(1),
                    color: 'text-emerald-600',
                  },
                  {
                    label: 'Wallet Balance',
                    val: `${currency}${(user?.walletBalance || 0).toFixed(2)}`,
                    color: 'text-carrot',
                  },
                ].map((c) => (
                  <div key={c.label} className="glass-card rounded-2xl p-5">
                    <p className="text-xs text-slate-500 font-semibold">{c.label}</p>
                    <p className={`text-2xl font-heading font-extrabold mt-1 ${c.color}`}>
                      {c.val}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-heading font-bold text-xl">Fresh Recommendations</h2>
                  <button
                    type="button"
                    onClick={() => switchTab('shop')}
                    className="text-xs font-bold text-leaf-600 hover:underline"
                  >
                    View All ({products.length})
                  </button>
                </div>
                {products.length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-500">
                    No groceries created yet by the Admin. New products appear here live!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {products.slice(0, 6).map((p) => (
                      <ProductCard key={p._id} product={p} onQuickView={setQuickViewProduct} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SHOP / BROWSE */}
          {activeTab === 'shop' && (
            <div className="space-y-5">
              <div className="glass-card rounded-2xl p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      placeholder="Search live groceries, tags..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                    />
                  </div>
                  <select
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="newest">Newest First</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                  </select>
                  <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className={`p-2.5 ${viewMode === 'grid' ? 'bg-leaf-600 text-white' : ''}`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`p-2.5 ${viewMode === 'list' ? 'bg-leaf-600 text-white' : ''}`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={organicOnly}
                      onChange={(e) => setOrganicOnly(e.target.checked)}
                    />
                    Organic Only
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                    />
                    In Stock Only
                  </label>
                  <div className="flex items-center gap-2">
                    <span>Max Price: {currency}{maxPrice}</span>
                    <input
                      type="range"
                      min={50}
                      max={5000}
                      step={50}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                    />
                  </div>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                  >
                    <option value={0}>Any Rating</option>
                    <option value={4}>4★ & above</option>
                    <option value={3}>3★ & above</option>
                  </select>
                </div>
              </div>

              {prodLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[...Array(6)].map((_, i) => (
                    <ProductSkeleton key={i} />
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="glass-card rounded-3xl p-12 text-center">
                  <p className="font-heading font-bold text-lg">No matching groceries found</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Try adjusting filters, or wait for the Admin to publish new products.
                  </p>
                </div>
              ) : (
                <div
                  className={
                    viewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                      : 'space-y-4'
                  }
                >
                  {filteredProducts.map((p) => (
                    <ProductCard
                      key={p._id}
                      product={p}
                      layout={viewMode}
                      onQuickView={setQuickViewProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CART & CHECKOUT */}
          {activeTab === 'cart' && (
            <div className="space-y-6">
              {orderSuccessData && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="glass-card rounded-3xl p-6 border-2 border-leaf-500 bg-leaf-50/80 dark:bg-leaf-900/30 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <CheckCircle2 className="w-12 h-12 text-leaf-600 shrink-0" />
                    <div>
                      <h3 className="font-heading font-extrabold text-xl">
                        Order #{orderSuccessData.orderNumber} Confirmed!
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        You saved {orderSuccessData.totalCarbonSavedKg} kg CO₂ and earned{' '}
                        {orderSuccessData.greenPointsEarned} Green Points!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderSuccessData(null)}
                    className="p-2 rounded-full hover:bg-white/50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </motion.div>
              )}

              {cart.items.length === 0 ? (
                <div className="glass-card rounded-3xl p-12 text-center">
                  <ShoppingCart className="w-12 h-12 text-leaf-500 mx-auto mb-3" />
                  <h3 className="font-heading font-bold text-xl">Your GreenCart is empty</h3>
                  <button
                    type="button"
                    onClick={() => switchTab('shop')}
                    className="mt-4 px-6 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm"
                  >
                    Shop Fresh Items
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-3">
                    {cart.items.map(({ product, quantity }) => {
                      const eff = product.price * (1 - (product.discountPercent || 0) / 100);
                      return (
                        <div
                          key={product._id}
                          className="glass-card rounded-2xl p-4 flex items-center gap-4"
                        >
                          <img
                            src={resolveImageUrl(product.images[0])}
                            alt={product.name}
                            className="w-16 h-16 rounded-xl object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-heading font-bold truncate">{product.name}</p>
                            <p className="text-xs text-slate-500">
                              {currency}
                              {eff.toFixed(2)} / {product.unit}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product._id, quantity - 1)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product._id, quantity + 1)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-bold text-sm w-20 text-right">
                            {currency}
                            {(eff * quantity).toFixed(2)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeFromCart(product._id)}
                            className="p-2 text-tomato hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handleCheckout} className="glass-card rounded-3xl p-5 space-y-4">
                    <h3 className="font-heading font-bold text-lg">Checkout Summary</h3>

                    {/* Coupon */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => applyCoupon(couponInput)}
                        className="px-3 py-2 rounded-xl bg-leaf-600 text-white text-xs font-bold"
                      >
                        Apply
                      </button>
                    </div>
                    {cart.appliedCoupon && (
                      <div className="flex items-center justify-between text-xs text-leaf-600 bg-leaf-50 dark:bg-leaf-900/30 px-3 py-1.5 rounded-lg">
                        <span className="flex items-center gap-1 font-bold">
                          <Tag className="w-3.5 h-3.5" /> {cart.appliedCoupon.code} applied
                        </span>
                        <button type="button" onClick={removeCoupon} className="underline">
                          Remove
                        </button>
                      </div>
                    )}

                    <div className="space-y-1.5 text-sm border-y border-slate-200 dark:border-slate-800 py-3">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{currency}{cart.summary.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-leaf-600">
                        <span>Discount</span>
                        <span>-{currency}{cart.summary.discountAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tax</span>
                        <span>{currency}{cart.summary.taxAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Shipping</span>
                        <span>
                          {cart.summary.shippingFee === 0
                            ? 'FREE'
                            : `${currency}${cart.summary.shippingFee.toFixed(2)}`}
                        </span>
                      </div>
                      <div className="flex justify-between font-extrabold text-base pt-2">
                        <span>Total</span>
                        <span className="text-leaf-700 dark:text-leaf-400">
                          {currency}{cart.summary.totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <p className="font-bold">Delivery Address</p>
                      <input
                        required
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="Street Address"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          required
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="City"
                          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                        <input
                          required
                          value={addrState}
                          onChange={(e) => setAddrState(e.target.value)}
                          placeholder="State"
                          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                        <input
                          required
                          value={addrPin}
                          onChange={(e) => setAddrPin(e.target.value)}
                          placeholder="PIN"
                          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>

                      <select
                        value={deliveryZone}
                        onChange={(e) => setDeliveryZone(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        {(settings?.deliveryZones || ['Central Eco Zone']).map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>

                      <select
                        value={deliverySlot}
                        onChange={(e) => setDeliverySlot(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        {(settings?.deliverySlots || ['Morning (8 AM - 11 AM)']).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>

                      <p className="font-bold pt-1">Payment Method</p>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        <option value="cod">Cash on Delivery (COD)</option>
                        <option value="stripe_test">Card (Stripe Test Mode)</option>
                        <option value="razorpay_test">UPI / Card (Razorpay Test Mode)</option>
                        <option value="wallet">GreenCart Wallet ({currency}{(user?.walletBalance || 0).toFixed(2)})</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={placingOrder}
                      className="w-full py-3 rounded-xl eco-gradient text-white font-bold shadow-lg"
                    >
                      {placingOrder ? 'Placing Eco Order...' : 'Place Order Now'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-heading font-bold text-2xl">My Orders</h2>
              {orders.length === 0 ? (
                <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-500">
                  You haven’t placed any orders yet.
                </div>
              ) : (
                orders.map((order) => {
                  const steps = ['Placed', 'Packed', 'Out for Delivery', 'Delivered'];
                  const currentStep = steps.indexOf(order.status);
                  return (
                    <div key={order._id} className="glass-card rounded-3xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-heading font-bold text-lg">#{order.orderNumber}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(order.createdAt).toLocaleString()} • Slot: {order.deliverySlot}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-leaf-100 text-leaf-800">
                            {order.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(order._id, order.orderNumber)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" /> Invoice PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            className="px-3 py-1.5 rounded-xl bg-leaf-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Reorder
                          </button>
                          {order.status === 'Placed' && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order._id)}
                              className="px-3 py-1.5 rounded-xl bg-rose-100 text-tomato text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      {order.status !== 'Cancelled' && (
                        <div className="grid grid-cols-4 gap-2 pt-2">
                          {steps.map((s, idx) => (
                            <div key={s} className="text-center">
                              <div
                                className={`h-2 rounded-full mb-1 ${
                                  idx <= currentStep ? 'eco-gradient' : 'bg-slate-200 dark:bg-slate-800'
                                }`}
                              />
                              <span className="text-[11px] font-medium">{s}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                        {order.items.map((it, i) => (
                          <span
                            key={i}
                            className="px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-800"
                          >
                            {it.name} × {it.quantity}
                          </span>
                        ))}
                        <span className="ml-auto font-extrabold text-sm text-leaf-700">
                          Total: {currency}{order.totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-heading font-bold text-2xl">Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-500">
                  Your wishlist is empty. Tap the heart icon on any grocery item!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p._id} product={p} onQuickView={setQuickViewProduct} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUBSCRIPTIONS */}
          {activeTab === 'subscriptions' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateSubscription} className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="font-heading font-bold text-xl">Create Recurring Eco Delivery</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={subProductId}
                    onChange={(e) => setSubProductId(e.target.value)}
                    className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="">Select Grocery Product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({currency}{p.price}/{p.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={subQty}
                    onChange={(e) => setSubQty(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                  <select
                    value={subFreq}
                    onChange={(e) => setSubFreq(e.target.value as typeof subFreq)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
                  Start Subscription
                </button>
              </form>

              <div className="space-y-3">
                {subscriptions.map((sub) => (
                  <div key={sub._id} className="glass-card rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold capitalize">
                        {sub.frequency} Delivery •{' '}
                        <span className="text-leaf-600">{sub.status}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {sub.items.map((i) => `${i.product?.name || 'Item'} × ${i.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.put(`/subscriptions/${sub._id}`, {
                            status: sub.status === 'active' ? 'paused' : 'active',
                          });
                          loadSubscriptions();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold"
                      >
                        {sub.status === 'active' ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.put(`/subscriptions/${sub._id}`, { status: 'cancelled' });
                          loadSubscriptions();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-100 text-tomato text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REWARDS & REFERRAL */}
          {activeTab === 'rewards' && (
            <div className="glass-card rounded-3xl p-6 space-y-5">
              <h2 className="font-heading font-bold text-2xl">Loyalty, Wallet & Referrals</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-leaf-50 dark:bg-leaf-900/30">
                  <p className="text-xs font-semibold">Green Points</p>
                  <p className="text-3xl font-extrabold text-leaf-700 mt-1">{user?.loyaltyPoints || 0}</p>
                </div>
                <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-900/20">
                  <p className="text-xs font-semibold">Wallet Balance</p>
                  <p className="text-3xl font-extrabold text-carrot mt-1">
                    {currency}{(user?.walletBalance || 0).toFixed(2)}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-sky-50 dark:bg-sky-900/20">
                  <p className="text-xs font-semibold">Personal Carbon Saved</p>
                  <p className="text-3xl font-extrabold text-skyeco mt-1">
                    {(user?.carbonSavedKg || 0).toFixed(2)} kg
                  </p>
                </div>
              </div>
              <div className="p-5 rounded-2xl border border-dashed border-leaf-400 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Your Eco Referral Code</p>
                  <p className="text-xs text-slate-500">
                    Share with friends — both earn 50 Green Points on registration!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(user?.referralCode || '');
                    toast.success('Referral code copied!');
                  }}
                  className="px-4 py-2 rounded-xl eco-gradient text-white font-bold text-sm inline-flex items-center gap-2"
                >
                  {user?.referralCode} <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PROFILE & ADDRESS */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <form onSubmit={handleUpdateProfile} className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="font-heading font-bold text-lg">Profile & Saved Address</h3>
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <input
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <input
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Street Address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                  <input
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    placeholder="State"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                  <input
                    value={addrPin}
                    onChange={(e) => setAddrPin(e.target.value)}
                    placeholder="PIN"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
                  Save Changes
                </button>
              </form>

              <form onSubmit={handleChangePassword} className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="font-heading font-bold text-lg">Change Password</h3>
                <input
                  type="password"
                  required
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  placeholder="Current Password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-leaf-600 text-white font-bold text-sm">
                  Update Password
                </button>
              </form>
            </div>
          )}

          {/* SUPPORT & FAQ */}
          {activeTab === 'support' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateTicket} className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="font-heading font-bold text-lg">Raise a Support Ticket</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={tktSubject}
                    onChange={(e) => setTktSubject(e.target.value)}
                    placeholder="Subject"
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                  />
                  <select
                    value={tktCategory}
                    onChange={(e) => setTktCategory(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="order">Order</option>
                    <option value="product">Product Quality</option>
                    <option value="delivery">Delivery</option>
                    <option value="payment">Payment</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  value={tktMsg}
                  onChange={(e) => setTktMsg(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
                />
                <button type="submit" className="px-5 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
                  Submit Ticket
                </button>
              </form>

              {tickets.map((t) => (
                <div key={t._id} className="glass-card rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="font-bold">
                      #{t.ticketNumber} — {t.subject}
                    </p>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-leaf-100 text-leaf-800 uppercase">
                      {t.status}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {t.messages.map((m, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                        <span className="font-bold">{m.senderName} ({m.senderRole}): </span>
                        {m.message}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={replyMap[t._id] || ''}
                      onChange={(e) => setReplyMap((p) => ({ ...p, [t._id]: e.target.value }))}
                      placeholder="Write a reply..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplyTicket(t._id)}
                      className="px-4 py-2 rounded-xl bg-leaf-600 text-white text-xs font-bold"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* FAQ */}
              <div className="glass-card rounded-3xl p-6 space-y-2">
                <h3 className="font-heading font-bold text-lg mb-3">Frequently Asked Questions</h3>
                {[
                  ['How does GreenCart keep packaging plastic-free?', 'All produce arrives in reusable ventilated crates, kraft paper wraps, and compostable cellulose pouches.'],
                  ['How are Green Points & trees calculated?', 'Every order earns Green Points based on order total, and GreenCart funds 1 native tree for every 10 completed orders.'],
                  ['Can I cancel an order?', 'Orders in "Placed" status can be cancelled directly from My Orders with instant stock restoration and wallet refund for prepaid orders.'],
                ].map(([q, a], idx) => (
                  <div key={idx} className="border-b border-slate-100 dark:border-slate-800 pb-2">
                    <button
                      type="button"
                      onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                      className="w-full flex items-center justify-between py-2 text-left text-sm font-semibold"
                    >
                      {q}
                      <ChevronDown className={`w-4 h-4 transition ${faqOpen === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {faqOpen === idx && <p className="text-xs text-slate-500 pb-2">{a}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Support Chat Floating Widget */}
      <div className="fixed bottom-5 right-5 z-40">
        <AnimatePresence>
          {chatWidgetOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="mb-3 w-72 glass-card rounded-2xl p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-heading font-bold text-sm text-leaf-700">GreenCart Eco Help</span>
                <button type="button" onClick={() => setChatWidgetOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                Need help with an order or delivery slot? Raise an instant ticket tracked in MongoDB!
              </p>
              <button
                type="button"
                onClick={() => {
                  setChatWidgetOpen(false);
                  switchTab('support');
                }}
                className="w-full py-2 rounded-xl eco-gradient text-white text-xs font-bold"
              >
                Open Support Ticket
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          type="button"
          onClick={() => setChatWidgetOpen((o) => !o)}
          aria-label="Open live support chat"
          className="w-12 h-12 rounded-full eco-gradient text-white shadow-xl flex items-center justify-center hover:scale-110 transition"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
