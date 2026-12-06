import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  ExternalLink,
  IndianRupee,
  MapPin,
  Navigation,
  Plus,
  Route,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTrip } from '../context/TripContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const LOCAL_IMAGES = [
  { label: 'Araku Valley Sunrise', value: '/images/hero-araku.png' },
  { label: 'Borra Caves', value: '/images/borra-caves.png' },
  { label: 'Katiki Waterfalls', value: '/images/katiki-waterfalls.png' },
  { label: 'Galikonda Viewpoint', value: '/images/galikonda-viewpoint.png' },
  { label: 'Wooden Bridge', value: '/images/wooden-bridge.png' },
  { label: 'Coffee Plantations', value: '/images/coffee-plantations.png' },
  { label: 'Chocolate Factory', value: '/images/chocolate-factory.png' },
  { label: 'Vanjangi Sunrise', value: '/images/vanjangi-sunrise.png' },
  { label: 'Chaparai Waterfalls', value: '/images/chaparai-waterfalls.png' },
  { label: 'Araku Pinery', value: '/images/araku-pinery.png' },
  { label: 'Tribal Museum', value: '/images/tribal-museum.png' },
  { label: 'RK Beach', value: '/images/rk-beach.png' },
  { label: 'Kursura Submarine', value: '/images/kursura-submarine.png' },
  { label: 'Kailasagiri', value: '/images/kailasagiri.png' },
  { label: 'Fishing Harbour', value: '/images/fishing-harbour.png' },
];

