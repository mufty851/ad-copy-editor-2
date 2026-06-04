import { useState, useEffect } from 'react';

export default function GeminiConfig() {
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-2.5-flash');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  useEffect(() => {
    // Load current Gemini config
    fetch('/api/gemini/config')
      .then(r => r.json())
      .then(data => {
        setGeminiModel(data.gemini_model || 'gemini-2.5-flash');
        if (data.gemini_api_key_set) {
          setGeminiKey('••••••••••••••••'); // Mask the key
        }
      })
      .catch(e => console.error('Failed to load Gemini config:', e));
  }, []);

  async function handleSave() {
    setLoading(true);
    setMessage('');

    try {
      // Only send the actual key if it's not masked
      const keyToSend = geminiKey === '••••••••••••••••' ? null : geminiKey;

      const response = await fetch('/api/gemini/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_api_key: keyToSend,
          gemini_model: geminiModel
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setMessage('Gemini configuration saved successfully');
      setMessageType('success');
      // Mask the key after saving
      if (keyToSend) {
        setGeminiKey('••••••••••••••••');
      }
    } catch (e) {
      setMessage(`Error: ${e.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  }

  async function handleTest() {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/gemini/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setMessage('✓ Connected successfully to Gemini API');
      setMessageType('success');
    } catch (e) {
      setMessage(`Connection failed: ${e.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Gemini API Configuration</h2>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        {/* Gemini API Key */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Gemini API Key *
          </label>
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
            placeholder="Paste your Gemini API key here"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
          />
          <p className="text-xs text-gray-500 mt-1">
            Get your API key from <a href="https://ai.google.dev/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">ai.google.dev</a>
          </p>
        </div>

        {/* Gemini Model */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Gemini Model
          </label>
          <select
            value={geminiModel}
            onChange={(e) => setGeminiModel(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended)</option>
            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
            <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
            <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Used for ad copy generation, rewriting, and policy checking
          </p>
        </div>

        {/* Messages */}
        {message && (
          <div className={`p-3 rounded text-sm ${
            messageType === 'success'
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {message}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t border-gray-200">
          <button
            onClick={handleSave}
            disabled={loading || !geminiKey}
            className="btn-primary text-sm"
          >
            {loading ? 'Saving...' : '💾 Save Configuration'}
          </button>
          <button
            onClick={handleTest}
            disabled={loading}
            className="btn-secondary text-sm"
            title="Test Gemini API connection"
          >
            {loading ? 'Testing...' : '✓ Test Connection'}
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
        <p className="font-semibold mb-2">ℹ️ About Gemini Configuration</p>
        <ul className="space-y-1 text-xs">
          <li>• This Gemini API key is used globally across the entire app</li>
          <li>• It powers ad copy generation, rewriting, and AI policy checking</li>
          <li>• Each API credential (ROAR) can be used with any Gemini configuration</li>
          <li>• Keep your API key secure and never share it publicly</li>
        </ul>
      </div>
    </div>
  );
}
