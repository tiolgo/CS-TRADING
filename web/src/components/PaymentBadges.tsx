/**
 * Moyens de paiement acceptés (via Stripe) + mention "secure checkout".
 * Marques affichées car réellement acceptées au checkout Stripe.
 * Apple Pay / Google Pay s'affichent au checkout si activés dans Stripe + domaine vérifié.
 */
const card = "flex h-7 w-11 items-center justify-center rounded-md bg-white";

function Visa() {
  return (
    <div className={card} title="Visa">
      <span className="font-display text-[11px] font-bold italic tracking-tight text-[#1434CB]">VISA</span>
    </div>
  );
}

function Mastercard() {
  return (
    <div className={card} title="Mastercard">
      <svg viewBox="0 0 32 20" className="h-4 w-auto" aria-hidden="true">
        <circle cx="13" cy="10" r="6" fill="#EB001B" />
        <circle cx="19" cy="10" r="6" fill="#F79E1B" />
        <path d="M16 5.2a6 6 0 0 1 0 9.6 6 6 0 0 1 0-9.6Z" fill="#FF5F00" />
      </svg>
    </div>
  );
}

function Amex() {
  return (
    <div className="flex h-7 w-11 items-center justify-center rounded-md bg-[#1F72CF]" title="American Express">
      <span className="font-display text-[9px] font-bold tracking-tight text-white">AMEX</span>
    </div>
  );
}

function ApplePay() {
  return (
    <div className="flex h-7 w-11 items-center justify-center gap-0.5 rounded-md bg-black ring-1 ring-white/15" title="Apple Pay">
      <svg viewBox="0 0 24 24" className="h-3 w-3 fill-white" aria-hidden="true">
        <path d="M16.07 13.2c-.03-2.6 2.12-3.85 2.22-3.9-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.94-3.94.94-.81 0-2.07-.92-3.4-.9-1.75.03-3.36 1.02-4.26 2.58-1.82 3.15-.47 7.8 1.3 10.36.86 1.25 1.89 2.66 3.24 2.61 1.3-.05 1.79-.84 3.36-.84s2.01.84 3.39.81c1.4-.02 2.29-1.28 3.15-2.54.99-1.46 1.4-2.87 1.42-2.94-.03-.01-2.72-1.04-2.75-4.12M13.6 5.6c.72-.87 1.2-2.08 1.07-3.28-1.03.04-2.28.69-3.02 1.55-.66.77-1.24 2-1.08 3.18 1.15.09 2.32-.58 3.03-1.45" />
      </svg>
      <span className="text-[10px] font-medium text-white">Pay</span>
    </div>
  );
}

function GooglePay() {
  return (
    <div className="flex h-7 w-12 items-center justify-center gap-0.5 rounded-md bg-white" title="Google Pay">
      <span className="font-display text-[11px] font-bold">
        <span className="text-[#4285F4]">G</span>
        <span className="text-[#EA4335]">o</span>
        <span className="text-[#FBBC05]">o</span>
        <span className="text-[#4285F4]">g</span>
        <span className="text-[#34A853]">l</span>
        <span className="text-[#EA4335]">e</span>
      </span>
      <span className="text-[10px] font-medium text-zinc-600">Pay</span>
    </div>
  );
}

export default function PaymentBadges() {
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Visa />
        <Mastercard />
        <Amex />
        <ApplePay />
        <GooglePay />
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        Secure checkout by Stripe · Cancel anytime
      </p>
    </div>
  );
}
