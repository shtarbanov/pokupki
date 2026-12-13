/* What the page has on window that the browser's own types (TypeScript's DOM library) do not
   list, for the type check (jsconfig.json): Claude's window.claude (its shared database, user and
   downloads), SortableJS (loaded by index.html), and the names js/internalsForTests.js puts there
   for the tests. */
interface Window {
  claude?: { use(capability: string): Promise<any> };
  Sortable?: { create(element: HTMLElement, options: object): unknown };
  PokupkiInternals?: object;
}
