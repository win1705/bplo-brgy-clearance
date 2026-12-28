import { getBarangayByName, PAPER_SIZES } from '../config/barangays';

function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function formatIssuedDate(dateStr) {
  if (!dateStr) return '___ day of ____________';
  const d = new Date(dateStr + 'T00:00:00');
  const day = getOrdinal(d.getDate());
  const month = d.toLocaleDateString('en-PH', { month: 'long' });
  const year = d.getFullYear();
  return `${day} day of ${month} ${year}`;
}

export default function ClearanceCertificate({ data }) {
  const barangayInfo = getBarangayByName(data.barangay);
  const paper = PAPER_SIZES.find((p) => p.id === data.paper_size) || PAPER_SIZES[0];

  const type = (data.clearance_type || 'New').toLowerCase();
  const isNew = type === 'new';
  const isRenew = type === 'renewal' || type === 'renew';
  const isClosure = type === 'closure';
  const isTransfer = type === 'transfer';

  const year = data.issued_date
    ? new Date(data.issued_date + 'T00:00:00').getFullYear()
    : 2026;

  return (
    <div
      className="print-area relative mx-auto bg-white text-slate-900 shadow-lg overflow-hidden"
      style={{
        width: paper.width,
        height: paper.height,
        maxHeight: paper.height,
        boxSizing: 'border-box',
      }}
    >
      {/* Full-Bleed Embedded Barangay Template JPG */}
      <img
        src={barangayInfo.template}
        alt={`Barangay ${data.barangay} Letterhead`}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
      />

      {/* Overlaid Certificate Text Content */}
      <div className="relative z-10 h-full flex flex-col justify-start px-[11%] pt-[26%] pb-[13%] font-serif text-slate-900">
        {/* Title */}
        <div className="text-center mb-6">
          <h2 className="text-[26px] font-sans font-black uppercase tracking-[0.04em] text-slate-900 leading-tight">
            Barangay Business Clearance
          </h2>
          <p className="text-[12px] font-sans font-bold uppercase tracking-[0.12em] text-slate-800 mt-1.5">
            Is Hereby Granted To:
          </p>
        </div>

        {/* Business Details Centered Stack */}
        <div className="text-center space-y-3.5 my-3">
          <div>
            <p className="text-[25px] font-sans font-extrabold uppercase tracking-wide text-slate-900 leading-tight">
              {data.business_name || 'SAMPLE NAME'}
            </p>
            <p className="text-[11px] italic text-slate-700">(Business Name)</p>
          </div>

          <div>
            <p className="text-[15px] font-sans font-extrabold uppercase tracking-wide text-slate-900">
              {data.nature_of_business || 'SAMPLE NATURE'}
            </p>
            <p className="text-[11px] italic text-slate-700">(Nature of Business)</p>
          </div>

          <div>
            <p className="text-[20px] font-sans font-extrabold uppercase tracking-wide text-slate-900 leading-tight">
              {data.owner_name || 'SAMPLE OWNER'}
            </p>
            <p className="text-[11px] italic text-slate-700">(Business Owner)</p>
          </div>

          <div>
            <p className="text-[14px] font-sans font-bold uppercase tracking-wide text-slate-900">
              {data.business_address?.trim()
                ? `${data.business_address.trim()}, Brgy. ${data.barangay}, Angat, Bulacan`
                : `Brgy. ${data.barangay}, Angat, Bulacan`}
            </p>
            <p className="text-[11px] italic text-slate-700">(Business Address)</p>
          </div>
        </div>

        {/* Body Paragraphs */}
        <div className="space-y-3.5 text-[13px] leading-[1.55] text-justify mt-7">
          <p>
            The proposed business establishment to be located within this Barangay, which is applying for a Barangay Business Clearance for the purpose of securing the corresponding Mayor&apos;s Permit, has been found to be in compliance with the applicable Barangay ordinances, rules, and regulations currently in force.
          </p>

          <p>
            In view of the foregoing, the undersigned hereby interposes no objection to the issuance of the corresponding Mayor&apos;s Permit being applied for.
          </p>

          <p>
            This clearance shall be valid until <strong className="font-bold">December 31, {year}</strong>, unless sooner suspended, cancelled, or revoked for violation of any applicable law, ordinance, rule, or regulation.
          </p>

          <p className="pt-1">
            Issued this <strong className="font-bold">{formatIssuedDate(data.issued_date)}</strong> at Municipality of Angat, Province of Bulacan.
          </p>
        </div>

        {/* Bottom Left: Business Status + OR/CTC */}
        <div className="mt-8 text-[12.5px] leading-snug">
          <p className="font-semibold mb-1.5">Business Status</p>
          <div className="space-y-1 mb-3">
            <label className="flex items-center gap-1.5 font-sans font-bold text-[11.5px] tracking-wide">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] border-slate-900 text-[10px] leading-none">
                {isNew ? '✓' : ''}
              </span>
              NEW
            </label>
            <label className="flex items-center gap-1.5 font-sans font-bold text-[11.5px] tracking-wide">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] border-slate-900 text-[10px] leading-none">
                {isRenew ? '✓' : ''}
              </span>
              RENEW
            </label>

            {isClosure && (
              <label className="flex items-center gap-1.5 font-sans font-bold text-[11.5px] tracking-wide">
                <span className="inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] border-slate-900 text-[10px] leading-none">
                  ✓
                </span>
                CLOSURE
              </label>
            )}

            {isTransfer && (
              <label className="flex items-center gap-1.5 font-sans font-bold text-[11.5px] tracking-wide">
                <span className="inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] border-slate-900 text-[10px] leading-none">
                  ✓
                </span>
                TRANSFER
              </label>
            )}
          </div>

          <div
          className="space-y-0.5 text-[12.5px] leading-snug"
          style={{
            fontFamily: '"Times New Roman", Times, serif',
            fontVariantNumeric: 'lining-nums tabular-nums',
          }}
        >
          <p>
            <strong>OR Number:</strong> {data.or_number || '__________'}
          </p>
          <p>
            <strong>OR Amount:</strong>{' '}
            {data.amount_paid !== '' && data.amount_paid != null
              ? `₱${Number(data.amount_paid).toLocaleString('en-PH', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : '__________'}
          </p>
          <p>
            <strong>CTC Number:</strong> {data.ctc_number || '__________'}
          </p>
        </div>

        </div>
      </div>
    </div>
  );
}
