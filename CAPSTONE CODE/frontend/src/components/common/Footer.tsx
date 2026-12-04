import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 text-center">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>
          <p className="font-medium text-slate-700">
            Hospital Appointment and Patient Queue Management System
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Demonstrating FCFS & Priority Queue Scheduling Algorithms | Full-Stack Web Application
          </p>
        </div>
        <div className="text-right sm:text-right text-[11px] text-slate-500">
          <p>
            <span className="font-semibold text-slate-700">Course:</span> CSA1111 – Object Oriented Analysis and Design
          </p>
          <p>
            <span className="font-semibold text-slate-700">SIMATS / Saveetha School of Engineering</span> | Guide: Alphonsa J
          </p>
        </div>
      </div>
    </footer>
  );
};
