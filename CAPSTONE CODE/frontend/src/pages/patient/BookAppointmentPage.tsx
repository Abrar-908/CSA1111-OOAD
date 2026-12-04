import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Doctor, Specialization, PriorityLevel } from '../../types';
import { Calendar, Clock, AlertTriangle, CheckCircle, ArrowRight, ShieldAlert } from 'lucide-react';

export const BookAppointmentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);

  const [selectedSpec, setSelectedSpec] = useState<number | ''>('');
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | ''>('');
  const [appointmentDate, setAppointmentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedTime, setSelectedTime] = useState<string>('09:30');
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevel>('Normal Priority');
  const [reason, setReason] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<any>(null);

  useEffect(() => {
    const initData = async () => {
      try {
        const [docRes, specRes] = await Promise.all([
          api.get('/doctors'),
          api.get('/doctors/specializations'),
        ]);
        setDoctors(docRes.data);
        setSpecializations(specRes.data);

        const queryDocId = searchParams.get('doctor_id');
        if (queryDocId) {
          const docIdNum = Number(queryDocId);
          setSelectedDoctorId(docIdNum);
          const found = docRes.data.find((d: Doctor) => d.doctor_id === docIdNum);
          if (found) setSelectedSpec(found.specialization_id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    initData();
  }, [searchParams]);

  const filteredDoctors = selectedSpec
    ? doctors.filter((d) => d.specialization_id === Number(selectedSpec))
    : doctors;

  // Generate available time slots from 09:00 to 16:30
  const availableSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
  ];

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedDoctorId) {
      setError('Please choose a doctor.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        doctor_id: Number(selectedDoctorId),
        appointment_date: appointmentDate,
        appointment_time: selectedTime,
        priority_level: priorityLevel,
        reason: reason || 'Routine consultation',
      };

      const res = await api.post('/appointments', payload);
      setBookingSuccess(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Booking failed. The doctor may have reached capacity or this slot is taken.');
    } finally {
      setLoading(false);
    }
  };

  const selectedDoctorObj = doctors.find((d) => d.doctor_id === Number(selectedDoctorId));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Smart Appointment Booking</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Select specialization, doctor, and time slot. Automatic token & queue position allocated instantly.
        </p>
      </div>

      {bookingSuccess ? (
        <div className="bg-white rounded-2xl p-8 border-2 border-emerald-400 shadow-md text-center space-y-5 animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
              Appointment Confirmed Successfully!
            </span>
            <h2 className="text-3xl font-black text-navy-800 mt-1">
              Token Number: {bookingSuccess.token_number}
            </h2>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 max-w-md mx-auto text-xs text-left space-y-2 border border-slate-200">
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Doctor:</span>
              <span className="font-bold text-slate-800">Dr. {bookingSuccess.doctor_name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Specialization:</span>
              <span className="font-semibold text-slate-800">{bookingSuccess.specialization_name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Scheduled Date & Time:</span>
              <span className="font-semibold text-slate-800">
                {bookingSuccess.appointment_date} at {bookingSuccess.appointment_time}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200">
              <span className="text-slate-500">Priority Level:</span>
              <span className="font-semibold text-medical-700">{bookingSuccess.priority_level}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Initial Queue Position:</span>
              <span className="font-bold text-navy-800">#{bookingSuccess.queue_position}</span>
            </div>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => navigate('/patient/live-queue')}
              className="px-5 py-2.5 rounded-xl bg-medical-500 hover:bg-medical-600 text-white font-semibold text-xs shadow flex items-center gap-2"
            >
              Track Live Queue <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setBookingSuccess(null)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50"
            >
              Book Another
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleBook} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Specialization Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Medical Specialization
            </label>
            <select
              value={selectedSpec}
              onChange={(e) => {
                setSelectedSpec(e.target.value === '' ? '' : Number(e.target.value));
                setSelectedDoctorId('');
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            >
              <option value="">-- Select Medical Department --</option>
              {specializations.map((s) => (
                <option key={s.specialization_id} value={s.specialization_id}>
                  {s.specialization_name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Doctor Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              2. Select Doctor *
            </label>
            <select
              required
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            >
              <option value="">-- Choose Doctor --</option>
              {filteredDoctors.map((doc) => (
                <option key={doc.doctor_id} value={doc.doctor_id}>
                  {doc.name} — {doc.specialization_name} ({doc.qualification}, {doc.experience} yrs exp)
                </option>
              ))}
            </select>
            {selectedDoctorObj && (
              <p className="text-[11px] text-slate-500 mt-1">
                Max Daily Capacity: {selectedDoctorObj.max_daily_appointments} | Avg Consult Duration: ~{selectedDoctorObj.consultation_duration} mins
              </p>
            )}
          </div>

          {/* 3. Date Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                3. Appointment Date *
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinical Priority Tier *
              </label>
              <select
                value={priorityLevel}
                onChange={(e) => setPriorityLevel(e.target.value as PriorityLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
              >
                <option value="Normal Priority">Normal Priority (Standard Routine)</option>
                <option value="High Priority">High Priority (Severe Symptoms)</option>
                <option value="Emergency">Emergency (Immediate Clinical Attention)</option>
              </select>
            </div>
          </div>

          {/* 4. Time Slot Grid */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              4. Choose Available Time Slot *
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
              {availableSlots.map((slot) => (
                <button
                  type="button"
                  key={slot}
                  onClick={() => setSelectedTime(slot)}
                  className={`py-2 px-1 text-xs font-semibold rounded-lg border transition ${
                    selectedTime === slot
                      ? 'bg-medical-500 text-white border-medical-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Clinical Reason / Symptoms */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              5. Chief Complaint / Reason for Visit
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Fever for 3 days, headaches, joint pain..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-medical-500 hover:bg-medical-600 text-white font-bold text-sm shadow transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Confirming with Doctor Schedule...' : 'Confirm Appointment & Generate Token'}
          </button>
        </form>
      )}
    </div>
  );
};
