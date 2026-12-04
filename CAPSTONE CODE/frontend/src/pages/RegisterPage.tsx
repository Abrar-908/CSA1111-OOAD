import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  User,
  Mail,
  Phone,
  Lock,
  Calendar,
  MapPin,
  HeartPulse,
  AlertCircle,
  Stethoscope,
  ShieldCheck,
  Briefcase,
  Clock,
  Award,
} from 'lucide-react';

interface Specialization {
  specialization_id: number;
  specialization_name: string;
  description?: string;
}

const DEFAULT_SPECIALIZATIONS: Specialization[] = [
  { specialization_id: 1, specialization_name: 'General Medicine' },
  { specialization_id: 2, specialization_name: 'Cardiology' },
  { specialization_id: 3, specialization_name: 'Neurology' },
  { specialization_id: 4, specialization_name: 'Orthopedics' },
  { specialization_id: 5, specialization_name: 'Dermatology' },
  { specialization_id: 6, specialization_name: 'Pediatrics' },
  { specialization_id: 7, specialization_name: 'ENT' },
  { specialization_id: 8, specialization_name: 'Gynecology' },
];

export const RegisterPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Role selector: 'patient' | 'doctor' | 'admin'
  const initialRole = searchParams.get('role');
  const [selectedRole, setSelectedRole] = useState<'patient' | 'doctor' | 'admin'>(
    initialRole === 'doctor' || initialRole === 'admin' ? initialRole : 'patient'
  );

  // Common User Account Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Patient-specific fields
  const [gender, setGender] = useState('Male');
  const [dob, setDob] = useState('1998-05-15');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [address, setAddress] = useState('');

  // Doctor-specific fields
  const [specializations, setSpecializations] = useState<Specialization[]>(DEFAULT_SPECIALIZATIONS);
  const [specializationId, setSpecializationId] = useState<number>(1);
  const [qualification, setQualification] = useState('MBBS, MD');
  const [experience, setExperience] = useState<number>(5);
  const [consultationDuration, setConsultationDuration] = useState<number>(15);
  const [maxDailyAppointments, setMaxDailyAppointments] = useState<number>(20);

  // Admin-specific fields
  const [department, setDepartment] = useState('Hospital Administration');
  const [adminSecurityKey, setAdminSecurityKey] = useState('ADMIN2026');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch live specializations from backend
  useEffect(() => {
    const fetchSpecializations = async () => {
      try {
        const res = await api.get('/doctors/specializations');
        if (Array.isArray(res.data) && res.data.length > 0) {
          setSpecializations(res.data);
          setSpecializationId(res.data[0].specialization_id);
        }
      } catch (err) {
        // Fallback to default specializations if API is pending
        console.warn('Using default specializations list');
      }
    };
    fetchSpecializations();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: any = {
        name,
        email,
        phone,
        password,
        role: selectedRole,
      };

      if (selectedRole === 'patient') {
        payload.gender = gender;
        payload.date_of_birth = dob;
        payload.blood_group = bloodGroup;
        payload.emergency_contact = emergencyContact;
        payload.address = address;
      } else if (selectedRole === 'doctor') {
        payload.specialization_id = Number(specializationId) || 1;
        payload.qualification = qualification;
        payload.experience = Number(experience) || 5;
        payload.consultation_duration = Number(consultationDuration) || 15;
        payload.max_daily_appointments = Number(maxDailyAppointments) || 20;
      } else if (selectedRole === 'admin') {
        // Administrator verification
        if (adminSecurityKey.trim() !== 'ADMIN2026') {
          throw new Error('Invalid Hospital Administrator Security Key. Demo key is: ADMIN2026');
        }
      }

      // 1. Submit Registration
      await api.post('/auth/register', payload);

      // 2. Automatically log in to get auth token and user profile
      const loggedUser = await login(email, password);

      // 3. Navigate directly to the corresponding portal based on actual registered role
      if (loggedUser.role === 'doctor') {
        navigate('/doctor/dashboard');
      } else if (loggedUser.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/patient/dashboard');
      }
    } catch (err: any) {
      console.error('Registration error:', err);
      let errorMsg = 'Registration failed. Please check your details.';
      if (err.response?.data?.detail) {
        const detail = err.response.data.detail;
        if (Array.isArray(detail)) {
          errorMsg = detail.map((d: any) => d.msg || `${d.loc?.slice(-1)[0]}: ${d.type}`).join(', ');
        } else if (typeof detail === 'string') {
          errorMsg = detail;
        } else {
          errorMsg = JSON.stringify(detail);
        }
      } else if (err.response?.status === 500) {
        errorMsg = 'Cannot reach backend server. Please verify that run_backend.bat is running on http://127.0.0.1:8000.';
      } else if (err.code === 'ERR_NETWORK' || !err.response) {
        errorMsg = 'Cannot connect to backend server. Please verify that run_backend.bat is running on http://127.0.0.1:8000.';
      } else if (err.message) {
        errorMsg = err.message;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-medical-500 text-white items-center justify-center shadow-md mb-2">
          {selectedRole === 'doctor' ? (
            <Stethoscope className="w-6 h-6" />
          ) : selectedRole === 'admin' ? (
            <ShieldCheck className="w-6 h-6" />
          ) : (
            <HeartPulse className="w-6 h-6" />
          )}
        </div>
        <h2 className="text-2xl font-black text-navy-800 tracking-tight">
          Create Your MediQueue Account
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Select your portal role below to register and access real-time hospital queue management.
        </p>

        {/* Role Selection Tabs */}
        <div className="grid grid-cols-3 gap-2 mt-5 bg-slate-200/80 p-1.5 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSelectedRole('patient')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'patient'
                ? 'bg-white text-medical-600 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Patient</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('doctor')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'doctor'
                ? 'bg-white text-blue-600 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Doctor</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('admin')}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
              selectedRole === 'admin'
                ? 'bg-white text-purple-600 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin</span>
          </button>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-8">
          {/* Role Banner */}
          <div
            className={`mb-6 p-3 rounded-xl text-xs flex items-center gap-2.5 font-medium border ${
              selectedRole === 'doctor'
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : selectedRole === 'admin'
                ? 'bg-purple-50 text-purple-800 border-purple-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {selectedRole === 'doctor' ? (
              <>
                <Stethoscope className="w-4 h-4 shrink-0 text-blue-600" />
                <span>
                  Registering as a <strong>Doctor</strong>. You will be assigned to a specialization and granted immediate access to the <strong>Doctor Consultation & Queue Portal</strong>.
                </span>
              </>
            ) : selectedRole === 'admin' ? (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0 text-purple-600" />
                <span>
                  Registering as a <strong>Hospital Administrator</strong>. You will have full administrative control over doctors, patients, token queues, and analytical reports.
                </span>
              </>
            ) : (
              <>
                <User className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  Registering as a <strong>Patient</strong>. You can browse specialists, book appointments, and receive live digital queue tokens.
                </span>
              </>
            )}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Common Account Information */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {selectedRole === 'doctor' ? 'Doctor Full Name *' : 'Full Name *'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder={
                    selectedRole === 'doctor'
                      ? 'e.g. Dr. Mohammed Abrar'
                      : 'e.g. Mohammed Abrar Shaik'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="name@hospital.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Role-Specific Form Fields */}

            {/* DOCTOR FIELDS */}
            {selectedRole === 'doctor' && (
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200/80 space-y-4">
                <span className="text-xs font-bold text-blue-900 block flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-blue-600" /> Professional Credentials
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Specialization *
                    </label>
                    <select
                      value={specializationId}
                      onChange={(e) => setSpecializationId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    >
                      {specializations.map((s) => (
                        <option key={s.specialization_id} value={s.specialization_id}>
                          {s.specialization_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Qualifications *
                    </label>
                    <div className="relative">
                      <Award className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. MBBS, MD (Cardiology)"
                        value={qualification}
                        onChange={(e) => setQualification(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Experience (Yrs)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={experience}
                      onChange={(e) => setExperience(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Duration (Mins)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={consultationDuration}
                      onChange={(e) => setConsultationDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Daily Capacity
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={maxDailyAppointments}
                      onChange={(e) => setMaxDailyAppointments(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ADMIN FIELDS */}
            {selectedRole === 'admin' && (
              <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-200/80 space-y-4">
                <span className="text-xs font-bold text-purple-900 block flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-600" /> Administrative Verification
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department / Role
                    </label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Operations & IT Administration"
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-medical-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admin Security Key *
                    </label>
                    <div className="relative">
                      <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={adminSecurityKey}
                        onChange={(e) => setAdminSecurityKey(e.target.value)}
                        placeholder="Demo Key: ADMIN2026"
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                      />
                    </div>
                    <span className="text-[10px] text-purple-700 mt-1 block">
                      Demo Master Key: <strong>ADMIN2026</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* PATIENT FIELDS */}
            {selectedRole === 'patient' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gender *
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    >
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Emergency Contact
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 9876543210 (Kin)"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Residential Address
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Nehru Nagar, Kadapa"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password * (min 6 chars)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2.5 px-4 rounded-xl text-white font-semibold text-sm transition shadow disabled:opacity-50 mt-4 flex items-center justify-center gap-2 ${
                selectedRole === 'doctor'
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : selectedRole === 'admin'
                  ? 'bg-purple-600 hover:bg-purple-700'
                  : 'bg-medical-500 hover:bg-medical-600'
              }`}
            >
              {loading ? (
                'Registering Account...'
              ) : selectedRole === 'doctor' ? (
                <>
                  <Stethoscope className="w-4 h-4" />
                  <span>Register & Open Doctor Portal</span>
                </>
              ) : selectedRole === 'admin' ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Register & Open Admin Console</span>
                </>
              ) : (
                <>
                  <HeartPulse className="w-4 h-4" />
                  <span>Complete Patient Registration</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <span className="text-xs text-slate-500">Already have an account? </span>
            <Link to="/login" className="text-xs font-bold text-medical-600 hover:text-medical-700">
              Sign In to MediQueue
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
