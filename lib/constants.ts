export const CURRENCY = "PHP";

// Customers can't book a slot starting sooner than this many minutes from now
export const MIN_LEAD_MINUTES = 60;

// A PENDING request stops blocking its slot (and can't be confirmed) after this long
export const PENDING_TTL_HOURS = 24;

// Max live PENDING requests one customer can hold at once
export const MAX_PENDING_PER_CUSTOMER = 3;