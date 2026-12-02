import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ShieldCheck,
  Truck,
  Sparkles,
  KeyRound,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FloatingEcoElements } from '../components/EcoDecorations';
import { User } from '../types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  // Access Granted full-screen state
  const [grantedUser, setGrantedUser] = useState<User | null>(null);

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password });
      login(data.token, data.user);
      setGrantedUser(data.user);

      const target =
        data.user.role === 'admin'
          ? '/admin'
          : data.user.role === 'store_manager'
          ? '/manager'
          : '/customer';

      setTimeout(() => {
        navigate(target, { replace: true });
      }, 2400);
    } catch (err: unknown) {
      setShake(true);
      setTimeout(() => setShake(false), 550);
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Invalid credentials.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      toast.success(data.message);
      if (data.devOtpHint) {
        toast(`Dev OTP Hint: ${data.devOtpHint}`, { icon: '🔑', duration: 6000 });
      }
      setResetStep(2);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to send OTP';
      toast.error(msg);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: resetEmail,
        otp,
        newPassword,
      });
      toast.success(data.message);
      setForgotOpen(false);
      setResetStep(1);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Reset failed';
      toast.error(msg);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 blur-sm opacity-45 dark:opacity-25"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1600&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/80 via-lime-50/75 to-sky-100/75 dark:from-slate-950/90 dark:via-emerald-950/80 dark:to-slate-900/90" />

      <FloatingEcoElements />

      {/* Fullscreen Access Granted Animation */}
      <AnimatePresence>
        {grantedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-gradient-to-br from-leaf-900/95 via-emerald-800/95 to-sky-900/95 backdrop-blur-xl flex flex-col items-center justify-center text-white p-6 text-center overflow-hidden"
          >
            {/* Rolling Delivery Cart */}
            <motion.div
              initial={{ x: '-45vw' }}
              animate={{ x: '45vw' }}
              transition={{ duration: 2.2, ease: 'easeInOut' }}
              className="mb-4 text-sunshine"
            >
              <Truck className="w-16 h-16" />
            </motion.div>

            {/* Glowing Shield */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.15, 1] }}
              transition={{ duration: 0.55 }}
              className="w-24 h-24 rounded-full bg-leaf-500/30 border-2 border-lime-300 flex items-center justify-center shadow-[0_0_50px_rgba(132,204,22,0.7)] mb-6"
            >
              <ShieldCheck className="w-12 h-12 text-lime-300" />
            </motion.div>

            <motion.h2
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-3xl sm:text-4xl font-heading font-extrabold"
            >
              Access Granted. Welcome back, {grantedUser.name}!
            </motion.h2>
            <p className="text-emerald-200 mt-2 text-sm sm:text-base">
              Role verified:{' '}
              <span className="uppercase font-bold text-sunshine">
                {grantedUser.role.replace('_', ' ')}
              </span>{' '}
              — Redirecting to your dashboard...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Login Card */}
      <motion.div
        animate={shake ? { x: [-12, 12, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-md glass-card rounded-3xl p-6 sm:p-8"
      >
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Unified Role-Aware Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold eco-text-gradient">
            Sign In to GreenCart
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Customers, Store Managers & Admins sign in securely below.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@greencart.eco"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-leaf-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPw ? 'text' : 'password'}
                required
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
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded text-leaf-600 focus:ring-leaf-500"
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="font-semibold text-leaf-600 hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl eco-gradient text-white font-bold shadow-lg shadow-leaf-500/30 hover:brightness-105 disabled:opacity-60 transition"
          >
            {submitting ? 'Verifying Credentials...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600 dark:text-slate-300 mt-5">
          New customer?{' '}
          <Link to="/register" className="font-bold text-leaf-600 hover:underline">
            Register an account
          </Link>
        </p>
      </motion.div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              className="glass-card w-full max-w-md rounded-3xl p-6 relative"
            >
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 mb-4">
                <KeyRound className="w-5 h-5 text-leaf-600" />
                <h3 className="font-heading font-bold text-lg">Reset Password</h3>
              </div>

              {resetStep === 1 ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Enter your registered email to receive a 6-digit password reset OTP.
                  </p>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl eco-gradient text-white font-semibold text-sm"
                  >
                    Send Reset OTP
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-digit OTP"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password (min 6 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl eco-gradient text-white font-semibold text-sm"
                  >
                    Confirm & Reset Password
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
