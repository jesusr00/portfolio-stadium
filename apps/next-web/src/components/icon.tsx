const paths = {
  star: "m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z",
  close: "m6 6 12 12M6 18 18 6",
  expand: "M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7",
  trophy:
    "M7 3h10v5c0 4-2.2 7-5 7s-5-3-5-7zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 3v5m-4 1h8",
  book: "M12 5v15M3 4c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z",
  bolt: "m14 2-10 12h7l-1 8 10-13h-7z",
  flame:
    "M13 2c2 6-2 7-1 10 2-1 4-3 4-5 4 4 6 9 2 13-3 3-9 3-12-1-4-6 3-9 3-14 2 1 2 4 2 5 1-2 2-5 2-8z",
  ghost: "M4 20V11a8 8 0 0 1 16 0v9l-4-2-4 3-4-3zM9 10v2m6-2v2",
  next: "m9 6 6 6-6 6",
  ascending: "m6 15 6-6 6 6",
  descending: "m6 9 6 6 6-6",
  sortable: "m7 10 5-5 5 5M7 14l5 5 5-5",
}
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
