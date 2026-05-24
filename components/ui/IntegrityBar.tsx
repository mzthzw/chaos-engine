interface Props {
  value: number;
  label?: string;
  compact?: boolean;
}

export default function IntegrityBar({ value, label = "INTEGRITY", compact = false }: Props) {
  const clamped = Math.max(0, Math.min(100, value));
  const tone = clamped < 40 ? "danger" : clamped < 70 ? "warn" : "";

  return (
    <div className={`flex flex-col gap-1 ${compact ? "" : "py-1"}`}>
      <div className="flex items-center justify-between font-pixel text-[0.7rem] text-leather">
        <span>{label}</span>
        <span
          className={clamped < 40 ? "" : "text-parchment"}
          style={clamped < 40 ? { color: "var(--mut-assumption-text)" } : undefined}
        >
          {clamped}
        </span>
      </div>
      <div className="integrity-bar">
        <div
          className={`integrity-fill ${tone}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
