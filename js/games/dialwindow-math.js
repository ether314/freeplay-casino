// Dial Window: a pointer will stop on one of the twelve sectors of a dial, each equally likely (12 cases). The player first chooses the width of a window, 1, 2, 3, 4 or 6 sectors in a row, and then which
// sector it starts on (the window wraps around the dial). The pointer stops inside the window or it does not. A window of w sectors wins in w of the 12 cases, so it pays 11.52 / w, an exact hundredth for
// these five widths (11.52x, 5.76x, 3.84x, 2.88x and 1.92x), and every width returns exactly 96.0000% wherever the window sits. Pays are multiples of the stake (stake back inside), exact over the twelve stops
// for every width and every start (tools/simulate-dialwindow.mjs). Pure functions only.
export const SECTORS = 12;
export const WIDTHS = [1, 2, 3, 4, 6];
/** Pay by window width. 96.0000%: w / 12 x 11.52 / w = 0.96. */
export const PAYS = [11.52, 5.76, 3.84, 2.88, 1.92];
/** Boost, 102.0000%: 12.24 / w = 12.24, 6.12, 4.08, 3.06 and 2.04. */
export const BOOST_PAYS = [12.24, 6.12, 4.08, 3.06, 2.04];
/** Is the stop (0 to 11) inside the window of this width index that starts on this sector (0 to 11)? */
export const inWindow = (stop, start, widthIndex) => ((stop - start + SECTORS) % SECTORS) < WIDTHS[widthIndex];
/** Units returned for a stake, the stop, the window start and the width index. */
export const returnFor = (stake, stop, start, widthIndex, pays = PAYS) => (inWindow(stop, start, widthIndex) ? Math.round(stake * pays[widthIndex]) : 0);
