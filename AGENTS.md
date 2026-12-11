<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep analytics allowlisting and parental-gate rules in src/lib/parent-safety.ts so they can be exercised independently.
- ParentSafety owns navigation blocking at the root; use a fresh document when crossing the Google Analytics allowlist boundary because removing gtag does not remove its history listeners.
- Child deletion is initiated only by the dashboard's explicit confirmation action; preserve cancellation and pending/error handling.
