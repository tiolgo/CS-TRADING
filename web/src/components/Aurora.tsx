/**
 * Aurore boréale : 4 rideaux lumineux superposés (blend screen, flous, skewés)
 * qui ondulent indépendamment + un voile de fond. Pas un simple halo.
 */
export default function Aurora() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="aurora-wash" />
      <span className="aurora-curtain" style={{ left: "6%", animationDuration: "15s" }} />
      <span className="aurora-curtain curtain-2" style={{ left: "28%", animationDuration: "21s", animationDelay: "-7s" }} />
      <span className="aurora-curtain curtain-3" style={{ left: "52%", animationDuration: "17s", animationDelay: "-3s" }} />
      <span className="aurora-curtain curtain-2" style={{ left: "72%", width: "22%", animationDuration: "24s", animationDelay: "-12s" }} />
    </div>
  );
}
