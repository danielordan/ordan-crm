import { Injectable } from '@nestjs/common';
import type { ClientFields, ClientStatus } from './client.types';

// Required for Success, with their display names (ARCHITECTURE 9.1). Address and Phone are
// optional (ADR-39, ADR-46).
const REQUIRED: [keyof ClientFields, string][] = [
  ['companyName', 'Company Name'],
  ['email', 'Email'],
  ['shipperName', 'Shipper'],
  ['originPort', 'Origin Port'],
  ['originCountry', 'Origin Country'],
  ['destinationPort', 'Destination Port'],
];

@Injectable()
export class ClientStatusService {
  compute(fields: ClientFields): ClientStatus {
    const missing = this.missingFields(fields);
    return missing.length
      ? {
          processingStatus: 'Failed',
          errorDetails: `Missing required fields: ${missing.join(', ')}.`,
        }
      : { processingStatus: 'Success', errorDetails: null };
  }

  // Display names of the required fields that are empty
  missingFields(fields: ClientFields): string[] {
    return REQUIRED.filter(([field]) => !fields[field]?.trim()).map(([, label]) => label);
  }
}
