// The browser every headless script under tools/ launches. It is one place so no script writes a host path such as
// /opt/pw-browsers/chromium: that path exists on one machine only, and the hive sandbox keeps its browsers under
// PLAYWRIGHT_BROWSERS_PATH instead (hardcoded-absolute-browser-path, see tools/check-requires.mjs).
//
// Use: chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] })
// - PW_CHROMIUM=/path/to/chrome names a browser binary and wins (for a host with its own install).
// - Otherwise channel 'chromium' takes the full Chromium that Playwright's own registry installed (found through
//   PLAYWRIGHT_BROWSERS_PATH), the same build the old fixed path pointed at, not the smaller headless shell.
// Usage from a script in tools/<dir>/: require('../chromium.cjs').
function chromiumOptions() {
  const exe = process.env.PW_CHROMIUM;
  return exe ? { executablePath: exe } : { channel: 'chromium' };
}

module.exports = { chromiumOptions };
