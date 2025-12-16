import React from 'react';

export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center p-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-linkedin-600"></div>
  </div>
);

export const GeneratingSkeleton: React.FC = () => (
  <div className="w-full space-y-4 animate-pulse p-6 bg-white rounded-xl shadow-sm border border-slate-100">
    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
    <div className="space-y-2">
      <div className="h-3 bg-slate-200 rounded"></div>
      <div className="h-3 bg-slate-200 rounded w-5/6"></div>
      <div className="h-3 bg-slate-200 rounded w-4/6"></div>
    </div>
    <div className="h-32 bg-slate-100 rounded w-full mt-4"></div>
  </div>
);
