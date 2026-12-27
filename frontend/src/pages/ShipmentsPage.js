import React, { useEffect, useState } from 'react';
import ShipmentsTable from '../components/ShipmentsTable';
import ShipmentFilters from '../components/ShipmentFilters';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationControls from '../components/PaginationControls';
import ShipmentCount from '../components/ShipmentCount';
import api from '../services/api';

function ShipmentsPage() {
  const [query, setQuery] = useState({ page: 1, limit: 1000, status: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchData() {
      setLoading(true);
      setError(null);
      const start = performance.now();
      let outcome = 'success';
      try {
        const response = await api.get('/shipments', {
          params: query, signal: controller.signal, timeout: 15000
        });
        if (controller.signal.aborted) return;
        setResult({ ...response.data, status: query.status });
      } catch (err) {
        outcome = controller.signal.aborted ? 'cancelled' : 'error';
        if (controller.signal.aborted) return;
        setError('Failed to load shipments. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
        console.debug('shipments_request', {
          ...query, timestamp: new Date().toISOString(), outcome,
          durationMs: Math.round(performance.now() - start)
        });
      }
    }
    fetchData();
    return () => controller.abort();
  }, [query, retry]);

  const changeQuery = (changes) => {
    setLoading(true);
    setError(null);
    setQuery((current) => ({ ...current, ...changes }));
  };

  const retryRequest = () => {
    setLoading(true);
    setError(null);
    setRetry((current) => current + 1);
  };

  return (
    <div>
      <h2>Shipments</h2>
      <ShipmentFilters
        status={query.status}
        onStatusChange={(status) => changeQuery({ status, page: 1 })}
      />
      <label>
        Shipments per page:
        <select
          value={query.limit}
          onChange={(event) => changeQuery({ limit: Number(event.target.value), page: 1 })}
          style={{ marginLeft: '0.5rem', marginBottom: '1rem' }}
        >
          {[25, 50, 100, 250, 500, 1000].map((size) => (
            <option key={size} value={size}>{size.toLocaleString()}</option>
          ))}
        </select>
      </label>
      {result && <ShipmentCount total={result.total} />}
      <div role="status" aria-live="polite" style={{ minHeight: '2rem' }}>
        {loading && (result ? 'Updating shipments. Showing previous results.' : <LoadingSpinner />)}
      </div>
      {error && (
        <div role="alert" style={{ color: '#a40000', marginBottom: '1rem' }}>
          {error} {result && 'Previous results are still shown.'}{' '}
          <button onClick={retryRequest}>Retry</button>
        </div>
      )}
      <section aria-label="Shipment results" aria-busy={loading}>
        {result && (
          <p>
            Showing {result.items.length.toLocaleString()} shipments on page {result.page}
            {' '}({result.limit.toLocaleString()} per page; {result.status || 'all statuses'}).
          </p>
        )}
        <ShipmentsTable shipments={result ? result.items : []} />
        {!loading && !error && result && result.items.length === 0 && (
          <p>No shipments found for this page and filter.</p>
        )}
        <PaginationControls
          page={result ? result.page : 1}
          total={result ? result.total : 0}
          limit={result ? result.limit : query.limit}
          disabled={loading || Boolean(error) || !result}
          onPageChange={(page) => changeQuery({ page })}
        />
      </section>
    </div>
  );
}

export default ShipmentsPage;
