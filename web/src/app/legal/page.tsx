import type { Metadata } from "next";
import { LegalShell, Section } from "@/components/Legal";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Legal Notice",
  description: "Publisher, hosting and legal identification for cschart.",
  alternates: { canonical: `${SITE_URL}/legal` },
};

export default function LegalNoticePage() {
  return (
    <LegalShell
      title="Legal Notice"
      updated="June 12, 2026"
      intro="Legal identification of the publisher and host of cschart (cschart.com), in accordance with French law (Article 6 III of Law no. 2004-575 for confidence in the digital economy)."
    >
      <Section title="1. Publisher">
        <p>
          The Service is published by Tidiane Ciavarella, a sole proprietor (entrepreneur individuel) registered in
          France.
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>SIREN: 901 898 668</li>
          <li>Business activity code (APE): 62.01Z (computer programming)</li>
          <li>Registered with the French National Business Register (RNE) on November 14, 2025</li>
          <li>Business address: 45 rue Jeanne d’Arc, 57570 Gavisse, France</li>
          <li>
            Contact: <a href="mailto:support@cschart.com" className="underline">support@cschart.com</a>
          </li>
        </ul>
        <p>
          VAT: not applicable, Article 293 B of the French General Tax Code (VAT exemption for small businesses).
        </p>
      </Section>

      <Section title="2. Director of publication">
        <p>The director of publication is Tidiane Ciavarella.</p>
      </Section>

      <Section title="3. Hosting">
        <p>The Service is hosted by:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, United States — application hosting and delivery
            (<a href="https://vercel.com" className="underline" rel="noreferrer" target="_blank">vercel.com</a>).
          </li>
          <li>
            Supabase, Inc., 970 Toa Payoh North #07-04, Singapore 318992 — database, authentication and storage
            (<a href="https://supabase.com" className="underline" rel="noreferrer" target="_blank">supabase.com</a>).
          </li>
        </ul>
      </Section>

      <Section title="4. Intellectual property">
        <p>
          The Service, including its design, software, brand, indices and content, is the property of the publisher
          or its licensors and is protected by intellectual property law. cschart is an independent product and is
          not affiliated with, endorsed by, or sponsored by Valve Corporation, Steam, or any marketplace.
        </p>
      </Section>

      <Section title="5. Further terms">
        <p>
          Your use of the Service is also governed by our{" "}
          <a href="/terms" className="underline">Terms of Service</a>,{" "}
          <a href="/privacy" className="underline">Privacy Policy</a> and{" "}
          <a href="/refunds" className="underline">Refund &amp; Cancellation Policy</a>.
        </p>
      </Section>
    </LegalShell>
  );
}
