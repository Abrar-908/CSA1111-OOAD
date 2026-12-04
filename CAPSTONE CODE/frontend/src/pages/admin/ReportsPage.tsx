import React, { useState } from 'react';
import api from '../../services/api';
import { FileText, Download, Calendar, Filter, CheckCircle2 } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState('appointments');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleDownloadCSV = async () => {
    setDownloading(true);
    setMessage(null);
    try {
      let url = `/reports/export/csv?report_type=${reportType}`;
      if (startDate) url += `&start_date=${startDate}`;
      if (endDate) url += `&end_date=${endDate}`;

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `hospital_${reportType}_report.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage('CSV report downloaded successfully!');
    } catch (e) {
      alert('Failed to generate CSV report.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    setMessage(null);
    try {
      let url = `/reports/export/pdf?report_type=${reportType}`;
      if (startDate) url += `&start_date=${startDate}`;
      if (endDate) url += `&end_date=${endDate}`;

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `hospital_${reportType}_report.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage('PDF report downloaded successfully!');
    } catch (e) {
      alert('Failed to generate PDF report.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Hospital Reports & Data Export</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Generate structured clinical audit summaries in CSV and PDF formats for academic presentation.
        </p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Export Configuration Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 max-w-2xl">
        <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
          <FileText className="w-4 h-4 text-medical-600" />
          Configure Report Parameters
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Report Dataset
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
            >
              <option value="appointments">Appointments & Consultations Report</option>
              <option value="queue">Queue Performance & Wait-Times Report</option>
              <option value="doctors">Doctor Productivity & Specialization Report</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date (Optional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-medical-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
          <button
            onClick={handleDownloadCSV}
            disabled={downloading}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV Format
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex-1 py-2.5 px-4 rounded-xl bg-navy-800 hover:bg-navy-900 text-white font-semibold text-xs shadow flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export Professional PDF
          </button>
        </div>
      </div>
    </div>
  );
};
