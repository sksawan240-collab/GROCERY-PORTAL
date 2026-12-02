import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Trees,
  Mail,
  Phone,
  MapPin,
  Send,
  CreditCard,
  ShieldCheck,
  Globe,
  Share2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useProducts } from '../context/ProductContext';
import { WavyLeafDivider } from './EcoDecorations';

export const Footer: React.FC = () => {
  const { categories, settings } = useProducts();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/newsletter/subscribe', { email });
      toast.success(data.message);
      setEmail('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Subscription failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer id="footer" className="mt-20">
      <WavyLeafDivider />

      <div className="bg-emerald-950 dark:bg-slate-950 text-emerald-50">
        {/* Eco Pledge Strip */}
        <div className="bg-gradient-to-r from-leaf-700 via-emerald-600 to-lime-600 py-3 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-semibold text-white">
            <Trees className="w-5 h-5 text-sunshine" />
            <span>
              Eco Pledge: We plant a native tree with every 10 orders & ship 100% plastic-free!
            </span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Story */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-2xl eco-gradient flex items-center justify-center text-white">
                <Leaf className="w-6 h-6" />
              </div>
              <span className="font-heading font-extrabold text-2xl text-white">
                {settings?.storeName || 'GreenCart'}
              </span>
            </div>
            <p className="text-sm text-emerald-200/80 leading-relaxed">
              Connecting conscious households directly with regenerative organic farms. Every
              grocery basket reduces single-use plastic and supports local growers.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {[Globe, Share2, Leaf].map((Icon, idx) => (
                <a
                  key={idx}
                  href="#top"
                  aria-label="Social link"
                  className="p-2.5 rounded-xl bg-emerald-900/70 hover:bg-leaf-600 text-emerald-200 hover:text-white transition"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-emerald-200/80">
              <li>
                <Link to="/" className="hover:text-lime-300 transition">
                  Home Storefront
                </Link>
              </li>
              <li>
                <Link to="/customer?tab=shop" className="hover:text-lime-300 transition">
                  Browse Live Groceries
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-lime-300 transition">
                  Member Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-lime-300 transition">
                  Customer Sign Up
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Fresh Categories</h4>
            <ul className="grid grid-cols-2 gap-2 text-sm text-emerald-200/80">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/customer?tab=shop&category=${cat._id}`}
                    className="hover:text-lime-300 transition"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Newsletter */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Stay Fresh & Connected</h4>
            <div className="space-y-2 text-sm text-emerald-200/80 mb-5">
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-lime-400" />
                {settings?.storeEmail || 'support@greencart.eco'}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-lime-400" />
                {settings?.storePhone || '+1 (800) 555-0199'}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-lime-400 shrink-0" />
                <span>{settings?.storeAddress || '42 Eco Valley Parkway, Green City'}</span>
              </p>
            </div>

            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email for eco deals"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-emerald-900/70 border border-emerald-700 text-sm text-white placeholder-emerald-300/60 outline-none focus:border-lime-400"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe to newsletter"
                className="px-4 py-2.5 rounded-xl eco-gradient text-white font-semibold hover:brightness-110 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-emerald-900/80 py-6 px-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-300/75">
            <p>© {new Date().getFullYear()} GreenCart Eco Groceries. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-lime-400" /> SSL Secured
              </span>
              <span className="inline-flex items-center gap-1">
                <CreditCard className="w-4 h-4 text-sky-400" /> Cards / UPI / COD
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
