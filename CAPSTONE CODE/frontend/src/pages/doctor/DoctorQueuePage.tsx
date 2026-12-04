import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useQueueWebSocket } from '../../hooks/useQueueWebSocket';
import { QueueEntry, PriorityLevel } from '../../types';
import { Badge } from '../../components/common/Badge';
import {
  Activity,
  Radio,
  PhoneCall,
  Play,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  FileEdit,
  ShieldAlert,
  User,
  Clock,
} from 'lucide-react';

export const DoctorQueuePage: React.FC = () => {
  const { user } = useAuth();
  const [queueList, setQueueList] = useState<QueueEntry[]>([]);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Consultation completion state
  const [completingQueueItem, setCompletingQueueItem] = useState<QueueEntry | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchDoctorQueue = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const docParam = user?.doctor_id ? `&doctor_id=${user.doctor_id}` : '';
      const res = await api.get(`/queue?target_date=${todayStr}${docParam}`);
      setQueueList(res.data);
      const serving = res.data.find(
        (q: QueueEntry) => q.queue_status === 'Called' || q.queue_status === 'In Consultation'
      );
      setCurrentToken(serving ? serving.token_number : null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorQueue();
  }, []);

  // Real-time WebSocket connection
  const { isConnected } = useQueueWebSocket({
    doctorId: user?.doctor_id,
    onQueueUpdate: (newQueue, currentServing) => {
      setQueueList(newQueue);
      if (currentServing) setCurrentToken(currentServing);
    },
  });

  // Call Next Patient
  const handleCallPatient = async (queueId: number) => {
    setActionLoading(true);
    setMessage(null);
    try {
      const res = await api.put(`/queue/${queueId}/call`);
      setMessage(`Patient ${res.data.token_number} called to consultation room.`);
      fetchDoctorQueue();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to call patient.');
    } finally {
      setActionLoading(false);
    }
  };

  // Start Consultation
  const handleStartConsultation = async (queueId: number) => {
    setActionLoading(true);
    setMessage(null);
    try {
      const res = await api.put(`/queue/${queueId}/start`);
      setMessage(`Consultation started for Token ${res.data.token_number}.`);
      fetchDoctorQueue();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to start consultation.');
    } finally {
      setActionLoading(false);
    }
  };

  // Complete Consultation
  const handleCompleteConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingQueueItem) return;
    setActionLoading(true);
    try {
      await api.put(`/queue/${completingQueueItem.queue_id}/complete`, {
        diagnosis,
        prescription,
        notes,
      });
      setMessage(`Consultation for ${completingQueueItem.token_number} marked completed.`);
      setCompletingQueueItem(null);
      setDiagnosis('');
      setPrescription('');
      setNotes('');
      fetchDoctorQueue();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to complete consultation.');
    } finally {
      setActionLoading(false);
    }
  };

  // Authorized Priority Change (Triage)
  const handlePriorityChange = async (queueId: number, newPriority: string) => {
    try {
      await api.put(`/queue/${queueId}/priority`, { priority_level: newPriority });
      setMessage(`Priority changed to ${newPriority}. Queue automatically resequenced.`);
      fetchDoctorQueue();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to update priority.');
    }
  };

  const currentlyServingItem = queueList.find(
    (q) => q.queue_status === 'Called' || q.queue_status === 'In Consultation'
  );

  return (
    <div className="space-y-6">
      {/* Top Header with Live WS connection badge */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Doctor Consultation & Queue Console</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage consultations, advance queue tokens, and triage emergency patients.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isConnected
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                : 'bg-amber-50 text-amber-700 border border-amber-300'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${isConnected ? 'animate-pulse text-emerald-600' : ''}`} />
            {isConnected ? 'Live WebSocket Active' : 'Connecting WebSocket...'}
          </span>
          <button
            onClick={fetchDoctorQueue}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Active Consultation Spotlight Card */}
      {currentlyServingItem ? (
        <div className="bg-gradient-to-r from-blue-900 to-navy-900 rounded-2xl p-6 text-white shadow-md border-2 border-medical-500">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-medical-300 block">
                Patient In Consultation Room
              </span>
              <h2 className="text-2xl font-extrabold mt-0.5">
                Token {currentlyServingItem.token_number} — {currentlyServingItem.patient_name}
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-300 mt-1">
                <span>Appointment: {currentlyServingItem.appointment_time}</span>
                <span>•</span>
                <Badge type="priority" value={currentlyServingItem.priority_level} />
                <span>•</span>
                <span className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded text-xs border border-purple-400/30">
                  {currentlyServingItem.queue_status}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentlyServingItem.queue_status === 'Called' && (
                <button
                  onClick={() => handleStartConsultation(currentlyServingItem.queue_id)}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5"
                >
                  <Play className="w-4 h-4" /> Start Consultation
                </button>
              )}

              <button
                onClick={() => setCompletingQueueItem(currentlyServingItem)}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" /> Complete Consultation
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-100 rounded-2xl p-6 text-center border border-slate-200">
          <span className="text-xs font-bold text-slate-600 block">No Patient In Consultation Room</span>
          <p className="text-xs text-slate-500 mt-1">
            Click "Call Patient" on the next waiting patient below to summon them into the room.
          </p>
        </div>
      )}

      {/* Complete Consultation Modal */}
      {completingQueueItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <FileEdit className="w-5 h-5 text-medical-600" />
              <div>
                <h3 className="font-bold text-slate-800 text-sm">
                  Complete Consultation: Token {completingQueueItem.token_number}
                </h3>
                <span className="text-xs text-slate-500">
                  Patient: {completingQueueItem.patient_name}
                </span>
              </div>
            </div>

            <form onSubmit={handleCompleteConsultation} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Diagnosis
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acute Bronchitis, Mild Hypertension..."
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prescription / Medications
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Paracetamol 500mg TDS x 3 days..."
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Notes & Follow-up Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Review after 1 week if symptoms persist..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCompletingQueueItem(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs"
                >
                  {actionLoading ? 'Saving...' : 'Finalize & Advance Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Queue Management Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-medical-500" />
              Patient Queue Sequence (Priority + FCFS)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Ordered by: Emergency Tier &gt; High Priority &gt; Normal Priority (FCFS within tier)
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
            {queueList.length} Total Patients
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading queue...</div>
        ) : queueList.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">No appointments in queue today.</div>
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
                  <th className="py-3 px-4">Triage Priority</th>
                  <th className="py-3 px-4 text-right">Consultation Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queueList.map((q) => {
                  const isServing = q.queue_status === 'Called' || q.queue_status === 'In Consultation';
                  const isCompleted = q.queue_status === 'Completed' || q.queue_status === 'Cancelled';
                  return (
                    <tr
                      key={q.queue_id}
                      className={`transition ${
                        isServing
                          ? 'bg-purple-50/80 font-bold border-l-4 border-purple-500'
                          : isCompleted
                          ? 'bg-slate-50/50 text-slate-400 opacity-70'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-black text-slate-800">#{q.queue_position}</td>
                      <td className="py-3 px-4 font-bold text-medical-700">{q.token_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{q.patient_name}</td>
                      <td className="py-3 px-4 text-slate-600">{q.appointment_time}</td>
                      <td className="py-3 px-4">
                        <Badge type="priority" value={q.priority_level} />
                      </td>
                      <td className="py-3 px-4">
                        <Badge type="status" value={q.queue_status} />
                      </td>
                      <td className="py-3 px-4">
                        {!isCompleted && (
                          <select
                            value={q.priority_level}
                            onChange={(e) => handlePriorityChange(q.queue_id, e.target.value)}
                            className="text-[11px] font-semibold py-1 px-1.5 border border-slate-200 rounded bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-medical-500"
                          >
                            <option value="Normal Priority">Normal</option>
                            <option value="High Priority">High</option>
                            <option value="Emergency">Emergency</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isCompleted && (
                          <div className="flex items-center justify-end gap-1.5">
                            {q.queue_status === 'Waiting' && (
                              <button
                                onClick={() => handleCallPatient(q.queue_id)}
                                disabled={actionLoading}
                                className="px-2.5 py-1 rounded bg-purple-600 text-white font-semibold text-[11px] hover:bg-purple-700 transition flex items-center gap-1 shadow-xs"
                              >
                                <PhoneCall className="w-3 h-3" /> Call Patient
                              </button>
                            )}

                            {q.queue_status === 'Called' && (
                              <button
                                onClick={() => handleStartConsultation(q.queue_id)}
                                disabled={actionLoading}
                                className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold text-[11px] hover:bg-blue-700 transition flex items-center gap-1 shadow-xs"
                              >
                                <Play className="w-3 h-3" /> Start
                              </button>
                            )}

                            {isServing && (
                              <button
                                onClick={() => setCompletingQueueItem(q)}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-700 transition flex items-center gap-1 shadow-xs"
                              >
                                <CheckCircle className="w-3 h-3" /> Complete
                              </button>
                            )}
                          </div>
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
