/**
 * DataStatus Component
 *
 * Shows the status of data loading across the app.
 * Helps users understand when data is missing or limited.
 */

import { useState, useEffect } from 'react';
import { runDataDiagnostics, DataDiagnostic } from '../lib/supabasePagination';

interface DataStatusProps {
  requiredTables?: string[];
  onStatusChange?: (status: 'healthy' | 'partial' | 'empty' | 'error') => void;
  compact?: boolean;
}

export function DataStatus({ requiredTables, onStatusChange, compact = false }: DataStatusProps) {
  const [loading, setLoading] = useState(true);
  const [diagnostics, setDiagnostics] = useState<DataDiagnostic[]>([]);
  const [status, setStatus] = useState<'healthy' | 'partial' | 'empty' | 'error'>('healthy');
  const [summary, setSummary] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    checkData();
  }, []);

  async function checkData() {
    setLoading(true);
    const result = await runDataDiagnostics();

    // Filter to only required tables if specified
    const relevantDiagnostics = requiredTables
      ? result.diagnostics.filter(d => requiredTables.includes(d.tableName))
      : result.diagnostics;

    setDiagnostics(relevantDiagnostics);

    // Calculate status based on relevant tables
    const tablesWithData = relevantDiagnostics.filter(d => d.hasData).length;
    const tablesWithErrors = relevantDiagnostics.filter(d => d.error).length;

    let newStatus: 'healthy' | 'partial' | 'empty' | 'error';
    if (tablesWithErrors === relevantDiagnostics.length) {
      newStatus = 'error';
      setSummary('Database connection failed');
    } else if (tablesWithData === 0) {
      newStatus = 'empty';
      setSummary('No data found - run the seed script');
    } else if (tablesWithData < relevantDiagnostics.length) {
      newStatus = 'partial';
      setSummary(`${tablesWithData}/${relevantDiagnostics.length} tables have data`);
    } else {
      newStatus = 'healthy';
      setSummary('All data loaded');
    }

    setStatus(newStatus);
    onStatusChange?.(newStatus);
    setLoading(false);
  }

  if (loading) {
    return compact ? null : (
      <div style={{ padding: '8px 16px', background: '#f3f4f6', borderRadius: '8px', fontSize: '14px', color: '#6b7280' }}>
        Checking data status...
      </div>
    );
  }

  // Don't show anything if healthy and compact
  if (status === 'healthy' && compact) {
    return null;
  }

  const statusColors = {
    healthy: { bg: '#d1fae5', border: '#10b981', text: '#065f46' },
    partial: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' },
    empty: { bg: '#fef2f2', border: '#ef4444', text: '#991b1b' },
    error: { bg: '#fef2f2', border: '#ef4444', text: '#991b1b' },
  };

  const colors = statusColors[status];

  return (
    <div style={{
      padding: compact ? '8px 12px' : '16px',
      background: colors.bg,
      border: `1px solid ${colors.border}`,
      borderRadius: '8px',
      marginBottom: compact ? '8px' : '16px',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '16px' }}>
            {status === 'healthy' ? '✓' : status === 'partial' ? '⚠' : '✕'}
          </span>
          <span style={{ color: colors.text, fontWeight: 500, fontSize: compact ? '13px' : '14px' }}>
            {summary}
          </span>
        </div>

        {!compact && (
          <button
            onClick={() => setShowDetails(!showDetails)}
            style={{
              background: 'transparent',
              border: 'none',
              color: colors.text,
              cursor: 'pointer',
              fontSize: '13px',
              textDecoration: 'underline',
            }}
          >
            {showDetails ? 'Hide details' : 'Show details'}
          </button>
        )}
      </div>

      {showDetails && !compact && (
        <div style={{ marginTop: '12px' }}>
          <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${colors.border}` }}>
                <th style={{ textAlign: 'left', padding: '4px 8px', color: colors.text }}>Table</th>
                <th style={{ textAlign: 'right', padding: '4px 8px', color: colors.text }}>Rows</th>
                <th style={{ textAlign: 'center', padding: '4px 8px', color: colors.text }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {diagnostics.map(d => (
                <tr key={d.tableName} style={{ borderBottom: `1px solid ${colors.border}40` }}>
                  <td style={{ padding: '4px 8px', color: colors.text }}>{d.tableName}</td>
                  <td style={{ textAlign: 'right', padding: '4px 8px', color: colors.text }}>
                    {d.error ? '-' : d.rowCount.toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'center', padding: '4px 8px' }}>
                    {d.error ? '❌' : d.hasData ? '✓' : '⚠'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {(status === 'empty' || status === 'partial') && (
            <div style={{ marginTop: '12px', padding: '12px', background: 'white', borderRadius: '6px' }}>
              <strong style={{ color: colors.text }}>To populate the data:</strong>
              <pre style={{
                marginTop: '8px',
                padding: '8px',
                background: '#1e293b',
                color: '#e2e8f0',
                borderRadius: '4px',
                fontSize: '12px',
                overflow: 'auto',
              }}>
{`cd supabase/seed
npx tsx generate_companion_extra_data.ts`}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Inline data warning for specific stats
 */
export function DataWarning({ message, count }: { message: string; count?: number }) {
  if (count !== undefined && count > 0) return null;

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      padding: '2px 8px',
      background: '#fef3c7',
      color: '#92400e',
      borderRadius: '4px',
      fontSize: '12px',
    }}>
      ⚠ {message}
    </span>
  );
}

/**
 * Empty state component for when an app has no data
 */
export function EmptyDataState({
  title,
  description,
  requiredTables,
}: {
  title: string;
  description: string;
  requiredTables: string[];
}) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '400px',
      padding: '40px',
      textAlign: 'center',
    }}>
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
      <h2 style={{ margin: '0 0 8px', fontSize: '24px', color: '#1f2937' }}>{title}</h2>
      <p style={{ margin: '0 0 24px', color: '#6b7280', maxWidth: '400px' }}>{description}</p>

      <DataStatus requiredTables={requiredTables} compact={false} />

      <div style={{
        marginTop: '24px',
        padding: '16px 24px',
        background: '#f9fafb',
        borderRadius: '8px',
        fontSize: '14px',
        color: '#4b5563',
      }}>
        <strong>Required tables:</strong>
        <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {requiredTables.map(table => (
            <code key={table} style={{
              padding: '2px 8px',
              background: '#e5e7eb',
              borderRadius: '4px',
              fontSize: '13px',
            }}>
              {table}
            </code>
          ))}
        </div>
      </div>
    </div>
  );
}
