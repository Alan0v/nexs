import type { RegionId } from '@nexs/config';
import { normalizePhone } from '@nexs/core';

/** The contact inputs of the send step, in page order. */
export const CONTACT_FIELDS = ['name', 'phone', 'email'] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];
export type Contact = Record<ContactField, string>;

export const EMPTY_CONTACT: Contact = { name: '', phone: '', email: '' };

// The same rule the domain applies to an optional email; the server stays the authority.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Which contact inputs are invalid, in page order. Mirrors what the domain will accept. */
export function invalidContact(contact: Contact, regionId: RegionId): ContactField[] {
  const bad: ContactField[] = [];
  if (contact.name.trim().length < 2) bad.push('name');
  if (!normalizePhone(contact.phone, regionId)) bad.push('phone');
  if (contact.email.trim() && !EMAIL.test(contact.email.trim())) bad.push('email');
  return bad;
}
