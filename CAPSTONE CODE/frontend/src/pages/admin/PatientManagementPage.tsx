import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Patient } from '../../types';
import { Users, Search, UserX, Phone, Mail, MapPin, HeartPulse, AlertCircle, CheckCircle2 } from 'lucide-react';

export const PatientManagementPage: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchPatients = async () => {
    try {
      const res = await api.get('/patients');
      setPatients(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleDeactivate = async (patientId: number) => {
    if (!confirm('Are you sure you want to deactivate this patient account?')) return;
    try {
      await api.delete(`/patients/${patientId}`);
      setMessage('Patient account deactivated.');
      fetchPatients();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to deactivate patient.');
    }
  };

  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Patient Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Administer patient records, demographic profiles, and account statuses.
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-medical-700 border border-blue-200">
          Total Registered Patients: {patients.length}
        </span>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by patient name, email, or phone number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Patients Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading patient records...</div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">No patient records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Patient ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Gender & Blood</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.patient_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-bold text-navy-800">P-{p.patient_id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.name}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{p.phone}</div>
                      <div className="text-[10px] text-slate-400">{p.email}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.gender} | <span className="font-bold text-red-600">{p.blood_group || 'N/A'}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{p.address || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedPatient(p)}
                        className="text-xs font-semibold text-medical-600 hover:text-medical-800"
                      >
                        View Details
                      </button>
                      {p.is_active && (
                        <button
                          onClick={() => handleDeactivate(p.patient_id)}
                          className="text-xs font-semibold text-red-600 hover:text-red-800"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-800 text-sm">
                Patient Profile: P-{selectedPatient.patient_id}
              </h3>
              <button
                onClick={() => setSelectedPatient(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Name:</span>
                <span className="font-bold text-slate-800">{selectedPatient.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Email:</span>
                <span className="text-slate-700">{selectedPatient.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Phone:</span>
                <span className="text-slate-700">{selectedPatient.phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Gender & DOB:</span>
                <span className="text-slate-700">
                  {selectedPatient.gender} ({selectedPatient.date_of_birth || 'N/A'})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Blood Group:</span>
                <span className="font-bold text-red-600">{selectedPatient.blood_group}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Emergency Contact:</span>
                <span className="text-slate-700">{selectedPatient.emergency_contact || 'N/A'}</span>
              </div>
              <div className="py-1">
                <span className="text-slate-500 block mb-0.5">Address:</span>
                <span className="text-slate-700">{selectedPatient.address || 'N/A'}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedPatient(null)}
              className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
