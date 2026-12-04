import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Appointment, QueueEntry } from '../../types';
import { Badge } from '../../components/common/Badge';
import {
  Calendar,
  Clock,
  UserCheck,
  Stethoscope,
  HeartPulse,
  ArrowRight,
  AlertCircle,
  Activity,
  CheckCircle2,
} from 'lucide-react';

export const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeQueue, setActiveQueue] = useState<QueueEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const apptRes = await api.get('/appointments');
        setAppointments(apptRes.data);

        // Find today's active waiting appointment with token
        const todayStr = new Date().toISOString().split('T')[0];
        const activeAppt = apptRes.data.find(
          (a: Appointment) =>
            a.appointment_date === todayStr &&
            ['Waiting', 'Called', 'In Consultation'].includes(a.consultation_status) &&
            a.token_number
        );

        if (activeAppt && activeAppt.token_number) {
          try {
            const qRes = await api.get(`/queue/${activeAppt.token_number}`);
            setActiveQueue(qRes.data);
          } catch (e) {
            console.error('No queue entry for token', e);
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-medical-600 to-navy-800 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-medical-200 font-semibold block">
            Patient Health Dashboard
          </span>
          <h1 className="text-2xl font-bold mt-1">Hello, {user?.name}</h1>
          <p className="text-xs text-slate-200 mt-1">
            Track your consultations, live queue positions, and schedule doctor visits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/patient/book"
            className="px-4 py-2 bg-white text-medical-600 rounded-xl text-xs font-bold hover:bg-slate-100 transition shadow flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4" /> Book Appointment
          </Link>
          <Link
            to="/patient/doctors"
            className="px-4 py-2 bg-medical-700/80 text-white rounded-xl text-xs font-semibold hover:bg-medical-700 transition border border-white/20 flex items-center gap-1.5"
          >
            <Stethoscope className="w-4 h-4" /> Find Doctors
          </Link>
        </div>
      </div>

      {/* Active Live Token Tracker Card (If patient has active queue today) */}
      {activeQueue ? (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-medical-500/40 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-blue-200/60 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-medical-500 text-white flex items-center justify-center font-black text-lg shadow">
                {activeQueue.token_number}
              </div>
              <div>
                <span className="text-[11px] font-bold text-medical-700 uppercase tracking-wider">
                  Today's Active Consultation Token
                </span>
                <h3 className="text-lg font-bold text-slate-800">
                  Dr. {activeQueue.doctor_name}
                </h3>
              </div>
            </div>
            <Link
              to="/patient/live-queue"
              className="px-3.5 py-1.5 rounded-lg bg-medical-600 text-white text-xs font-semibold hover:bg-medical-700 transition flex items-center gap-1 shadow-sm"
            >
              <Activity className="w-4 h-4" /> Open Live Queue Tracker
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-center">
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-xs">
              <span className="text-[11px] text-slate-500 block">Queue Position</span>
              <span className="text-2xl font-black text-navy-800">
                #{activeQueue.queue_position}
              </span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-xs">
              <span className="text-[11px] text-slate-500 block">Patients Ahead</span>
              <span className="text-2xl font-black text-medical-600">
                {Math.max(0, activeQueue.queue_position - 1)}
              </span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-xs">
              <span className="text-[11px] text-slate-500 block">Estimated Wait</span>
              <span className="text-2xl font-black text-amber-600">
                ~{activeQueue.estimated_waiting_time} min
              </span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-xs">
              <span className="text-[11px] text-slate-500 block">Current Status</span>
              <div className="mt-1">
                <Badge type="status" value={activeQueue.queue_status} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">No Active Queue Token Today</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Book a consultation to get an automatic token and live queue tracking.
              </p>
            </div>
          </div>
          <Link
            to="/patient/book"
            className="px-3.5 py-1.5 rounded-lg bg-medical-500 text-white text-xs font-semibold hover:bg-medical-600 transition shadow"
          >
            Book Now
          </Link>
        </div>
      )}

      {/* Upcoming Appointments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-medical-500" />
            My Upcoming Appointments
          </h3>
          <Link
            to="/patient/history"
            className="text-xs font-semibold text-medical-600 hover:text-medical-700 flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No appointments booked yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Queue Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.slice(0, 5).map((a) => (
                  <tr key={a.appointment_id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-bold text-medical-700">
                      {a.token_number || 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Dr. {a.doctor_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {a.specialization_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {a.appointment_date} at {a.appointment_time}
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="priority" value={a.priority_level} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={a.consultation_status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {a.token_number && (
                        <Link
                          to="/patient/live-queue"
                          className="text-xs font-semibold text-medical-600 hover:text-medical-800"
                        >
                          Track Live
                        </Link>
                      )}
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
