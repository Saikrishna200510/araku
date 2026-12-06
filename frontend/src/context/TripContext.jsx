import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const TripContext = createContext(null);

export function TripProvider({ children }) {
  const [trip, setTrip] = useState(null);
  const [stats, setStats] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [friends, setFriends] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshTrip = useCallback(async () => {
    try {
      const [tripRes, friendsRes, weatherRes] = await Promise.all([
        api.get('/api/trip'),
        api.get('/api/friends'),
        api.get('/api/trip/weather'),
      ]);
      setTrip(tripRes.trip);
      setStats(tripRes.stats);
      setDestinations(tripRes.destinations || []);
      setFriends(friendsRes.friends || []);
      setWeather(weatherRes);
    } catch (err) {
      console.error('Failed loading trip context:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTrip();
  }, [refreshTrip]);

  return (
    <TripContext.Provider value={{ trip, stats, destinations, friends, weather, loading, refreshTrip }}>
      {children}
    </TripContext.Provider>
  );
}

export const useTrip = () => useContext(TripContext);
