import type { Metadata } from "next";
import { LegalShell, Section } from "@/components/Legal";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description: "How cancellations and refunds work at cschart.",
  alternates: { canonical: `${SITE_URL}/refunds` },
};

export default function RefundsPage() {
  return (
    <LegalShell
      title="Refund & Cancellation Policy"
      updated="June 11, 2026"
      intro="This policy explains how subscriptions, cancellations and refunds work at cschart."
    >
      <Section title="1. Billing">
        <p>
          Paid plans are billed in advance through Stripe, on a recurring basis (monthly, or every three months
          for the quarterly plan). Subscriptions renew automatically until you cancel.
        </p>
      </Section>

      <Section title="2. Cancel anytime">
        <p>
          You can cancel at any time, in a few clicks, from the customer portal (open the account menu and select
          “Manage subscription”). When you cancel, your paid access remains active until the end of the current
          billing period, and you will not be charged again.
        </p>
      </Section>

      <Section title="3. Refunds">
        <p>
          Because access continues until the end of the period you already paid for, we do not provide partial
          refunds for unused time, except where required by applicable law. If you were charged in error or
          experienced a technical issue that prevented use of the Service, contact us and we will review your case
          in good faith.
        </p>
      </Section>

      <Section title="4. EU right of withdrawal">
        <p>
          The Service is digital content supplied immediately upon subscription. By subscribing and starting to
          use the paid features, you acknowledge that you may lose the standard 14-day right of withdrawal for
          digital services under EU consumer law. This does not affect your statutory rights.
        </p>
      </Section>

      <Section title="5. Free plan">
        <p>The Free plan involves no payment and can be used without a subscription.</p>
      </Section>

      <Section title="6. Contact">
        <p>
          For any billing question: <a href="mailto:support@cschart.com" className="underline">support@cschart.com</a>.
        </p>
      </Section>
    </LegalShell>
  );
}
