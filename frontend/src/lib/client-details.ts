import type { ProcessingStatus } from '@/components/ui/StatusBadge';

export interface ClientFields {
  companyName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  shipperName: string | null;
  originPort: string | null;
  originCountry: string | null;
  destinationPort: string | null;
}

export interface Client extends ClientFields {
  id: string;
  dateAdded: string;
  processingStatus: ProcessingStatus;
  errorDetails: string | null;
}

export type ClientField = keyof ClientFields;

// Form values: an input holds text, so a missing value is an empty string
export type ClientFormValues = Record<ClientField, string>;

export interface FieldDefinition {
  name: ClientField;
  label: string;
}

// Display order (PRD 4.6)
export const CONSIGNEE_FIELDS: FieldDefinition[] = [
  { name: 'companyName', label: 'Company Name' },
  { name: 'address', label: 'Address' },
  { name: 'phone', label: 'Phone' },
  { name: 'email', label: 'Email' },
];

export const SHIPMENT_FIELDS: FieldDefinition[] = [
  { name: 'shipperName', label: 'Shipper' },
  { name: 'originPort', label: 'Origin Port' },
  { name: 'originCountry', label: 'Origin Country' },
  { name: 'destinationPort', label: 'Destination Port' },
];

export function toFormValues(client: Client): ClientFormValues {
  const values = {} as ClientFormValues;
  for (const { name } of [...CONSIGNEE_FIELDS, ...SHIPMENT_FIELDS]) {
    values[name] = client[name] ?? '';
  }
  return values;
}

// Body of PATCH /api/clients/:id. Text goes as entered; the backend turns blank text into null.
export function toUpdateBody(values: ClientFormValues): ClientFields {
  return { ...values };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Client IDs are UUIDs; anything else cannot be a client
export function isClientId(value: string): boolean {
  return UUID_PATTERN.test(value);
}
