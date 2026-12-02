import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingCart, Star, Leaf, Minus, Plus, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { Product } from '../types';
import { api, resolveImageUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductContext';

interface ReviewItem {
  _id: string;
  rating: number;
  comment: string;
  user?: { name: string };
  reply?: { message: string };
  createdAt: string;
}

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { settings, refreshProducts } = useProducts();
  const currency = settings?.currencySymbol || '₹';

  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product) return;
    setQty(1);
    setActiveImage(0);
    api
      .get('/reviews', { params: { productId: product._id } })
      .then(({ data }) => setReviews(data.reviews || []))
      .catch(() => setReviews([]));
  }, [product]);

  if (!product) return null;

  const discountedPrice = product.price * (1 - (product.discountPercent || 0) / 100);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating,
        comment,
      });
      setReviews((prev) => [data.review, ...prev.filter((r) => r._id !== data.review._id)]);
      setComment('');
      toast.success('Review submitted!');
      refreshProducts();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to submit review';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.93, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.93, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="glass-card w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 relative"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 hover:text-rose-600 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="rounded-2xl overflow-hidden h-64 bg-leaf-50 dark:bg-slate-800">
                <img
                  src={resolveImageUrl(product.images[activeImage])}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-2 mt-3">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      className={`w-14 h-14 rounded-xl overflow-hidden border-2 ${
                        i === activeImage ? 'border-leaf-500' : 'border-transparent'
                      }`}
                    >
                      <img src={resolveImageUrl(img)} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-leaf-600 dark:text-leaf-400">
                  <Leaf className="w-4 h-4" />
                  Saves {product.carbonSavedKg}kg CO₂ per {product.unit}
                </div>
                <h2 className="text-2xl font-heading font-extrabold mt-1">{product.name}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-2xl font-extrabold text-leaf-700 dark:text-leaf-400">
                    {currency}
                    {discountedPrice.toFixed(2)}
                  </span>
                  {product.discountPercent > 0 && (
                    <span className="text-sm line-through text-slate-400">
                      {currency}
                      {product.price.toFixed(2)}
                    </span>
                  )}
                  <span className="text-sm text-slate-500">/ {product.unit}</span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {product.description}
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  {product.ecoBadges.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-leaf-100 text-leaf-800 dark:bg-leaf-900/50 dark:text-leaf-200 capitalize"
                    >
                      {b.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-bold text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                    className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={async () => {
                    await addToCart(product._id, qty);
                    onClose();
                  }}
                  className="flex-1 py-2.5 px-5 rounded-xl eco-gradient text-white font-semibold flex items-center justify-center gap-2 shadow-lg hover:brightness-105 disabled:opacity-40"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {product.stock > 0 ? 'Add to GreenCart' : 'Out of Stock'}
                </button>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-heading font-bold text-lg mb-3">
              Customer Reviews ({reviews.length})
            </h3>

            {user && (
              <form onSubmit={handleReviewSubmit} className="mb-5 flex flex-col sm:flex-row gap-2">
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} ★
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your freshness feedback..."
                  className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-leaf-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-leaf-700"
                >
                  <Send className="w-4 h-4" /> Post
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Be the first to review!</p>
            ) : (
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{rev.user?.name || 'Customer'}</span>
                      <span className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{rev.comment}</p>
                    {rev.reply?.message && (
                      <p className="mt-2 text-xs text-leaf-700 dark:text-leaf-400 bg-leaf-50 dark:bg-leaf-900/30 p-2 rounded-lg">
                        <strong>Store Reply:</strong> {rev.reply.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
