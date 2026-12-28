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
  Search,
  Pencil,
  Copy,
  X,
  Download,
  ChevronDown,
  Trash2,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { BARANGAYS, PAPER_SIZES } from './config/barangays';
import ClearanceCertificate from './components/ClearanceCertificate';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const getToday = () => new Date().toISOString().split('T')[0];

const STATUS_STYLES = {
  New: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Renewal: 'bg-blue-50 text-blue-700 border-blue-200',
  Closure: 'bg-red-50 text-red-700 border-red-200',
  Transfer: 'bg-amber-50 text-amber-700 border-amber-200',
};

const normalizeBarangay = (name) => {
  if (!name) return '';
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/\bsta\.?\s*/g, 'santa ')
    .replace(/\bsto\.?\s*/g, 'santo ')
    .replace(/\s+/g, ' ')
    .trim();
};

const getCanonicalBarangayName = (rawName) => {
  const norm = normalizeBarangay(rawName);
  const found = BARANGAYS.find((b) => normalizeBarangay(b.name) === norm);
  return found ? found.name : (rawName || 'Unknown').trim();
};

function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  searchable = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const ref = useRef(null);
  const inputRef = useRef(null);

  const selected = options.find((o) => o.value === value);

  // Sync input text sa selected value kapag sarado yung dropdown
  useEffect(() => {
    if (!open) {
      setQuery(selected ? selected.label : '');
    }
  }, [value, open, selected]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const filteredOptions = searchable
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : options;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  const handleSelect = (val) => {
    onChange(val);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length > 0
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0
      );
    } else if (e.key === 'Enter' && filteredOptions[activeIndex]) {
      e.preventDefault();
      handleSelect(filteredOptions[activeIndex].value);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative">
      {searchable ? (
        <div
          className={`w-full flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm transition ${
            open
              ? 'border-slate-900 ring-2 ring-slate-900/10'
              : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={query}
            placeholder={placeholder}
            onFocus={() => {
              setOpen(true);
              setQuery('');
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={() => {
              if (open) {
                setOpen(false);
              } else {
                setOpen(true);
                setQuery('');
                inputRef.current?.focus();
              }
            }}
            className="text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
            tabIndex={-1}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                open ? 'rotate-180 text-slate-700' : ''
              }`}
            />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-left transition cursor-pointer ${
            open
              ? 'border-slate-900 ring-2 ring-slate-900/10'
              : 'border-slate-300 hover:border-slate-400'
          }`}
        >
          <span className={`truncate ${selected ? 'text-slate-900' : 'text-slate-400'}`}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180 text-slate-700' : ''
            }`}
          />
        </button>
      )}

      {open && (
        <div className="absolute z-40 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl p-1 max-h-56 overflow-y-auto">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = searchable && idx === activeIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onMouseEnter={() => searchable && setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(opt.value);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white font-semibold'
                      : isActive
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })
          ) : (
            <div className="px-2.5 py-2 text-xs text-slate-400">
              No barangay found
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const INITIAL_FORM = {
  barangay: 'Banaban',
  business_name: '',
  owner_name: '',
  business_address: '',
  nature_of_business: '',
  clearance_type: 'New',
  paper_size: 'A4',
  or_number: '',
  amount_paid: '',
  ctc_number: '',
  issued_date: getToday(),
};

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [lastSavedRecord, setLastSavedRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [filterBarangay, setFilterBarangay] = useState('All');
  const [filterPeriod, setFilterPeriod] = useState('all'); // 'all' | 'day' | 'week' | 'month'
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Masterlist Auto-Fill States
  const [masterSearch, setMasterSearch] = useState('');
  const [masterResults, setMasterResults] = useState([]);
  const [searchingMaster, setSearchingMaster] = useState(false);
  const [activeMasterIndex, setActiveMasterIndex] = useState(0);

  const previewContainerRef = useRef(null);
  const masterSearchRef = useRef(null);
  const formScrollRef = useRef(null);
  const previewScrollRef = useRef(null);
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

  // Press '/' to quickly focus Masterlist Search
  useEffect(() => {
    const handleSlash = (e) => {
      if (showLogs) return;
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        masterSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleSlash);
    return () => window.removeEventListener('keydown', handleSlash);
  }, [showLogs]);

  // Auto-scale certificate preview so it fits cleanly on screen
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const certWidthPx = selectedPaper.id === 'A4' ? 794 : 816;
      const available = el.clientWidth - 32;
      const nextScale = available < certWidthPx ? Math.max(0.42, available / certWidthPx) : 1;
      setPreviewScale(nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedPaper.id, showLogs]);

  // Live debounced search on business_masterlist
  useEffect(() => {
    const q = masterSearch.trim();
    if (q.length < 2) {
      setMasterResults([]);
      setSearchingMaster(false);
      setActiveMasterIndex(0);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingMaster(true);
      const { data, error } = await supabase
        .from('business_masterlist')
        .select('id, barangay, business_name, nature_of_business, owner_name, business_address')
        .or(`business_name.ilike.%${q}%,owner_name.ilike.%${q}%`)
        .limit(8);

      if (!error) {
        setMasterResults(data || []);
        setActiveMasterIndex(0);
      } else {
        setMasterResults([]);
        setActiveMasterIndex(0);
      }
      setSearchingMaster(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [masterSearch]);

  const applyMasterlistItem = (item) => {
    const rawAddress = (item.business_address || '').replace(
      /,?\s*Brgy\.\s*[^,]+,\s*Angat,\s*Bulacan$/i,
      ''
    );

    setForm((prev) => ({
      ...prev,
      barangay: getCanonicalBarangayName(item.barangay || prev.barangay),
      business_name: item.business_name || '',
      nature_of_business: item.nature_of_business || '',
      owner_name: item.owner_name || '',
      business_address: rawAddress,
      clearance_type: 'Renewal',
    }));
    setMasterSearch('');
    setMasterResults([]);
    setActiveMasterIndex(0);
    setStatus({
      type: 'success',
      message: `Auto-filled from masterlist: "${item.business_name}".`,
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (status) setStatus(null);
  };

  const handleFormScroll = () => {
    const formEl = formScrollRef.current;
    const previewEl = previewScrollRef.current;
    if (!formEl || !previewEl) return;

    const maxFormScroll = formEl.scrollHeight - formEl.clientHeight;
    if (maxFormScroll <= 0) return;

    const progress = formEl.scrollTop / maxFormScroll;

    // Simula lang sumabay pag lagpas na ng ~30% pababa ng form
    if (progress > 0.3) {
      const adjusted = (progress - 0.3) / 0.7;
      const maxPreviewScroll = previewEl.scrollHeight - previewEl.clientHeight;
      previewEl.scrollTo({
        top: adjusted * maxPreviewScroll,
        behavior: 'smooth',
      });
    } else if (progress <= 0.05) {
      // Pag binalik sa pinakataas ang form, ibalik din sa pinakataas ang preview
      previewEl.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    }
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const { data, error } = await supabase
      .from('clearance_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000);

    if (error) {
      setStatus({ type: 'error', message: `Failed to load logs: ${error.message}` });
    } else {
      setLogs(data || []);
    }
    setLoadingLogs(false);
  };

  const confirmDeleteLog = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    const { error } = await supabase
      .from('clearance_logs')
      .delete()
      .eq('id', deleteTarget.id);

    setDeleting(false);

    if (error) {
      setStatus({ type: 'error', message: `Failed to delete record: ${error.message}` });
      setDeleteTarget(null);
      return;
    }

    // Tanggalin agad sa UI list
    setLogs((prev) => prev.filter((item) => item.id !== deleteTarget.id));

    // Kung naka-edit o naka-save as lastSavedRecord yung dinelete, i-clear din
    if (editingId === deleteTarget.id) setEditingId(null);
    if (lastSavedRecord?.id === deleteTarget.id) setLastSavedRecord(null);

    setStatus({
      type: 'success',
      message: `Deleted record for "${deleteTarget.business_name}".`,
    });
    setDeleteTarget(null);
  };

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayStr = getToday(); // YYYY-MM-DD
    const today = new Date(`${todayStr}T00:00:00`);
    const currentMonth = todayStr.slice(0, 7); // YYYY-MM

    const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon...
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - diffToMonday);
    const startOfWeekStr = startOfWeek.toISOString().split('T')[0];

    return logs.filter((log) => {
      const matchesBarangay =
        filterBarangay === 'All' ||
        normalizeBarangay(log.barangay) === normalizeBarangay(filterBarangay);

      const dateVal = log.issued_date || '';
      let matchesPeriod = true;
      if (filterPeriod === 'day') {
        matchesPeriod = dateVal === todayStr;
      } else if (filterPeriod === 'week') {
        matchesPeriod = dateVal >= startOfWeekStr && dateVal <= todayStr;
      } else if (filterPeriod === 'month') {
        matchesPeriod = dateVal.startsWith(currentMonth);
      }

      const matchesSearch =
        !q ||
        (log.business_name || '').toLowerCase().includes(q) ||
        (log.owner_name || '').toLowerCase().includes(q) ||
        (log.or_number || '').toLowerCase().includes(q) ||
        (log.ctc_number || '').toLowerCase().includes(q);

      return matchesBarangay && matchesPeriod && matchesSearch;
    });
  }, [logs, filterBarangay, filterPeriod, searchQuery]);

  const handleToggleLogs = () => {
    const next = !showLogs;
    setShowLogs(next);
    if (next) fetchLogs();
  };

  // ==================== EXPORT HELPERS ====================
  const formatExportRow = (log) => ({
    'Owner Name': log.owner_name || '',
    'Business Name': log.business_name || '',
    'Nature of Business': log.nature_of_business || '',
    'Clearance Type':
      log.clearance_type === 'Renewal' ? 'Renew' : log.clearance_type || '',
    'OR Number': log.or_number || '',
    'Issued Date': log.issued_date || '',
    'OR Amount':
      log.amount_paid != null ? Number(log.amount_paid).toFixed(2) : '',
  });

  const sanitizeSheetName = (name) =>
    String(name || 'Unknown')
      .replace(/[\\/*?:[\]]/g, '')
      .trim()
      .slice(0, 31) || 'Sheet';

  // Export Excel (.xlsx) - Per Barangay Sheet Tabs
  const exportToExcel = (rows, label) => {
    if (!rows || rows.length === 0) {
      setStatus({ type: 'error', message: 'Walang records na ma-e-export.' });
      return;
    }

    const wb = XLSX.utils.book_new();

    const grouped = rows.reduce((acc, log) => {
      const brgy = getCanonicalBarangayName(log.barangay);
      if (!acc[brgy]) acc[brgy] = [];
      acc[brgy].push(log);
      return acc;
    }, {});

    const brgyNames = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

    brgyNames.forEach((brgy) => {
      const sheetData = grouped[brgy].map(formatExportRow);
      const ws = XLSX.utils.json_to_sheet(sheetData);

      ws['!cols'] = [
        { wch: 24 }, // Owner Name
        { wch: 28 }, // Business Name
        { wch: 24 }, // Nature of Business
        { wch: 15 }, // Clearance Type
        { wch: 14 }, // OR Number
        { wch: 13 }, // Issued Date
        { wch: 14 }, // OR Amount
      ];

      XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(brgy));
    });

    const dateTag = getToday();
    XLSX.writeFile(wb, `BPLO_Clearance_Logs_${label}_${dateTag}.xlsx`);
  };

  // Export PDF (.pdf) - Grouped Per Barangay (Landscape A4)
  const exportToPDF = (rows, label) => {
    if (!rows || rows.length === 0) {
      setStatus({ type: 'error', message: 'Walang records na ma-e-export.' });
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const headers = [
      'Owner Name',
      'Business Name',
      'Nature of Business',
      'Clearance Type',
      'OR Number',
      'Issued Date',
      'OR Amount',
    ];

    const grouped = rows.reduce((acc, log) => {
      const brgy = getCanonicalBarangayName(log.barangay);
      if (!acc[brgy]) acc[brgy] = [];
      acc[brgy].push(log);
      return acc;
    }, {});

    const brgyNames = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

    brgyNames.forEach((brgy, index) => {
      if (index > 0) doc.addPage();

      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text('Municipality of Angat, Bulacan — BPLO', 14, 14);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `Barangay Business Clearance Logs — Brgy. ${brgy} (${getToday()})`,
        14,
        20
      );

      const body = grouped[brgy].map((log) => [
        log.owner_name || '',
        log.business_name || '',
        log.nature_of_business || '',
        log.clearance_type === 'Renewal' ? 'Renew' : log.clearance_type || '',
        log.or_number || '',
        log.issued_date || '',
        log.amount_paid != null
          ? `PHP ${Number(log.amount_paid).toLocaleString('en-PH', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`
          : '',
      ]);

      autoTable(doc, {
        head: [headers],
        body,
        startY: 25,
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: 255,
          fontStyle: 'bold',
        },
        columnStyles: {
          6: { halign: 'right' },
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });
    });

    const dateTag = getToday();
    doc.save(`BPLO_Clearance_Logs_${label}_${dateTag}.pdf`);
  };

  const handleSaveAndPrint = async (e) => {
    e.preventDefault();
    if (
      !form.barangay ||
      !form.clearance_type ||
      !form.business_name.trim() ||
      !form.nature_of_business.trim() ||
      !form.owner_name.trim() ||
      !form.or_number.trim() ||
      form.amount_paid === '' ||
      !form.ctc_number.trim() ||
      !form.issued_date
    ) {
      setStatus({ type: 'error', message: 'Please fill in all required fields.' });
      return;
    }

    setSaving(true);
    setStatus(null);

    const canonicalBrgy = getCanonicalBarangayName(form.barangay);
    const fullAddress = form.business_address.trim()
      ? `${form.business_address.trim()}, Brgy. ${canonicalBrgy}, Angat, Bulacan`
      : `Brgy. ${canonicalBrgy}, Angat, Bulacan`;

    const payload = {
      barangay: canonicalBrgy,
      business_name: form.business_name.trim(),
      owner_name: form.owner_name.trim(),
      business_address: fullAddress,
      nature_of_business: form.nature_of_business.trim(),
      clearance_type: form.clearance_type,
      paper_size: form.paper_size,
      or_number: form.or_number.trim(),
      amount_paid: Number(form.amount_paid),
      ctc_number: form.ctc_number.trim(),
      issued_date: form.issued_date,
    };

    let error;
    let savedRow = null;

    if (editingId) {
      const res = await supabase
        .from('clearance_logs')
        .update(payload)
        .eq('id', editingId)
        .select()
        .single();
      error = res.error;
      savedRow = res.data;
    } else {
      const res = await supabase
        .from('clearance_logs')
        .insert([payload])
        .select()
        .single();
      error = res.error;
      savedRow = res.data;
    }

    setSaving(false);

    if (error) {
      setStatus({ type: 'error', message: `Database error: ${error.message}` });
      return;
    }

    if (savedRow) setLastSavedRecord(savedRow);
    setStatus({
      type: 'success',
      message: editingId
        ? 'Record updated. Opening print dialog...'
        : 'Saved to clearance logs. Opening print dialog...',
    });
    setEditingId(null);

    setTimeout(() => {
      window.print();
      setForm(INITIAL_FORM);
    }, 250);
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setMasterSearch('');
    setMasterResults([]);
    setActiveMasterIndex(0);
    setStatus(null);
  };

  const loadRecordIntoForm = (log, asEdit = false) => {
    const rawAddress = (log.business_address || '').replace(
      /,?\s*Brgy\.\s*[^,]+,\s*Angat,\s*Bulacan$/i,
      ''
    );

    setForm({
      barangay: getCanonicalBarangayName(log.barangay || 'Banaban'),
      business_name: log.business_name || '',
      owner_name: log.owner_name || '',
      business_address: rawAddress,
      nature_of_business: log.nature_of_business || '',
      clearance_type: log.clearance_type || 'New',
      paper_size: log.paper_size || 'A4',
      or_number: asEdit ? log.or_number || '' : '',
      amount_paid: asEdit && log.amount_paid != null ? String(log.amount_paid) : '',
      ctc_number: asEdit ? log.ctc_number || '' : '',
      issued_date: asEdit ? log.issued_date || getToday() : getToday(),
    });
    setEditingId(asEdit ? log.id : null);
    setShowLogs(false);
    setStatus(
      asEdit
        ? { type: 'success', message: `Editing record for "${log.business_name}".` }
        : { type: 'success', message: `Copied details from "${log.business_name}".` }
    );
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <div className="min-h-screen lg:h-screen lg:flex lg:flex-col lg:overflow-hidden bg-slate-100/90 text-slate-900 print:h-auto print:overflow-visible print:block">
      {/* Header */}
      <header className="no-print print:hidden w-full bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
          {/* LEFT: 3 Logos + Divider + Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <img
                src="/logos/angat-seal.png"
                alt="Bayan ng Angat Official Seal"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain"
              />
              <img
                src="/logos/bplo-logo.png"
                alt="BPLO Angat Logo"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain"
              />
              <img
                src="/logos/bagong-pilipinas.png"
                alt="Bagong Pilipinas Logo"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain"
              />
            </div>

            {/* Vertical Divider */}
            <div className="h-8 w-px bg-slate-200 shrink-0" />

            {/* Title */}
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 truncate">
                Municipality of Angat, Bulacan
              </p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                BPLO Barangay Business Clearance
              </h1>
            </div>
          </div>

          {/* RIGHT: Toggle between Back to Generator & Recent Logs */}
          <button
            type="button"
            onClick={handleToggleLogs}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium shadow-xs transition shrink-0 cursor-pointer ${
              showLogs
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            {showLogs ? (
              <>
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Generator</span>
              </>
            ) : (
              <>
                <History className="w-4 h-4 text-slate-500" />
                <span>Recent Logs</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-[1600px] w-full mx-auto p-4 sm:p-6 flex-1 min-h-0 flex flex-col print:block print:p-0">
        {showLogs ? (
          /* Recent Logs */
          <div className="no-print print:hidden bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 rounded-t-xl shrink-0">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-600" />
                  Clearance Records
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {filteredLogs.length}
                  </span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search business, owner, OR #..."
                    className="pl-8 pr-3 py-1.5 w-52 sm:w-64 rounded-lg border border-slate-300 bg-white text-xs focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="w-36">
                  <CustomSelect
                    value={filterBarangay}
                    onChange={setFilterBarangay}
                    options={[
                      { value: 'All', label: 'All Barangays' },
                      ...BARANGAYS.map((b) => ({ value: b.name, label: b.name })),
                    ]}
                  />
                </div>

                <div className="w-32">
                  <CustomSelect
                    value={filterPeriod}
                    onChange={setFilterPeriod}
                    options={[
                      { value: 'all', label: 'All Time' },
                      { value: 'day', label: 'Today (Day)' },
                      { value: 'week', label: 'This Week' },
                      { value: 'month', label: 'This Month' },
                    ]}
                  />
                </div>

                <button
                  type="button"
                  onClick={fetchLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const brgyTag =
                      filterBarangay === 'All'
                        ? 'AllBrgy'
                        : filterBarangay.replace(/\s+/g, '_');
                    const periodTag =
                      filterPeriod === 'day'
                        ? 'Today'
                        : filterPeriod === 'week'
                        ? 'ThisWeek'
                        : filterPeriod === 'month'
                        ? 'ThisMonth'
                        : 'AllTime';
                    exportToExcel(filteredLogs, `${brgyTag}_${periodTag}`);
                  }}
                  disabled={loadingLogs || filteredLogs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Excel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const brgyTag =
                      filterBarangay === 'All'
                        ? 'AllBrgy'
                        : filterBarangay.replace(/\s+/g, '_');
                    const periodTag =
                      filterPeriod === 'day'
                        ? 'Today'
                        : filterPeriod === 'week'
                        ? 'ThisWeek'
                        : filterPeriod === 'month'
                        ? 'ThisMonth'
                        : 'AllTime';
                    exportToPDF(filteredLogs, `${brgyTag}_${periodTag}`);
                  }}
                  disabled={loadingLogs || filteredLogs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export PDF
                </button>

                <button
                  type="button"
                  onClick={() => exportToExcel(logs, 'ALL')}
                  disabled={loadingLogs || logs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export All (.xlsx)
                </button>
              </div>
            </div>

            {loadingLogs ? (
              <div className="p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading clearance records...
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No matching clearance records.
              </div>
            ) : (
              <div className="flex-1 overflow-auto min-h-0">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200 shadow-xs">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-4 py-3">Barangay</th>
                      <th className="px-4 py-3">Business Name</th>
                      <th className="px-4 py-3">Owner</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">OR / Amount</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3 whitespace-nowrap text-slate-500 tabular-nums">
                          {log.issued_date}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200/70">
                            {log.barangay}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {log.business_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{log.owner_name}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              STATUS_STYLES[log.clearance_type] ||
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {log.clearance_type === 'Renewal' ? 'Renew' : log.clearance_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono tabular-nums text-slate-700">
                          {log.or_number || '—'}
                          {log.amount_paid != null && (
                            <span className="ml-1.5 text-slate-500 font-sans">
                              ₱{Number(log.amount_paid).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => loadRecordIntoForm(log, true)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-900 hover:text-white cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => loadRecordIntoForm(log, false)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs hover:bg-slate-200 cursor-pointer"
                              title="Duplicate"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(log)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition cursor-pointer"
                              title="Delete record"
                            >
                              <Trash2 className="w-3 h-3" />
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
          /* Workspace */
          <div className="flex flex-col lg:flex-row gap-6 items-stretch flex-1 min-h-0 print:block">
            <form
              ref={formScrollRef}
              onScroll={handleFormScroll}
              onSubmit={handleSaveAndPrint}
              className="no-print print:hidden w-full lg:w-[340px] xl:w-[360px] shrink-0 lg:h-full lg:overflow-y-auto overscroll-contain scroll-smooth bg-white rounded-xl border border-slate-200 shadow-sm"
            >
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 rounded-t-xl flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  {editingId ? 'Edit Clearance Record' : 'Clearance Details'}
                </h2>
                <div className="flex items-center gap-1.5">
                  {lastSavedRecord && !editingId && (
                    <button
                      type="button"
                      onClick={() => loadRecordIntoForm(lastSavedRecord, true)}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                      title={`Edit last printed: ${lastSavedRecord.business_name}`}
                    >
                      <Pencil className="w-3 h-3" />
                      Edit Last
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {editingId && (
                  <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    <span className="font-medium flex items-center gap-1.5">
                      <Pencil className="w-3.5 h-3.5" />
                      Editing existing record
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-0.5 font-semibold hover:underline cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                )}

                {status && (
                  <div
                    className={`flex items-start gap-2 rounded-lg p-3 text-xs border ${
                      status.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-red-50 text-red-800 border-red-200'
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

                {/* Quick Auto-Fill from Renewal Masterlist */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Quick Auto-Fill (Renewal Masterlist)
                    </label>
                    {masterResults.length > 0 && (
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {masterResults.length} found
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={masterSearchRef}
                      type="text"
                      value={masterSearch}
                      onChange={(e) => setMasterSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setMasterSearch('');
                          setMasterResults([]);
                          setActiveMasterIndex(0);
                          masterSearchRef.current?.blur();
                        } else if (e.key === 'ArrowDown' && masterResults.length > 0) {
                          e.preventDefault();
                          setActiveMasterIndex((prev) =>
                            prev < masterResults.length - 1 ? prev + 1 : 0
                          );
                        } else if (e.key === 'ArrowUp' && masterResults.length > 0) {
                          e.preventDefault();
                          setActiveMasterIndex((prev) =>
                            prev > 0 ? prev - 1 : masterResults.length - 1
                          );
                        } else if (e.key === 'Enter' && masterResults.length > 0) {
                          e.preventDefault();
                          const chosen = masterResults[activeMasterIndex] || masterResults[0];
                          if (chosen) applyMasterlistItem(chosen);
                        }
                      }}
                      placeholder="Search business or owner name..."
                      className={`${inputClass} pl-8 pr-10`}
                    />
                    {searchingMaster ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    ) : masterSearch ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMasterSearch('');
                          setMasterResults([]);
                          setActiveMasterIndex(0);
                          masterSearchRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                        /
                      </kbd>
                    )}
                  </div>

                  {masterResults.length > 0 && (
                    <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 p-1">
                      {masterResults.map((item, idx) => {
                        const isActive = idx === activeMasterIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveMasterIndex(idx)}
                            onClick={() => applyMasterlistItem(item)}
                            className={`w-full text-left px-3 py-2 rounded-lg transition cursor-pointer group ${
                              isActive
                                ? 'bg-slate-100 ring-1 ring-slate-300/70'
                                : 'hover:bg-slate-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {item.business_name}
                              </p>
                              <span
                                className={`shrink-0 text-[10px] font-medium text-slate-600 px-1.5 py-0.5 rounded border border-slate-200/70 ${
                                  isActive ? 'bg-white' : 'bg-slate-100'
                                }`}
                              >
                                {item.barangay}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {item.owner_name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {masterSearch.trim().length >= 2 &&
                    !searchingMaster &&
                    masterResults.length === 0 && (
                      <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-lg px-3 py-2.5 text-[11px] text-slate-500">
                        No matching business found in masterlist.
                      </div>
                    )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    Barangay &amp; Status
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Barangay *</label>
                      <CustomSelect
                        searchable
                        placeholder="Type or select barangay..."
                        value={form.barangay}
                        onChange={(val) =>
                          handleChange({ target: { name: 'barangay', value: val } })
                        }
                        options={BARANGAYS.map((b) => ({ value: b.name, label: b.name }))}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Business Status *</label>
                      <CustomSelect
                        value={form.clearance_type}
                        onChange={(val) =>
                          handleChange({ target: { name: 'clearance_type', value: val } })
                        }
                        options={[
                          { value: 'New', label: 'NEW' },
                          { value: 'Renewal', label: 'RENEW' },
                          { value: 'Closure', label: 'CLOSURE' },
                          { value: 'Transfer', label: 'TRANSFER' },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Business Information
                  </div>

                  <div>
                    <label className={labelClass}>Business Name *</label>
                    <input
                      type="text"
                      name="business_name"
                      required
                      value={form.business_name}
                      onChange={handleChange}
                      placeholder="Enter business name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nature of Business *</label>
                    <input
                      type="text"
                      name="nature_of_business"
                      required
                      value={form.nature_of_business}
                      onChange={handleChange}
                      placeholder="e.g. Sari-Sari Store / Retail"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Business Owner *</label>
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
                    <label className={labelClass}>Business Address (Optional)</label>
                    <input
                      type="text"
                      name="business_address"
                      value={form.business_address}
                      onChange={handleChange}
                      placeholder="e.g. Purok 2 / Sitio / St. No."
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Auto-adds: <span className="font-medium">Brgy. {form.barangay}, Angat, Bulacan</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1.5">
                    <Receipt className="w-3.5 h-3.5" />
                    Payment &amp; Issuance
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>OR Number *</label>
                      <div className="relative">
                        <input
                          type="text"
                          name="or_number"
                          required
                          value={form.or_number}
                          onChange={handleChange}
                          placeholder="123456"
                          className={`${inputClass} pr-8`}
                        />
                        {form.or_number && (
                          <button
                            type="button"
                            onClick={() =>
                              handleChange({ target: { name: 'or_number', value: '' } })
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Clear OR Number"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>OR Amount *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        name="amount_paid"
                        required
                        value={form.amount_paid}
                        onChange={handleChange}
                        placeholder="50.00"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>CTC Number *</label>
                      <div className="relative">
                        <input
                          type="text"
                          name="ctc_number"
                          required
                          value={form.ctc_number}
                          onChange={handleChange}
                          placeholder="123456"
                          className={`${inputClass} pr-8`}
                        />
                        {form.ctc_number && (
                          <button
                            type="button"
                            onClick={() =>
                              handleChange({ target: { name: 'ctc_number', value: '' } })
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Clear CTC Number"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Issued Date *</label>
                      <input
                        type="date"
                        name="issued_date"
                        required
                        value={form.issued_date}
                        onChange={handleChange}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editingId ? 'Updating...' : 'Saving & Printing...'}
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      {editingId ? `Update & Print (${form.paper_size})` : `Save & Print (${form.paper_size})`}
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Certificate Preview */}
            <div
              ref={previewScrollRef}
              className="flex-1 w-full min-w-0 lg:h-full lg:overflow-y-auto overscroll-contain scroll-smooth rounded-xl print:h-auto print:overflow-visible"
            >
              <div
                ref={previewContainerRef}
                className="bg-slate-200/70 border border-slate-300/80 rounded-xl px-4 pt-2 pb-4 flex justify-center items-start print:bg-transparent print:border-0 print:p-0 print:overflow-visible print:block"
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
            </div>
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="no-print print:hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5">
              <div className="flex items-start gap-3.5">
                <div className="shrink-0 w-10 h-10 rounded-full bg-red-50 border border-red-100 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    Delete clearance record?
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Permanenteng mabubura ang record na ito sa database. Hindi na ito maibabalik.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 truncate">
                    {deleteTarget.business_name}
                  </span>
                  <span className="shrink-0 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {deleteTarget.barangay}
                  </span>
                </div>
                <p className="text-slate-600 truncate">
                  Owner: {deleteTarget.owner_name || '—'}
                </p>
                <p className="text-slate-500 font-mono text-[11px]">
                  OR #: {deleteTarget.or_number || '—'} · Date: {deleteTarget.issued_date || '—'}
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteLog}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Yes, Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
