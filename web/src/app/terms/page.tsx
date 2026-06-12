import type { Metadata } from "next";
import { LegalShell, Section } from "@/components/Legal";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms governing your use of cschart.",
  alternates: { canonical: `${SITE_URL}/terms` },
};

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      updated="June 11, 2026"
      intro="These Terms of Service govern your access to and use of cschart (the “Service”), operated by Tidiane Ciavarella, a sole proprietor (entrepreneur individuel) registered in France under SIREN 901 898 668, with a business address at 45 rue Jeanne d’Arc, 57570 Gavisse, France (“we”, “us”). By creating an account or using the Service, you agree to these Terms."
    >
      <Section title="1. The Service">
        <p>
          cschart is an analytics platform providing charts, technical indicators, price tracking, watchlists,
          portfolio tracking and alerts for Counter-Strike 2 skins. The Service is provided for informational
          purposes only and does not constitute financial, investment or trading advice.
        </p>
        <p>
          cschart is an independent product and is not affiliated with, endorsed by, or sponsored by Valve
          Corporation, Steam, Skinport, CSFloat, or any marketplace. All trademarks belong to their respective
          owners.
        </p>
      </Section>

      <Section title="2. Eligibility and accounts">
        <p>
          You must be at least 16 years old (or the age of digital consent in your country) to use the Service.
          You are responsible for the accuracy of your account information and for keeping your credentials
          secure. You are responsible for all activity under your account.
        </p>
      </Section>

      <Section title="3. Subscriptions, billing and cancellation">
        <p>
          Some features require a paid subscription. Paid plans are billed in advance through our payment
          processor, Stripe, on a recurring basis (monthly or every three months, depending on the plan you
          choose). Subscriptions renew automatically until cancelled.
        </p>
        <p>
          You can cancel at any time from the customer portal (Manage subscription). Upon cancellation, your
          paid access continues until the end of the current billing period, after which it will not renew.
          Refunds are governed by our Refund &amp; Cancellation Policy.
        </p>
        <p>
          Prices are shown in US dollars and may exclude applicable taxes. We may change prices for future
          billing periods with prior notice.
        </p>
      </Section>

      <Section title="4. Acceptable use">
        <p>
          You agree not to misuse the Service, including: attempting to scrape, resell or redistribute our data;
          circumventing access controls or rate limits; reverse engineering the Service; or using it for any
          unlawful purpose. We may suspend or terminate accounts that violate these Terms.
        </p>
      </Section>

      <Section title="5. Market data and accuracy">
        <p>
          Prices and statistics are derived from third-party market data and from our own computed history. They
          are provided “as is”, may be delayed or inaccurate, and may differ from any given marketplace. You are
          solely responsible for verifying prices on the relevant marketplace before any transaction. We do not
          guarantee any outcome or return.
        </p>
      </Section>

      <Section title="6. Intellectual property">
        <p>
          The Service, including its design, software, indices and content, is owned by us or our licensors and
          is protected by intellectual property laws. We grant you a limited, non-exclusive, non-transferable
          right to use the Service for your personal use, subject to these Terms.
        </p>
      </Section>

      <Section title="7. Disclaimers and limitation of liability">
        <p>
          The Service is provided “as is” and “as available”, without warranties of any kind. To the maximum
          extent permitted by law, we shall not be liable for any indirect, incidental or consequential damages,
          or for any trading losses, arising from your use of the Service. Nothing in these Terms limits
          liability that cannot be limited under applicable law.
        </p>
      </Section>

      <Section title="8. Changes">
        <p>
          We may modify the Service or these Terms. Material changes will be notified by updating the date above
          or by other reasonable means. Continued use after changes constitutes acceptance.
        </p>
      </Section>

      <Section title="9. Governing law">
        <p>
          These Terms are governed by French law. Any dispute will be subject to the competent French courts,
          without prejudice to mandatory consumer protection rules of your country of residence.
        </p>
      </Section>

      <Section title="10. Contact">
        <p>
          Questions about these Terms: <a href="mailto:support@cschart.com" className="underline">support@cschart.com</a>.
        </p>
      </Section>
    </LegalShell>
  );
}
