declare module "@pagefind/default-ui" {
  interface PagefindUIOptions {
    element: string;
    showSubResults?: boolean;
    translations?: Record<string, string>;
  }

  export class PagefindUI {
    constructor(options: PagefindUIOptions);
  }
}
