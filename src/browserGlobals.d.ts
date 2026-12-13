/* Types the browser's own do not give, for the type check (jsconfig.json): Vite's (stylesheets
   and pictures imported by the scripts), and Claude's window.claude (its shared database, user
   and downloads). */
/// <reference types="vite/client" />
interface Window {
  claude?: { use(capability: string): Promise<any> };
}
