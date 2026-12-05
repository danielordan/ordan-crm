import { Injectable } from '@nestjs/common';
import { normalizeCompanyName, normalizeEmail } from '../common/text/normalize';
import type { ClientFields } from './client.types';
import { ClientsRepository } from './clients.repository';

// Duplicate rules (ARCHITECTURE 9.3). Used when editing, and by document processing in Milestone 4.
@Injectable()
export class DuplicateDetectionService {
  constructor(private readonly clients: ClientsRepository) {}

  // Returns the ID of an existing client that matches, ignoring `excludeId` (the edited client)
  async findDuplicate(
    fields: Pick<ClientFields, 'companyName' | 'email'>,
    excludeId?: string,
  ): Promise<string | null> {
    const keys = {
      companyName: normalizeCompanyName(fields.companyName),
      email: normalizeEmail(fields.email),
    };
    if (!keys.companyName && !keys.email) return null;
    return this.clients.findDuplicateId(keys, excludeId);
  }

  // On edit only: one company name may belong to one client, whatever the emails (ADR-49), so a
  // probable duplicate from an upload cannot be saved as a second client of the same company
  async findSameCompany(
    fields: Pick<ClientFields, 'companyName'>,
    excludeId: string,
  ): Promise<{ id: string; companyName: string | null } | null> {
    const companyName = normalizeCompanyName(fields.companyName);
    if (!companyName) return null;
    return this.clients.findSameCompanyName(companyName, excludeId);
  }

  // On upload only: the same company with a different email is saved for review, not skipped
  // (ADR-48). Call after findDuplicate found nothing.
  async findPossibleDuplicate(
    fields: Pick<ClientFields, 'companyName' | 'email'>,
  ): Promise<{ id: string; companyName: string | null } | null> {
    const companyName = normalizeCompanyName(fields.companyName);
    const email = normalizeEmail(fields.email);
    if (!companyName || !email) return null;
    return this.clients.findPossibleDuplicate({ companyName, email });
  }
}
