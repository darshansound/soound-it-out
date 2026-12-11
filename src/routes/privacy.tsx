import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Sound It Out" },
      {
        name: "description",
        content:
          "Sound It Out privacy policy: what data we collect, how we use it, and how parents can manage or delete child profiles.",
      },
      { property: "og:title", content: "Privacy Policy — Sound It Out" },
      {
        property: "og:description",
        content:
          "What data Sound It Out collects, how it is used, and how parents can manage or delete it.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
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
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Privacy Policy</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          This policy explains what information Sound It Out collects, how we use it, and the choices
          parents have. If you have questions, please{" "}
          <Link to="/contact" className="font-semibold underline underline-offset-4 hover:text-foreground">
            contact us
          </Link>
          .
        </p>

        <section className="mt-10 space-y-10">
          <PolicySection title="1. Information we collect">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Parent account data:</strong> email address and authentication information
                managed by our backend auth provider.
              </li>
              <li>
                <strong>Child profile data:</strong> a first name and an optional avatar image chosen
                when a parent creates a child profile. We do not ask children for an email address,
                password, or any contact information.
              </li>
              <li>
                <strong>Learning data:</strong> practice attempts, correct and incorrect taps, word
                mastery status, level progress, and streaks. This is used to show parents how their
                child is doing.
              </li>
              <li>
                <strong>Contact messages:</strong> name, email, subject, and message when a parent
                uses the contact form.
              </li>
            </ul>
          </PolicySection>

          <PolicySection title="2. How we use information">
            <ul className="list-disc space-y-2 pl-5">
              <li>To provide the phonics practice experience and track each child&apos;s progress.</li>
              <li>To display progress, accuracy, and weak-sound reports to the parent.</li>
              <li>To respond to support questions sent through the contact form.</li>
              <li>To keep accounts secure and fix technical problems.</li>
            </ul>
          </PolicySection>

          <PolicySection title="3. Sharing and advertising">
            <p>
              We do not sell personal information. We do not show advertising to children or parents.
              We share data with service providers for hosting, authentication, data storage, and
              the analytics described below, only as far as necessary to operate and understand the service.
            </p>
          </PolicySection>

          <PolicySection title="4. Children&apos;s privacy">
            <p>
              Sound It Out is designed for children ages 4–7 to use with a parent or guardian. We do not
              knowingly collect personal information directly from children. Child profiles are created
              and managed by the parent account. We do not enable public profiles, social features, or
              direct messaging.
            </p>
          </PolicySection>

          <PolicySection title="5. Data retention and deletion">
            <p>
              We keep account and learning data while the account is active. Parents can delete a child
              profile at any time. Parents can also contact us to delete the entire parent account and
              all associated child data.
            </p>
          </PolicySection>

          <PolicySection title="6. Your choices">
            <p>
              Parents can review, update, or delete child profiles from the parent dashboard. If you
              would like to access, correct, or delete other personal data, contact us and we will
              respond within a reasonable time.
            </p>
          </PolicySection>

          <PolicySection title="7. Analytics">
            <div className="space-y-3">
              <p>Google Analytics loads only on our public Home, Privacy, Terms, and Contact pages. It does not load on sign-in pages, the parent dashboard, child profiles, phonics play screens, sessions, or sticker books. We do not send child names, learning progress, or contact-form contents to Google Analytics.</p>
              <p>Google receives public-page visit and device information. Google Analytics may use cookies on your device to measure visits and returning visitors. Advertising personalization and Google signals are disabled. See <a href="https://policies.google.com/privacy" className="underline underline-offset-4">Google&apos;s privacy policy</a> for how Google handles this information.</p>
              <p>Separately, Lovable provides site-wide visitor analytics. It uses no cookies, stores nothing on your device, does not keep IP addresses, and does not identify visitors. It records pages visited, where visitors came from, country, browser, operating system and device type, time on page, page speed, errors, and clicks. Detailed data is kept for 90 days and daily summaries for a year.</p>
              <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn&apos;t identify you.</p>
              <p>Lovable collects this data for us. <a href="https://lovable.dev/privacy" className="underline underline-offset-4">Lovable&apos;s privacy policy</a> explains how it handles it.</p>
              <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days. Parent sign-in also stores the session on your device to keep you signed in; account and learning data are handled by Lovable Cloud.</p>
            </div>
          </PolicySection>

          <PolicySection title="8. Contact us">
            <p>
              For privacy questions or deletion requests, please use the{" "}
              <Link to="/contact" className="font-semibold underline underline-offset-4 hover:text-foreground">
                contact form
              </Link>{" "}
              or email the address you receive in replies from support.
            </p>
          </PolicySection>
        </section>

        <p className="mt-10 text-sm text-muted-foreground">Last updated: December 11, 2026</p>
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
        <Link to="/terms" className="font-semibold hover:text-foreground">
          Terms
        </Link>
        <span className="px-2">·</span>
        <span>Sound It Out — phonics practice for young readers.</span>
      </footer>
    </div>
  );
}

function PolicySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xl font-black tracking-tight">{title}</h2>
      <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}
