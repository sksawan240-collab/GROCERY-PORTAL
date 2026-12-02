import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Apple,
  Carrot,
  Milk,
  Croissant,
  Wheat,
  Coffee,
  Cookie,
  Sprout,
  Sparkles,
  Leaf,
  Truck,
  Recycle,
  BadgePercent,
  Trees,
  ShoppingBasket,
  ArrowRight,
  Clock,
  Star,
  Send,
  PackageCheck,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, resolveImageUrl } from '../services/api';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import { ProductCard, ProductSkeleton } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { FloatingEcoElements } from '../components/EcoDecorations';

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  Apple: <Apple className="w-7 h-7" />,
  Carrot: <Carrot className="w-7 h-7" />,
  Milk: <Milk className="w-7 h-7" />,
  Croissant: <Croissant className="w-7 h-7" />,
  Wheat: <Wheat className="w-7 h-7" />,
  Coffee: <Coffee className="w-7 h-7" />,
  Cookie: <Cookie className="w-7 h-7" />,
  Sprout: <Sprout className="w-7 h-7" />,
  Sparkles: <Sparkles className="w-7 h-7" />,
  Leaf: <Leaf className="w-7 h-7" />,
};

interface PublicImpact {
  totalOrders: number;
  treesPlanted: number;
  carbonSavedKg: number;
  plasticBagsSaved: number;
  activeProducts: number;
  happyCustomers: number;
}

interface PublicTestimonial {
  _id: string;
  rating: number;
  comment: string;
  user?: { name: string };
  product?: { name: string };
}

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame: number;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(value * progress * 10) / 10);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span>
      {Number.isInteger(value) ? Math.round(display) : display.toFixed(1)}
      {suffix}
    </span>
  );
}

