export function Icon({
  d,
  size = 22,
  className = "",
}: {
  d: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

export const ICONS = {
  home: "M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5",
  cart: "M4 5h2l2.4 10.4a1.5 1.5 0 0 0 1.46 1.1h7.9a1.5 1.5 0 0 0 1.45-1.1L21 8H7M9 20.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1Zm9 0a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1Z",
  box: "M3.3 7 12 3l8.7 4v10L12 21l-8.7-4V7Zm0 0L12 11m0 0 8.7-4M12 11v10",
  receipt:
    "M6 2h12v20l-3-2-3 2-3-2-3 2V2Zm3 6h6M9 12h6M9 16h4",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-2.1.1-1.4-.1-1.4 2-1.5-1.9-3.3-2.4.9a7.6 7.6 0 0 0-2.4-1.4L14.3 2h-4.6l-.4 2.3c-.9.3-1.7.8-2.4 1.4l-2.4-.9L2.6 8.1l2 1.5-.1 1.4.1 1.4-2 1.5 1.9 3.3 2.4-.9c.7.6 1.5 1.1 2.4 1.4l.4 2.3h4.6l.4-2.3c.9-.3 1.7-.8 2.4-1.4l2.4.9 1.9-3.3-2-1.5Z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  printer: "M7 8V3h10v5M6 17H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2m-11-3h12v8H7v-8Z",
  search: "M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Zm10-3-4.9-4.9",
  x: "M6 6l12 12M18 6 6 18",
  pencil: "M4 20h4l11-11a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5 4 20Z",
  back: "M15 5l-7 7 7 7",
  user: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8 10c0-3.5 3.6-6 8-6s8 2.5 8 6",
  wallet: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 3h18M16.5 14.5h.01",
  alert: "M12 3 2.5 20h19L12 3Zm0 6v5m0 3h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3.5 2",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.5 3.7 5.5 3.7 9S14.5 18.5 12 21c-2.5-2.5-3.7-5.5-3.7-9S9.5 5.5 12 3Z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9",
  check: "M4 12.5 9.5 18 20 6.5",
  chart: "M4 20V10m6 10V4m6 16v-7m4 7H2",
};
