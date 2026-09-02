import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact us — Sound It Out" },
      {
        name: "description",
        content:
          "Questions about Sound It Out phonics practice, your parent account or a child's progress? Send us a message and we'll reply by email.",
      },
      { property: "og:title", content: "Contact Sound It Out" },
      {
        property: "og:description",
        content: "Get in touch about accounts, progress reports, privacy or feedback.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      subject: String(data.get("subject") ?? "").trim() || null,
      message: String(data.get("message") ?? "").trim(),
    };
    if (!payload.name || !payload.email || !payload.message) {
      toast.error("Please fill in your name, email and message.");
      return;
    }

    setSending(true);
    const { error } = await supabase.from("contact_messages").insert(payload);
    setSending(false);

    if (error) {
      toast.error("Sorry, that didn't send. Please try again.");
      return;
    }
    form.reset();
    setSent(true);
    toast.success("Thanks — your message is on its way.");
  }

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
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Contact us</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Questions about your parent account, a child's progress, privacy, or an idea for the app?
          Send a message and we'll reply to the email you give below.
        </p>

        {sent ? (
          <div className="mt-10 rounded-3xl bg-secondary p-8 text-center">
            <p className="text-4xl">✉️</p>
            <h2 className="mt-3 text-2xl font-black">Message received</h2>
            <p className="mt-2 text-muted-foreground">
              Thanks for getting in touch — we'll be in contact soon.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-6 rounded-full border-2 border-border px-6 py-3 font-bold transition hover:bg-accent"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-10 grid gap-5 rounded-3xl bg-card p-6 shadow-sm">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" name="name" autoComplete="name" required />
              <Field label="Email" name="email" type="email" autoComplete="email" required />
            </div>
            <Field label="Subject" name="subject" placeholder="Optional" />
            <label className="grid gap-2">
              <span className="text-sm font-bold">Message</span>
              <textarea
                name="message"
                rows={6}
                required
                maxLength={5000}
                className="rounded-2xl border-2 border-border bg-background px-4 py-3 outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              disabled={sending}
              className="justify-self-start rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-md transition hover:scale-105 disabled:opacity-60"
            >
              {sending ? "Sending…" : "Send message"}
            </button>
          </form>
        )}

        <section className="mt-12 grid gap-8 sm:grid-cols-2">
          <div>
            <h2 className="text-xl font-black">Support</h2>
            <p className="mt-2 text-muted-foreground">
              Trouble signing in, a child profile that won't save, or audio that won't play? Include
              the child's first name and the level so we can find it quickly.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-black">Privacy &amp; data</h2>
            <p className="mt-2 text-muted-foreground">
              We store only a first name and avatar for each child, never child logins or
              advertising. Ask us any time to delete your account and all its data.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to="/" className="font-semibold hover:text-foreground">
          Home
        </Link>
        <span className="px-2">·</span>
        <Link to="/privacy" className="font-semibold hover:text-foreground">
          Privacy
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

function Field({
  label,
  name,
  type = "text",
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold">{label}</span>
      <input
        name={name}
        type={type}
        className="rounded-2xl border-2 border-border bg-background px-4 py-3 outline-none focus:border-primary"
        {...rest}
      />
    </label>
  );
}
