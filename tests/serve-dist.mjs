import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve("dist");
const port = 4321;
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
};

function resolveRequest(pathname) {
  const decoded = decodeURIComponent(pathname);
  const target = resolve(root, `.${decoded}`);
  if (target !== root && !target.startsWith(`${root}${sep}`)) return undefined;
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = resolve(target, "index.html");
  return existsSync(index) ? index : undefined;
}

const server = createServer((request, response) => {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
  const requested = resolveRequest(pathname);
  const file = requested ?? resolve(root, "404.html");
  response.statusCode = requested ? 200 : 404;
  response.setHeader(
    "Content-Type",
    contentTypes[extname(file)] ?? "application/octet-stream"
  );
  createReadStream(file).pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`Serving dist at http://127.0.0.1:${port}\n`);
});
