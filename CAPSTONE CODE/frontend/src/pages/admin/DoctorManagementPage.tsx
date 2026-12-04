import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Doctor, Specialization } from '../../types';
import { UserCheck, Plus, Search, Stethoscope, CheckCircle2, AlertCircle } from 'lucide-react';

export const DoctorManagementPage: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Add Doctor Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    email: '',
    password: 'Hospital@123',
    phone: '',
    specialization_id: 1,
    qualification: 'MBBS, MD',
    experience: 5,
    consultation_duration: 15,
    max_daily_appointments: 20,
    availability_status: 'Available',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchDoctorsAndSpecs = async () => {
    try {
      const [dRes, sRes] = await Promise.all([
        api.get('/doctors'),
        api.get('/doctors/specializations'),
      ]);
      setDoctors(dRes.data);
      setSpecializations(sRes.data);
      if (sRes.data.length > 0) {
        setNewDoctor((prev) => ({ ...prev, specialization_id: sRes.data[0].specialization_id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorsAndSpecs();
  }, []);

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);
    try {
      await api.post('/doctors', newDoctor);
      setMessage(`Dr. ${newDoctor.name} added successfully!`);
      setShowAddModal(false);
      setNewDoctor({
        name: '',
        email: '',
        password: 'Hospital@123',
        phone: '',
        specialization_id: specializations[0]?.specialization_id || 1,
        qualification: 'MBBS, MD',
        experience: 5,
        consultation_duration: 15,
        max_daily_appointments: 20,
        availability_status: 'Available',
      });
      fetchDoctorsAndSpecs();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to add doctor.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeactivate = async (doctorId: number) => {
    if (!confirm('Are you sure you want to deactivate this doctor?')) return;
    try {
      await api.delete(`/doctors/${doctorId}`);
      setMessage('Doctor deactivated.');
      fetchDoctorsAndSpecs();
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.specialization_name && d.specialization_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Doctor Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Add doctors, manage specializations, set daily appointment caps, and monitor clinical statuses.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white rounded-xl text-xs font-semibold shadow transition flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add New Doctor
        </button>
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
            placeholder="Search doctor by name, department, or qualification..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Add Doctor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-800 text-sm">Add New Medical Doctor</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDoctor} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Dr. John Smith"
                    value={newDoctor.name}
                    onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="doctor@hospital.com"
                    value={newDoctor.email}
                    onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 9876543210"
                    value={newDoctor.phone}
                    onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization *
                  </label>
                  <select
                    value={newDoctor.specialization_id}
                    onChange={(e) =>
                      setNewDoctor({ ...newDoctor, specialization_id: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  >
                    {specializations.map((s) => (
                      <option key={s.specialization_id} value={s.specialization_id}>
                        {s.specialization_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualifications *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="MBBS, MD, DM"
                    value={newDoctor.qualification}
                    onChange={(e) =>
                      setNewDoctor({ ...newDoctor, qualification: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newDoctor.experience}
                    onChange={(e) =>
                      setNewDoctor({ ...newDoctor, experience: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Consult Duration (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={newDoctor.consultation_duration}
                    onChange={(e) =>
                      setNewDoctor({
                        ...newDoctor,
                        consultation_duration: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max Daily Appointments
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newDoctor.max_daily_appointments}
                    onChange={(e) =>
                      setNewDoctor({
                        ...newDoctor,
                        max_daily_appointments: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg bg-medical-500 text-white text-xs font-bold hover:bg-medical-600 shadow-xs"
                >
                  {actionLoading ? 'Saving...' : 'Add Doctor Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doctors Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-400">Loading doctor profiles...</div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">No doctor records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Qualifications</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Daily Cap</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((d) => (
                  <tr key={d.doctor_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">{d.name}</div>
                      <div className="text-[10px] text-slate-400">{d.email}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-medical-700">
                      {d.specialization_name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{d.qualification}</td>
                    <td className="py-3 px-4 text-slate-600">{d.experience} Years</td>
                    <td className="py-3 px-4 text-slate-600">{d.max_daily_appointments} patients</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          d.is_active && d.availability_status === 'Available'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {d.is_active ? d.availability_status : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {d.is_active && (
                        <button
                          onClick={() => handleDeactivate(d.doctor_id)}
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
    </div>
  );
};
