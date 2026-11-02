import type { LocaleCode, RegionId } from '@nexs/config';
import { StitchDesign, TEMPLATES } from '@nexs/stitch';
import {
  CustomRequest,
  DomainError,
  MAX_REFERENCES,
  MAX_REFERENCE_BYTES,
  normalizePhone,
  referenceContentTypeSchema,
  type CustomRequestData,
} from '../domain';
import type { CatalogRepository, Clock, CustomRequestRepository, FileStorage, IdGenerator, Notifier } from '../ports';

type Reference = CustomRequestData['references'][number];

export type SubmitCustomRequestInput = {
  design: unknown;
  regionId: RegionId;
  locale: LocaleCode;
  baseProductId?: string;
  notes?: string;
  /** Keys returned by `addReference`. */
  referenceKeys: readonly string[];
  /** The phone may be typed locally (0750…); it is normalised for the region. */
  contact: { name: string; phone: string; email?: string };
};

/** File signatures. The declared content type is never trusted on its own. */
function sniffImage(bytes: Uint8Array): { contentType: Reference['contentType']; ext: 'jpg' | 'png' | 'webp' } | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return { contentType: 'image/jpeg', ext: 'jpg' };
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return { contentType: 'image/png', ext: 'png' };
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { contentType: 'image/webp', ext: 'webp' };
  return null;
}

export class CustomRequestService {
  constructor(
    private readonly deps: {
      requests: CustomRequestRepository;
      catalog: CatalogRepository;
      files: FileStorage;
      notifier: Notifier;
      clock: Clock;
      ids: IdGenerator;
    },
  ) {}

  /** Stores one inspiration photo and returns its key for `submit`. JPEG, PNG or WebP, up to 5 MB. */
  async addReference(bytes: Uint8Array): Promise<Reference> {
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_REFERENCE_BYTES) throw new DomainError('reference_too_large', 'Images must be under 5 MB');
    const kind = sniffImage(bytes);
    if (!kind) throw new DomainError('reference_type', 'Only JPEG, PNG or WebP images');
    const key = `references/${this.deps.ids.next()}.${kind.ext}`;
    await this.deps.files.put(key, bytes, kind.contentType);
    return { key, contentType: kind.contentType, bytes: bytes.byteLength };
  }

  async submit(input: SubmitCustomRequestInput): Promise<CustomRequest> {
    const { requests, catalog, files, notifier, clock, ids } = this.deps;

    // Re-parse the design: it comes from the browser.
    const design = StitchDesign.fromData(input.design);
    const missing = TEMPLATES[design.templateId].requires.find((k) => design.measurements[k] === undefined);
    if (missing) throw new DomainError('measurement_missing', `The design needs a ${missing} measurement`);

    const phone = normalizePhone(input.contact.phone, input.regionId);
    if (!phone) throw new DomainError('phone_invalid', 'The phone number is not valid for this region');

    if (input.baseProductId && !(await catalog.getProductsByIds([input.baseProductId])).length) {
      throw new DomainError('product_unavailable', `${input.baseProductId} does not exist`);
    }

    const keys = [...new Set(input.referenceKeys)];
    if (keys.length > MAX_REFERENCES) throw new DomainError('too_many_references', `At most ${MAX_REFERENCES} images`);
    const references: Reference[] = [];
    for (const key of keys) {
      const file = await files.get(key);
      if (!file || !key.startsWith('references/')) throw new DomainError('reference_missing', 'An uploaded image could not be found');
      references.push({ key, contentType: referenceContentTypeSchema.parse(file.contentType), bytes: file.bytes.byteLength });
    }

    const request = CustomRequest.submit(
      {
        id: ids.next(),
        number: await requests.nextNumber(),
        trackingToken: ids.next(),
        locale: input.locale,
        regionId: input.regionId,
        baseProductId: input.baseProductId,
        design: design.toData(),
        notes: input.notes?.trim() || undefined,
        references,
        contact: { name: input.contact.name, phone, email: input.contact.email?.trim() || undefined },
      },
      clock.now(),
    );
    await requests.save(request);
    await notifier.customRequestSubmitted(request);
    return request;
  }

  /** Lookup for the shopper's tracking link. Unknown number and wrong token look the same. */
  async track(number: string, token: string): Promise<CustomRequest | null> {
    const request = await this.deps.requests.findByNumber(number);
    return request?.isTrackedBy(token) ? request : null;
  }

  /** A reference photo, only for someone holding the request's tracking token. */
  async reference(number: string, token: string, key: string) {
    const request = await this.track(number, token);
    if (!request?.data.references.some((r) => r.key === key)) return null;
    return this.deps.files.get(key);
  }
}
