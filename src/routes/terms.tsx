import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Sound It Out" },
      {
        name: "description",
        content:
          "Sound It Out terms of service for parents and guardians using the phonics practice app.",
      },
      { property: "og:title", content: "Terms of Service — Sound It Out" },
      {
        property: "og:description",
        content:
          "Terms and conditions for using Sound It Out phonics practice with child profiles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Link to="/" className="text-2xl font-black tracking-tight">
          Sound It Out
        </Link>
        <Link
          to="/auth"
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-90"
        >
          Parent sign in
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pt-6 pb-20">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Terms of Service</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          These terms apply to parents and guardians who use Sound It Out. Please read them carefully.
          If you do not agree, do not use the service.
        </p>

        <section className="mt-10 space-y-10">
          <TermsSection title="1. Agreement to terms">
            <p>
              By creating an account or allowing a child to use Sound It Out, you agree to these Terms
              of Service and our{" "}
              <Link to="/privacy" className="font-semibold underline underline-offset-4 hover:text-foreground">
                Privacy Policy
              </Link>
              .
            </p>
          </TermsSection>

          <TermsSection title="2. What the service provides">
            <p>
              Sound It Out is an educational phonics practice app. Children hear phonemes, tap them in
              order, and blend words. Parents can create child profiles, view progress, and manage
              practice. The app is not a replacement for a teacher, tutor, or reading intervention
              professional.
            </p>
          </TermsSection>

          <TermsSection title="3. Parent accounts and child profiles">
            <ul className="list-disc space-y-2 pl-5">
              <li>You must be at least 18 years old to create a parent account.</li>
              <li>You are responsible for keeping your login credentials secure.</li>
              <li>You control the child profiles linked to your account and may delete them at any time.</li>
              <li>Do not create profiles for children you do not have legal authority to supervise.</li>
            </ul>
          </TermsSection>

          <TermsSection title="4. Acceptable use">
            <p>
              You agree not to misuse the service, including attempting to access another user&apos;s
              account, scraping data, uploading harmful content, or interfering with the app&apos;s
              operation. We may suspend or terminate accounts that violate these rules.
            </p>
          </TermsSection>

          <TermsSection title="5. Intellectual property">
            <p>
              The content, design, audio, and code of Sound It Out belong to us or our licensors. You
              may use the service for personal, non-commercial purposes only. You may not copy,
              reverse-engineer, or resell the app or its content.
            </p>
          </TermsSection>

          <TermsSection title="6. Termination">
            <p>
              You may stop using the service and delete your account at any time. We may suspend or
              terminate access if we believe these terms have been violated or if continued use would
              harm the service or other users.
            </p>
          </TermsSection>

          <TermsSection title="7. Disclaimers">
            <p>
              The service is provided &quot;as is&quot; for educational practice. We do not guarantee
              specific learning outcomes. We are not responsible for technical issues outside our
              control, such as internet outages or device problems.
            </p>
          </TermsSection>

          <TermsSection title="8. Limitation of liability">
            <p>
              To the maximum extent permitted by law, Sound It Out and its operators are not liable for
              indirect, incidental, or consequential damages arising from the use or inability to use
              the service.
            </p>
          </TermsSection>

          <TermsSection title="9. Changes to these terms">
            <p>
              We may update these terms from time to time. Continued use of the service after changes
              means you accept the updated terms.
            </p>
          </TermsSection>

          <TermsSection title="10. Contact us">
            <p>
              Questions about these terms?{" "}
              <Link to="/contact" className="font-semibold underline underline-offset-4 hover:text-foreground">
                Contact us
              </Link>
              .
            </p>
          </TermsSection>
        </section>

        <p className="mt-10 text-sm text-muted-foreground">Last updated: September 2, 2026</p>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to="/" className="font-semibold hover:text-foreground">
          Home
        </Link>
        <span className="px-2">·</span>
        <Link to="/contact" className="font-semibold hover:text-foreground">
          Contact us
        </Link>
        <span className="px-2">·</span>
        <Link to="/privacy" className="font-semibold hover:text-foreground">
          Privacy
        </Link>
        <span className="px-2">·</span>
        <span>Sound It Out — phonics practice for young readers.</span>
      </footer>
    </div>
  );
}

function TermsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xl font-black tracking-tight">{title}</h2>
      <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}
