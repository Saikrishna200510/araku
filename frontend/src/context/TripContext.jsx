import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const TripContext = createContext(null);

const EMPTY_TRIP = {
  tripId: 'araku-2026',
  title: 'ARAKU ADVENTURE 2026',
  tagline: 'ONE GANG. ONE JOURNEY. A MILLION MEMORIES.',
  destination: 'Araku Valley, Andhra Pradesh',
  startDate: '',
  endDate: '',
  totalBudgetTarget: 0,
  announcements: [],
  playlist: [],
  emergencyContacts: [],
};

export function TripProvider({ children }) {
  const [trip, setTrip] = useState(EMPTY_TRIP);
  const [stats, setStats] = useState({
    totalFriends: 0,
    confirmedFriends: 0,
    destinationsCount: 0,
    visitedCount: 0,
    photosCount: 0,
  });
  const [destinations, setDestinations] = useState([]);
  const [friends, setFriends] = useState([]);
  const [weather, setWeather] = useState(null);
  const { isAuthenticated } = useAuth();
  const [apiConnected, setApiConnected] = useState(true);
  const [loading, setLoading] = useState(false);

  const refreshTrip = useCallback(async () => {
    if (!isAuthenticated) {
      setDestinations([]);
      setFriends([]);
      setWeather(null);
      setApiConnected(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [tripRes, friendsRes, weatherRes] = await Promise.all([
        api.get('/api/trip'),
        api.get('/api/friends'),
        api.get('/api/trip/weather'),
      ]);
      if (tripRes.trip) setTrip(tripRes.trip);
      if (tripRes.stats) setStats(tripRes.stats);
      setDestinations(tripRes.destinations || []);
      setFriends(friendsRes.friends || []);
      setWeather(weatherRes);
      setApiConnected(true);
    } catch (err) {
      console.error('Failed loading trip context:', err.message);
      setApiConnected(false);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshTrip();
  }, [refreshTrip]);

  return (
    <TripContext.Provider
      value={{ trip, stats, destinations, friends, weather, apiConnected, loading, refreshTrip }}
    >
      {children}
    </TripContext.Provider>
  );
}

export const useTrip = () => useContext(TripContext);
