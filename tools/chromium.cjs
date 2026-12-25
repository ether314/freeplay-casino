// The browser that the headless scripts under tools/ which set a browser path launch. It is one place so no script writes a
// host path such as /opt/pw-browsers/chromium: that path exists on one machine only, and the hive sandbox keeps its browsers
// under PLAYWRIGHT_BROWSERS_PATH instead (hardcoded-absolute-browser-path, see tools/check-requires.mjs).
// Other scripts under tools/ call chromium.launch() with no path and get Playwright's default headless shell, as before.
//
// Use: chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] })
// - PW_CHROMIUM=/path/to/chrome names a browser binary and wins (for a host with its own install).
// - Otherwise channel 'chromium' takes the full Chromium that Playwright's own registry installed (found through
//   PLAYWRIGHT_BROWSERS_PATH), the same build the old fixed path pointed at, not the smaller headless shell.
// - Options: { headlessShell: true } keeps the headless shell when PW_CHROMIUM is unset (for scripts that used Playwright's
//   default before); { legacyExe: process.env.CHROMIUM } names a binary a script read under an older variable name.
// Usage from a script in tools/<dir>/: require('../chromium.cjs').
function chromiumOptions(opts = {}) {
  const exe = process.env.PW_CHROMIUM || opts.legacyExe;
  if (exe) return { executablePath: exe };
  return opts.headlessShell ? {} : { channel: 'chromium' };
}

module.exports = { chromiumOptions };
