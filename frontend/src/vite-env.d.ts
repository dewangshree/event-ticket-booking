/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional absolute or relative API base. Defaults to the same-origin `/api`. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
