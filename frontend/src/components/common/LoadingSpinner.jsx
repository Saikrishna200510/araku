import React from 'react';
import { Mountain } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading Araku Adventure...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative">
        <div className="w-14 h-14 rounded-full border-4 border-emerald-200 dark:border-emerald-900 border-t-orange-500 animate-spin" />
        <Mountain className="w-6 h-6 text-emerald-700 dark:text-emerald-400 absolute inset-0 m-auto" />
      </div>
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
    </div>
  );
}
