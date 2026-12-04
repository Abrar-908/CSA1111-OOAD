import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { DashboardOverview } from '../../types';
import {
  Users,
  UserCheck,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Activity,
  HeartPulse,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export const AdminDashboard: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [dailyTrends, setDailyTrends] = useState<any[]>([]);
  const [statusDist, setStatusDist] = useState<any[]>([]);
  const [priorityDist, setPriorityDist] = useState<any[]>([]);
  const [doctorWorkload, setDoctorWorkload] = useState<any[]>([]);
  const [regTrends, setRegTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [overviewRes, apptRes, docRes, regRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/appointments?days=7'),
          api.get('/analytics/doctors'),
          api.get('/analytics/registrations?days=7'),
        ]);

        setOverview(overviewRes.data);
        setDailyTrends(apptRes.data.daily_trends || []);
        setStatusDist(apptRes.data.status_distribution || []);
        setPriorityDist(apptRes.data.priority_distribution || []);
        setDoctorWorkload(docRes.data || []);
        setRegTrends(regRes.data || []);
      } catch (e) {
        console.error('Error fetching analytics:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading analytics dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Hospital Healthcare Analytics</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time hospital operations, queue throughput, appointment distributions, and performance metrics.
        </p>
      </div>

      {/* Overview Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Patients</span>
            <Users className="w-4 h-4 text-medical-500" />
          </div>
          <span className="text-2xl font-black text-slate-800 block mt-2">
            {overview?.total_patients ?? 0}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Active Doctors</span>
            <UserCheck className="w-4 h-4 text-medical-600" />
          </div>
          <span className="text-2xl font-black text-slate-800 block mt-2">
            {overview?.total_doctors ?? 0}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Today's Visits</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <span className="text-2xl font-black text-blue-600 block mt-2">
            {overview?.todays_appointments ?? 0}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Currently Waiting</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-amber-600 block mt-2">
            {overview?.currently_waiting ?? 0}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Avg Wait Time</span>
            <Activity className="w-4 h-4 text-purple-500" />
          </div>
          <span className="text-2xl font-black text-purple-600 block mt-2">
            ~{overview?.avg_waiting_time ?? 0}m
          </span>
        </div>
      </div>

      {/* Row 1: Daily Trends Bar Chart & Status Distribution Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Appointment Statistics (Bar Chart) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 mb-4">
            Daily Appointment Statistics (Past 7 Days)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total" name="Total Scheduled" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelled" name="Cancelled" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Appointment Status Distribution (Pie Chart) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 mb-4">
            Appointment Status Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDist}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }: any) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {statusDist.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Doctor-Wise Appointments & Priority Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Doctor-Wise Workload Bar Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 mb-4">
            Doctor-Wise Total Appointments & Active Queue
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={doctorWorkload} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="doctor_name" type="category" width={110} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total_appointments" name="Total Appointments" fill="#0F2942" radius={[0, 4, 4, 0]} />
                <Bar dataKey="completed_appointments" name="Completed" fill="#10B981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Level Breakdown Pie Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 mb-4">
            Clinical Priority Distribution (Emergency vs High vs Normal)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityDist}
                  dataKey="count"
                  nameKey="priority"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  label={({ name, percent }: any) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {priorityDist.map((entry, index) => (
                    <Cell
                      key={`p-cell-${index}`}
                      fill={
                        entry.priority === 'Emergency'
                          ? '#EF4444'
                          : entry.priority === 'High Priority'
                          ? '#F59E0B'
                          : '#2563EB'
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
