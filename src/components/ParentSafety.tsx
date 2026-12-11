import { useBlocker, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createAdditionQuestion, isAnalyticsPage, isCorrectAnswer, needsGrownUpGate } from "@/lib/parent-safety";

// Measurement IDs are public browser configuration, not private credentials.
const measurementId = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"]?.trim();
const hasAnalytics = typeof measurementId === "string" && /^G-[A-Z0-9]+$/.test(measurementId);

export function ParentSafety() {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const initialized = useRef(false);
  const [question, setQuestion] = useState<{ left: number; right: number } | null>(null);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const blocker = useBlocker({
    withResolver: true,
    enableBeforeUnload: false,
    shouldBlockFn: ({ current, next }) => {
      if (needsGrownUpGate(current.pathname, next.pathname)) {
        setQuestion(createAdditionQuestion());
        setAnswer("");
        setError("");
        return true;
      }
      if (hasAnalytics && isAnalyticsPage(current.pathname) !== isAnalyticsPage(next.pathname)) {
        // gtag retains History listeners after its script is removed. A fresh
        // document at this boundary prevents ANY private navigation reaching it.
        window.location.assign(next.pathname + router.options.stringifySearch(next.search));
        return true;
      }
      return false;
    },
  });

  useEffect(() => {
    if (!hasAnalytics || !isAnalyticsPage(pathname) || initialized.current) return;
    initialized.current = true;
    const analyticsWindow = window as typeof window & { dataLayer?: unknown[] };
    analyticsWindow.dataLayer = analyticsWindow.dataLayer || [];
    function gtag(..._args: unknown[]) {
      // gtag expects an Arguments object, not an array.
      analyticsWindow.dataLayer!.push(arguments);
    }
    gtag("set", "developer_id.dZjgwMW", true);
    gtag("js", new Date());
    gtag("config", measurementId, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement("script");
    script.id = "public-google-analytics";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);
  }, [pathname]);

  function cancel() {
    blocker.reset?.();
    setQuestion(null);
  }

  return (
    <Dialog open={blocker.status === "blocked" && question !== null} onOpenChange={(open) => { if (!open) cancel(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grown-ups only</DialogTitle>
          <DialogDescription>Ask a grown-up to answer before opening the parent dashboard.</DialogDescription>
        </DialogHeader>
        {question && (
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (!isCorrectAnswer(answer, question)) {
              setError("Not quite. Please try again.");
              return;
            }
            blocker.proceed?.();
            setQuestion(null);
          }}>
            <Label htmlFor="grown-up-answer">What is {question.left} + {question.right}?</Label>
            <Input id="grown-up-answer" inputMode="numeric" autoComplete="off" value={answer} onChange={(event) => setAnswer(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "grown-up-error" : undefined} autoFocus />
            {error && <p id="grown-up-error" role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={cancel}>Keep playing</Button>
              <Button type="submit">Continue to dashboard</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}