import React from 'react';
import { CloudOff, CloudSun, Droplets, Thermometer, Wind } from 'lucide-react';
import GlassCard from './GlassCard';

export default function WeatherWidget({ weather }) {
  if (!weather) return null;

  if (!weather.available) {
    return (
      <GlassCard className="bg-gradient-to-br from-slate-500/10 to-white/70 dark:to-slate-900/80 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
          <CloudOff className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold font-display text-lg">{weather.location || 'Araku Valley'}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {weather.error || 'Live weather telemetry is currently unavailable.'}
          </p>
        </div>
      </GlassCard>
    );
  }

  const { current, forecast, location } = weather;

  return (
    <GlassCard className="bg-gradient-to-br from-sky-500/15 via-emerald-500/10 to-white/70 dark:to-slate-900/80">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center">
            <CloudSun className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold font-display text-lg">{location}</h3>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                Live Weather
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{current.condition}</p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-3xl font-black font-display text-emerald-700 dark:text-emerald-300">
            {current.tempC}°C
          </div>
          <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Feels {current.feelsLikeC}°C
            </div>
            <div className="flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-sky-500" /> Humidity {current.humidity}%
            </div>
            <div className="flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-emerald-500" /> Wind {current.windKmh} km/h
            </div>
          </div>
        </div>
      </div>

      {forecast?.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
          {forecast.map((f) => (
            <div
              key={f.date}
              className="rounded-xl bg-white/60 dark:bg-slate-800/60 px-3 py-2 text-center text-xs"
            >
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                {new Date(f.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
              </div>
              <div className="mt-1 font-bold text-emerald-700 dark:text-emerald-300">
                {f.minC}° / {f.maxC}°C
              </div>
              <div className="text-[11px] text-sky-600 dark:text-sky-400">Rain {f.rainChance}%</div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
