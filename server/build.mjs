import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/client/index.html", "utf8");
const admin = readFileSync("dist/client/admin.html", "utf8");
mkdirSync("dist/client/admin", { recursive: true });
writeFileSync("dist/client/admin/index.html", admin);
const api = readFileSync("server/api.mjs", "utf8").replace(
  /^import seed .*$/m,
  () => "const seed=" + readFileSync("src/products.json", "utf8") + ";",
);
mkdirSync("dist/server", { recursive: true });
writeFileSync(
  "dist/server/index.js",
  api +
    "\nconst html=" +
    JSON.stringify(html) +
    ";\nconst adminHtml=" +
    JSON.stringify(admin) +
    ";\n" +
    `
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path.startsWith("/api/"))return api(request,env)
 if(["/admin","/admin/","/admin.html","/admin/index.html"].includes(path))return new Response(adminHtml,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private,no-store"}})
 if(path==="/"||path==="/index.html")return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-cache"}})
 if(env.ASSETS)return env.ASSETS.fetch(request)
 return new Response("Not found",{status:404})
}}`,
);
