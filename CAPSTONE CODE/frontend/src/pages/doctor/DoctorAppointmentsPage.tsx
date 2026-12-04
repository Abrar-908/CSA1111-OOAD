import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Calendar, Search, Filter } from 'lucide-react';

export const DoctorAppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/appointments?appointment_date=${dateFilter}`);
      setAppointments(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [dateFilter]);

  const filtered = appointments.filter(
    (a) =>
      (a.patient_name && a.patient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (a.token_number && a.token_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (a.reason && a.reason.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Doctor's Assigned Appointments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full clinical roster and daily scheduled patient list.
          </p>
        </div>
      </div>

      {/* Filter and Date Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by patient name, token number, or reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-56 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading appointments...</div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">
            No appointments found for the selected date.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Time Slot</th>
                  <th className="py-3 px-4">Chief Complaint</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <tr key={a.appointment_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-bold text-medical-700">{a.token_number || 'N/A'}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{a.patient_name}</td>
                    <td className="py-3 px-4 text-slate-600">{a.patient_phone}</td>
                    <td className="py-3 px-4 text-slate-700">{a.appointment_time}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{a.reason || 'Routine Visit'}</td>
                    <td className="py-3 px-4">
                      <Badge type="priority" value={a.priority_level} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={a.appointment_status} />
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
