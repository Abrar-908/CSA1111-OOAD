import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Calendar,
  Clock,
  ShieldAlert,
  Activity,
  CheckCircle,
  Users,
  Award,
  ArrowRight,
  Stethoscope,
  HeartPulse,
  BarChart3,
  Sparkles,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async (email: string) => {
    try {
      const user = await login(email, 'Hospital@123');
      if (user.role === 'patient') navigate('/patient/dashboard');
      else if (user.role === 'doctor') navigate('/doctor/dashboard');
      else if (user.role === 'admin') navigate('/admin/dashboard');
    } catch (e) {
      console.error(e);
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Banner: Academic Project Attribution */}
      <div className="bg-navy-900 text-slate-300 py-2 px-4 text-xs text-center border-b border-navy-800">
        <span className="font-semibold text-white">CSA1111 Object Oriented Analysis and Design</span>{' '}
        | SIMATS / Saveetha School of Engineering | Guide:{' '}
        <span className="text-white font-medium">Alphonsa J</span>
      </div>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-navy-800 to-navy-900 text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-medical-500/20 text-medical-200 border border-medical-500/30 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-medical-400" />
            Next-Generation Smart Hospital Queue & Booking Architecture
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Hospital Appointment & Patient Queue Management System
          </h1>

          <p className="text-slate-300 text-base sm:text-lg max-w-3xl mx-auto font-normal leading-relaxed">
            Eliminating hospital waiting room bottlenecks through automated token allocation,
            First-Come-First-Serve (FCFS) scheduling, clinical priority queues, and live WebSocket tracking.
          </p>

          {/* Quick Demo Login Cards */}
          <div className="pt-6">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-4">
              Select Demo Role for Instant Interactive Demonstration:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
              {/* Patient Demo */}
              <button
                onClick={() => handleQuickLogin('patient@hospital.com')}
                className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl p-4 text-left transition transform hover:-translate-y-1 shadow-md group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">
                    Patient
                  </span>
                </div>
                <h4 className="font-semibold text-sm text-white group-hover:text-emerald-300 transition">
                  Patient Portal
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  Book doctors, track live token T001, view estimated wait times.
                </p>
              </button>

              {/* Doctor Demo */}
              <button
                onClick={() => handleQuickLogin('doctor@hospital.com')}
                className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl p-4 text-left transition transform hover:-translate-y-1 shadow-md group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">
                    Doctor
                  </span>
                </div>
                <h4 className="font-semibold text-sm text-white group-hover:text-blue-300 transition">
                  Doctor Console
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  Call next patient, triage emergency cases, complete consultations.
                </p>
              </button>

              {/* Admin Demo */}
              <button
                onClick={() => handleQuickLogin('admin@hospital.com')}
                className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl p-4 text-left transition transform hover:-translate-y-1 shadow-md group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                    Admin
                  </span>
                </div>
                <h4 className="font-semibold text-sm text-white group-hover:text-purple-300 transition">
                  Admin Analytics
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  Hospital analytics, doctor management, PDF & CSV report exports.
                </p>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Core Architecture Modules Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-800">
            System Modules & OOAD Engineering
          </h2>
          <p className="text-slate-600 text-sm mt-2 max-w-2xl mx-auto">
            Architected according to SOLID object-oriented principles with modular separation of concerns.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Module 1 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-medical-600 flex items-center justify-center mb-4">
              <Calendar className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-medical-600 uppercase tracking-wider">Module 1</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">
              Patient Registration & Smart Scheduling
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Automated patient demographics recording, 8 clinical specializations, dynamic doctor availability,
              and double-booking prevention based on daily appointment limits.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Auto Patient ID & Password Hashing
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Doctor Availability Slot Validation
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Cancellation Policy Enforcement
              </li>
            </ul>
          </div>

          {/* Module 2 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-accent-600 flex items-center justify-center mb-4">
              <Clock className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-accent-600 uppercase tracking-wider">Module 2</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">
              Intelligent Patient Queue & Token Allocation
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Algorithmic token engine allocating sequential tokens (T001, T002...). Supports both First-Come-First-Serve (FCFS)
              and Clinical Priority Queue scheduling with audit-logged triage.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Emergency Triage Prioritization
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Stable Same-Priority FCFS Ordering
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Dynamic Position & Status Re-sequencing
              </li>
            </ul>
          </div>

          {/* Module 3 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Activity className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">Module 3</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">
              Real-Time Tracking & Healthcare Analytics
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Live updates powered by WebSockets, dynamic wait-time estimation formulas, in-app notifications,
              Recharts dashboards, and downloadable PDF & CSV report exports.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Zero-Refresh WebSocket Queue Sync
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Estimated Wait Time Calculation
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-accent-500" /> Comprehensive PDF & CSV Reports
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer attribution */}
      <div className="mt-auto bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-700">Hospital Appointment and Patient Queue Management System</p>
        <p className="text-[11px] text-slate-400 mt-1">
          Designed & Implemented for Course CSA1111 OOAD | Saveetha School of Engineering, SIMATS
        </p>
      </div>
    </div>
  );
};
