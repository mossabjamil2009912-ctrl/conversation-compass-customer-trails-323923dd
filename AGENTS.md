<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Quote-user RPCs carry the server-sealed session through a same-origin, memory-only header transport; never expose an admin session token. Why: embedded browsers may block cookies while quote ownership must remain enforced.
- Embedded or sw-bypassed pages neither restore nor persist app query snapshots, and delete only app snapshot keys. Why: stale fallback data must not conceal failed live reads or erase queued messages.
- Every dismissible UI layer (modal, drawer, sub-tab, or multi-step wizard past step 0) registers with `useBackLayer` from `src/lib/use-back-layer.ts`. Why: mobile hardware/gesture Back must step back inside the app and only exit from the root screen.
- Private engineer-add page `/acts/add` (`acts_.add.tsx`, `acts-adder.functions.ts`) is guarded by `ENGINEER_ADDER_CODE`, separate from `DASHBOARD_PASSWORD`; it only inserts pending engineers (`added_via='adder'`) and edits those rows. Why: owner wants a shareable link with add-only rights.
- Typed-in extra locations/services/specialties persist in server-only `acts_options`; built-in lists live in `acts-data.ts` (`SERVICE_GROUPS`, `SPECIALTIES`). Why: new options must reappear for the next engineer.
- Public engineer self-registration `/acts/join` (`JoinEngineers` in `EngineerForm.tsx`, `joinLoad`/`joinSave`): phone-only entry, no code; rows get `added_via='self'`, always pending, and can only be edited by the same phone while pending. Why: owner wants engineers to register themselves without a code.
- User-mode result windows (quote, PVsyst, feasibility, SLD, «ملف المنظومة») end with only `FileActions` (تحميل / مشاركة) sharing the PDF file itself via `file-share.ts`; PDFs are prepared before the tap so the share sheet keeps user activation. Quote and feasibility HTML → vector PDF via `dom-pdf.ts` (browser layout redrawn as real text/shapes with static Cairo TTFs `public/fonts/pdf-cairo-*.ttf`, never screenshots); system file merges parts with pdf-lib, SLD always light + portrait there. Why: owner wants file sharing, not links or print dialogs.
- HV systems with 2+ inverters offer an optional «بند لوحة AC Protection Grid» extra (next to grounding/lightning/mounts, `extra-bundles.ts`), never auto-added; the `grid_panels` item is picked by `pickGridPanel` (branches ≥ inverter count, main/branch MCCB ≥ `acBreakerAmps`); `Formulas.gridPanel` hides the option. Why: owner wants the panel optional like other extras.
