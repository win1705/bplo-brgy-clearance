import { useState, useEffect } from 'react';
import { Printer, RotateCcw, History, FileText, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from './lib/supabase';
import { BARANGAYS, PAPER_SIZES } from './config/barangays';
import ClearanceCertificate from './components/ClearanceCertificate';

const getToday = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
  control_no: '',
  barangay: 'Banaban',
  business_name: '',
  owner_name: '',
  business_address: '',
  nature_of_business: '',
  clearance_type: 'Renewal',
  paper_size: 'A4',
  or_number: '',
  amount_paid: '',
  issued_date: getToday(),
  issued_by: '',
  remarks: '',
};

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const selectedPaper = PAPER_SIZES.find((p) => p.id === form.paper_size) || PAPER_SIZES[0];

  // Dynamically set @page size based on selected paper size
  useEffect(() => {
    const styleId = 'dynamic-page-size';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${selectedPaper.cssSize}; margin: 0; } }`;
  }, [selectedPaper.cssSize]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (status) setStatus(null);
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const { data, error } = await supabase
      .from('clearance_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      setStatus({ type: 'error', message: `Failed to load logs: ${error.message}` });
    } else {
      setLogs(data || []);
    }
    setLoadingLogs(false);
  };

  const handleToggleLogs = () => {
    const next = !showLogs;
    setShowLogs(next);
    if (next) fetchLogs();
  };

  const handleSaveAndPrint = async (e) => {
    e.preventDefault();
    if (!form.business_name.trim() || !form.owner_name.trim()) {
      setStatus({ type: 'error', message: 'Business Name and Owner Name are required.' });
      return;
    }

    setSaving(true);
    setStatus(null);

    const payload = {
      control_no: form.control_no.trim() || null,
      barangay: form.barangay,
      business_name: form.business_name.trim(),
      owner_name: form.owner_name.trim(),
      business_address: form.business_address.trim() || null,
      nature_of_business: form.nature_of_business.trim() || null,
      clearance_type: form.clearance_type,
      paper_size: form.paper_size,
      or_number: form.or_number.trim() || null,
      amount_paid: form.amount_paid ? Number(form.amount_paid) : null,
      issued_date: form.issued_date || getToday(),
      issued_by: form.issued_by.trim() || null,
      remarks: form.remarks.trim() || null,
    };

    const { error } = await supabase.from('clearance_logs').insert([payload]);
    setSaving(false);

    if (error) {
      setStatus({ type: 'error', message: `Database error: ${error.message}` });
      return;
    }

    setStatus({ type: 'success', message: 'Saved to clearance logs. Opening print dialog...' });
    setTimeout(() => window.print(), 250);
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setStatus(null);
  };

  const handleLoadFromLog = (log) => {
    setForm({
      control_no: log.control_no || '',
      barangay: log.barangay || 'Banaban',
      business_name: log.business_name || '',
      owner_name: log.owner_name || '',
      business_address: log.business_address || '',
      nature_of_business: log.nature_of_business || '',
      clearance_type: log.clearance_type || 'Renewal',
      paper_size: log.paper_size || 'A4',
      or_number: log.or_number || '',
      amount_paid: log.amount_paid ?? '',
      issued_date: log.issued_date || getToday(),
      issued_by: log.issued_by || '',
      remarks: log.remarks || '',
    });
    setShowLogs(false);
    setStatus(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Bar */}
      <header className="print:hidden sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <img src="/logos/angat-logo.png" alt="Bayan ng Angat" className="h-9 w-9 object-contain" />
        <img src="/logos/bplo-logo.png" alt="BPLO Angat" className="h-9 w-9 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <img src="/logos/bagong-pilipinas.png" alt="Bagong Pilipinas" className="h-9 w-9 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
      </div>
      <div className="leading-tight border-l border-slate-200 pl-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Municipality of Angat, Bulacan
        </p>
        <h1 className="text-sm sm:text-base font-bold text-slate-900">
          BPLO Barangay Business Clearance
        </h1>
      </div>
    </div>

    <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      Online Logging Active
    </div>
  </div>
</header>


      <main className="max-w-[1600px] mx-auto p-4 lg:p-6">
        {showLogs ? (
          <div className="no-print bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Recent Printed Clearances (Latest 20)</h2>
              <button
                type="button"
                onClick={fetchLogs}
                className="text-xs text-blue-700 hover:underline font-medium"
              >
                Refresh
              </button>
            </div>

            {loadingLogs ? (
              <div className="p-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading logs...
              </div>
            ) : logs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No clearance records yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Barangay</th>
                      <th className="px-4 py-3">Business Name</th>
                      <th className="px-4 py-3">Owner</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Paper</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 whitespace-nowrap">{log.issued_date}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">{log.barangay}</td>
                        <td className="px-4 py-2.5 font-medium">{log.business_name}</td>
                        <td className="px-4 py-2.5">{log.owner_name}</td>
                        <td className="px-4 py-2.5">{log.clearance_type}</td>
                        <td className="px-4 py-2.5">{log.paper_size}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleLoadFromLog(log)}
                            className="text-blue-700 hover:underline font-medium"
                          >
                            Load
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left Panel: Form */}
            <form
              onSubmit={handleSaveAndPrint}
              className="no-print w-full lg:w-[360px] shrink-0 bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold">Clearance Details</h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              {status && (
                <div
                  className={`flex items-start gap-2 rounded-md p-3 text-xs ${
                    status.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {status.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{status.message}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Barangay <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="barangay"
                    value={form.barangay}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {BARANGAYS.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Paper Size <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="paper_size"
                    value={form.paper_size}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {PAPER_SIZES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Clearance Type
                  </label>
                  <select
                    name="clearance_type"
                    value={form.clearance_type}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Renewal">Renewal</option>
                    <option value="New">New</option>
                    <option value="Closure">Closure</option>
                    <option value="Transfer">Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Control No.
                  </label>
                  <input
                    type="text"
                    name="control_no"
                    value={form.control_no}
                    onChange={handleChange}
                    placeholder="e.g. 2026-001"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Business Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="business_name"
                  required
                  value={form.business_name}
                  onChange={handleChange}
                  placeholder="Enter business name"
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Owner / Proprietor <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="owner_name"
                  required
                  value={form.owner_name}
                  onChange={handleChange}
                  placeholder="Full name of owner"
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Business Address
                </label>
                <input
                  type="text"
                  name="business_address"
                  value={form.business_address}
                  onChange={handleChange}
                  placeholder={`Sitio / Street, Brgy. ${form.barangay}, Angat`}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nature of Business
                </label>
                <input
                  type="text"
                  name="nature_of_business"
                  value={form.nature_of_business}
                  onChange={handleChange}
                  placeholder="e.g. Sari-Sari Store / Retail"
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    O.R. Number
                  </label>
                  <input
                    type="text"
                    name="or_number"
                    value={form.or_number}
                    onChange={handleChange}
                    placeholder="Official Receipt #"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Amount Paid (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="amount_paid"
                    value={form.amount_paid}
                    onChange={handleChange}
                    placeholder="0.00"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Issued Date
                  </label>
                  <input
                    type="date"
                    name="issued_date"
                    value={form.issued_date}
                    onChange={handleChange}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Punong Barangay
                  </label>
                  <input
                    type="text"
                    name="issued_by"
                    value={form.issued_by}
                    onChange={handleChange}
                    placeholder="Signatory name"
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder="Optional notes"
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Printer className="w-4 h-4" /> Save &amp; Print ({form.paper_size})
                  </>
                )}
              </button>
            </form>

            {/* Right Panel: Live Certificate Preview */}
            <div className="flex-1 w-full overflow-x-auto pb-8">
              <div className="no-print mb-2 flex items-center justify-between text-xs text-slate-500">
                <span>Live Preview — {selectedPaper.label}</span>
                <span>Ensure margins are set to &ldquo;None&rdquo; when printing</span>
              </div>
              <ClearanceCertificate data={form} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
