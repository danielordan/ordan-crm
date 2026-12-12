import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import type { ClientFields } from '../clients/client.types';
import { DATABASE_POOL } from '../database/database.constants';

export interface WeeklyCounts {
  total: number;
  autoSuccess: number;
  manualReview: number;
  possibleDuplicates: number;
  duplicates: number;
  notRead: number;
}

export interface FailedClientRow extends ClientFields {
  id: string;
  dateAdded: Date;
  errorDetails: string | null;
}

// Read-only queries for the weekly n8n automations (Milestone 15)
@Injectable()
export class AutomationsRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  // Upload outcomes since `from`, counted from activity_logs (ADR-45, ADR-48)
  async weeklyCounts(from: Date): Promise<WeeklyCounts> {
    const { rows } = await this.pool.query<Record<keyof WeeklyCounts, string>>(
      `SELECT
         COUNT(*) FILTER (WHERE action IN
           ('client_created', 'duplicate_detected', 'extraction_failed', 'processing_failed'))
           AS "total",
         COUNT(*) FILTER (WHERE action = 'client_created'
           AND details->>'outcome' = 'AUTO_SUCCESS') AS "autoSuccess",
         COUNT(*) FILTER (WHERE action = 'client_created'
           AND details->>'outcome' = 'MANUAL_REVIEW') AS "manualReview",
         COUNT(*) FILTER (WHERE action = 'client_created'
           AND details->>'outcome' = 'MANUAL_REVIEW'
           AND details ? 'possibleDuplicateOf') AS "possibleDuplicates",
         COUNT(*) FILTER (WHERE action = 'duplicate_detected') AS "duplicates",
         COUNT(*) FILTER (WHERE action IN ('extraction_failed', 'processing_failed')) AS "notRead"
       FROM activity_logs
       WHERE created_at >= $1`,
      [from],
    );
    const row = rows[0];
    return {
      total: Number(row.total),
      autoSuccess: Number(row.autoSuccess),
      manualReview: Number(row.manualReview),
      possibleDuplicates: Number(row.possibleDuplicates),
      duplicates: Number(row.duplicates),
      notRead: Number(row.notRead),
    };
  }

  async failedClients(): Promise<FailedClientRow[]> {
    const { rows } = await this.pool.query<FailedClientRow>(
      `SELECT id, company_name AS "companyName", address, phone, email,
         shipper_name AS "shipperName", origin_port AS "originPort",
         origin_country AS "originCountry", destination_port AS "destinationPort",
         date_added AS "dateAdded", error_details AS "errorDetails"
       FROM clients WHERE processing_status = 'Failed'
       ORDER BY date_added ASC, id ASC`,
    );
    return rows;
  }
}
