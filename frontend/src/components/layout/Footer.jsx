import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Heart, Mountain } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-emerald-900/10 dark:border-slate-800 bg-emerald-950 text-emerald-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 font-display font-black text-xl">
            <Compass className="w-6 h-6 text-orange-400" />
            ARAKU ADVENTURE <span className="text-orange-400">2026</span>
          </div>
          <p className="mt-2 text-sm text-emerald-200/80">
            ONE GANG. ONE JOURNEY. A MILLION MEMORIES.
          </p>
          <p className="mt-3 text-xs text-emerald-300/70">
            Private travel community for our Eastern Ghats expedition: Vistadome trains, Borra Caves, Galikonda sunrises, Araku coffee & endless bonfire games.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <Link to="/members" className="hover:text-orange-400 transition">Trip Members</Link>
          <Link to="/itinerary" className="hover:text-orange-400 transition">Itinerary & Maps</Link>
          <Link to="/gallery" className="hover:text-orange-400 transition">Photo Gallery</Link>
          <Link to="/games" className="hover:text-orange-400 transition">Multiplayer Games</Link>
          <Link to="/budget" className="hover:text-orange-400 transition">Budget Tracker</Link>
          <Link to="/food" className="hover:text-orange-400 transition">Araku Food Guide</Link>
          <Link to="/feed" className="hover:text-orange-400 transition">Live Updates</Link>
          <Link to="/extras" className="hover:text-orange-400 transition">Awards & PDF</Link>
        </div>

        <div className="flex flex-col justify-between items-start md:items-end text-sm">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-emerald-200 text-xs">
            <Mountain className="w-4 h-4 text-orange-400" />
            Araku Valley, Andhra Pradesh • 911m
          </div>
          <p className="mt-4 text-xs text-emerald-200/70 flex items-center gap-1">
            Built with <Heart className="w-3.5 h-3.5 text-orange-400 fill-orange-400" /> for the 2026 Squad • AWS Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
