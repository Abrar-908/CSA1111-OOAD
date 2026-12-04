import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Calendar, AlertCircle, XCircle, Clock, CheckCircle } from 'lucide-react';

export const AppointmentHistoryPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCancel = async (appointmentId: number) => {
    setError(null);
    try {
      await api.delete(`/appointments/${appointmentId}?reason=${encodeURIComponent(cancelReason || 'Cancelled by patient')}`);
      setCancellingId(null);
      setCancelReason('');
      fetchHistory();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to cancel this appointment.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Appointment History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View full records of your past, completed, and upcoming appointments.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancellingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <XCircle className="w-6 h-6" />
              <h3 className="font-bold text-base text-slate-800">Cancel Appointment?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to cancel this appointment? The associated queue token will be released and subsequent patients will advance.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for Cancellation (Optional)
              </label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule conflict, feeling better..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCancellingId(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Keep Appointment
              </button>
              <button
                onClick={() => handleCancel(cancellingId)}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 shadow-xs"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Appointments List Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading history...</div>
        ) : appointments.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">
            No appointment records found.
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
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => {
                  const canCancel = ['Pending', 'Confirmed'].includes(a.appointment_status);
                  return (
                    <tr key={a.appointment_id} className="hover:bg-slate-50 transition">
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
                        <Badge type="status" value={a.appointment_status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canCancel ? (
                          <button
                            onClick={() => setCancellingId(a.appointment_id)}
                            className="px-2.5 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 font-semibold text-[11px] transition"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
