import { useState } from 'react';

export default function OrderFetcher({ onAccountLoaded, credentialId }) {
  const [accountId, setAccountId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleFetch() {
    const id = parseInt(accountId.trim(), 10);
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/roar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentialId,
          operations: [{
            operator: 'getConnectAccount',
            operands: {
              account: {
                operator: 'READ',
                id,
                orders: [{ operator: 'READ' }],
              },
            },
          }],
        }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }

      const result = data?.operations?.[0]?.result;
      if (!result) { setError('No account data returned. Check the Account ID.'); return; }

      const orders = result.orders || [];
      if (orders.length === 0) { setError('No orders found for this account.'); return; }

      const bingSuffix = (result.bing?.campaignNameSuffix || '-b').toLowerCase();
      onAccountLoaded({
        accountId: id,
        accountName: result.name || `Account #${id}`,
        orders,
        bingSuffix,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Account ID</label>
        <div className="flex gap-2">
          <input
            className="input max-w-xs"
            value={accountId}
            onChange={e => setAccountId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleFetch()}
            placeholder="e.g. 2686724"
          />
          <button onClick={handleFetch} disabled={loading || !accountId.trim()} className="btn-primary">
            {loading ? 'Fetching…' : 'Fetch Account'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1">The numeric account ID shown in the AdVantage UI</p>
      </div>
      {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
    </div>
  );
}
