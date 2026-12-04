import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useQueueWebSocket } from '../../hooks/useQueueWebSocket';
import { QueueEntry, Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';
import {
  Clock,
  Activity,
  Radio,
  CheckCircle,
  AlertTriangle,
  User,
  Stethoscope,
  RefreshCw,
  Info,
} from 'lucide-react';

export const LiveQueuePage: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedApptId, setSelectedApptId] = useState<number | null>(null);
  const [activeQueue, setActiveQueue] = useState<QueueEntry | null>(null);
  const [doctorQueueList, setDoctorQueueList] = useState<QueueEntry[]>([]);
  const [currentTokenServed, setCurrentTokenServed] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch today's patient appointments
  const fetchPatientAppointments = async () => {
    try {
      const res = await api.get('/appointments');
      const todayStr = new Date().toISOString().split('T')[0];
      const todayAppts = res.data.filter(
        (a: Appointment) =>
          a.appointment_date === todayStr &&
          ['Waiting', 'Called', 'In Consultation'].includes(a.consultation_status)
      );
      setAppointments(todayAppts);
      if (todayAppts.length > 0 && !selectedApptId) {
        setSelectedApptId(todayAppts[0].appointment_id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientAppointments();
  }, []);

  const selectedAppt = appointments.find((a) => a.appointment_id === selectedApptId);

  // Fetch live queue details when appointment selection changes
  const fetchQueueDetails = async () => {
    if (!selectedAppt || !selectedAppt.token_number) return;
    try {
      const qRes = await api.get(`/queue/${selectedAppt.token_number}`);
      setActiveQueue(qRes.data);

      // Fetch all tokens in this doctor's queue today
      const docQRes = await api.get(
        `/queue?doctor_id=${selectedAppt.doctor_id}&target_date=${selectedAppt.appointment_date}`
      );
      setDoctorQueueList(docQRes.data);

      const serving = docQRes.data.find(
        (q: QueueEntry) => q.queue_status === 'Called' || q.queue_status === 'In Consultation'
      );
      setCurrentTokenServed(serving ? serving.token_number : null);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchQueueDetails();
  }, [selectedApptId, selectedAppt?.token_number]);

  // Real-time WebSocket connection to receive instant queue state updates without page refresh
  const { isConnected } = useQueueWebSocket({
    doctorId: selectedAppt?.doctor_id,
    userId: user?.id,
    onQueueUpdate: (newQueueList, currentServingToken) => {
      setDoctorQueueList(newQueueList);
      if (currentServingToken) setCurrentTokenServed(currentServingToken);

      // Update patient's own queue entry from list
      if (selectedAppt?.token_number) {
        const myItem = newQueueList.find((q) => q.token_number === selectedAppt.token_number);
        if (myItem) {
          setActiveQueue(myItem);
        }
      }
    },
  });

  return (
    <div className="space-y-6">
      {/* Header with WebSocket Connection Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Live Real-Time Queue Tracker</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time hospital queue position updates powered by WebSockets.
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
            {isConnected ? 'Live WebSocket Connected' : 'Connecting to Live Queue...'}
          </span>
          <button
            onClick={fetchQueueDetails}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs"
            title="Refresh Manually"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">Loading queue status...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">No Active Appointments Today</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You do not currently have any waiting consultations scheduled for today. Book an appointment to track your live token.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Multiple Appointments Selector (if patient booked more than one doctor today) */}
          {appointments.length > 1 && (
            <div className="flex gap-2 border-b border-slate-200 pb-2">
              {appointments.map((a) => (
                <button
                  key={a.appointment_id}
                  onClick={() => setSelectedApptId(a.appointment_id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    selectedApptId === a.appointment_id
                      ? 'bg-medical-500 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Token {a.token_number} — Dr. {a.doctor_name}
                </button>
              ))}
            </div>
          )}

          {/* Primary Live Queue Metrics Display */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="text-xs font-bold text-medical-600 uppercase tracking-wider block">
                  Assigned Consultation
                </span>
                <h2 className="text-xl font-bold text-navy-800 mt-0.5">
                  Dr. {selectedAppt?.doctor_name} ({selectedAppt?.specialization_name})
                </h2>
                <span className="text-xs text-slate-500">
                  Scheduled Slot: {selectedAppt?.appointment_time}
                </span>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block">Priority Classification</span>
                <div className="mt-1">
                  <Badge type="priority" value={selectedAppt?.priority_level || 'Normal Priority'} />
                </div>
              </div>
            </div>

            {/* Big Status Metric Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Box 1: Your Token */}
              <div className="bg-blue-50/80 rounded-xl p-4 border border-blue-200 text-center">
                <span className="text-xs font-semibold text-medical-700 block">Your Token</span>
                <span className="text-4xl font-black text-navy-800 tracking-tight block mt-1">
                  {selectedAppt?.token_number}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Status: <Badge type="status" value={activeQueue?.queue_status || 'Waiting'} />
                </span>
              </div>

              {/* Box 2: Currently Serving Token */}
              <div className="bg-purple-50/80 rounded-xl p-4 border border-purple-200 text-center">
                <span className="text-xs font-semibold text-purple-700 block">Now Serving</span>
                <span className="text-4xl font-black text-purple-900 tracking-tight block mt-1">
                  {currentTokenServed || 'None'}
                </span>
                <span className="text-[11px] text-purple-600 mt-1 block animate-pulse">
                  {currentTokenServed ? 'In Consultation Room' : 'Doctor preparing'}
                </span>
              </div>

              {/* Box 3: Patients Ahead & Queue Position */}
              <div className="bg-emerald-50/80 rounded-xl p-4 border border-emerald-200 text-center">
                <span className="text-xs font-semibold text-emerald-700 block">Queue Position</span>
                <span className="text-4xl font-black text-emerald-900 tracking-tight block mt-1">
                  #{activeQueue?.queue_position ?? '-'}
                </span>
                <span className="text-[11px] text-slate-600 mt-1 block">
                  {Math.max(0, (activeQueue?.queue_position || 1) - 1)} patient(s) ahead of you
                </span>
              </div>

              {/* Box 4: Estimated Waiting Time */}
              <div className="bg-amber-50/80 rounded-xl p-4 border border-amber-200 text-center">
                <span className="text-xs font-semibold text-amber-700 block">Estimated Wait Time</span>
                <span className="text-4xl font-black text-amber-900 tracking-tight block mt-1">
                  ~{activeQueue?.estimated_waiting_time ?? 0}m
                </span>
                <span className="text-[11px] text-amber-700 mt-1 block">
                  Approx. calculation (non-binding)
                </span>
              </div>
            </div>

            {/* Alert banner if token is called */}
            {activeQueue?.queue_status === 'Called' && (
              <div className="p-4 bg-purple-100 border-2 border-purple-400 rounded-xl text-purple-900 flex items-center gap-3 animate-pulse">
                <Activity className="w-6 h-6 text-purple-700 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm">Your Token Has Been Called!</h4>
                  <p className="text-xs mt-0.5">
                    Please proceed to Dr. {selectedAppt?.doctor_name}'s consultation room immediately.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Full Doctor Queue Stream Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-medical-500" />
                  Live Queue Sequence for Dr. {selectedAppt?.doctor_name}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Priority Queue Algorithm: Emergency cases are triaged ahead of High & Normal priority cases.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600">
                {doctorQueueList.length} Active in Queue
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Pos</th>
                    <th className="py-3 px-4">Token</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Appointment Time</th>
                    <th className="py-3 px-4">Triage Priority</th>
                    <th className="py-3 px-4">Live Status</th>
                    <th className="py-3 px-4">Est. Wait</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctorQueueList.map((q) => {
                    const isMyToken = q.token_number === selectedAppt?.token_number;
                    return (
                      <tr
                        key={q.queue_id}
                        className={`transition ${
                          isMyToken
                            ? 'bg-blue-50/90 font-bold border-l-4 border-medical-500'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-black text-slate-800">
                          #{q.queue_position}
                        </td>
                        <td className="py-3 px-4 font-bold text-medical-700">
                          {q.token_number} {isMyToken && '(YOU)'}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {isMyToken ? user?.name : q.patient_name || 'Patient'}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {q.appointment_time}
                        </td>
                        <td className="py-3 px-4">
                          <Badge type="priority" value={q.priority_level} />
                        </td>
                        <td className="py-3 px-4">
                          <Badge type="status" value={q.queue_status} />
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          ~{q.estimated_waiting_time} min
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
