import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';

import { AppLayout } from './layouts/AppLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Public Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Patient Pages
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { DoctorListingPage } from './pages/patient/DoctorListingPage';
import { BookAppointmentPage } from './pages/patient/BookAppointmentPage';
import { LiveQueuePage } from './pages/patient/LiveQueuePage';
import { AppointmentHistoryPage } from './pages/patient/AppointmentHistoryPage';
import { PatientProfilePage } from './pages/patient/PatientProfilePage';

// Doctor Pages
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorQueuePage } from './pages/doctor/DoctorQueuePage';
import { DoctorAppointmentsPage } from './pages/doctor/DoctorAppointmentsPage';
import { DoctorAvailabilityPage } from './pages/doctor/DoctorAvailabilityPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { PatientManagementPage } from './pages/admin/PatientManagementPage';
import { DoctorManagementPage } from './pages/admin/DoctorManagementPage';
import { AppointmentManagementPage } from './pages/admin/AppointmentManagementPage';
import { QueueManagementPage } from './pages/admin/QueueManagementPage';
import { ReportsPage } from './pages/admin/ReportsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* Public Entry Points */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated Application Shell */}
            <Route element={<AppLayout />}>
              {/* Patient Role Routes */}
              <Route element={<ProtectedRoute allowedRoles={['patient', 'admin']} />}>
                <Route path="/patient/dashboard" element={<PatientDashboard />} />
                <Route path="/patient/doctors" element={<DoctorListingPage />} />
                <Route path="/patient/book" element={<BookAppointmentPage />} />
                <Route path="/patient/live-queue" element={<LiveQueuePage />} />
                <Route path="/patient/history" element={<AppointmentHistoryPage />} />
                <Route path="/patient/profile" element={<PatientProfilePage />} />
              </Route>

              {/* Doctor Role Routes */}
              <Route element={<ProtectedRoute allowedRoles={['doctor', 'admin']} />}>
                <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                <Route path="/doctor/queue" element={<DoctorQueuePage />} />
                <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
                <Route path="/doctor/availability" element={<DoctorAvailabilityPage />} />
              </Route>

              {/* Admin Role Routes */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/patients" element={<PatientManagementPage />} />
                <Route path="/admin/doctors" element={<DoctorManagementPage />} />
                <Route path="/admin/appointments" element={<AppointmentManagementPage />} />
                <Route path="/admin/queue" element={<QueueManagementPage />} />
                <Route path="/admin/reports" element={<ReportsPage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
