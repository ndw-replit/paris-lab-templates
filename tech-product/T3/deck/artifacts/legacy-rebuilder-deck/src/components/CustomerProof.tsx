type CustomerProofProps = {
  text: string;
  className?: string;
  stacked?: boolean;
  compact?: boolean;
  label?: string;
  note?: [string, string];
};

export default function CustomerProof({
  text,
  className = "",
  stacked = false,
  compact = false,
  label = "Customer proof",
  note = ["Another company's result.", "Not included in this projection."],
}: CustomerProofProps) {
  if (compact) {
    return (
      <div className={`flex items-baseline gap-[1.2vw] border-t border-primary/20 pt-[1.2vh] ${className}`}>
        <p className="shrink-0 text-[0.85vw] font-semibold uppercase tracking-[0.12em] text-primary">{label}</p>
        <p className="min-w-0 flex-1 text-[1.1vw] leading-snug text-text">{text}</p>
        <p className="shrink-0 text-[0.85vw] text-muted">
          {note[0]} {note[1]}
        </p>
      </div>
    );
  }
  return (
    <div
      className={`${stacked ? "flex flex-col" : "flex items-end justify-between gap-[3vw]"} border-t border-primary/20 pt-[1.4vh] ${className}`}
    >
      <div className="min-w-0">
        <p className="text-[0.95vw] font-semibold uppercase tracking-[0.12em] text-primary">{label}</p>
        <p className="mt-[0.5vh] text-[1.45vw] leading-snug text-text">{text}</p>
      </div>
      {stacked ? (
        <p className="mt-[1vh] text-[0.95vw] leading-snug text-muted">
          {note[0]} {note[1]}
        </p>
      ) : (
        <p className="shrink-0 text-right text-[0.95vw] leading-snug text-muted">
          {note[0]}
          <br />
          {note[1]}
        </p>
      )}
    </div>
  );
}
