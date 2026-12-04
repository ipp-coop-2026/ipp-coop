// Optional overrides for the shared database client (src/lib/db/client.ts). Declared so they can be read
// with Vite's static import.meta.env.NAME form, which also works in server routes.
interface ImportMetaEnv {
  readonly VITE_SHARED_DB_URL?: string;
  readonly VITE_SHARED_DB_KEY?: string;
}
