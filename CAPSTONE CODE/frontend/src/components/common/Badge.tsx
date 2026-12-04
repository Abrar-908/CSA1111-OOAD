import React from 'react';
import { PriorityLevel, ConsultationStatus, AppointmentStatus } from '../../types';

interface BadgeProps {
  type: 'priority' | 'status';
  value: PriorityLevel | ConsultationStatus | AppointmentStatus | string;
}

export const Badge: React.FC<BadgeProps> = ({ type, value }) => {
  let styleClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  if (type === 'priority') {
    switch (value) {
      case 'Emergency':
        styleClasses = 'bg-red-50 text-red-700 border-red-300 font-bold animate-pulse';
        break;
      case 'High Priority':
        styleClasses = 'bg-amber-50 text-amber-700 border-amber-300 font-semibold';
        break;
      case 'Normal Priority':
        styleClasses = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
    }
  } else {
    // Status
    switch (value) {
      case 'Waiting':
        styleClasses = 'bg-amber-50 text-amber-700 border-amber-200';
        break;
      case 'Called':
        styleClasses = 'bg-purple-50 text-purple-700 border-purple-300 font-bold animate-pulse';
        break;
      case 'In Consultation':
      case 'In Progress':
        styleClasses = 'bg-blue-50 text-blue-700 border-blue-300 font-semibold';
        break;
      case 'Completed':
        styleClasses = 'bg-emerald-50 text-emerald-700 border-emerald-300';
        break;
      case 'Cancelled':
      case 'No Show':
        styleClasses = 'bg-slate-100 text-slate-500 border-slate-200';
        break;
      case 'Confirmed':
        styleClasses = 'bg-sky-50 text-sky-700 border-sky-300';
        break;
    }
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${styleClasses}`}
    >
      {value}
    </span>
  );
};
