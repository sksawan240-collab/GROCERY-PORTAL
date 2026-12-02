import React from 'react';
import { motion } from 'framer-motion';

export const FloatingEcoElements: React.FC<{ subtle?: boolean }> = ({ subtle = false }) => {
  const opacity = subtle ? 'opacity-25 dark:opacity-15' : 'opacity-65 dark:opacity-35';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {/* Floating Leaf Top Left */}
      <motion.svg
        animate={{ y: [0, -18, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-12 left-[6%] w-12 h-12 text-leaf-500 ${opacity}`}
        viewBox="0 0 64 64"
        fill="currentColor"
      >
        <path d="M52 10C28 10 12 24 12 46c0 3 .5 5.8 1.3 8.4C26 52 38 44 46 32c-6 8-14 14-24 18 14 2 30-10 30-34v-6z" />
      </motion.svg>

      {/* Floating Orange Carrot Top Right */}
      <motion.svg
        animate={{ y: [0, 16, 0], rotate: [0, -8, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-20 right-[8%] w-14 h-14 ${opacity}`}
        viewBox="0 0 64 64"
      >
        <path d="M40 12c2-4 6-6 10-4-1 4-4 7-8 8l6 4c-4 3-8 3-11 1" fill="#22c55e" />
        <path d="M38 18c5 5 6 12 1 17L17 53c-3 2-7-2-5-5l18-22c3-4 6-7 8-8z" fill="#f97316" />
      </motion.svg>

      {/* Floating Tomato Bottom Left */}
      <motion.svg
        animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute bottom-16 left-[12%] w-12 h-12 ${opacity}`}
        viewBox="0 0 64 64"
      >
        <circle cx="32" cy="36" r="18" fill="#ef4444" />
        <path d="M32 14c-3 4-7 5-11 4 3 3 7 4 11 2 4 2 8 1 11-2-4 1-8 0-11-4z" fill="#16a34a" />
      </motion.svg>

      {/* Floating Lemon / Sunshine Fruit Middle Right */}
      <motion.svg
        animate={{ y: [0, 14, 0], rotate: [0, 12, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute bottom-24 right-[14%] w-11 h-11 ${opacity}`}
        viewBox="0 0 64 64"
      >
        <ellipse cx="32" cy="34" rx="18" ry="14" fill="#facc15" />
        <path d="M36 16c6-4 12-2 14 4-6 3-11 1-14-4z" fill="#22c55e" />
      </motion.svg>

      {/* Mint Sprout Center-Left */}
      <motion.svg
        animate={{ y: [0, -10, 0], rotate: [0, -6, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-1/2 left-[3%] w-10 h-10 text-emerald-400 ${opacity}`}
        viewBox="0 0 64 64"
        fill="currentColor"
      >
        <path d="M32 54V26M32 28c0-10-10-16-20-14 0 10 8 18 20 14zm0 4c0-10 10-16 20-14 0 10-8 18-20 14z" />
      </motion.svg>
    </div>
  );
};

export const WavyLeafDivider: React.FC = () => (
  <div className="w-full overflow-hidden leading-none text-emerald-950 dark:text-slate-950">
    <svg
      viewBox="0 0 1440 90"
      className="relative block w-full h-12 sm:h-16"
      preserveAspectRatio="none"
    >
      <path
        d="M0,48 C240,95 480,0 720,48 C960,96 1200,10 1440,52 L1440,90 L0,90 Z"
        fill="currentColor"
      />
    </svg>
  </div>
);
