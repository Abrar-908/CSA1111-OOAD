import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Appointment, QueueEntry } from '../../types';
import { Badge } from '../../components/common/Badge';
import {
  Activity,
  Users,
  CheckCircle2,
  Clock,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Stethoscope,
  PhoneCall,
} from 'lucide-react';

export const DoctorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [activeQueue, setActiveQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const docParam = user?.doctor_id ? `&doctor_id=${user.doctor_id}` : '';
        const [apptRes, qRes] = await Promise.all([
          api.get(`/appointments?appointment_date=${todayStr}`),
          api.get(`/queue?target_date=${todayStr}${docParam}`),
        ]);
        setTodayAppointments(apptRes.data);
        setActiveQueue(qRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [user]);

  const totalToday = todayAppointments.length;
  const completedToday = todayAppointments.filter((a) => a.appointment_status === 'Completed').length;
  const inConsultation = activeQueue.find((q) => q.queue_status === 'In Consultation' || q.queue_status === 'Called');
  const waitingCount = activeQueue.filter((q) => q.queue_status === 'Waiting').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-navy-800 to-medical-700 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-medical-200 font-semibold block">
            Clinical Console & Queue Overview
          </span>
          <h1 className="text-2xl font-bold mt-1">Welcome, {user?.name}</h1>
          <p className="text-xs text-slate-200 mt-0.5">
            {user?.specialization_name} | {user?.qualification}
          </p>
        </div>
        <Link
          to="/doctor/queue"
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-2"
        >
          <Activity className="w-4 h-4" /> Open Live Consultation Room
        </Link>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-medical-600 flex items-center justify-center mx-auto mb-2">
            <Calendar className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-500 block">Today's Patients</span>
          <span className="text-2xl font-black text-slate-800">{totalToday}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-2">
            <PhoneCall className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-500 block">Current Serving</span>
          <span className="text-2xl font-black text-purple-700">
            {inConsultation ? inConsultation.token_number : 'None'}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-2">
            <Clock className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-500 block">Waiting in Queue</span>
          <span className="text-2xl font-black text-amber-600">{waitingCount}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-500 block">Completed Today</span>
          <span className="text-2xl font-black text-emerald-600">{completedToday}</span>
        </div>
      </div>

      {/* Active Queue Table Preview */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-medical-500" />
            Active Priority Queue (Today)
          </h3>
          <Link
            to="/doctor/queue"
            className="text-xs font-semibold text-medical-600 hover:text-medical-800 flex items-center gap-1"
          >
            Manage Queue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading queue...</div>
        ) : activeQueue.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">No active queue entries today.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Clinical Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeQueue.slice(0, 8).map((q) => (
                  <tr key={q.queue_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-bold text-slate-800">#{q.queue_position}</td>
                    <td className="py-3 px-4 font-bold text-medical-700">{q.token_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{q.patient_name}</td>
                    <td className="py-3 px-4 text-slate-600">{q.appointment_time}</td>
                    <td className="py-3 px-4">
                      <Badge type="priority" value={q.priority_level} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={q.queue_status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to="/doctor/queue"
                        className="px-2.5 py-1 rounded bg-medical-50 text-medical-700 hover:bg-medical-100 font-semibold text-[11px]"
                      >
                        Consult
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
