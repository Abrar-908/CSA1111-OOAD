import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Activity, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Hospital@123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'patient') navigate('/patient/dashboard');
      else if (user.role === 'doctor') navigate('/doctor/dashboard');
      else if (user.role === 'admin') navigate('/admin/dashboard');
      else navigate('/');
    } catch (err: any) {
      let errorMsg = 'Invalid email or password. Please try again.';
      if (err.response?.data?.detail) {
        const detail = err.response.data.detail;
        if (Array.isArray(detail)) {
          errorMsg = detail.map((d: any) => d.msg || `${d.loc?.slice(-1)[0]}: ${d.type}`).join(', ');
        } else if (typeof detail === 'string') {
          errorMsg = detail;
        }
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

  const handleFillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Hospital@123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex w-12 h-12 rounded-xl bg-medical-500 text-white items-center justify-center shadow-md mb-3">
          <Activity className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-navy-800 tracking-tight">
          Sign In to MediQueue Pro
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Hospital Appointment & Patient Queue Management System
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10">
          {/* Quick Demo Credential Selectors */}
          <div className="mb-6 p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl">
            <span className="text-[11px] font-semibold text-medical-700 block mb-2 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Demo Accounts (Password: Hospital@123)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleFillDemo('patient@hospital.com')}
                className="py-1 px-2 text-[11px] font-semibold rounded bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50 transition shadow-xs text-center"
              >
                Patient
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('doctor@hospital.com')}
                className="py-1 px-2 text-[11px] font-semibold rounded bg-white text-blue-700 border border-blue-300 hover:bg-blue-50 transition shadow-xs text-center"
              >
                Doctor
              </button>
              <button
                type="button"
                onClick={() => handleFillDemo('admin@hospital.com')}
                className="py-1 px-2 text-[11px] font-semibold rounded bg-white text-purple-700 border border-purple-300 hover:bg-purple-50 transition shadow-xs text-center"
              >
                Admin
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. patient@hospital.com"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-medical-500 text-white font-semibold text-sm hover:bg-medical-600 transition shadow flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <span className="text-xs text-slate-500">Need an account? </span>
            <Link to="/register" className="text-xs font-bold text-medical-600 hover:text-medical-700">
              Register here (Patient, Doctor, or Admin)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
