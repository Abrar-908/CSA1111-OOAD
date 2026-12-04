import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { DoctorAvailability } from '../../types';
import { Calendar, Clock, Plus, CheckCircle2, AlertCircle } from 'lucide-react';

export const DoctorAvailabilityPage: React.FC = () => {
  const { user } = useAuth();
  const [availabilities, setAvailabilities] = useState<DoctorAvailability[]>([]);
  const [loading, setLoading] = useState(true);

  // New slot form
  const [availableDate, setAvailableDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState(15);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchAvailability = async () => {
    if (!user?.doctor_id) return;
    try {
      const res = await api.get(`/availability/${user.doctor_id}`);
      setAvailabilities(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, [user?.doctor_id]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.doctor_id) return;
    setSaving(true);
    setMessage(null);

    try {
      await api.post('/availability', {
        doctor_id: user.doctor_id,
        available_date: availableDate,
        start_time: startTime,
        end_time: endTime,
        slot_duration: slotDuration,
        is_available: true,
      });
      setMessage('Availability slot added successfully!');
      fetchAvailability();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to save availability.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (availabilityId: number, currentStatus: boolean) => {
    try {
      await api.put(`/availability/${availabilityId}?is_available=${!currentStatus}`);
      fetchAvailability();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Doctor Availability Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure available consultation dates, working hours, and slot durations.
        </p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Add New Availability Schedule */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
          <Plus className="w-4 h-4 text-medical-600" />
          Add Schedule Window
        </h3>

        <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date
            </label>
            <input
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              value={availableDate}
              onChange={(e) => setAvailableDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Start Time
            </label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              End Time
            </label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="py-2 px-4 rounded-lg bg-medical-500 hover:bg-medical-600 text-white font-semibold text-xs shadow transition disabled:opacity-50"
          >
            {saving ? 'Adding...' : 'Save Window'}
          </button>
        </form>
      </div>

      {/* Current Availability List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-medical-500" />
            Configured Availability Windows
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {availabilities.length} Records
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading schedules...</div>
        ) : availabilities.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">No schedules configured.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Working Hours</th>
                  <th className="py-3 px-4">Slot Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Toggle Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {availabilities.map((av) => (
                  <tr key={av.availability_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-semibold text-slate-800">{av.available_date}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {av.start_time} - {av.end_time}
                    </td>
                    <td className="py-3 px-4 text-slate-600">~{av.slot_duration} minutes</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          av.is_available
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {av.is_available ? 'Active / Open' : 'Closed / Off'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggle(av.availability_id, av.is_available)}
                        className="text-xs font-semibold text-medical-600 hover:text-medical-800"
                      >
                        {av.is_available ? 'Mark Closed' : 'Mark Active'}
                      </button>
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
