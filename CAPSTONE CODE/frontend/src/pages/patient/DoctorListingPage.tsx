import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Doctor, Specialization } from '../../types';
import { Stethoscope, Search, Calendar, Award, Clock, ArrowRight } from 'lucide-react';

export const DoctorListingPage: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<number | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [docRes, specRes] = await Promise.all([
          api.get('/doctors'),
          api.get('/doctors/specializations'),
        ]);
        setDoctors(docRes.data);
        setSpecializations(specRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, []);

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpec = selectedSpec === '' || doc.specialization_id === Number(selectedSpec);
    const matchesSearch =
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.specialization_name &&
        doc.specialization_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      doc.qualification.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSpec && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Browse Available Doctors</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View medical specialists, clinical credentials, and schedule consultations.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search doctor by name, qualification, or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          />
        </div>

        <div className="w-full sm:w-64">
          <select
            value={selectedSpec}
            onChange={(e) => setSelectedSpec(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
          >
            <option value="">All Specializations ({specializations.length})</option>
            {specializations.map((s) => (
              <option key={s.specialization_id} value={s.specialization_id}>
                {s.specialization_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Doctor Cards Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading doctors directory...</div>
      ) : filteredDoctors.length === 0 ? (
        <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
          No doctors found matching the search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doc) => (
            <div
              key={doc.doctor_id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-medical-600 flex items-center justify-center font-bold">
                    <Stethoscope className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      doc.availability_status === 'Available'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {doc.availability_status}
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-800 mt-3">{doc.name}</h3>
                <span className="text-xs font-semibold text-medical-600 block mt-0.5">
                  {doc.specialization_name}
                </span>

                <div className="mt-4 space-y-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{doc.qualification}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      {doc.experience} Years Exp. | ~{doc.consultation_duration} min per consult
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100">
                <Link
                  to={`/patient/book?doctor_id=${doc.doctor_id}`}
                  className="w-full py-2 px-3 rounded-xl bg-medical-500 hover:bg-medical-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
                >
                  <Calendar className="w-4 h-4" /> Book Appointment
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
