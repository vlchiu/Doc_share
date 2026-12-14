export default function TransferProgress({ label, message, percent }) {
  return (
    <div className="ds-transfer-progress text-sm">
      <p>{message}</p>
      <div
        className="ds-transfer-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
        data-indeterminate={percent == null}
      >
        <span style={{ "--ds-transfer-scale": (percent ?? 100) / 100 }} />
      </div>
    </div>
  );
}
