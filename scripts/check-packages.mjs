/** Enforce workspace direction and shared UI ownership; preserved Evetry templates retain one read-only compatibility alias. */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const root = process.cwd();
const failures = [];
const packageNames = ["ui", "forma", "core", "spark", "reel"];
const allowed = {
  ui: [],
  forma: ["ui"],
  core: ["ui", "forma"],
  spark: ["ui", "core", "forma"],
  reel: ["ui", "core"],
};
const originals = JSON.parse(
  fs.readFileSync("apps/lab/src/template-integrity.json", "utf8"),
);
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scan(file);
      continue;
    }
    if (!/\.tsx?$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const owner = file.replaceAll("\\", "/").split("/")[1];
    function visit(node) {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      )
        check(node.moduleSpecifier.text);
      if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        ts.isStringLiteral(node.arguments[0])
      )
        check(node.arguments[0].text);
      ts.forEachChild(node, visit);
    }
    function check(spec) {
      // Published SDK dependency; this is not a local workspace package.
      if (owner === "ui" && spec === "@evetry/icon") return;
      if (
        spec.startsWith(".") &&
        path
          .resolve(path.dirname(file), spec)
          .startsWith(path.join(root, "apps") + path.sep)
      )
        failures.push(file + ": package cannot import app files");
      if (
        spec.startsWith("@/") &&
        !(
          originals[file.replaceAll("\\", "/")] &&
          ["@/lib/utils", "@/types"].includes(spec)
        )
      )
        failures.push(file + ": app alias " + spec);
      if (spec.startsWith("@base-ui/") && owner !== "ui")
        failures.push(file + ": primitive must live in @evetry/ui");
      if (spec === "react-aria-components" || spec.startsWith("@react-aria/")) failures.push(file + ": use the shared Base UI primitives");
      if (spec.startsWith("@evetry/")) {
        const target = spec.split("/")[1];
        if (target !== owner && !allowed[owner].includes(target))
          failures.push(file + ": invalid dependency " + spec);
      }
    }
    visit(source);
  }
}
for (const name of packageNames) {
  const manifest = JSON.parse(
    fs.readFileSync("packages/" + name + "/package.json", "utf8"),
  );
  for (const dep of Object.keys(manifest.dependencies ?? {})) {
    if (
      dep.startsWith("@evetry/") &&
      !(name === "ui" && dep === "@evetry/icon") &&
      !allowed[name].includes(dep.split("/")[1])
    )
      failures.push(name + ": invalid declared dependency " + dep);
  }
  scan("packages/" + name + "/src");
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else console.log("Package boundaries passed: UI → Forma/Core → Spark → Lab.");

