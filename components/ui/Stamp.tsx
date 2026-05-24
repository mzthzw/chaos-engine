type StampKind = "DEFENDED" | "CONCEDED" | "FAILED";

interface Props {
  kind: StampKind;
}

const COLORS: Record<StampKind, { fg: string; border: string }> = {
  DEFENDED: { fg: "#c8960c", border: "#f0ddb0" },
  CONCEDED: { fg: "#a03030", border: "#f0ddb0" },
  FAILED: { fg: "#a03030", border: "#f0ddb0" },
};

export default function Stamp({ kind }: Props) {
  const { fg, border } = COLORS[kind];
  return (
    <div
      className="stamp font-pixel pointer-events-none absolute left-1/2 top-1/2 select-none"
      style={{
        color: fg,
        border: `4px solid ${border}`,
        padding: "0.5rem 1.2rem",
        fontSize: "1.1rem",
        background: "rgba(21, 14, 6, 0.55)",
        boxShadow: `0 0 0 2px ${fg}, 0 0 18px rgba(0,0,0,0.6)`,
        letterSpacing: "0.18em",
        zIndex: 5,
      }}
    >
      {kind}
    </div>
  );
}