export default function ItineraryPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { socket, showToast } = useSocket();
  const { trip } = useTrip();
  const [days, setDays] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [activeDay, setActiveDay] = useState('all');
  const [selectedMapSpot, setSelectedMapSpot] = useState(null);
  const [loading, setLoading] = useState(true);

  const [destModal, setDestModal] = useState(false);
  const [editingDest, setEditingDest] = useState(null);
  const [destForm, setDestForm] = useState({
    name: '',
    day: 1,
    timeSlot: '',
    location: '',
    lat: 18.3273,
    lng: 82.8775,
    distanceFromVizag: '',
    visitTiming: '',
    estimatedBudget: 0,
    description: '',
    image: '/images/hero-araku.png',
  });

  const [dayModal, setDayModal] = useState(false);
  const [dayForm, setDayForm] = useState({
    dayNumber: 1,
    date: '',
    title: '',
    summary: '',
    scheduleText: '',
  });

  const [apiError, setApiError] = useState('');

  const loadItinerary = async () => {
    try {
      const data = await api.get('/api/itinerary');
      setDays(data.days);
      setDestinations(data.destinations);
      if (data.destinations.length > 0) {
        setSelectedMapSpot((prev) => prev || data.destinations[0]);
      } else {
        setSelectedMapSpot(null);
      }
      setApiError('');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = ({ destination }) => {
      setDestinations((prev) =>
        prev.map((d) => (d.destinationId === destination.destinationId ? destination : d))
      );
    };
    socket.on('itinerary:updated', onUpdate);
    return () => socket.off('itinerary:updated', onUpdate);
  }, [socket]);

  const toggleVisited = async (dest) => {
    if (!isAuthenticated) {
      showToast('Sign in required', 'Please sign in as a friend to mark destinations visited.');
      return;
    }
    const res = await api.patch(`/api/itinerary/destinations/${dest.destinationId}/visited`, {
      visited: !dest.visited,
    });
    setDestinations((prev) =>
      prev.map((d) => (d.destinationId === dest.destinationId ? res.destination : d))
    );
  };

  const openAddDest = () => {
    setEditingDest(null);
    setDestForm({
      name: '',
      day: 1,
      timeSlot: '',
      location: 'Araku Valley, AP',
      lat: 18.3273,
      lng: 82.8775,
      distanceFromVizag: '',
      visitTiming: '',
      estimatedBudget: 0,
      description: '',
      image: '/images/hero-araku.png',
    });
    setDestModal(true);
  };

  const openEditDest = (d) => {
    setEditingDest(d);
    setDestForm({
      name: d.name,
      day: d.day,
      timeSlot: d.timeSlot,
      location: d.location,
      lat: d.lat || 18.3273,
      lng: d.lng || 82.8775,
      distanceFromVizag: d.distanceFromVizag,
      visitTiming: d.visitTiming,
      estimatedBudget: d.estimatedBudget,
      description: d.description,
      image: d.image,
    });
    setDestModal(true);
  };

  const saveDest = async (e) => {
    e.preventDefault();
    const payload = {
      ...destForm,
      day: Number(destForm.day),
      lat: Number(destForm.lat),
      lng: Number(destForm.lng),
      estimatedBudget: Number(destForm.estimatedBudget),
    };
    if (editingDest) {
      await api.put(`/api/itinerary/destinations/${editingDest.destinationId}`, payload);
    } else {
      await api.post('/api/itinerary/destinations', payload);
    }
    setDestModal(false);
    loadItinerary();
  };

  const deleteDest = async (id) => {
    if (!window.confirm('Delete this destination?')) return;
    await api.del(`/api/itinerary/destinations/${id}`);
    loadItinerary();
  };

  const saveDay = async (e) => {
    e.preventDefault();
    const schedule = dayForm.scheduleText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [time, ...rest] = line.split('|');
        return rest.length > 0
          ? { time: time.trim(), activity: rest.join('|').trim() }
          : { time: '', activity: line };
      });
    await api.post('/api/itinerary/days', {
      dayNumber: Number(dayForm.dayNumber),
      date: dayForm.date,
      title: dayForm.title,
      summary: dayForm.summary,
      schedule,
    });
    setDayModal(false);
    setDayForm({ dayNumber: days.length + 2, date: '', title: '', summary: '', scheduleText: '' });
    loadItinerary();
  };

  const deleteDay = async (dayId) => {
    if (!window.confirm('Remove this itinerary day?')) return;
    await api.del(`/api/itinerary/days/${dayId}`);
    loadItinerary();
  };

  if (loading) return <LoadingSpinner label="Loading itinerary..." />;

  const filteredDestinations =
    activeDay === 'all'
      ? destinations
      : destinations.filter((d) => Number(d.day) === Number(activeDay));

  const visitedCount = destinations.filter((d) => d.visited).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Trip Schedule & Spots
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Trip Itinerary & Araku Destinations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Visited {visitedCount} of {destinations.length} spots • Google Maps integration & live visited status
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setDayForm({ dayNumber: days.length + 1, date: '', title: '', summary: '', scheduleText: '' });
                setDayModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-700 text-white text-sm font-bold shadow"
            >
              <Plus className="w-4 h-4" /> Add Day Plan
            </button>
            <button
              onClick={openAddDest}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl warm-cta text-white text-sm font-bold shadow-lg"
            >
              <Plus className="w-4 h-4" /> Add Destination
            </button>
          </div>
        )}
      </div>

      {/* Route Overview & Total Distance Card */}
      {trip?.routeSummary && (
        <GlassCard hover={false} className="bg-gradient-to-br from-emerald-950/90 to-slate-900 text-white border-emerald-700/60 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                {trip.transportMode || '3 Days Road Trip'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-display mt-0.5">
                {trip.routeSummary}
              </h2>
            </div>
            {trip.totalDistance && (
              <div className="px-4 py-2 rounded-2xl bg-orange-500 text-white font-display font-black text-sm shadow">
                Total Distance: {trip.totalDistance}
              </div>
            )}
          </div>

          {trip.routeLegs?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {trip.routeLegs.map((leg, i) => (
                <span key={i} className="text-xs px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-semibold">
                  {leg}
                </span>
              ))}
            </div>
          )}

          {trip.tripNote && (
            <div className="p-3 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
              NOTE: {trip.tripNote}
            </div>
          )}
        </GlassCard>
      )}

      {/* Day-wise Schedule Timeline */}
      {days.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {days.map((day) => (
            <GlassCard
              key={day.dayId}
              onClick={() => setActiveDay(activeDay === day.dayNumber ? 'all' : day.dayNumber)}
              className={`cursor-pointer border-2 transition ${
                activeDay === day.dayNumber
                  ? 'border-orange-500 bg-orange-50/40 dark:bg-orange-950/20'
                  : 'border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-xs font-extrabold">
                  Day {day.dayNumber}
                </span>
                <div className="flex items-center gap-2">
                  {day.date && (
                    <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" /> {day.date}
                    </span>
                  )}
                  {isAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteDay(day.dayId);
                      }}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <h3 className="font-display font-bold text-base mt-3">{day.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{day.summary}</p>
              <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                {(day.schedule || []).map((slot, i) => (
                  <div key={i} className="text-[11px] flex gap-2">
                    {slot.time && <span className="font-bold text-orange-600 dark:text-orange-400 shrink-0">{slot.time}</span>}
                    <span className="text-slate-700 dark:text-slate-300">{slot.activity}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Filter Pills */}
      {destinations.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveDay('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeDay === 'all'
                ? 'bg-emerald-700 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
            }`}
          >
            All {destinations.length} Destinations
          </button>
          {[...new Set(destinations.map((d) => Number(d.day)))].sort((a, b) => a - b).map((d) => (
            <button
              key={d}
              onClick={() => setActiveDay(d)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                activeDay === d
                  ? 'bg-orange-500 text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
              }`}
            >
              Day {d} Stops
            </button>
          ))}
        </div>
      )}

      {/* Destinations Grid or Empty State */}
      {filteredDestinations.length === 0 ? (
        <GlassCard className="text-center py-12 space-y-3">
          <MapPin className="w-10 h-10 mx-auto text-orange-500" />
          <h3 className="font-display font-bold text-lg">No Destinations Planned Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {isAdmin
              ? 'Click "Add Destination" or "Add Day Plan" above to start building your Araku Valley itinerary.'
              : 'Sign in as Super Admin to add destinations and day-wise travel schedules.'}
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDestinations.map((dest, idx) => {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${dest.lat},${dest.lng}`;
            return (
              <GlassCard key={dest.destinationId} delay={idx * 0.05} className="p-0 overflow-hidden flex flex-col">
                <div className="relative h-52 overflow-hidden">
                  <img src={dest.image} alt={dest.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/70 text-white text-xs font-bold backdrop-blur">
                      Day {dest.day}
                    </span>
                    {dest.timeSlot && (
                      <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white text-xs font-bold">
                        {dest.timeSlot}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => toggleVisited(dest)}
                    className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur transition ${
                      dest.visited
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white/85 text-slate-800 hover:bg-white'
                    }`}
                  >
                    {dest.visited ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                    {dest.visited ? 'Visited' : 'Mark Visited'}
                  </button>
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="text-xl font-black font-display">{dest.name}</h3>
                    <div className="text-xs text-emerald-200 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {dest.location}
                    </div>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {dest.description}
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                      <div className="p-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80">
                        <div className="text-[10px] uppercase text-slate-500 font-bold flex items-center gap-1">
                          <Route className="w-3 h-3 text-sky-500" /> Distance
                        </div>
                        <div className="font-semibold mt-0.5">{dest.distanceFromVizag || '—'}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80">
                        <div className="text-[10px] uppercase text-slate-500 font-bold flex items-center gap-1">
                          <IndianRupee className="w-3 h-3 text-orange-500" /> Est. Budget
                        </div>
                        <div className="font-semibold mt-0.5">₹{dest.estimatedBudget || 0}</div>
                      </div>
                    </div>
                    {dest.visitTiming && (
                      <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{dest.visitTiming}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedMapSpot(dest)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-200 transition"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Focus Map
                      </button>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-200 transition"
                      >
                        Google Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditDest(dest)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteDest(dest.destinationId)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Interactive Google Maps Embed Panel */}
      {selectedMapSpot && (
        <GlassCard hover={false} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <MapPin className="w-5 h-5 text-orange-500" /> Interactive Location Map: {selectedMapSpot.name}
              </h2>
              <p className="text-xs text-slate-500">
                Coordinates: {selectedMapSpot.lat}, {selectedMapSpot.lng} • {selectedMapSpot.location}
              </p>
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedMapSpot.lat},${selectedMapSpot.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl warm-cta text-white text-xs font-bold"
            >
              Get Directions <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 h-80 bg-slate-100 dark:bg-slate-800">
            <iframe
              title={`Map of ${selectedMapSpot.name}`}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              src={`https://maps.google.com/maps?q=${selectedMapSpot.lat},${selectedMapSpot.lng}&z=13&output=embed`}
            />
          </div>
        </GlassCard>
      )}

      {/* Admin Add/Edit Destination Modal */}
      <Modal
        open={destModal}
        onClose={() => setDestModal(false)}
        title={editingDest ? `Edit ${editingDest.name}` : 'Add Araku Destination'}
      >
        <form onSubmit={saveDest} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Destination Name</label>
              <input
                required
                value={destForm.name}
                onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Day Number</label>
              <input
                type="number"
                min={1}
                max={15}
                value={destForm.day}
                onChange={(e) => setDestForm({ ...destForm, day: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Time Slot</label>
              <input
                value={destForm.timeSlot}
                onChange={(e) => setDestForm({ ...destForm, timeSlot: e.target.value })}
                placeholder="e.g. 9:30 AM - 11:30 AM"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Est. Budget (₹)</label>
              <input
                type="number"
                value={destForm.estimatedBudget}
                onChange={(e) => setDestForm({ ...destForm, estimatedBudget: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Destination Photo</label>
            <select
              value={destForm.image}
              onChange={(e) => setDestForm({ ...destForm, image: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {LOCAL_IMAGES.map((img) => (
                <option key={img.value} value={img.value}>{img.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={destForm.lat}
                onChange={(e) => setDestForm({ ...destForm, lat: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={destForm.lng}
                onChange={(e) => setDestForm({ ...destForm, lng: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              value={destForm.location}
              onChange={(e) => setDestForm({ ...destForm, location: e.target.value })}
              placeholder="Location"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              value={destForm.distanceFromVizag}
              onChange={(e) => setDestForm({ ...destForm, distanceFromVizag: e.target.value })}
              placeholder="Travel Distance"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Visit Timings</label>
            <input
              value={destForm.visitTiming}
              onChange={(e) => setDestForm({ ...destForm, visitTiming: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <textarea
              rows={3}
              value={destForm.description}
              onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl warm-cta text-white font-bold">
            {editingDest ? 'Save Destination' : 'Add Destination'}
          </button>
        </form>
      </Modal>

      {/* Admin Add Day Plan Modal */}
      <Modal open={dayModal} onClose={() => setDayModal(false)} title="Add Itinerary Day">
        <form onSubmit={saveDay} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Day Number</label>
              <input
                type="number"
                min={1}
                required
                value={dayForm.dayNumber}
                onChange={(e) => setDayForm({ ...dayForm, dayNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Date</label>
              <input
                type="date"
                value={dayForm.date}
                onChange={(e) => setDayForm({ ...dayForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Day Title</label>
            <input
              required
              value={dayForm.title}
              onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Summary</label>
            <textarea
              rows={2}
              value={dayForm.summary}
              onChange={(e) => setDayForm({ ...dayForm, summary: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Schedule Slots (one per line: Time | Activity)</label>
            <textarea
              rows={3}
              value={dayForm.scheduleText}
              onChange={(e) => setDayForm({ ...dayForm, scheduleText: e.target.value })}
              placeholder="07:00 AM | Departure&#10;10:00 AM | Borra Caves exploration"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-emerald-700 text-white font-bold">
            Save Day Plan
          </button>
        </form>
      </Modal>
    </div>
  );
}
