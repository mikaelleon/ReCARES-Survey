/**
 * How an interview volunteer wants to be addressed. Optional on the follow-up form.
 * The English text is the stored value; the form translates it for display only.
 */
export const ADDRESS_OPTIONS = [
  "Ma'am",
  'Sir',
  'Mr.',
  'Ms. or Miss',
  'Mrs.',
  'Mx.',
  'No preference',
] as const;

export type AddressAs = (typeof ADDRESS_OPTIONS)[number];

export function isAddressAs(value: unknown): value is AddressAs {
  return (ADDRESS_OPTIONS as readonly unknown[]).includes(value);
}