export const HomePage: React.FC = () => {
  const { products, categories, settings, loading } = useProducts();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [impact, setImpact] = useState<PublicImpact>({
    totalOrders: 0,
    treesPlanted: 0,
    carbonSavedKg: 0,
    plasticBagsSaved: 0,
    activeProducts: 0,
    happyCustomers: 0,
  });
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  // Deal countdown timer (seconds remaining in current day)
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });

  const { scrollY } = useScroll();
  const heroParallax = useTransform(scrollY, [0, 500], [0, 70]);

  useEffect(() => {
    api
      .get('/analytics/public-impact')
      .then(({ data }) => {
        if (data.impact) setImpact(data.impact);
        if (data.testimonials) setTestimonials(data.testimonials);
      })
      .catch(() => {});
  }, [products.length]);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      const diff = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
      setCountdown({
        hours: Math.floor(diff / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60,
      });
    };
    updateTimer();
    const t = setInterval(updateTimer, 1000);
    return () => clearInterval(t);
  }, []);

  const filteredProducts =
    selectedCat === 'all'
      ? products
      : products.filter((p) => {
          const catId = typeof p.category === 'object' ? p.category._id : p.category;
          return catId === selectedCat;
        });

  const deals = products.filter((p) => p.isDealOfTheDay || p.discountPercent >= 15);
  const activeDeal = deals[0];
  const currency = settings?.currencySymbol || '₹';

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/newsletter/subscribe', { email: newsletterEmail });
      toast.success(data.message);
      setNewsletterEmail('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Subscription failed';
      toast.error(msg);
    }
  };

  return (
    <div id="top" className="overflow-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[82vh] flex items-center bg-gradient-to-br from-leaf-50 via-emerald-100/70 to-amber-50 dark:from-slate-950 dark:via-emerald-950/60 dark:to-slate-900 py-16">
        <FloatingEcoElements />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 border border-leaf-200 dark:border-leaf-800 text-xs font-bold text-leaf-700 dark:text-leaf-300 shadow-sm mb-5">
              <Sprout className="w-4 h-4 text-leaf-600" /> 100% Plastic-Free & Farm-Direct
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-extrabold leading-tight text-slate-900 dark:text-white">
              {settings?.heroHeadline || 'Farm-Fresh Organic Groceries, Zero-Plastic Delivery.'}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              {settings?.heroSubheadline ||
                'Shop seasonal harvests directly from local sustainable farms. Every order plants hope and cuts carbon emissions.'}
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#products"
                className="px-7 py-3.5 rounded-2xl eco-gradient text-white font-bold shadow-xl shadow-leaf-500/30 hover:brightness-105 transition inline-flex items-center gap-2"
              >
                Shop Fresh <ArrowRight className="w-5 h-5" />
              </a>
              <a
                href="#mission"
                className="px-7 py-3.5 rounded-2xl glass-card font-bold text-leaf-800 dark:text-leaf-200 hover:bg-white dark:hover:bg-slate-800 transition inline-flex items-center gap-2"
              >
                <Trees className="w-5 h-5 text-leaf-600" /> Our Green Mission
              </a>
            </div>

            {/* Quick Eco Highlights */}
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
              <div className="glass-card rounded-2xl p-3 text-center">
                <p className="text-xl font-extrabold text-leaf-600">{products.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">Live Products</p>
              </div>
              <div className="glass-card rounded-2xl p-3 text-center">
                <p className="text-xl font-extrabold text-carrot">{categories.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">Eco Aisles</p>
              </div>
              <div className="glass-card rounded-2xl p-3 text-center">
                <p className="text-xl font-extrabold text-skyeco">0%</p>
                <p className="text-[11px] text-slate-500 font-medium">Single-Use Plastic</p>
              </div>
            </div>
          </motion.div>

          {/* Animated Eco Delivery & Basket Illustration */}
          <motion.div style={{ y: heroParallax }} className="relative flex justify-center">
            <div className="relative w-full max-w-lg">
              <div className="absolute -inset-4 bg-gradient-to-tr from-leaf-400/30 via-sunshine/30 to-skyeco/30 rounded-[2.5rem] blur-2xl" />
              <div className="relative glass-card rounded-[2rem] p-4 sm:p-6">
                <img
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80"
                  alt="Fresh organic vegetables and fruits basket"
                  className="w-full h-72 sm:h-96 object-cover rounded-2xl shadow-lg"
                />

                {/* Animated Floating Delivery Scooter Badge */}
                <motion.div
                  animate={{ x: [0, 12, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -bottom-4 -left-4 glass-card rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xl"
                >
                  <div className="w-11 h-11 rounded-xl bg-sunshine text-slate-900 flex items-center justify-center">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold">Electric Eco-Delivery</p>
                    <p className="text-[11px] text-leaf-600 font-semibold">Zero Tailpipe Carbon</p>
                  </div>
                </motion.div>

                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -top-4 -right-4 glass-card rounded-2xl px-4 py-2.5 flex items-center gap-2 shadow-xl"
                >
                  <ShoppingBasket className="w-5 h-5 text-carrot" />
                  <span className="text-xs font-bold">Harvested Today</span>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. CATEGORY CAROUSEL */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-xs uppercase tracking-widest font-bold text-leaf-600">
              Explore Aisles
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold mt-1">
              Shop by Fresh Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              selectedCat === 'all'
                ? 'eco-gradient text-white shadow'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-leaf-100'
            }`}
          >
            All Categories ({products.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          {categories.map((cat, idx) => {
            const active = selectedCat === cat._id;
            return (
              <motion.button
                key={cat._id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.04 }}
                whileHover={{ y: -4, scale: 1.03 }}
                onClick={() => {
                  setSelectedCat(active ? 'all' : cat._id);
                  document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`p-4 rounded-2xl text-center transition flex flex-col items-center gap-2.5 border ${
                  active
                    ? 'border-leaf-500 bg-leaf-50 dark:bg-leaf-900/40 shadow-lg'
                    : 'glass-card hover:border-leaf-300'
                }`}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md"
                  style={{ backgroundColor: cat.color || '#22c55e' }}
                >
                  {CATEGORY_ICON_MAP[cat.icon] || <Leaf className="w-7 h-7" />}
                </div>
                <div>
                  <p className="font-heading font-bold text-xs sm:text-sm line-clamp-1">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {cat.productCount || 0} items
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. LIVE PRODUCTS SECTION */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-leaf-600 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-leaf-500 animate-ping" /> Live from MongoDB
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold mt-1">
              Fresh Groceries Marketplace
            </h2>
          </div>
          <Link
            to="/customer?tab=shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-leaf-600 hover:underline"
          >
            Open Full Shop Filters <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <ProductSkeleton key={i} />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card rounded-3xl p-12 text-center max-w-2xl mx-auto"
          >
            <div className="w-16 h-16 rounded-2xl bg-leaf-100 dark:bg-leaf-900/40 text-leaf-600 flex items-center justify-center mx-auto mb-4">
              <ShoppingBasket className="w-8 h-8" />
            </div>
            <h3 className="font-heading font-bold text-xl">
              Fresh Harvest Arriving Soon!
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              {selectedCat === 'all'
                ? 'No grocery items have been added by the store admin yet. Once the Admin creates a product in the Admin Dashboard, it appears here live immediately!'
                : 'No products in this category yet. Try selecting another aisle or check back soon.'}
            </p>
            {selectedCat !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className="mt-5 px-5 py-2.5 rounded-xl eco-gradient text-white text-sm font-semibold"
              >
                Show All Categories
              </button>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. DEAL OF THE DAY */}
      <section id="deals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl bg-gradient-to-r from-amber-400 via-carrot to-tomato p-1 shadow-2xl">
          <div className="bg-white/95 dark:bg-slate-900/95 rounded-[1.4rem] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tomato/15 text-tomato text-xs font-extrabold uppercase">
                <Clock className="w-3.5 h-3.5" /> Deal of the Day
              </span>
              <h2 className="text-3xl font-heading font-extrabold mt-3">
                {activeDeal ? activeDeal.name : 'Daily Eco Flash Harvest'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                {activeDeal
                  ? activeDeal.description
                  : 'Admin-curated daily deals and flash discounts appear here automatically with live countdown.'}
              </p>

              {/* Countdown */}
              <div className="flex gap-3 mt-6">
                {[
                  { label: 'Hours', val: countdown.hours },
                  { label: 'Mins', val: countdown.minutes },
                  { label: 'Secs', val: countdown.seconds },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="w-20 py-3 rounded-2xl bg-amber-50 dark:bg-slate-800 text-center border border-amber-200 dark:border-slate-700"
                  >
                    <p className="text-2xl font-extrabold text-carrot">
                      {String(box.val).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] uppercase font-bold text-slate-500">{box.label}</p>
                  </div>
                ))}
              </div>

              {activeDeal && (
                <div className="mt-6 flex items-center gap-4">
                  <span className="text-2xl font-extrabold text-leaf-600">
                    {currency}
                    {(activeDeal.price * (1 - activeDeal.discountPercent / 100)).toFixed(2)}
                  </span>
                  {activeDeal.discountPercent > 0 && (
                    <span className="line-through text-slate-400">
                      {currency}
                      {activeDeal.price.toFixed(2)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => addToCart(activeDeal._id, 1)}
                    className="px-6 py-2.5 rounded-xl eco-gradient text-white font-bold shadow-lg"
                  >
                    Grab Deal Now
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              <img
                src={
                  activeDeal
                    ? resolveImageUrl(activeDeal.images[0])
                    : 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80'
                }
                alt="Deal of the Day"
                loading="lazy"
                className="w-full max-w-md h-64 object-cover rounded-2xl shadow-xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-leaf-600">
            The GreenCart Difference
          </span>
          <h2 className="text-3xl font-heading font-extrabold mt-1">
            Why Conscious Shoppers Choose Us
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: <Sprout className="w-7 h-7" />,
              title: 'Farm-Fresh Daily',
              desc: 'Harvested within 24 hours from certified local organic growers.',
              bg: 'from-leaf-500 to-emerald-500',
            },
            {
              icon: <Truck className="w-7 h-7" />,
              title: 'Fast Green Delivery',
              desc: 'Choose flexible eco slots delivered via zero-emission fleets.',
              bg: 'from-skyeco to-cyan-500',
            },
            {
              icon: <Recycle className="w-7 h-7" />,
              title: '100% Plastic-Free',
              desc: 'Compostable crates, kraft wraps, and returnable glass jars.',
              bg: 'from-limeeco to-leaf-600',
            },
            {
              icon: <BadgePercent className="w-7 h-7" />,
              title: 'Honest Fair Pricing',
              desc: 'Direct farm partnerships mean better farmer pay and lower prices.',
              bg: 'from-carrot to-amber-500',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              whileHover={{ y: -6 }}
              className="glass-card rounded-2xl p-6"
            >
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.bg} text-white flex items-center justify-center shadow-lg mb-4`}
              >
                {item.icon}
              </div>
              <h3 className="font-heading font-bold text-lg">{item.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6. ENVIRONMENT IMPACT SECTION (LIVE DB COUNTERS) */}
      <section
        id="mission"
        className="py-16 bg-gradient-to-br from-emerald-900 via-leaf-800 to-teal-900 text-white relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-lime-300 text-xs font-bold">
              <Trees className="w-4 h-4" /> Real-Time Impact From MongoDB
            </span>
            <h2 className="text-3xl sm:text-4xl font-heading font-extrabold mt-3">
              Every Basket Heals the Planet
            </h2>
            <p className="text-emerald-100/80 text-sm mt-2">
              Live verified community sustainability metrics calculated directly from real GreenCart orders.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Trees Planted', value: impact.treesPlanted, suffix: '' },
              { label: 'Plastic Bags Saved', value: impact.plasticBagsSaved, suffix: '+' },
              { label: 'CO₂ Emissions Reduced', value: impact.carbonSavedKg, suffix: ' kg' },
              { label: 'Eco Orders Delivered', value: impact.totalOrders, suffix: '' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/15 p-6 text-center"
              >
                <p className="text-3xl sm:text-4xl font-heading font-extrabold text-sunshine">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-xs sm:text-sm text-emerald-100 mt-1 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-leaf-600">
            Simple & Sustainable
          </span>
          <h2 className="text-3xl font-heading font-extrabold mt-1">How GreenCart Works</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { step: '01', icon: <ShoppingBasket />, title: 'Pick Fresh Produce', desc: 'Browse live organic groceries with transparent carbon metrics.' },
            { step: '02', icon: <PackageCheck />, title: 'Zero-Plastic Pack', desc: 'Store managers pack your basket in breathable kraft & reusable crates.' },
            { step: '03', icon: <Truck />, title: 'Eco Slot Delivery', desc: 'Delivered right on schedule by electric courier vans.' },
            { step: '04', icon: <HeartHandshake />, title: 'Earn Green Points', desc: 'Collect loyalty credits & plant trees automatically with orders.' },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="glass-card rounded-2xl p-6 relative"
            >
              <span className="text-4xl font-heading font-extrabold text-leaf-200 dark:text-leaf-900 absolute top-4 right-5">
                {item.step}
              </span>
              <div className="w-12 h-12 rounded-xl bg-leaf-100 dark:bg-leaf-900/50 text-leaf-600 flex items-center justify-center mb-4">
                {item.icon}
              </div>
              <h3 className="font-heading font-bold text-lg">{item.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 8. TESTIMONIALS SLIDER (LIVE REVIEWS FROM DB) */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glass-card rounded-3xl p-8 sm:p-10 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-leaf-600">
            Community Voices
          </span>
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold mt-1 mb-6">
            Verified Customer Reviews
          </h2>

          {testimonials.length === 0 ? (
            <p className="text-sm text-slate-500">
              No verified reviews yet. Purchase a fresh item and share your experience!
            </p>
          ) : (
            <div>
              <div className="flex justify-center gap-1 mb-3 text-amber-400">
                {[...Array(testimonials[testimonialIdx]?.rating || 5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <p className="text-base sm:text-lg italic text-slate-700 dark:text-slate-200 max-w-2xl mx-auto">
                “{testimonials[testimonialIdx]?.comment}”
              </p>
              <p className="mt-4 font-bold text-sm text-leaf-700 dark:text-leaf-400">
                {testimonials[testimonialIdx]?.user?.name || 'Verified Shopper'} —{' '}
                <span className="font-normal text-slate-500">
                  on {testimonials[testimonialIdx]?.product?.name || 'GreenCart Item'}
                </span>
              </p>

              {testimonials.length > 1 && (
                <div className="flex justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonialIdx((i) => (i - 1 + testimonials.length) % testimonials.length)
                    }
                    className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-leaf-100"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestimonialIdx((i) => (i + 1) % testimonials.length)}
                    className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-leaf-100"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 9. NEWSLETTER SIGNUP BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="rounded-3xl eco-gradient p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl">
          <div>
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold">
              Get Weekly Harvest Alerts & Eco Coupons
            </h2>
            <p className="text-emerald-50 text-sm mt-1">
              Subscribe to our zero-spam dispatch saved directly to our green community list.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex w-full lg:w-auto gap-2">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 sm:w-72 px-4 py-3 rounded-xl text-slate-900 bg-white outline-none text-sm"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Join
            </button>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
