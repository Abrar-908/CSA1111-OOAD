import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Calendar,
  Users,
  UserCheck,
  Clock,
  FileText,
  Settings,
  HeartPulse,
  Stethoscope,
  Activity,
  History,
  ShieldAlert,
  Sliders,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;

  const role = user.role;

  const getLinks = () => {
    switch (role) {
      case 'patient':
        return [
          { to: '/patient/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
          { to: '/patient/doctors', label: 'Browse Doctors', icon: Stethoscope },
          { to: '/patient/book', label: 'Book Appointment', icon: Calendar },
          { to: '/patient/live-queue', label: 'Live Queue Tracking', icon: Clock },
          { to: '/patient/history', label: 'Appointment History', icon: History },
          { to: '/patient/profile', label: 'My Health Profile', icon: HeartPulse },
        ];
      case 'doctor':
        return [
          { to: '/doctor/dashboard', label: 'Doctor Overview', icon: LayoutDashboard },
          { to: '/doctor/queue', label: 'Live Queue & Consult', icon: Activity },
          { to: '/doctor/appointments', label: "Today's Appointments", icon: Calendar },
          { to: '/doctor/availability', label: 'Set Availability', icon: Sliders },
        ];
      case 'admin':
        return [
          { to: '/admin/dashboard', label: 'Analytics Dashboard', icon: LayoutDashboard },
          { to: '/admin/patients', label: 'Patient Management', icon: Users },
          { to: '/admin/doctors', label: 'Doctor Management', icon: UserCheck },
          { to: '/admin/appointments', label: 'Appointment Manager', icon: Calendar },
          { to: '/admin/queue', label: 'Queue & Priority Triage', icon: ShieldAlert },
          { to: '/admin/reports', label: 'Reports & Export (PDF/CSV)', icon: FileText },
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between hidden md:flex shrink-0">
      <div className="space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {role} portal
        </div>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-medical-50 text-medical-600 font-semibold border-l-4 border-medical-500 rounded-l-none'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Course Info Callout in Sidebar Bottom */}
      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500">
        <span className="font-semibold text-slate-700 block">CSA1111 OOAD Project</span>
        <span>Saveetha School of Engineering</span>
        <span className="block text-slate-400 mt-0.5">Guide: Alphonsa J</span>
      </div>
    </aside>
  );
};
