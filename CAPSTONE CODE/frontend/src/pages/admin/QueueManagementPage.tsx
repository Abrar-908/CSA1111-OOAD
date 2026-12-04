import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { QueueEntry, Doctor } from '../../types';
import { Badge } from '../../components/common/Badge';
import { ShieldAlert, RefreshCw, Radio, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useQueueWebSocket } from '../../hooks/useQueueWebSocket';

export const QueueManagementPage: React.FC = () => {
  const [queues, setQueues] = useState<QueueEntry[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | ''>('');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const fetchQueues = async () => {
    try {
      let url = `/queue?target_date=${targetDate}`;
      if (selectedDoctorId) url += `&doctor_id=${selectedDoctorId}`;
      const [qRes, docRes] = await Promise.all([api.get(url), api.get('/doctors')]);
      setQueues(qRes.data);
      setDoctors(docRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueues();
  }, [selectedDoctorId, targetDate]);

  // Real-time queue update subscription
  const { isConnected } = useQueueWebSocket({
    doctorId: selectedDoctorId ? Number(selectedDoctorId) : undefined,
    onQueueUpdate: (newQueue) => {
      setQueues(newQueue);
    },
  });

  const handleOverridePriority = async (queueId: number, newPriority: string) => {
    try {
      await api.put(`/queue/${queueId}/priority`, { priority_level: newPriority });
      setMessage(`Priority changed to ${newPriority}. Queue automatically resequenced with audit log.`);
      fetchQueues();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to update priority.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Master Queue & Priority Triage</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin oversight of Priority Queue scheduling, Emergency triage overrides, and audit trails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
              isConnected
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                : 'bg-amber-50 text-amber-700 border border-amber-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {isConnected ? 'Real-Time Sync Active' : 'Connecting Sync...'}
          </span>
          <button
            onClick={fetchQueues}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <select
            value={selectedDoctorId}
            onChange={(e) =>
              setSelectedDoctorId(e.target.value === '' ? '' : Number(e.target.value))
            }
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          >
            <option value="">All Hospital Doctors</option>
            {doctors.map((d) => (
              <option key={d.doctor_id} value={d.doctor_id}>
                {d.name} — {d.specialization_name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-56">
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Master Queue Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading queue records...</div>
        ) : queues.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">No active queue entries.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Pos</th>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Priority Level</th>
                  <th className="py-3 px-4">Queue Status</th>
                  <th className="py-3 px-4">Est. Wait</th>
                  <th className="py-3 px-4 text-right">Triage Priority Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queues.map((q) => (
                  <tr key={q.queue_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-black text-slate-800">#{q.queue_position}</td>
                    <td className="py-3 px-4 font-bold text-medical-700">{q.token_number}</td>
                    <td className="py-3 px-4 text-slate-700">Dr. {q.doctor_name}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{q.patient_name}</td>
                    <td className="py-3 px-4 text-slate-600">{q.appointment_time}</td>
                    <td className="py-3 px-4">
                      <Badge type="priority" value={q.priority_level} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={q.queue_status} />
                    </td>
                    <td className="py-3 px-4 text-slate-600">~{q.estimated_waiting_time} min</td>
                    <td className="py-3 px-4 text-right">
                      {q.queue_status !== 'Completed' && q.queue_status !== 'Cancelled' ? (
                        <select
                          value={q.priority_level}
                          onChange={(e) => handleOverridePriority(q.queue_id, e.target.value)}
                          className="text-[11px] font-semibold py-1 px-2 border border-slate-300 rounded bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-medical-500"
                        >
                          <option value="Normal Priority">Normal</option>
                          <option value="High Priority">High</option>
                          <option value="Emergency">Emergency</option>
                        </select>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Finalized</span>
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
