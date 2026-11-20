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

## Project rules
- Indicator math and traffic-light rules live only in `src/lib/calidad.ts` (pure, tested in `calidad.test.ts`); screens must call it, never re-implement thresholds.
- Business rules for incidencias (RUT block, Alta/Crítica and Cerrada requirements) are enforced by DB triggers and mirrored client-side; keep both in sync.
- Sample data is created/removed only through the `cargar_datos_ejemplo` / `quitar_datos_ejemplo` SQL functions and flagged with `es_ejemplo`.
- "Today" comes from `configuracion.fecha_referencia` (via `useFechaRef`/`useTablero().ref`), falling back to the system date; never call `new Date()` for business dates in screens.
