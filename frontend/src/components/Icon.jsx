const PATHS = {
  check: "M4 12.5l4.5 4.5L20 6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  chevronLeft: "M15 6l-6 6 6 6",
  chevronRight: "M9 6l6 6-6 6",
  shield: "M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z",
  lock: "M6 10V8a6 6 0 1 1 12 0v2m-13 0h14v10H5V10z",
  alert: "M12 8v5m0 4h.01M10.3 3.9L2.5 17a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.3 3.6-6 8-6s8 2.7 8 6",
  mail: "M4 6h16v12H4V6zm0 0l8 7 8-7",
  building: "M4 21V7l8-4 8 4v14M9 21v-6h6v6M9 11h.01M15 11h.01M9 15h.01M15 15h.01",
  clock: "M12 7v5l3 3M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  phone: "M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z",
  send: "M3 11l18-8-8 18-2-8-8-2z",
  bolt: "M13 2 3 14h7l-1 8 11-14h-7l1-6z",
  key: "M7 15a4 4 0 1 1 3.874-5H21v4h-3v3h-3v-2h-2.126A4 4 0 0 1 7 15z",
  pinDrop: "M12 22s7-7.5 7-13a7 7 0 1 0-14 0c0 5.5 7 13 7 13zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  storefront: "M4 9l1-5h14l1 5M4 9v10h16V9M4 9h16M9 13h6v6H9v-6z",
  badge: "M8 3v2M16 3v2M5 7h14v14H5V7zM9 12h6M9 16h4",
  twoWheeler: "M5 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 17l3-8h4l2 4M11 9l2-3h3",
  insights: "M4 20V10m6 10V4m6 16v-7m6 7V8",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  close: "M6 6l12 12M18 6L6 18",
  checkCircle: "M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  expandMore: "M6 9l6 6 6-6",
  pencil: "M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6M14 11v6",
  menu: "M4 6h16M4 12h16M4 18h16",
  eye: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeOff:
    "M9.88 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-3.22 4.19M6.1 6.1C3.51 7.94 1 12 1 12s4 7 11 7a9.53 9.53 0 0 0 3.9-.8M10.58 10.58a2 2 0 1 0 2.83 2.83M1 1l22 22",
  ban: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8",
  trendingUp: "M3 17l6-6 4 4 8-8M15 7h6v6",
  trendingDown: "M3 7l6 6 4-4 8 8M15 17h6v-6",
  photoLibrary: "M4 4h13v13H4V4zm3 10 2.5-3 1.8 2.2L14 9l3 5H7zM8 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M20 8v12H8",
  gridView: "M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z",
  tableRows: "M4 5h16M4 10h16M4 15h16M4 20h16",
  addCircle: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8",
  gauge: "M12 3a9 9 0 0 0-7.5 14M12 3a9 9 0 0 1 7.5 14M8 15l3-4",
  calendar: "M4 5h16v16H4V5zm0 4h16M8 3v4M16 3v4",
  database: "M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  fuel: "M6 3h6v18H4V5a2 2 0 0 1 2-2zM4 21h10M16 8h2a2 2 0 0 1 2 2v7a1.5 1.5 0 0 1-3 0v-3h-1M16 5l3 3",
  tune: "M3 6h4M11 6h10M7 4v4M3 12h10M17 12h4M13 10v4M3 18h6M13 18h8M9 16v4",
  batteryCharging: "M2 8h16v8H2V8zm16 2h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2M11 9l-3 4h3l-1 3 4-5h-3z",
  ticket: "M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-2V8z",
  assignmentReturn: "M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 12h5m0 0-2-2m2 2-2 2",
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  factCheck: "M9 3h6a1 1 0 0 1 1 1v1h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2V4a1 1 0 0 1 1-1zM9 12l2 2 4-4M8 17h8",
  camera: "M4 8h3l2-2h6l2 2h3v11H4V8zM12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  refresh: "M4 12a8 8 0 0 1 14-5.3M20 4v5h-5M20 12a8 8 0 0 1-14 5.3M4 20v-5h5",
  sell: "M3 11V3h8l10 10-8 8L3 11zM7 7h.01",
  calculate: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8M8 11h2m3 0h2m-7 4h2m3 0h2m-7 4h2m3 0h2",
  receiptLong: "M6 2h12v20l-3-2-3 2-3-2-3 2V2zM8 7h8M8 11h8M8 15h5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cash: "M3 6h18v12H3V6zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 9v.01M18 15v.01",
  print: "M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M6 14h12v7H6v-7z",
  personAdd: "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.3 3.1-6 7-6s7 2.7 7 6M19 8v6M22 11h-6",
  verifiedUser: "M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3zM9 12l2 2 4-4",
  fingerprint: "M12 3a7 7 0 0 0-7 7c0 3 0 5-1.5 8M12 3a7 7 0 0 1 7 7c0 2 .1 3.6-.3 5M12 7a5 5 0 0 0-5 5c0 3.5-.5 5.5-1.5 7M12 7a5 5 0 0 1 5 5c0 1.6.1 3-.2 4.3M9 12a3 3 0 0 1 6 0c0 4-1 6.5-2.5 8.5",
  headset: "M4 13a8 8 0 1 1 16 0v5a2 2 0 0 1-2 2h-1v-6h3M4 13v6h1a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2H4z",
  heart: "M12 21s-7.5-4.6-10-9.1C.5 8.6 2.3 5 6 5c2 0 3.4 1 4 2.3C10.6 6 12 5 14 5c3.7 0 5.5 3.6 4 6.9C19.5 16.4 12 21 12 21z",
  star: "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5-4.8-4.6 6.6-.9L12 2.5z",
  idCard: "M3 6h18v12H3V6zm4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 16c.3-1.5 1.6-2.5 3-2.5s2.7 1 3 2.5M14 9h5M14 13h5M14 16h3",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7v.01",
  chat: "M4 4h16v12H8l-4 4V4z",
  download: "M12 3v12m0 0l-4-4m4 4l4-4M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  playCircle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5l6 3.5-6 3.5v-7z",
  eco: "M4 14c0-6 5-10 15-10 0 10-4 15-10 15-3 0-5-2-5-5zM4 20c3-4 6-6 12-9",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
};

export function Icon({ name, size = 16, color = "currentColor", strokeWidth = 2, style, className }) {
  const d = PATHS[name];
  if (!d) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
    >
      <path d={d} />
    </svg>
  );
}
