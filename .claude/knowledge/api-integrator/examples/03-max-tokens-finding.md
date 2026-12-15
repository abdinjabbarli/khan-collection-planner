# Worked example: Thinking counts against max_tokens (2026-12-14)

Status: **executed** by Kofi (record condensed on 2026-12-15 from the evidence named below).

Static review against the installed SDK types. Finding #1: with always-on thinking, 600/1,024 output tokens could truncate the JSON. Decision #6 raised them to 2,000/2,048 (`netlify/server/limits.ts`). Evidence: `docs/architecture-discussions.md` § Kofi. Interviewed again on 2026-12-15.
