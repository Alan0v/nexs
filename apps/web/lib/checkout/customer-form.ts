import type { RegionId } from '@nexs/config';
import { customerSchema, normalizePhone, type Customer } from '@nexs/core';

/** The form's inputs, in page order. Errors are listed and focused in this order. */
export const FIELD_NAMES = ['name', 'phone', 'email', 'city', 'address', 'notes'] as const;
export type FieldName = (typeof FIELD_NAMES)[number];
export type FormValues = Record<FieldName, string>;

/** Language-neutral digits, so they are not translated. International numbers need their country code. */
export const PHONE_EXAMPLES: Record<RegionId, string> = {
  'iraq-krg': '0750 123 4567',
  turkey: '0532 123 45 67',
  international: '+44 20 7946 0958',
};

/** The customer schema nests the address; the form is flat. This maps a schema path to its input. */
export function fieldOfIssue(path: readonly PropertyKey[]): FieldName | null {
  const [head, tail] = path;
  if (head === 'address') {
    if (tail === 'city') return 'city';
    if (tail === 'line1') return 'address';
    if (tail === 'notes') return 'notes';
    return null;
  }
  return FIELD_NAMES.find((name) => name === head) ?? null;
}

/**
 * Form values to a customer. The phone is left as typed: the domain normalises it for the region,
 * so what the shopper typed and what is stored cannot drift apart.
 */
export function toCustomer(values: FormValues): Customer {
  const optional = (value: string) => value.trim() || undefined;
  return {
    name: values.name,
    phone: values.phone,
    email: optional(values.email),
    address: { city: values.city, line1: values.address, notes: optional(values.notes) },
  };
}

/** Which inputs are invalid, in page order. Runs the same schema the server runs. */
export function invalidFields(values: FormValues, regionId: RegionId): FieldName[] {
  const phone = normalizePhone(values.phone, regionId);
  const result = customerSchema.safeParse({ ...toCustomer(values), phone: phone ?? values.phone });
  const bad = new Set<FieldName>(phone ? [] : ['phone']);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = fieldOfIssue(issue.path);
      if (field) bad.add(field);
    }
  }
  return FIELD_NAMES.filter((name) => bad.has(name));
}
