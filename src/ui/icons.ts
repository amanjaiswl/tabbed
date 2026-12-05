// Inline SVG icons (24×24 grid, 2px round strokes, currentColor). Static, trusted markup.

const wrap = (body: string, extra = '') =>
  `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

export const ICONS = {
  help: wrap('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17h.01" stroke-width="2.6"/>'),
  soundOn: wrap('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  soundOff: wrap('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="m16 9.5 5 5"/><path d="m21 9.5-5 5"/>'),
  arrowUp: wrap('<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>'),
  arrowRight: wrap('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
  pin: wrap('<path d="M12 21s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>'),
  flag: wrap('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
  search: wrap('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  missing: wrap('<rect x="4" y="4" width="16" height="16" rx="4" stroke-dasharray="3 3"/><path d="M10 10a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1v.4"/><path d="M12 16h.01" stroke-width="2.6"/>'),
  eye: wrap('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  tabs: wrap('<path d="M3 19V8a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8"/><path d="M2 19h20"/><path d="M13 6h4a2 2 0 0 1 2 2v1"/>'),
  close: wrap('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'),
  check: wrap('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  sparkle: wrap('<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6.5 6.5 2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/>'),
  gift: wrap('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11"/><path d="M12 9S10.5 4 8 4.6C6 5 6.5 8 9 9M12 9s1.5-5 4-4.4c2 .4 1.5 3.4-1 4.4"/>'),
  ear: wrap('<path d="M7 9a5 5 0 1 1 10 0c0 3-3 3.5-3 6.5a3 3 0 0 1-5.5 1.6"/><path d="M10 10a2 2 0 1 1 4 0"/>'),
  crumb: wrap('<path d="M5 15.5 9 6l10 5-6.5 8.5Z"/><circle cx="11" cy="12" r=".6" fill="currentColor"/><circle cx="14" cy="14.5" r=".6" fill="currentColor"/>'),
  replay: wrap('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
};

/** A filled 5-point star for results. */
export const STAR_SVG =
  '<svg class="star-svg" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false"><path d="M24 4.5l5.8 12.4 13.5 1.6-10 9.3 2.7 13.4L24 34.5l-12 6.7 2.7-13.4-10-9.3 13.5-1.6Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';

/** A soft "up to the tab bar" arrow used on the night screen and in coach-marks. */
export const TAB_ARROW_SVG =
  '<svg class="tab-arrow-svg" viewBox="0 0 32 48" width="32" height="48" aria-hidden="true" focusable="false"><path d="M16 44V6M5 17 16 5l11 12" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
