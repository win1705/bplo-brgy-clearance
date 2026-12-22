import { getBarangayByName, DEFAULT_MUNICIPAL_LOGO, PAPER_SIZES } from '../config/barangays';

export default function ClearanceCertificate({ data }) {
  const barangayInfo = getBarangayByName(data.barangay);
  const paper = PAPER_SIZES.find((p) => p.id === data.paper_size) || PAPER_SIZES[0];

  const formattedDate = data.issued_date
    ? new Date(data.issued_date + 'T00:00:00').toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <div
      className="print-area relative mx-auto bg-white text-slate-900 shadow-lg border border-slate-200 flex flex-col justify-between p-10 md:p-12"
      style={{
        width: paper.width,
        minHeight: paper.height,
        boxSizing: 'border-box',
      }}
    >
      {/* Subtle Watermark */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
        <img
          src={barangayInfo.logo}
          alt=""
          className="w-96 h-96 object-contain"
        />
      </div>

      {/* Header */}
      <div className="relative z-10">
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-4">
          <img
            src={DEFAULT_MUNICIPAL_LOGO}
            alt="Bayan ng Angat Seal"
            className="w-24 h-24 object-contain shrink-0"
            />

          <div className="text-center px-4">
            <p className="text-xs uppercase tracking-widest text-slate-600">
              Republic of the Philippines
            </p>
            <p className="text-xs uppercase tracking-wider text-slate-600">
              Province of Bulacan • Municipality of Angat
            </p>
            <h1 className="text-lg font-bold uppercase tracking-wide text-slate-900 mt-1">
              Barangay {data.barangay || '__________'}
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-900 mt-0.5">
              Office of the Punong Barangay
            </p>
          </div>

          <img
            src={barangayInfo.logo}
            alt={`Barangay ${data.barangay} Seal`}
            className="w-24 h-24 object-contain shrink-0"
            />
         </div>

        {/* Title */}
        <div className="text-center mt-8 mb-6">
          <h2 className="text-2xl font-extrabold uppercase tracking-[0.15em] text-slate-900 underline underline-offset-8 decoration-2">
            Barangay Business Clearance
          </h2>
          {data.control_no && (
            <p className="text-xs text-slate-600 mt-3 font-mono">
              Control No.: <span className="font-semibold text-slate-900">{data.control_no}</span>
            </p>
          )}
        </div>

        {/* Body */}
        <div className="space-y-5 text-[15px] leading-relaxed text-justify mt-6">
          <p className="font-semibold uppercase tracking-wide">
            To Whom It May Concern:
          </p>

          <p className="indent-10">
            This is to certify that{' '}
            <span className="font-bold uppercase border-b border-slate-400 px-1">
              {data.business_name || '____________________'}
            </span>
            , owned and operated by{' '}
            <span className="font-bold uppercase border-b border-slate-400 px-1">
              {data.owner_name || '____________________'}
            </span>
            , with business address at{' '}
            <span className="font-semibold border-b border-slate-400 px-1">
              {data.business_address || `Barangay ${data.barangay || '____'}, Angat, Bulacan`}
            </span>
            , engaged in{' '}
            <span className="font-semibold border-b border-slate-400 px-1">
              {data.nature_of_business || '____________________'}
            </span>
            , has complied with the requirements for{' '}
            <span className="font-bold uppercase">{data.clearance_type || 'RENEWAL'}</span>{' '}
            of Barangay Business Clearance.
          </p>

          <p className="indent-10">
            This clearance is issued upon the request of the above-named applicant for{' '}
            <span className="font-semibold">Business Permit / Licensing</span> purposes with
            the Business Permit and Licensing Office (BPLO) of the Municipality of Angat,
            Bulacan, and is valid unless revoked for valid cause.
          </p>

          <p className="indent-10">
            Issued this{' '}
            <span className="font-semibold">{formattedDate || '__________'}</span> at
            Barangay {data.barangay || '__________'}, Angat, Bulacan.
          </p>
        </div>

        {/* Payment Details */}
        {(data.or_number || data.amount_paid) && (
          <div className="mt-8 w-64 border border-slate-300 rounded p-3 text-xs space-y-1 bg-slate-50/60">
            <p className="flex justify-between">
              <span className="text-slate-600">O.R. Number:</span>
              <span className="font-mono font-semibold">{data.or_number || '—'}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-600">Amount Paid:</span>
              <span className="font-semibold">
                {data.amount_paid ? `₱ ${Number(data.amount_paid).toFixed(2)}` : '—'}
              </span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-600">Issued Date:</span>
              <span className="font-semibold">{formattedDate || '—'}</span>
            </p>
          </div>
        )}
      </div>

      {/* Signatory Footer */}
      <div className="relative z-10 mt-14 flex items-end justify-between">
        <div className="text-xs text-slate-500">
          <p>Not valid without official seal.</p>
          {data.remarks && (
            <p className="mt-1 text-slate-600">Remarks: {data.remarks}</p>
          )}
        </div>

        <div className="text-center w-64">
          <div className="border-b border-slate-900 pb-1 font-bold uppercase text-sm">
            {data.issued_by || 'PUNONG BARANGAY'}
          </div>
          <p className="text-xs uppercase tracking-wider text-slate-600 mt-1">
            Punong Barangay / Authorized Signatory
          </p>
        </div>
      </div>
    </div>
  );
}
