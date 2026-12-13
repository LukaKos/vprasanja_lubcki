# Project memory

## Product intent & audience

- Fun social quiz app ("most likely to…" style): each question asks users to pick one of six fixed friend names — nika, maria, tai, zika, azbe, luka.
- After submitting, answers are stored server-side and results show per-question vote counts per name.
- Audience: casual friend group; playful, low-stakes voting.

## Brand personality & voice

- Playful, friendly, informal tone; short casual labels and confirmations.

## Visual design & UX direction

- Dark theme with green accent highlights.
- Clean card-based layout; works responsively on mobile and desktop.
- Results rendered as bar charts per question, most popular name visually highlighted; total vote counter at top.
- Refresh button to see new votes; "answer again" flow to retake the quiz.
- Saving state shows a confirmation indicator; errors surfaced with an inline message.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react; `@/` path alias for imports (per `.bolt/prompt`).
- All picks saved to the database in one batch on submit (single write per session).
- Data stored in a Supabase `votes` table; aggregate counts computed for results.
- Four sample questions shipped as placeholders pending user-provided wording.
- Authentication: no login; anonymous submissions are kept.

## Open questions & assumptions

- User should supply final question wording (current four are sample questions).
- Assumed one submission per user per session; no deduplication or identity tracking yet.
- Whether results should be visible before voting (currently only after submit) is undecided.