import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import {
  Activity,
  Bell,
  LogOut,
  User as UserIcon,
  CheckCircle,
  Clock,
  Shield,
  Stethoscope,
  HeartPulse,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadge = () => {
    if (!user) return null;
    switch (user.role) {
      case 'admin':
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
            <Shield className="w-3 h-3" /> Admin
          </span>
        );
      case 'doctor':
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Stethoscope className="w-3 h-3" /> Doctor
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <HeartPulse className="w-3 h-3" /> Patient
          </span>
        );
    }
  };

  return (
    <header className="bg-navy-800 text-white shadow-md sticky top-0 z-40 border-b border-navy-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Academic Capstone Tag */}
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-medical-500 flex items-center justify-center text-white shadow">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white block leading-tight">
              MediQueue Pro
            </span>
            <span className="text-[11px] text-slate-300 hidden sm:block">
              Hospital Appointment & Patient Queue Management
            </span>
          </div>
        </Link>

        {/* Right Section: Auth State / Notifications / Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          {isAuthenticated && user ? (
            <>
              {/* Role Indicator Badge */}
              <div className="hidden md:flex items-center">
                {getRoleBadge()}
              </div>

              {/* In-App Notifications Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 rounded-full hover:bg-slate-700/60 transition text-slate-200 focus:outline-none"
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                      <h4 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                        <Bell className="w-4 h-4 text-medical-500" />
                        Notifications ({notifications.length})
                      </h4>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="text-xs text-medical-600 hover:text-medical-700 font-medium"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          No notifications yet
                        </div>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <div
                            key={n.notification_id}
                            onClick={() => markAsRead(n.notification_id)}
                            className={`p-3 text-xs hover:bg-slate-50 cursor-pointer transition ${
                              !n.is_read ? 'bg-blue-50/60' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <span className="font-semibold text-slate-800">
                                {n.title}
                              </span>
                              {!n.is_read && (
                                <span className="w-2 h-2 rounded-full bg-medical-500 mt-1"></span>
                              )}
                            </div>
                            <p className="text-slate-600 mt-1 leading-relaxed">
                              {n.message}
                            </p>
                            <span className="text-[10px] text-slate-400 block mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(n.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Greeting & Logout */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-700">
                <div className="text-right hidden sm:block">
                  <span className="text-xs font-semibold block text-slate-100">
                    {user.name}
                  </span>
                  <span className="text-[10px] text-slate-300 capitalize">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white transition text-xs font-medium flex items-center gap-1.5"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-medical-500 hover:bg-medical-600 transition shadow"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 border border-slate-600 hover:bg-slate-700 transition"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
