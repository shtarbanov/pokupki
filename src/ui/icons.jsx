/* Icons several parts of the interface draw: the cart (with a + or ✓ in its corner, or none),
   Edit, the close ×, Paste, Delete and the list menu's arrow. */
// @ts-check

/** The cart, with a mark in its corner: 'plus' (Add to Cart), 'check' (in the Cart) or none.
    @param {{ mark?: 'plus' | 'check' }} props */
export function CartIcon({ mark }) {
  return (
    <svg
      className="cartsvg"
      viewBox="0 0 26 24"
      width="25"
      height="23"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1.5 4.5h2.3l2.3 10c.1.5.5.8 1 .8h8.6c.5 0 .9-.3 1-.8l1.4-6.3" />
      <path d="M4.6 8h9" />
      <circle cx="8" cy="19.6" r="1.4" />
      <circle cx="15.6" cy="19.6" r="1.4" />
      {mark && <circle cx="20" cy="6" r="5.2" fill="currentColor" stroke="none" />}
      {mark === 'plus' && <path className="bm" d="M20 3.6v4.8M17.6 6h4.8" strokeWidth="1.8" />}
      {mark === 'check' && <path className="bm" d="M17.7 6.1l1.6 1.6 3-3.2" strokeWidth="1.8" />}
    </svg>
  );
}

/** Edit: a pencil, 20 pixels (16 when small). @param {{ small?: boolean }} props */
export function EditIcon({ small }) {
  const size = small ? 16 : 20;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={small ? 2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

/** The close ×. */
export function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/** The small × that deletes a chip. */
export function SmallDeleteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  );
}

/** Paste: a clipboard. */
export function PasteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="8" y="3" width="8" height="4" rx="1" />
      <path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

/** Delete: a bin. */
export function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />
    </svg>
  );
}

/** Save: a tick. */
export function SaveIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** The list button's arrow. */
export function DownArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** Settings: three dots. */
export function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}
