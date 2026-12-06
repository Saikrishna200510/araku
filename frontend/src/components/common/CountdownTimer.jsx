import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Camera, Sparkles } from 'lucide-react';

function calcRemaining(targetIso) {
  if (!targetIso) return { unset: true, finished: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { unset: false, finished: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    unset: false,
    finished: false,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function CountdownTimer({ startDate, endDate, forceMemoriesMode = false, photosCount = 0 }) {
  const [time, setTime] = useState(() => calcRemaining(startDate));

  useEffect(() => {
    setTime(calcRemaining(startDate));
    if (!startDate) return;
    const timer = setInterval(() => {
      setTime(calcRemaining(startDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [startDate]);

  const tripEnded =
    forceMemoriesMode || (endDate && !Number.isNaN(new Date(endDate).getTime()) && Date.now() > new Date(endDate).getTime());

  if (tripEnded) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/15 backdrop-blur-xl border border-white/30 rounded-3xl p-6 max-w-2xl mx-auto text-center text-white shadow-2xl"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/90 text-xs font-bold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5" /> Trip Completed — Memories Mode Active
        </div>
        <h3 className="text-2xl md:text-3xl font-extrabold font-display">
          What a Legendary Araku Journey!
        </h3>
        <p className="text-white/85 text-sm mt-1 mb-4">
          {photosCount} memories archived in the group vault.
        </p>
        <Link
          to="/gallery"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold transition shadow-lg"
        >
          <Camera className="w-4 h-4" /> Relive Trip Memories
        </Link>
      </motion.div>
    );
  }

  if (time.unset) {
    return (
      <div className="bg-slate-950/45 backdrop-blur-xl border border-white/25 rounded-3xl px-6 py-5 max-w-xl mx-auto text-center text-white">
        <div className="inline-flex items-center gap-2 text-orange-300 text-xs font-bold uppercase tracking-wider mb-1">
          <Calendar className="w-4 h-4" /> Countdown Ready
        </div>
        <p className="text-sm text-white/85">
          Trip dates have not been set yet. Sign in as Super Admin to configure the start and end dates.
        </p>
      </div>
    );
  }

  if (time.finished) {
    return (
      <div className="bg-emerald-900/60 backdrop-blur-xl border border-emerald-400/40 rounded-3xl px-6 py-4 max-w-xl mx-auto text-center text-white">
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping mr-2" />
        <span className="font-bold font-display text-lg">THE ARAKU TRIP IS HAPPENING LIVE RIGHT NOW!</span>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: time.days },
    { label: 'Hours', value: time.hours },
    { label: 'Minutes', value: time.minutes },
    { label: 'Seconds', value: time.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-xl mx-auto">
      {units.map((u) => (
        <motion.div
          key={u.label}
          whileHover={{ y: -3 }}
          className="bg-slate-950/45 backdrop-blur-xl border border-white/25 rounded-2xl py-3 px-2 sm:py-4 sm:px-5 text-center shadow-xl"
        >
          <motion.div
            key={u.value}
            initial={{ y: -4, opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="text-2xl sm:text-4xl font-black font-display text-white tabular-nums"
          >
            {String(u.value).padStart(2, '0')}
          </motion.div>
          <div className="text-[11px] sm:text-xs uppercase tracking-widest text-orange-300 font-semibold mt-1">
            {u.label}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
