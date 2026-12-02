import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Leaf,
  ShoppingBasket,
  CheckCircle2,
  User,
  Mail,
  Phone,
  Lock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { FloatingEcoElements } from '../components/EcoDecorations';

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 25, label: 'Weak', color: 'bg-tomato' };
  if (score === 2) return { score: 50, label: 'Fair', color: 'bg-carrot' };
  if (score === 3) return { score: 75, label: 'Good', color: 'bg-limeeco' };
  return { score: 100, label: 'Strong Eco-Shield', color: 'bg-leaf-600' };
}

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMode, setSuccessMode] = useState(false);
  const [progress, setProgress] = useState(0);

  const strength = getPasswordStrength(password);

  useEffect(() => {
    if (!successMode) return;
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) return 100;
        return p + 4;
      });
    }, 115);

    const timer = setTimeout(() => {
      navigate('/login');
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [successMode, navigate]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email address.';
    if (phone.trim().length < 6) errs.phone = 'Enter a valid phone number.';
    if (password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: 'customer', // Strictly customer only
      };

      if (street.trim() && city.trim()) {
        payload.address = {
          label: 'Home',
          street: street.trim(),
          city: city.trim(),
          state: stateVal.trim() || 'Eco State',
          postalCode: postalCode.trim() || '10001',
          country: 'India',
        };
      }

      await api.post('/auth/register', payload);
      setSuccessMode(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Registration failed. Please check your details.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 overflow-hidden">
      {/* Nature Blurred Background */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 blur-sm opacity-45 dark:opacity-25"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-leaf-100/80 via-emerald-50/70 to-amber-100/70 dark:from-slate-950/90 dark:via-emerald-950/80 dark:to-slate-900/90" />

      <FloatingEcoElements />

      {/* Fullscreen Registration Success Animation */}
      <AnimatePresence>
        {successMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-gradient-to-br from-emerald-900/95 via-leaf-800/95 to-teal-900/95 backdrop-blur-xl flex flex-col items-center justify-center text-white p-6 text-center"
          >
            {/* Leaf Confetti */}
            {[...Array(14)].map((_, idx) => (
              <motion.div
                key={idx}
                initial={{ y: -120, x: (idx - 7) * 60, opacity: 0, rotate: 0 }}
                animate={{
                  y: [0, 260, 420],
                  opacity: [0, 1, 0],
                  rotate: [0, 180, 360],
                }}
                transition={{ duration: 2.6, delay: idx * 0.08, repeat: Infinity }}
                className="absolute top-10 text-lime-300 pointer-events-none"
              >
                <Leaf className="w-6 h-6" />
              </motion.div>
            ))}

            {/* Animated Basket Filling with Fruits */}
            <div className="relative mb-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200 }}
                className="w-28 h-28 rounded-3xl bg-white/15 border border-white/30 flex items-center justify-center shadow-2xl"
              >
                <ShoppingBasket className="w-16 h-16 text-sunshine" />
              </motion.div>
              <motion.div
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25, type: 'spring' }}
                className="absolute -top-3 -right-3 w-11 h-11 rounded-full bg-leaf-500 flex items-center justify-center shadow-lg"
              >
                <CheckCircle2 className="w-7 h-7 text-white" />
              </motion.div>
            </div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-3xl sm:text-4xl font-heading font-extrabold mb-2"
            >
              Welcome to GreenCart! Registration successful
            </motion.h2>
            <p className="text-emerald-200 text-sm sm:text-base mb-8">
              Your eco-friendly customer account is ready. Redirecting to login...
            </p>

            <div className="w-full max-w-xs h-2.5 bg-white/20 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-lime-300 to-sunshine"
                style={{ width: `${progress}%` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glassmorphism Registration Card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-xl glass-card rounded-3xl p-6 sm:p-8"
      >
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-leaf-100 text-leaf-800 dark:bg-leaf-900/60 dark:text-leaf-200 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Customer Registration Only
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold eco-text-gradient">
            Join the GreenCart Harvest
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Create your free customer account and earn 20 Green Points today.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Lin"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
              </div>
              {errors.name && <p className="text-xs text-tomato mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
              </div>
              {errors.phone && <p className="text-xs text-tomato mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maya@example.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
              />
            </div>
            {errors.email && <p className="text-xs text-tomato mt-1">{errors.email}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1.5">
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Strength: {strength.label}</p>
                </div>
              )}
              {errors.password && <p className="text-xs text-tomato mt-1">{errors.password}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Confirm Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-tomato mt-1">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          {/* Optional Address */}
          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-2">
              <MapPin className="w-3.5 h-3.5 text-leaf-600" /> Delivery Address (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Street & Apartment"
                className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stateVal}
                  onChange={(e) => setStateVal(e.target.value)}
                  placeholder="State"
                  className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="ZIP/PIN"
                  className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl eco-gradient text-white font-bold shadow-lg shadow-leaf-500/30 hover:brightness-105 disabled:opacity-60 transition"
          >
            {submitting ? 'Creating Your Eco Account...' : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600 dark:text-slate-300 mt-5">
          Already have a GreenCart account?{' '}
          <Link to="/login" className="font-bold text-leaf-600 hover:underline">
            Sign in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
};
