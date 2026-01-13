/**
 * Supabase Pagination Utilities
 *
 * Supabase has a default limit of 1000 rows per query.
 * These utilities handle fetching ALL data with proper pagination.
 */

import { supabase } from './supabase';

const PAGE_SIZE = 1000;

/**
 * Fetch all rows from a table with pagination
 * Automatically handles the 1000 row limit
 */
export async function fetchAllRows<T = Record<string, unknown>>(
  tableName: string,
  columns: string = '*',
  options?: {
    orderBy?: string;
    ascending?: boolean;
    filters?: Array<{ column: string; operator: string; value: unknown }>;
    maxRows?: number; // Limit total rows fetched (default: 50000)
  }
): Promise<{ data: T[]; error: string | null; totalCount: number }> {
  const allData: T[] = [];
  let offset = 0;
  let hasMore = true;
  let error: string | null = null;
  const maxRows = options?.maxRows ?? 50000; // Default limit to prevent hanging

  while (hasMore && allData.length < maxRows) {
    let query = supabase
      .from(tableName)
      .select(columns, { count: 'exact' })
      .range(offset, offset + PAGE_SIZE - 1);

    // Apply filters
    if (options?.filters) {
      for (const filter of options.filters) {
        query = query.filter(filter.column, filter.operator, filter.value);
      }
    }

    // Apply ordering
    if (options?.orderBy) {
      query = query.order(options.orderBy, { ascending: options.ascending ?? true });
    }

    const result = await query;

    if (result.error) {
      error = result.error.message;
      break;
    }

    const rows = result.data as T[];
    allData.push(...rows);

    // Check if we got a full page (might have more)
    hasMore = rows.length === PAGE_SIZE;
    offset += PAGE_SIZE;
  }

  return { data: allData, error, totalCount: allData.length };
}

/**
 * Fetch count of rows in a table (without fetching all data)
 */
export async function fetchRowCount(
  tableName: string,
  filters?: Array<{ column: string; operator: string; value: unknown }>
): Promise<{ count: number; error: string | null }> {
  let query = supabase
    .from(tableName)
    .select('*', { count: 'exact', head: true });

  if (filters) {
    for (const filter of filters) {
      query = query.filter(filter.column, filter.operator, filter.value);
    }
  }

  const result = await query;

  if (result.error) {
    return { count: 0, error: result.error.message };
  }

  return { count: result.count || 0, error: null };
}

/**
 * Check data availability across all critical tables
 * Returns a diagnostic report
 */
export interface DataDiagnostic {
  tableName: string;
  rowCount: number;
  hasData: boolean;
  error?: string;
}

export async function runDataDiagnostics(): Promise<{
  diagnostics: DataDiagnostic[];
  overallStatus: 'healthy' | 'partial' | 'empty' | 'error';
  summary: string;
}> {
  const criticalTables = [
    'pitpat_pets',
    'pitpat_daily_summaries',
    'waggel_customers',
    'waggel_pets',
    'waggel_policies',
    'waggel_claims',
    'joii_ai_triage_sessions',
    'joii_consultations',
    'biscuit_activities',
    // Extra tables
    'vet_records_extra',
    'purchases_extra',
    'nutrition_extra',
    'training_extra',
    'social_connections_extra',
    'vaccinations_extra',
    'breeder_lineage_extra',
    'media_extra',
  ];

  const diagnostics: DataDiagnostic[] = [];
  let tablesWithData = 0;
  let tablesWithErrors = 0;

  for (const tableName of criticalTables) {
    const { count, error } = await fetchRowCount(tableName);

    diagnostics.push({
      tableName,
      rowCount: count,
      hasData: count > 0,
      error: error || undefined,
    });

    if (error) {
      tablesWithErrors++;
    } else if (count > 0) {
      tablesWithData++;
    }
  }

  let overallStatus: 'healthy' | 'partial' | 'empty' | 'error';
  let summary: string;

  if (tablesWithErrors === criticalTables.length) {
    overallStatus = 'error';
    summary = 'Cannot connect to database or tables do not exist';
  } else if (tablesWithData === 0) {
    overallStatus = 'empty';
    summary = 'Database connected but no data found. Run the seed script.';
  } else if (tablesWithData < criticalTables.length / 2) {
    overallStatus = 'partial';
    summary = `Only ${tablesWithData}/${criticalTables.length} tables have data. Some features may not work.`;
  } else {
    overallStatus = 'healthy';
    summary = `${tablesWithData}/${criticalTables.length} tables have data. System ready.`;
  }

  return { diagnostics, overallStatus, summary };
}

/**
 * Helper to fetch paginated data with specific column selections
 * More efficient than fetching all columns
 */
export async function fetchPaginatedSelect<T = Record<string, unknown>>(
  tableName: string,
  columns: string[],
  options?: {
    filters?: Array<{ column: string; operator: string; value: unknown }>;
    limit?: number;  // Optional limit if you don't need all data
  }
): Promise<{ data: T[]; error: string | null }> {
  const columnStr = columns.join(', ');

  if (options?.limit && options.limit <= PAGE_SIZE) {
    // Simple case: just one request
    let query = supabase
      .from(tableName)
      .select(columnStr)
      .limit(options.limit);

    if (options.filters) {
      for (const filter of options.filters) {
        query = query.filter(filter.column, filter.operator, filter.value);
      }
    }

    const result = await query;
    return {
      data: (result.data as T[]) || [],
      error: result.error?.message || null
    };
  }

  // Use full pagination
  return fetchAllRows<T>(tableName, columnStr, { filters: options?.filters });
}

/**
 * Batch fetch from multiple tables in parallel
 * More efficient than sequential fetches
 */
export async function batchFetch<T extends Record<string, unknown>>(
  queries: Array<{
    key: string;
    tableName: string;
    columns: string;
    filters?: Array<{ column: string; operator: string; value: unknown }>;
  }>
): Promise<{ results: Record<string, T[]>; errors: Record<string, string> }> {
  const results: Record<string, T[]> = {};
  const errors: Record<string, string> = {};

  const promises = queries.map(async (q) => {
    const { data, error } = await fetchAllRows<T>(q.tableName, q.columns, {
      filters: q.filters,
    });

    if (error) {
      errors[q.key] = error;
      results[q.key] = [];
    } else {
      results[q.key] = data;
    }
  });

  await Promise.all(promises);

  return { results, errors };
}
