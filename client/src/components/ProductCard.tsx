import React from 'react';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Eye, Star, Leaf, Sprout, Recycle, MapPin } from 'lucide-react';
import { Product, EcoBadge } from '../types';
import { resolveImageUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';

const BADGE_META: Record<
  EcoBadge,
  { label: string; className: string; icon: React.ReactNode }
> = {
  organic: {
    label: 'Organic',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
    icon: <Sprout className="w-3 h-3" />,
  },
  plastic_free: {
    label: 'Plastic-Free',
    className: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
    icon: <Recycle className="w-3 h-3" />,
  },
  locally_sourced: {
    label: 'Locally Sourced',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
    icon: <MapPin className="w-3 h-3" />,
  },
  carbon_neutral: {
    label: 'Carbon Neutral',
    className: 'bg-lime-100 text-lime-800 dark:bg-lime-900/60 dark:text-lime-200',
    icon: <Leaf className="w-3 h-3" />,
  },
  fair_trade: {
    label: 'Fair Trade',
    className: 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200',
    icon: <Leaf className="w-3 h-3" />,
  },
};

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
  layout?: 'grid' | 'list';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  layout = 'grid',
}) => {
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const { settings } = useProducts();
  const currency = settings?.currencySymbol || '₹';

  const isWishlisted = wishlistIds.includes(product._id);
  const discountedPrice = product.price * (1 - (product.discountPercent || 0) / 100);
  const categoryName =
    typeof product.category === 'object' ? product.category?.name : 'Fresh Produce';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className={`group glass-card rounded-2xl overflow-hidden transition-shadow hover:shadow-2xl hover:shadow-leaf-500/15 ${
        layout === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col'
      }`}
    >
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-leaf-50 to-emerald-100 dark:from-slate-800 dark:to-slate-800 ${
          layout === 'list' ? 'sm:w-56 h-48 sm:h-auto shrink-0' : 'h-48'
        }`}
      >
        <img
          src={resolveImageUrl(product.images[0])}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-tomato text-white shadow">
              -{product.discountPercent}% OFF
            </span>
          )}
          {product.isDealOfTheDay && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sunshine text-slate-900 shadow">
              Deal of the Day
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product._id)}
            aria-label="Toggle wishlist"
            className={`p-2 rounded-full backdrop-blur-md transition ${
              isWishlisted
                ? 'bg-rose-500 text-white shadow-md'
                : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:bg-rose-500 hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label="Quick view product"
            className="p-2 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:bg-leaf-600 hover:text-white backdrop-blur-md transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Carbon Saved pill */}
        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/70 text-emerald-300 text-[11px] font-medium backdrop-blur-md flex items-center gap-1">
          <Leaf className="w-3 h-3" />
          {product.carbonSavedKg}kg CO₂ saved
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-leaf-700 dark:text-leaf-400">
              {categoryName}
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {product.ratingAvg ? product.ratingAvg.toFixed(1) : 'New'}
              {product.ratingCount > 0 && (
                <span className="text-slate-400">({product.ratingCount})</span>
              )}
            </span>
          </div>

          <h3
            onClick={() => onQuickView(product)}
            className="font-heading font-bold text-base text-slate-900 dark:text-white line-clamp-1 cursor-pointer hover:text-leaf-600 transition"
          >
            {product.name}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
            {product.description}
          </p>

          {/* Eco Badges */}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {product.ecoBadges.slice(0, 3).map((badge) => {
              const meta = BADGE_META[badge];
              if (!meta) return null;
              return (
                <span
                  key={badge}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.className}`}
                >
                  {meta.icon}
                  {meta.label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold text-leaf-700 dark:text-leaf-400">
                {currency}
                {discountedPrice.toFixed(2)}
              </span>
              {product.discountPercent > 0 && (
                <span className="text-xs line-through text-slate-400">
                  {currency}
                  {product.price.toFixed(2)}
                </span>
              )}
              <span className="text-xs text-slate-500">/ {product.unit}</span>
            </div>
            <p
              className={`text-[11px] font-medium ${
                product.stock > 0
                  ? product.stock <= product.lowStockThreshold
                    ? 'text-carrot'
                    : 'text-emerald-600 dark:text-emerald-400'
                  : 'text-tomato'
              }`}
            >
              {product.stock > 0
                ? product.stock <= product.lowStockThreshold
                  ? `Only ${product.stock} left!`
                  : `In Stock (${product.stock})`
                : 'Out of Stock'}
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product._id, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white eco-gradient shadow-md shadow-leaf-500/25 hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ShoppingCart className="w-4 h-4" />
            Add
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export const ProductSkeleton: React.FC = () => (
  <div className="glass-card rounded-2xl overflow-hidden animate-pulse">
    <div className="h-48 bg-slate-200 dark:bg-slate-800" />
    <div className="p-4 space-y-3">
      <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="flex justify-between pt-2">
        <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
    </div>
  </div>
);
