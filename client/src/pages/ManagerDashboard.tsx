import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Boxes,
  Kanban,
  MessageSquare,
  BarChart3,
  Download,
  AlertTriangle,
  Send,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, resolveImageUrl } from '../services/api';
import { useProducts } from '../context/ProductContext';
import { Order, Product } from '../types';

type ManagerTab = 'overview' | 'products' | 'orders' | 'kanban' | 'inventory' | 'queries';

interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    todayOrders: number;
    pendingOrders: number;
    lowStockCount: number;
  };
  charts: {
    revenueSeries: { date: string; revenue: number; orders: number }[];
  };
  lowStockProducts: Product[];
}

interface InventoryState {
  logs: {
    _id: string;
    type: string;
    quantityChange: number;
    newStock: number;
    reason: string;
    status: string;
    product?: { name: string; unit: string };
    performedBy?: { name: string };
    createdAt: string;
  }[];
  expiringProducts: Product[];
}

interface TicketItem {
  _id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  user?: { name: string; email: string };
  messages: { senderName: string; senderRole: string; message: string }[];
}

interface ReviewItem {
  _id: string;
  rating: number;
  comment: string;
  user?: { name: string };
  product?: { name: string };
  reply?: { message: string };
}

export const ManagerDashboard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { settings } = useProducts();
  const currency = settings?.currencySymbol || '₹';

  const [tab, setTab] = useState<ManagerTab>('overview');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryState>({ logs: [], expiringProducts: [] });
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  // Inline product edit map (Manager updates stock/price/discount/isActive ONLY — NO create/delete)
  const [editMap, setEditMap] = useState<
    Record<string, { price: number; discountPercent: number; stock: number; isActive: boolean }>
  >({});

  // Inventory form
  const [invProdId, setInvProdId] = useState('');
  const [invType, setInvType] = useState<'stock_in' | 'stock_out' | 'wastage' | 'restock_request'>(
    'stock_in'
  );
  const [invQty, setInvQty] = useState(10);
  const [invReason, setInvReason] = useState('');

  // Reply inputs
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [reviewReply, setReviewReply] = useState<Record<string, string>>({});

  const loadAll = async () => {
    try {
      const [dashRes, prodRes, ordRes, invRes, tktRes, revRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/products', { params: { includeInactive: 'true', limit: 100 } }),
        api.get('/orders'),
        api.get('/inventory'),
        api.get('/tickets'),
        api.get('/reviews', { params: { all: 'true' } }),
      ]);
      setDashboard(dashRes.data);
      const list: Product[] = prodRes.data.products || [];
      setProducts(list);
      const map: Record<
        string,
        { price: number; discountPercent: number; stock: number; isActive: boolean }
      > = {};
      list.forEach((p) => {
        map[p._id] = {
          price: p.price,
          discountPercent: p.discountPercent,
          stock: p.stock,
          isActive: p.isActive,
        };
      });
      setEditMap(map);
      setOrders(ordRes.data.orders || []);
      setInventory(invRes.data);
      setTickets(tktRes.data.tickets || []);
      setReviews(revRes.data.reviews || []);
    } catch {
      toast.error('Failed to load store manager data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveProductRow = async (productId: string) => {
    const row = editMap[productId];
    if (!row) return;
    try {
      await api.put(`/products/${productId}`, row);
      toast.success('Stock & pricing updated!');
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Update failed';
      toast.error(msg);
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    payload: { status?: string; assignedStaff?: string }
  ) => {
    try {
      await api.put(`/orders/${orderId}/status`, payload);
      toast.success('Order updated!');
      loadAll();
    } catch {
      toast.error('Failed to update order');
    }
  };

  const handleDownloadInvoice = async (orderId: string, orderNumber: string) => {
    const res = await api.get(`/orders/${orderId}/invoice`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `PackingSlip-${orderNumber}.pdf`;
    a.click();
  };

  const handleInventorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invProdId || !invReason.trim()) {
      toast.error('Select a product and enter a reason.');
      return;
    }
    try {
      await api.post('/inventory', {
        productId: invProdId,
        type: invType,
        quantity: invQty,
        reason: invReason,
      });
      toast.success(
        invType === 'restock_request'
          ? 'Restock request sent to Admin!'
          : 'Inventory entry recorded!'
      );
      setInvReason('');
      loadAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed';
      toast.error(msg);
    }
  };

  const handleExportReport = async () => {
    const res = await api.get('/analytics/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'greencart-manager-report.csv';
    a.click();
  };

  const tabs: { key: ManagerTab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'products', label: 'Stock & Prices', icon: <Package className="w-4 h-4" /> },
    { key: 'orders', label: 'Order Processing', icon: <ClipboardList className="w-4 h-4" /> },
    { key: 'kanban', label: 'Delivery Board', icon: <Kanban className="w-4 h-4" /> },
    { key: 'inventory', label: 'Inventory & Expiry', icon: <Boxes className="w-4 h-4" /> },
    { key: 'queries', label: 'Reviews & Tickets', icon: <MessageSquare className="w-4 h-4" /> },
  ];

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold eco-text-gradient">
            Store Manager Operations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage stock, pricing, order packing, delivery Kanban, wastage & customer support.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportReport}
          className="px-4 py-2 rounded-xl eco-gradient text-white text-xs font-bold inline-flex items-center gap-2 shadow"
        >
          <Download className="w-4 h-4" /> Export Sales CSV
        </button>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition ${
              tab === t.key
                ? 'bg-leaf-600 text-white shadow'
                : 'glass-card hover:bg-leaf-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Today's Orders", val: dashboard?.kpis.todayOrders || 0, color: 'text-skyeco' },
              { label: 'Pending Orders', val: dashboard?.kpis.pendingOrders || 0, color: 'text-carrot' },
              { label: 'Low Stock Items', val: dashboard?.kpis.lowStockCount || 0, color: 'text-tomato' },
              {
                label: 'Total Revenue',
                val: `${currency}${(dashboard?.kpis.totalRevenue || 0).toFixed(2)}`,
                color: 'text-leaf-600',
              },
            ].map((k) => (
              <div key={k.label} className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-500 font-semibold">{k.label}</p>
                <p className={`text-2xl font-heading font-extrabold mt-1 ${k.color}`}>{k.val}</p>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-3xl p-6">
            <h3 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-leaf-600" /> Sales Performance
            </h3>
            <div className="h-64">
              {dashboard?.charts.revenueSeries.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.charts.revenueSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#16a34a"
                      fill="#86efac"
                      fillOpacity={0.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  No order sales recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS (UPDATE STOCK/PRICE/STATUS ONLY — NO CREATE / NO DELETE) */}
      {tab === 'products' && (
        <div className="glass-card rounded-3xl p-5 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-lg">
              Update Product Stock, Price & Availability
            </h3>
            <span className="text-xs px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
              Note: Only Admin can create or delete products
            </span>
          </div>

          {products.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No products exist yet. Ask Admin to add grocery items.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Price ({currency})</th>
                  <th className="py-2 pr-3">Discount %</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Active</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((p) => {
                  const row = editMap[p._id] || {
                    price: p.price,
                    discountPercent: p.discountPercent,
                    stock: p.stock,
                    isActive: p.isActive,
                  };
                  return (
                    <tr key={p._id}>
                      <td className="py-3 pr-3 flex items-center gap-2.5">
                        <img
                          src={resolveImageUrl(p.images[0])}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-bold">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.unit}</p>
                        </div>
                      </td>
                      <td className="py-2 pr-3">
                        <input
                          type="number"
                          step="0.01"
                          value={row.price}
                          onChange={(e) =>
                            setEditMap((m) => ({
                              ...m,
                              [p._id]: { ...row, price: Number(e.target.value) },
                            }))
                          }
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <input
                          type="number"
                          min={0}
                          max={95}
                          value={row.discountPercent}
                          onChange={(e) =>
                            setEditMap((m) => ({
                              ...m,
                              [p._id]: { ...row, discountPercent: Number(e.target.value) },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <input
                          type="number"
                          min={0}
                          value={row.stock}
                          onChange={(e) =>
                            setEditMap((m) => ({
                              ...m,
                              [p._id]: { ...row, stock: Number(e.target.value) },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <input
                          type="checkbox"
                          checked={row.isActive}
                          onChange={(e) =>
                            setEditMap((m) => ({
                              ...m,
                              [p._id]: { ...row, isActive: e.target.checked },
                            }))
                          }
                        />
                      </td>
                      <td className="py-2">
                        <button
                          type="button"
                          onClick={() => handleSaveProductRow(p._id)}
                          className="px-3 py-1.5 rounded-xl bg-leaf-600 text-white text-xs font-bold hover:bg-leaf-700"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ORDER PROCESSING */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="glass-card rounded-3xl p-10 text-center text-sm text-slate-500">
              No orders in database yet.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order._id} className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="font-heading font-bold">
                    #{order.orderNumber} — {currency}{order.totalAmount.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Customer: {typeof order.user === 'object' ? order.user.name : 'User'} •{' '}
                    {order.deliverySlot} • {order.deliveryZone}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    defaultValue={order.assignedStaff || ''}
                    placeholder="Assign courier name"
                    onBlur={(e) =>
                      handleUpdateOrder(order._id, { assignedStaff: e.target.value })
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateOrder(order._id, { status: e.target.value })}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                  >
                    {['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(order._id, order.orderNumber)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Packing Slip
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* KANBAN DELIVERY TRACKING BOARD */}
      {tab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['Placed', 'Packed', 'Out for Delivery', 'Delivered'] as const).map((col) => {
            const colOrders = orders.filter((o) => o.status === col);
            return (
              <div key={col} className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-heading font-bold text-sm">
                    {col === 'Placed' ? 'New (Placed)' : col}
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-leaf-100 text-leaf-800">
                    {colOrders.length}
                  </span>
                </div>
                <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                  {colOrders.map((o) => (
                    <div key={o._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-2">
                      <div className="flex justify-between font-bold">
                        <span>#{o.orderNumber}</span>
                        <span className="text-leaf-600">{currency}{o.totalAmount.toFixed(0)}</span>
                      </div>
                      <p className="text-slate-500">
                        {o.deliveryAddress.city} • {o.deliverySlot}
                      </p>
                      {o.assignedStaff && (
                        <p className="text-skyeco font-semibold">Courier: {o.assignedStaff}</p>
                      )}
                      {col !== 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => {
                            const next =
                              col === 'Placed'
                                ? 'Packed'
                                : col === 'Packed'
                                ? 'Out for Delivery'
                                : 'Delivered';
                            handleUpdateOrder(o._id, { status: next });
                          }}
                          className="w-full py-1.5 rounded-lg bg-leaf-600 text-white font-bold flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Move to Next Stage
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INVENTORY & EXPIRY */}
      {tab === 'inventory' && (
        <div className="space-y-6">
          <form onSubmit={handleInventorySubmit} className="glass-card rounded-3xl p-6 space-y-3">
            <h3 className="font-heading font-bold text-lg">
              Record Stock In/Out, Wastage, or Restock Request to Admin
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={invProdId}
                onChange={(e) => setInvProdId(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="">Select Product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (Stock: {p.stock})
                  </option>
                ))}
              </select>
              <select
                value={invType}
                onChange={(e) => setInvType(e.target.value as typeof invType)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="stock_in">Stock In</option>
                <option value="stock_out">Stock Out</option>
                <option value="wastage">Wastage Log</option>
                <option value="restock_request">Restock Request to Admin</option>
              </select>
              <input
                type="number"
                min={1}
                value={invQty}
                onChange={(e) => setInvQty(Number(e.target.value))}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
              <input
                value={invReason}
                onChange={(e) => setInvReason(e.target.value)}
                placeholder="Reason / batch note"
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl eco-gradient text-white font-bold text-sm">
              Submit Entry
            </button>
          </form>

          {inventory.expiringProducts.length > 0 && (
            <div className="glass-card rounded-2xl p-5 border border-amber-300">
              <h4 className="font-bold text-amber-700 flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4" /> Expiring Within 7 Days
              </h4>
              <div className="flex flex-wrap gap-2 text-xs">
                {inventory.expiringProducts.map((p) => (
                  <span key={p._id} className="px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                    {p.name} — {p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="glass-card rounded-3xl p-5 space-y-2">
            <h4 className="font-heading font-bold">Recent Inventory Logs</h4>
            {inventory.logs.slice(0, 15).map((log) => (
              <div key={log._id} className="flex justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800">
                <span>
                  <strong className="uppercase">{log.type.replace('_', ' ')}</strong> —{' '}
                  {log.product?.name} ({log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange}) • {log.reason}
                </span>
                <span className="text-slate-500">
                  {log.status} • {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMER QUERIES & REVIEWS */}
      {tab === 'queries' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-lg">Customer Support Tickets</h3>
            {tickets.map((t) => (
              <div key={t._id} className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span>#{t.ticketNumber}: {t.subject}</span>
                  <span className="text-xs text-leaf-600 uppercase">{t.status}</span>
                </div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {t.messages.map((m, i) => (
                    <p key={i} className="text-xs bg-slate-50 dark:bg-slate-800 p-2 rounded-lg">
                      <strong>{m.senderName}:</strong> {m.message}
                    </p>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={ticketReply[t._id] || ''}
                    onChange={(e) => setTicketReply((r) => ({ ...r, [t._id]: e.target.value }))}
                    placeholder="Reply to customer..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await api.post(`/tickets/${t._id}/messages`, { message: ticketReply[t._id] });
                      setTicketReply((r) => ({ ...r, [t._id]: '' }));
                      loadAll();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-leaf-600 text-white text-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="font-heading font-bold text-lg">Product Reviews</h3>
            {reviews.map((rev) => (
              <div key={rev._id} className="glass-card rounded-2xl p-4 space-y-2 text-xs">
                <p className="font-bold">
                  {rev.product?.name} — {rev.rating}★ by {rev.user?.name}
                </p>
                <p>{rev.comment}</p>
                {rev.reply?.message ? (
                  <p className="text-leaf-600 font-semibold">Replied: {rev.reply.message}</p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={reviewReply[rev._id] || ''}
                      onChange={(e) => setReviewReply((r) => ({ ...r, [rev._id]: e.target.value }))}
                      placeholder="Write store reply..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await api.put(`/reviews/${rev._id}/reply`, { message: reviewReply[rev._id] });
                        setReviewReply((r) => ({ ...r, [rev._id]: '' }));
                        loadAll();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-leaf-600 text-white font-bold"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
