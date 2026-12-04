import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Appointment, Doctor } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Calendar, Search, Filter } from 'lucide-react';

export const AppointmentManagementPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      let url = '/appointments?';
      if (selectedDoctor) url += `doctor_id=${selectedDoctor}&`;
      if (statusFilter) url += `status_filter=${statusFilter}&`;
      if (dateFilter) url += `appointment_date=${dateFilter}&`;

      const [apptRes, docRes] = await Promise.all([
        api.get(url),
        api.get('/doctors'),
      ]);
      setAppointments(apptRes.data);
      setDoctors(docRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [selectedDoctor, statusFilter, dateFilter]);

  const filtered = appointments.filter(
    (a) =>
      (a.patient_name && a.patient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (a.doctor_name && a.doctor_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (a.token_number && a.token_number.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Master Appointment Manager</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Hospital-wide appointments oversight, token verifications, and clinical status tracking.
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          Total Records: {appointments.length}
        </span>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search patient, doctor, token..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>

        <div>
          <select
            value={selectedDoctor}
            onChange={(e) => setSelectedDoctor(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          >
            <option value="">All Doctors ({doctors.length})</option>
            {doctors.map((d) => (
              <option key={d.doctor_id} value={d.doctor_id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Master Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading appointments...</div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">No appointment records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Triage Priority</th>
                  <th className="py-3 px-4">Appointment Status</th>
                  <th className="py-3 px-4">Queue Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <tr key={a.appointment_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-bold text-medical-700">
                      {a.token_number || 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{a.patient_name}</td>
                    <td className="py-3 px-4 text-slate-700">Dr. {a.doctor_name}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {a.appointment_date} at {a.appointment_time}
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="priority" value={a.priority_level} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={a.appointment_status} />
                    </td>
                    <td className="py-3 px-4">
                      <Badge type="status" value={a.consultation_status} />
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
