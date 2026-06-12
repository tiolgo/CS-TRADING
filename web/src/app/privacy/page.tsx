import type { Metadata } from "next";
import { LegalShell, Section } from "@/components/Legal";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How cschart collects, uses and protects your data.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      updated="June 11, 2026"
      intro="This Privacy Policy explains how cschart, operated by Tidiane Ciavarella (entrepreneur individuel, SIREN 901 898 668, 45 rue Jeanne d’Arc, 57570 Gavisse, France) as data controller, processes your personal data in accordance with the EU General Data Protection Regulation (GDPR)."
    >
      <Section title="1. Data we collect">
        <p>We collect:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Account data: your email address (via our authentication provider).</li>
          <li>Content you create: watchlists, portfolio entries, price alerts and notification settings.</li>
          <li>
            Payment data: handled directly by Stripe. We do not store your card details; we keep a Stripe
            customer identifier and your subscription status.
          </li>
          <li>Technical data: server logs, IP address and basic usage needed to operate and secure the Service.</li>
          <li>
            Notification identifiers you choose to provide (for example a Discord webhook URL or Telegram chat
            id), used only to deliver the alerts you request.
          </li>
        </ul>
        <p>
          Market data displayed on the Service (skin prices, listings) comes from third parties such as Skinport
          and is not your personal data.
        </p>
      </Section>

      <Section title="2. Why we use it and legal bases">
        <ul className="ml-5 list-disc space-y-1">
          <li>To provide the Service and your account (performance of a contract).</li>
          <li>To process subscriptions and payments (performance of a contract).</li>
          <li>To send the alerts and notifications you enable (your consent).</li>
          <li>To secure, maintain and improve the Service (our legitimate interest).</li>
          <li>To comply with legal and accounting obligations (legal obligation).</li>
        </ul>
      </Section>

      <Section title="3. Processors and third parties">
        <p>We share data only with providers that process it on our behalf:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Supabase: authentication, database and hosting.</li>
          <li>Stripe: payment processing and subscription management.</li>
          <li>Vercel: application hosting and delivery.</li>
          <li>Discord / Telegram: only if you opt in to receive notifications there.</li>
        </ul>
      </Section>

      <Section title="4. International transfers">
        <p>
          Some providers may process data outside the European Union. Where this occurs, transfers are covered by
          appropriate safeguards such as the European Commission Standard Contractual Clauses.
        </p>
      </Section>

      <Section title="5. Cookies">
        <p>
          We use strictly necessary cookies to keep you signed in and to operate the Service. We do not use
          advertising cookies.
        </p>
      </Section>

      <Section title="6. Retention">
        <p>
          We keep your account data for as long as your account is active. Billing records are kept for the
          period required by law. You may delete your account at any time by contacting us, after which we erase
          or anonymise your data except where retention is legally required.
        </p>
      </Section>

      <Section title="7. Your rights">
        <p>
          Under the GDPR you have the right to access, rectify, erase, restrict and port your data, and to object
          to certain processing. To exercise these rights, contact{" "}
          <a href="mailto:support@cschart.com" className="underline">support@cschart.com</a>. You also have the
          right to lodge a complaint with the French data protection authority (CNIL, www.cnil.fr).
        </p>
      </Section>

      <Section title="8. Changes and contact">
        <p>
          We may update this Policy; the date above reflects the latest version. For any privacy question,
          contact <a href="mailto:support@cschart.com" className="underline">support@cschart.com</a>.
        </p>
      </Section>
    </LegalShell>
  );
}
