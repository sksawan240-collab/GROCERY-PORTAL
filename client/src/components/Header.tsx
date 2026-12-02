import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf,
  Search,
  ShoppingCart,
  Heart,
  Sun,
  Moon,
  Bell,
  Menu,
  X,
  User as UserIcon,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { useProducts } from '../context/ProductContext';
import { api, resolveImageUrl } from '../services/api';

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { itemCount, wishlistIds } = useCart();
  const { dark, toggleDark } = useTheme();
  const { products, settings } = useProducts();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const loadNotifs = () => {
      api
        .get('/notifications')
        .then(({ data }) => {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        })
        .catch(() => {});
    };
    loadNotifs();
    const timer = setInterval(loadNotifs, 20000);
    return () => clearInterval(timer);
  }, [user]);

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const suggestions = searchTerm.trim()
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()))
        )
        .slice(0, 6)
    : [];

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'store_manager'
      ? '/manager'
      : '/customer';

  const navLinks = [
    { label: 'Home', href: '/#top' },
    { label: 'Products', href: '/#products' },
    { label: 'Categories', href: '/#categories' },
    { label: 'Offers', href: '/#deals' },
    { label: 'About', href: '/#mission' },
    { label: 'Contact', href: '/#footer' },
  ];

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const [path, hash] = href.split('#');
    if (window.location.pathname !== '/') {
      navigate(path || '/');
      setTimeout(() => {
        if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else if (hash) {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 dark:bg-slate-950/95 shadow-lg shadow-leaf-500/5 border-b border-leaf-100 dark:border-slate-800'
          : 'bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Animated Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0 group">
          <motion.div
            whileHover={{ rotate: 18, scale: 1.08 }}
            className="w-10 h-10 rounded-2xl eco-gradient flex items-center justify-center text-white shadow-md shadow-leaf-500/30"
          >
            <Leaf className="w-6 h-6" />
          </motion.div>
          <div>
            <span className="font-heading font-extrabold text-xl tracking-tight eco-text-gradient">
              {settings?.storeName || 'GreenCart'}
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 -mt-1">
              Eco Fresh Portal
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
          {navLinks.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item.href)}
              className="text-slate-700 dark:text-slate-200 hover:text-leaf-600 dark:hover:text-leaf-400 transition"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Live Search */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search organic groceries..."
              aria-label="Search products"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-leaf-500 focus:bg-white dark:focus:bg-slate-900 outline-none transition"
            />
          </div>

          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute left-0 right-0 mt-2 glass-card rounded-2xl p-2 z-50 space-y-1"
              >
                {suggestions.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      setShowSuggestions(false);
                      setSearchTerm('');
                      navigate(`/customer?tab=shop&search=${encodeURIComponent(p.name)}`);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-leaf-50 dark:hover:bg-slate-800 text-left transition"
                  >
                    <img
                      src={resolveImageUrl(p.images[0])}
                      alt=""
                      className="w-9 h-9 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{p.name}</p>
                      <p className="text-xs text-leaf-600 font-bold">
                        {settings?.currencySymbol || '₹'}
                        {p.price.toFixed(2)} / {p.unit}
                      </p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleDark}
            aria-label="Toggle dark mode"
            className="p-2 rounded-xl hover:bg-leaf-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition"
          >
            {dark ? <Sun className="w-5 h-5 text-sunshine" /> : <Moon className="w-5 h-5" />}
          </button>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl hover:bg-leaf-100 dark:hover:bg-slate-800 transition"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-tomato text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 glass-card rounded-2xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-heading font-bold text-sm">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs text-leaf-600 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No notifications yet</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`p-2.5 rounded-xl text-xs ${
                            n.isRead
                              ? 'bg-slate-50 dark:bg-slate-800/50'
                              : 'bg-leaf-50 dark:bg-leaf-900/30 border border-leaf-200 dark:border-leaf-800'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/customer?tab=wishlist')}
            aria-label="Wishlist"
            className="relative p-2 rounded-xl hover:bg-leaf-100 dark:hover:bg-slate-800 transition"
          >
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/customer?tab=cart')}
            aria-label="Shopping Cart"
            className="relative p-2 rounded-xl hover:bg-leaf-100 dark:hover:bg-slate-800 transition"
          >
            <ShoppingCart className="w-5 h-5" />
            <AnimatePresence>
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full eco-gradient text-white text-[10px] font-bold flex items-center justify-center shadow"
                >
                  {itemCount}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl bg-leaf-100/70 dark:bg-slate-800 hover:bg-leaf-200/70 transition"
              >
                <div className="w-7 h-7 rounded-lg eco-gradient text-white flex items-center justify-center font-bold text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline text-xs font-semibold max-w-[90px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 glass-card rounded-2xl p-2 z-50 space-y-1">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold truncate">{user.name}</p>
                    <p className="text-[11px] text-leaf-600 uppercase font-semibold">
                      {user.role.replace('_', ' ')}
                    </p>
                  </div>
                  <Link
                    to={dashboardPath}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-leaf-50 dark:hover:bg-slate-800"
                  >
                    <LayoutDashboard className="w-4 h-4 text-leaf-600" />
                    Dashboard
                  </Link>
                  <Link
                    to="/customer?tab=profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-leaf-50 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="w-4 h-4 text-skyeco" />
                    Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setDropdownOpen(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-leaf-700 dark:text-leaf-300 hover:bg-leaf-100 dark:hover:bg-slate-800 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white eco-gradient shadow-md shadow-leaf-500/20 hover:brightness-105 transition"
              >
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl hover:bg-leaf-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-In Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-0 bottom-0 w-72 bg-white dark:bg-slate-900 p-6 shadow-2xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-heading font-extrabold text-lg eco-text-gradient">
                    GreenCart Menu
                  </span>
                  <button type="button" onClick={() => setMobileOpen(false)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {navLinks.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item.href)}
                      className="w-full text-left px-4 py-2.5 rounded-xl font-medium hover:bg-leaf-50 dark:hover:bg-slate-800"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {!user && (
                <div className="flex flex-col gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full py-2.5 text-center rounded-xl border border-leaf-500 text-leaf-600 font-semibold"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full py-2.5 text-center rounded-xl eco-gradient text-white font-semibold"
                  >
                    Customer Register
                  </Link>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
