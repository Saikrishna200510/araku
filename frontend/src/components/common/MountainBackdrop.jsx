import React from 'react';
import { motion } from 'framer-motion';

export default function MountainBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Floating Mist Clouds */}
      <motion.div
        animate={{ x: [-40, 40, -40] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-14 left-[5%] w-72 h-24 rounded-full bg-white/15 blur-2xl"
      />
      <motion.div
        animate={{ x: [50, -50, 50] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-28 right-[8%] w-96 h-28 rounded-full bg-sky-300/15 blur-2xl"
      />
      <motion.div
        animate={{ y: [-8, 8, -8] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-24 left-[42%] opacity-30 hidden md:block"
      >
        <svg width="160" height="60" viewBox="0 0 160 60" fill="none">
          <path
            d="M35 45H125C136 45 145 36 145 25C145 15 137 7 127 6C122 2 115 0 107 2C99 -1 88 2 83 10C75 5 64 7 59 15C46 14 35 24 35 37V45Z"
            fill="white"
            fillOpacity="0.65"
          />
        </svg>
      </motion.div>

      {/* Layered Animated Eastern Ghats Silhouettes */}
      <svg
        className="absolute bottom-0 left-0 w-full h-40 md:h-56 text-emerald-950/60"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,192L80,165C160,139,320,85,480,90C640,96,800,160,960,165C1120,171,1280,117,1360,90L1440,64L1440,240L0,240Z"
        />
      </svg>
      <svg
        className="absolute bottom-0 left-0 w-full h-28 md:h-40 text-slate-50 dark:text-slate-950"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,144L120,112C240,80,480,16,720,42C960,69,1200,160,1320,170L1440,180L1440,200L0,200Z"
        />
      </svg>
    </div>
  );
}
