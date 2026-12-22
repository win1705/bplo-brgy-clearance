import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Printer,
  RotateCcw,
  History,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Building2,
  Receipt,
  Calendar,
  Search,
  Pencil,
  Copy,
  X,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { BARANGAYS, PAPER_SIZES } from './config/barangays';
import ClearanceCertificate from './components/ClearanceCertificate';

const getToday = () => new Date().toISOString().split('T')[0];

const CAPTAIN_OVERRIDES_KEY = 'bplo_brgy_captain_overrides';

const loadCaptainOverrides = () => {
  try {
    return JSON.parse(localStorage.getItem(CAPTAIN_OVERRIDES_KEY) || '{}');
  } catch {
    return {};
  }
};

const getCaptainFromSource = (barangayName, overrides) => {
  if (overrides[barangayName] !== undefined) {
    return overrides[barangayName];
  }
  return BARANGAYS.find((b) => b.name === barangayName)?.captain || '';
};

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
  issued_date: getToday(),
  issued_by: '',
  remarks: '',
};

export default function App() {
  const [captainOverrides, setCaptainOverrides] = useState(loadCaptainOverrides);
  const [form, setForm] = useState(() => {
    const initialOverrides = loadCaptainOverrides();
    return {
      ...INITIAL_FORM,
      issued_by: getCaptainFromSource(INITIAL_FORM.barangay, initialOverrides),
    };
  });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [filterBarangay, setFilterBarangay] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const previewContainerRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(1);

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

  // Auto-scale certificate preview so it fits without clipping on smaller screens
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const certWidthPx = selectedPaper.id === 'A4' ? 794 : 816; // 210mm or 8.5in at 96dpi
      const available = el.clientWidth - 32; // padding allowance
      const nextScale = available < certWidthPx ? Math.max(0.45, available / certWidthPx) : 1;
      setPreviewScale(nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedPaper.id, showLogs]);

  const getDefaultCaptain = (barangayName) =>
    getCaptainFromSource(barangayName, captainOverrides);

  const handleSaveDefaultCaptain = () => {
    const updated = { ...captainOverrides, [form.barangay]: form.issued_by.trim() };
    setCaptainOverrides(updated);
    localStorage.setItem(CAPTAIN_OVERRIDES_KEY, JSON.stringify(updated));
    setStatus({
      type: 'success',
      message: `Default Punong Barangay for Brgy. ${form.barangay} updated.`,
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'barangay') {
      setForm((prev) => ({
        ...prev,
        barangay: value,
        issued_by: getDefaultCaptain(value),
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
    if (status) setStatus(null);
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const { data, error } = await supabase
      .from('clearance_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      setStatus({ type: 'error', message: `Failed to load logs: ${error.message}` });
    } else {
      setLogs(data || []);
    }
    setLoadingLogs(false);
  };

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesBarangay =
        filterBarangay === 'All' || log.barangay === filterBarangay;
      const matchesSearch =
        !q ||
        (log.business_name || '').toLowerCase().includes(q) ||
        (log.owner_name || '').toLowerCase().includes(q) ||
        (log.control_no || '').toLowerCase().includes(q) ||
        (log.or_number || '').toLowerCase().includes(q);
      return matchesBarangay && matchesSearch;
    });
  }, [logs, filterBarangay, searchQuery]);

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
      issued_date: form.issued_date || getToday(),
      issued_by: form.issued_by.trim() || null,
      remarks: form.remarks.trim() || null,
    };

    let error;
    if (editingId) {
      const res = await supabase
        .from('clearance_logs')
        .update(payload)
        .eq('id', editingId);
      error = res.error;
    } else {
      const res = await supabase.from('clearance_logs').insert([payload]);
      error = res.error;
    }

    setSaving(false);

    if (error) {
      setStatus({ type: 'error', message: `Database error: ${error.message}` });
      return;
    }

    setStatus({
      type: 'success',
      message: editingId
        ? 'Record updated successfully. Opening print dialog...'
        : 'Saved to clearance logs. Opening print dialog...',
    });
    setEditingId(null);
    setTimeout(() => window.print(), 250);
  };

  const handleReset = () => {
    setForm({
      ...INITIAL_FORM,
      issued_by: getDefaultCaptain(INITIAL_FORM.barangay),
    });
    setEditingId(null);
    setStatus(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setStatus(null);
  };

  const loadRecordIntoForm = (log, asEdit = false) => {
    const barangay = log.barangay || 'Banaban';
    setForm({
      control_no: asEdit ? log.control_no || '' : '',
      barangay,
      business_name: log.business_name || '',
      owner_name: log.owner_name || '',
      business_address: log.business_address || '',
      nature_of_business: log.nature_of_business || '',
      clearance_type: log.clearance_type || 'Renewal',
      paper_size: log.paper_size || 'A4',
      or_number: asEdit ? log.or_number || '' : '',
      issued_date: asEdit ? log.issued_date || getToday() : getToday(),
      issued_by: log.issued_by || getDefaultCaptain(barangay),
      remarks: log.remarks || '',
    });
    setEditingId(asEdit ? log.id : null);
    setShowLogs(false);
    setStatus(
      asEdit
        ? { type: 'success', message: `Editing record for "${log.business_name}".` }
        : { type: 'success', message: `Copied details from "${log.business_name}" as a new clearance.` }
    );
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <div className="min-h-screen bg-slate-100/90 text-slate-900">
      {/* Top Official LGU Header */}
      <header className="no-print print:hidden sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <img
                src="/logos/angat-logo.png"
                alt="Bayan ng Angat"
                className="h-9 w-9 sm:h-10 sm:w-10 object-contain"
              />
              <img
                src="/logos/bplo-logo.png"
                alt="BPLO Angat"
                className="h-9 w-9 sm:h-10 sm:w-10 object-contain"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
              <img
                src="/logos/bagong-pilipinas.png"
                alt="Bagong Pilipinas"
                className="h-9 w-9 sm:h-10 sm:w-10 object-contain hidden sm:block"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>

            <div className="leading-tight border-l border-slate-200 pl-3 truncate">
              <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Municipality of Angat, Bulacan
              </p>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                BPLO Barangay Business Clearance
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Supabase Connected
            </div>

            <button
              type="button"
              onClick={handleToggleLogs}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                showLogs
                  ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {showLogs ? (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Generator
                </>
              ) : (
                <>
                  <History className="w-3.5 h-3.5" />
                  Recent Logs
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 sm:p-6">
        {showLogs ? (
          /* Recent Logs Panel with Barangay Filter & Search */
          <div className="no-print print:hidden bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-600" />
                  Clearance Records
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {filteredLogs.length}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter by barangay or search to edit, reprint, or duplicate a record.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search business, owner, ctrl #..."
                    className="pl-8 pr-3 py-1.5 w-52 sm:w-64 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <select
                  value={filterBarangay}
                  onChange={(e) => setFilterBarangay(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                >
                  <option value="All">All Barangays</option>
                  {BARANGAYS.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={fetchLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {loadingLogs ? (
              <div className="p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
                Loading clearance records...
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">No matching clearance records</p>
                <p className="text-xs text-slate-500 mt-1">
                  Try changing the barangay filter or search keyword.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-4 py-3">Control No.</th>
                      <th className="px-4 py-3">Barangay</th>
                      <th className="px-4 py-3">Business Name</th>
                      <th className="px-4 py-3">Owner / Proprietor</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Paper</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3 whitespace-nowrap text-slate-600">
                          {log.issued_date}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                          {log.control_no || '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                          {log.barangay}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {log.business_name}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{log.owner_name}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
                            {log.clearance_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {log.paper_size}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => loadRecordIntoForm(log, true)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => loadRecordIntoForm(log, false)}
                              title="Duplicate as new clearance"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Generator Workspace */
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left Panel: Formal Form */}
            <form
              onSubmit={handleSaveAndPrint}
              className="no-print print:hidden w-full lg:w-[340px] xl:w-[360px] shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              {/* Form Header */}
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {editingId ? 'Edit Clearance Record' : 'Clearance Details'}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fields marked with <span className="text-red-500 font-semibold">*</span> are required
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:border-slate-300 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              <div className="p-5 space-y-5">
                {editingId && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    <span className="font-medium flex items-center gap-1.5">
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      Editing existing record
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="inline-flex items-center gap-0.5 font-semibold text-amber-900 hover:underline cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                )}

                {status && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg p-3 text-xs border ${
                      status.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-red-50 text-red-800 border-red-200'
                    }`}
                  >
                    {status.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    )}
                    <span className="leading-relaxed">{status.message}</span>
                  </div>
                )}

                {/* Section 1: Jurisdiction & Format */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    Barangay &amp; Classification
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>
                        Barangay <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="barangay"
                        value={form.barangay}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        {BARANGAYS.map((b) => (
                          <option key={b.id} value={b.name}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Clearance Type</label>
                      <select
                        name="clearance_type"
                        value={form.clearance_type}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="Renewal">Renewal</option>
                        <option value="New">New</option>
                        <option value="Closure">Closure</option>
                        <option value="Transfer">Transfer</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Control No.</label>
                      <input
                        type="text"
                        name="control_no"
                        value={form.control_no}
                        onChange={handleChange}
                        placeholder="e.g. 2026-001"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Paper Size <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="paper_size"
                        value={form.paper_size}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        {PAPER_SIZES.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Business Information */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Business Information
                  </div>

                  <div>
                    <label className={labelClass}>
                      Business Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="business_name"
                      required
                      value={form.business_name}
                      onChange={handleChange}
                      placeholder="Enter registered business name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Owner / Proprietor <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="owner_name"
                      required
                      value={form.owner_name}
                      onChange={handleChange}
                      placeholder="Full name of owner"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Business Address</label>
                    <input
                      type="text"
                      name="business_address"
                      value={form.business_address}
                      onChange={handleChange}
                      placeholder={`Sitio / Street, Brgy. ${form.barangay}, Angat`}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Nature of Business</label>
                    <input
                      type="text"
                      name="nature_of_business"
                      value={form.nature_of_business}
                      onChange={handleChange}
                      placeholder="e.g. Sari-Sari Store / Retail"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Section 3: Issuance */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <Receipt className="w-3.5 h-3.5" />
                    Issuance Details
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>O.R. Number</label>
                      <input
                        type="text"
                        name="or_number"
                        value={form.or_number}
                        onChange={handleChange}
                        placeholder="Official Receipt #"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Issued Date</label>
                      <input
                        type="date"
                        name="issued_date"
                        value={form.issued_date}
                        onChange={handleChange}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Punong Barangay
                      </label>
                      <button
                        type="button"
                        onClick={handleSaveDefaultCaptain}
                        className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        Save as default
                      </button>
                    </div>
                    <input
                      type="text"
                      name="issued_by"
                      value={form.issued_by}
                      onChange={handleChange}
                      placeholder="Signatory name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Remarks</label>
                    <input
                      type="text"
                      name="remarks"
                      value={form.remarks}
                      onChange={handleChange}
                      placeholder="Optional notes"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editingId ? 'Updating...' : 'Saving & Preparing Print...'}
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      {editingId
                        ? `Update & Print (${form.paper_size})`
                        : `Save & Print (${form.paper_size})`}
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Right Panel: Live Certificate Preview */}
            <div className="flex-1 w-full min-w-0">
              <div className="no-print print:hidden mb-3 flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800">Live Preview</span>
                  <span className="text-slate-300">|</span>
                  <span>{selectedPaper.label}</span>
                </div>

                {/* Quick Paper Size Pills */}
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  {PAPER_SIZES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, paper_size: p.id }))}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                        form.paper_size === p.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {p.id}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={previewContainerRef}
                className="bg-slate-200/70 border border-slate-300/80 rounded-xl p-4 overflow-hidden flex justify-center print:bg-transparent print:border-0 print:p-0 print:overflow-visible print:block"
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top center',
                    width: selectedPaper.id === 'A4' ? '210mm' : '8.5in',
                  }}
                  className="shrink-0 print:!transform-none print:!w-auto"
                >
                  <ClearanceCertificate data={form} />
                </div>
              </div>

              <p className="no-print print:hidden mt-2 text-[11px] text-slate-500 text-center">
                Tip: In the print dialog, set <strong>Margins</strong> to <strong>None</strong> and enable <strong>Background graphics</strong>.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
