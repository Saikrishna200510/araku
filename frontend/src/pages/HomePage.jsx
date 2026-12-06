import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Camera,
  Compass,
  Gamepad2,
  MapPin,
  Megaphone,
  Sparkles,
  TrainFront,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import CountdownTimer from '../components/common/CountdownTimer';
import MountainBackdrop from '../components/common/MountainBackdrop';
import WeatherWidget from '../components/common/WeatherWidget';
import GlassCard from '../components/common/GlassCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function HomePage() {
  const { trip, stats, destinations, friends, weather, loading } = useTrip();
  const [previewMemories, setPreviewMemories] = useState(false);

  if (loading && !trip) {
    return <LoadingSpinner />;
  }

  const tripStart = trip?.startDate || '';
  const tripEnd = trip?.endDate || '';
  const formattedDates =
    tripStart && tripEnd
      ? `${new Date(tripStart).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        })} – ${new Date(tripEnd).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}`
      : 'Dates TBA';

  const topDestinations = (destinations || []).slice(0, 4);
  const confirmedCount = stats?.confirmedFriends ?? 0;

  return (
    <div className="overflow-x-hidden">
      {/* FULL-SCREEN HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center text-white overflow-hidden">
        <img
          src="/images/hero-araku.png"
          alt="Araku Valley Misty Sunrise"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/75 via-emerald-950/55 to-slate-950/90" />

        <MountainBackdrop />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs sm:text-sm font-semibold mb-6"
          >
            <span className="inline-flex items-center gap-1.5 text-orange-300">
              <MapPin className="w-3.5 h-3.5" /> {trip?.destination || 'Araku Valley, Andhra Pradesh'}
            </span>
            <span className="text-white/40">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-300" /> {formattedDates}
            </span>
            <span className="text-white/40">•</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <Users className="w-3.5 h-3.5" /> {confirmedCount} Friends Joining
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-black font-display tracking-tight leading-[1.05] drop-shadow-xl"
          >
            THE BEST MEMORIES ARE{' '}
            <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-sky-300 bg-clip-text text-transparent">
              MADE TOGETHER
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-4 text-lg sm:text-2xl text-emerald-50/90 font-medium max-w-2xl mx-auto"
          >
            One Trip. One Gang. Unlimited Memories.
          </motion.p>

          {/* Animated Countdown / Memories Mode Switch */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-9"
          >
            <CountdownTimer
              startDate={tripStart}
              endDate={tripEnd}
              forceMemoriesMode={Boolean(trip?.forceMemoriesMode || previewMemories)}
              photosCount={stats?.photosCount ?? 0}
            />
            {tripStart && (
              <div className="mt-3">
                <button
                  onClick={() => setPreviewMemories((v) => !v)}
                  className="text-xs text-white/70 hover:text-orange-300 underline underline-offset-4 transition"
                >
                  {previewMemories ? 'Back to Live Countdown' : 'Preview Post-Trip Memories Mode'}
                </button>
              </div>
            )}
          </motion.div>

          {/* Hero CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              to="/itinerary"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl warm-cta text-white font-bold shadow-xl shadow-orange-600/30 hover:scale-[1.02] transition"
            >
              <Compass className="w-5 h-5" /> Explore Trip
            </Link>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white font-bold transition"
            >
              <Camera className="w-5 h-5" /> View Memories
            </Link>
            <Link
              to="/games"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold backdrop-blur-md transition"
            >
              <Gamepad2 className="w-5 h-5" /> Play Gang Games
            </Link>
          </motion.div>
        </div>
      </section>

      {/* MAIN CONTENT BELOW HERO */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-10 relative z-20 space-y-14">
        {/* Quick Stats & Gang Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Squad Members', value: `${friends.length} Friends`, sub: `${confirmedCount} confirmed`, icon: Users, color: 'text-emerald-600', to: '/members' },
            { label: 'Destinations', value: `${stats?.destinationsCount ?? 0} Spots`, sub: `${stats?.visitedCount ?? 0} visited`, icon: TrainFront, color: 'text-sky-600', to: '/itinerary' },
            { label: 'Gaming Zone', value: '10 Live Games', sub: 'Real-time multiplayer', icon: Gamepad2, color: 'text-orange-500', to: '/games' },
            { label: 'Target Budget', value: `₹${(trip?.totalBudgetTarget ?? 0).toLocaleString('en-IN')}`, sub: 'Smart split calculator', icon: Wallet, color: 'text-emerald-600', to: '/budget' },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to}>
                <GlassCard delay={i * 0.05} className="h-full flex items-center gap-3.5">
                  <div className={`w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</div>
                    <div className="text-lg sm:text-xl font-black font-display">{item.value}</div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">{item.sub}</div>
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>

        {/* Announcements + Live Weather */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-orange-500" /> Latest Trip Announcements
              </h2>
              <Link to="/feed" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
                Open Live Feed →
              </Link>
            </div>
            <div className="space-y-2.5">
              {(trip?.announcements || []).slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-slate-800/70 border border-emerald-200/60 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{a.title}</span>
                    {a.priority === 'high' && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-orange-500 text-white">
                        Important
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{a.message}</p>
                </div>
              ))}
              {(!trip?.announcements || trip.announcements.length === 0) && (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No announcements yet. Super Admins can broadcast updates from the Admin Dashboard.
                </p>
              )}
            </div>
          </GlassCard>

          <WeatherWidget weather={weather} />
        </div>

        {/* Destinations Section (Live from DB) */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
                Eastern Ghats Expedition
              </span>
              <h2 className="text-2xl sm:text-3xl font-black font-display mt-1">
                Planned Araku Destinations
              </h2>
            </div>
            <Link
              to="/itinerary"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:gap-2.5 transition-all"
            >
              Manage Itinerary & Destinations <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {topDestinations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {topDestinations.map((spot, idx) => (
                <Link key={spot.destinationId} to="/itinerary">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.08 }}
                    whileHover={{ y: -6 }}
                    className="group relative h-72 rounded-3xl overflow-hidden shadow-xl"
                  >
                    <img
                      src={spot.image}
                      alt={spot.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-orange-500/90">
                        Day {spot.day}
                      </span>
                      <h3 className="text-xl font-bold font-display mt-2">{spot.name}</h3>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          ) : (
            <GlassCard className="text-center py-10">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No destinations added yet. Head to the Itinerary page to add Araku Valley stops!
              </p>
              <Link
                to="/itinerary"
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white text-sm font-bold"
              >
                Plan Destinations <ArrowRight className="w-4 h-4" />
              </Link>
            </GlassCard>
          )}
        </section>

        {/* Quick Adventure Portal */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <GlassCard className="flex flex-col justify-between bg-gradient-to-br from-orange-500/10 to-amber-500/5">
            <div>
              <Gamepad2 className="w-9 h-9 text-orange-500 mb-3" />
              <h3 className="font-display font-bold text-xl">10 Multiplayer Gang Games</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Play Mafia/Werewolf, Truth or Dare, Spin the Wheel, Araku Quiz & Dumb Charades synced across every friend’s phone.
              </p>
            </div>
            <Link to="/games" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400">
              Launch Gaming Zone <ArrowRight className="w-4 h-4" />
            </Link>
          </GlassCard>

          <GlassCard className="flex flex-col justify-between bg-gradient-to-br from-emerald-500/10 to-sky-500/5">
            <div>
              <Utensils className="w-9 h-9 text-emerald-600 mb-3" />
              <h3 className="font-display font-bold text-xl">Food & Coffee Polls</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Recommend dishes and cafes and vote in real time on where the gang eats next.
              </p>
            </div>
            <Link to="/food" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Explore Food & Vote <ArrowRight className="w-4 h-4" />
            </Link>
          </GlassCard>

          <GlassCard className="flex flex-col justify-between bg-gradient-to-br from-sky-500/10 to-emerald-500/5">
            <div>
              <Sparkles className="w-9 h-9 text-sky-600 mb-3" />
              <h3 className="font-display font-bold text-xl">Awards, Badges & PDF</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Create daily fun challenges, check the friend leaderboard, generate trip certificates & download a PDF memory book.
              </p>
            </div>
            <Link to="/extras" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-sky-600 dark:text-sky-400">
              Open Adventure Extras <ArrowRight className="w-4 h-4" />
            </Link>
          </GlassCard>
        </section>
      </div>
    </div>
  );
}
