// Reads the output of "pnpm audit --json" and fails on the vulnerabilities that are shipped in the web app.
const report = JSON.parse(require('fs').readFileSync(0, 'utf8'));
if (!report.advisories) {
  console.error('Unexpected output of pnpm audit:', JSON.stringify(report).slice(0, 500));
  process.exit(1);
}

const isShipped = (path) => /^packages__webapp(-libs__[^>]*)?>/.test(path);
const shipped = Object.values(report.advisories).flatMap((advisory) => {
  const path = advisory.findings.flatMap((finding) => finding.paths).find(isShipped);
  return path && ['high', 'critical'].includes(advisory.severity) ? [{ ...advisory, path }] : [];
});

for (const { severity, module_name, vulnerable_versions, patched_versions, url, path } of shipped) {
  console.log(`${severity}: ${module_name} ${vulnerable_versions} (fixed in ${patched_versions})\n  ${path}\n  ${url}`);
}
console.log(`${shipped.length} high or critical vulnerabilities shipped in the web app`);
process.exit(shipped.length ? 1 : 0);
