import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import OrderFetcher from '../components/matchcraft/OrderFetcher';
import SegmentSelector from '../components/matchcraft/SegmentSelector';
import ExistingDataPanel from '../components/matchcraft/ExistingDataPanel';
import BriefForm from '../components/matchcraft/BriefForm';
import { useNavGuardOwner } from '../components/NavGuard';

const STEPS = ['Select Segment', 'Review Existing Data', 'Brief & Generate'];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {STEPS.map((label, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className={`flex items-center gap-2 ${i <= current ? 'text-brand-700' : 'text-gray-400'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
              i < current ? 'bg-brand-600 border-brand-600 text-white' :
              i === current ? 'border-brand-600 text-brand-700' :
              'border-gray-300 text-gray-400'
            }`}>
              {i < current ? '✓' : i + 1}
            </div>
            <span className="text-sm font-medium hidden sm:block">{label}</span>
          </div>
          {i < STEPS.length - 1 && <div className={`w-8 h-0.5 mx-1 ${i < current ? 'bg-brand-600' : 'bg-gray-200'}`} />}
        </div>
      ))}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
    </svg>
  );
}

export default function MatchcraftFlowPage() {
  const navigate = useNavigate();
  const { setDirty, confirmNavigate } = useNavGuardOwner();
  const [step, setStep] = useState(0);

  // Credential selection
  const [credentials, setCredentials] = useState([]);
  const [selectedCredentialId, setSelectedCredentialId] = useState(null);
  const [loadingCredentials, setLoadingCredentials] = useState(true);

  // Step 0 state
  const [accountInfo, setAccountInfo] = useState(null);       // { accountId, accountName, orders, bingSuffix }
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [googleSegments, setGoogleSegments] = useState([]);
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [existingData, setExistingData] = useState(null);
  const [campaignType, setCampaignType] = useState('GOOGLE_CONNECT_SEARCH');  // Track campaign type
  const [selectedAds, setSelectedAds] = useState([]);  // Track selected existing ads

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Load available credentials on mount
  useEffect(() => {
    fetch('/api/credentials')
      .then(r => r.json())
      .then(data => {
        setCredentials(Array.isArray(data) ? data : []);
        // Auto-select default credential
        const defaultCred = data.find(c => c.is_default);
        setSelectedCredentialId(defaultCred?.id || (data.length > 0 ? data[0].id : null));
      })
      .finally(() => setLoadingCredentials(false));
  }, []);

  function handleAccountLoaded(info) {
    setAccountInfo(info);
    setSelectedOrderId('');
    setGoogleSegments([]);
    setSelectedSegment(null);
    setExistingData(null);
    setError('');
  }

  // Reset the entire downstream workflow. Used when the user switches
  // API credentials — the previously fetched account/orders/segment
  // belong to a different Matchcraft tenant and would conflict.
  function resetWorkflow() {
    setAccountInfo(null);
    setSelectedOrderId('');
    setGoogleSegments([]);
    setSelectedSegment(null);
    setExistingData(null);
    setCampaignType('GOOGLE_CONNECT_SEARCH');
    setSelectedAds([]);
    setError('');
    setStep(0);
  }

  function handleCredentialChange(newId) {
    if (newId === selectedCredentialId) return;
    setSelectedCredentialId(newId);
    resetWorkflow();
  }

  async function handleOrderSelect(orderId) {
    setSelectedOrderId(orderId);
    setGoogleSegments([]);
    setSelectedSegment(null);
    setExistingData(null);
    setError('');
    if (!orderId) return;

    setLoadingOrder(true);
    try {
      const res = await fetch('/api/roar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentialId: selectedCredentialId,
          operations: [{
            operator: 'getConnectAccount',
            operands: {
              account: {
                id: accountInfo.accountId,
                orders: [{
                  id: parseInt(orderId, 10),
                  segments: [{
                    operator: 'READ',
                    segmentUrls: { operator: 'READ' },
                    calls: [{ operator: 'READ' }],
                    adGroups: [{
                      operator: 'READ',
                      ads: [{
                        operator: 'READ',
                        imageAssets: [{ operator: 'READ' }],
                        youTubeVideoAssets: [{ operator: 'READ' }],
                      }],
                      positiveKeywords: [{ operator: 'READ' }],
                      negativeKeywords: [{ operator: 'READ' }],
                    }],
                    // Also request assetGroups for PMax campaigns
                    assetGroups: [{
                      operator: 'READ',
                      audienceSignal: { operator: 'READ' },
                      assetGroupAssets: [{ operator: 'READ' }],
                    }],
                  }],
                }],
              },
            },
          }],
        }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }

      const result = data?.operations?.[0]?.result;
      const orderData = result?.orders?.[0];
      if (!orderData) { setError('Could not load order data.'); return; }

      // Log segment structure for debugging
      console.log('Full order response:', {
        order: orderData,
        segments: orderData.segments?.[0],
        firstSegmentKeys: orderData.segments?.[0] ? Object.keys(orderData.segments[0]) : [],
        firstAdGroupKeys: orderData.segments?.[0]?.adGroups?.[0] ? Object.keys(orderData.segments[0].adGroups[0]) : [],
      });

      const bingSuffix = accountInfo.bingSuffix;
      const segments = (orderData.segments || []).filter(s => {
        const name = (s.name || '').toLowerCase();
        const status = (s.userStatus || s.status || '').toLowerCase();
        return !name.endsWith(bingSuffix) && status !== 'deleted';
      });

      setGoogleSegments(segments);
      if (segments.length === 0) setError('No active Google segments found for this order.');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingOrder(false);
    }
  }

  function handleSegmentSelect(seg) {
    setSelectedSegment(seg);
    setDirty(true);
    setExistingData(null);
    setError('');

    // Detect campaign type from segment
    const detectedCampaignType = seg.type || 'GOOGLE_CONNECT_SEARCH';
    setCampaignType(detectedCampaignType);

    console.log('=== SEGMENT SELECT DEBUG ===');
    console.log('Segment type:', seg.type);
    console.log('Detected campaign type:', detectedCampaignType);
    console.log('Has assetGroups:', !!seg.assetGroups);
    console.log('AssetGroups length:', seg.assetGroups?.length || 0);

    const ads = [];
    const keywords = [];

    // Log segment structure for debugging
    if (detectedCampaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
      console.log('✓ Entering PMax branch');
      console.log('PMax segment structure:', {
        hasAssetGroups: !!seg.assetGroups,
        hasAdGroups: !!seg.adGroups,
        assetGroupsLength: seg.assetGroups?.length || 0,
        adGroupsLength: seg.adGroups?.length || 0,
        sampleAssetGroup: seg.assetGroups?.[0],
        segmentKeys: Object.keys(seg),
      });

      // Log detailed structure of first asset group
      if (seg.assetGroups?.[0]) {
        const ag = seg.assetGroups[0];
        console.log('First AssetGroup detailed:', {
          keys: Object.keys(ag),
          hasAssetGroupAssets: !!ag.assetGroupAssets,
          assetGroupAssetsCount: ag.assetGroupAssets?.length || 0,
          firstAssetItem: ag.assetGroupAssets?.[0],
        });
        console.log('Full assetGroupAssets array:', ag.assetGroupAssets);
        if (ag.assetGroupAssets?.[0]) {
          console.log('First assetGroupAsset structure:', {
            keys: Object.keys(ag.assetGroupAssets[0]),
            fullItem: ag.assetGroupAssets[0],
          });
        }
      }
    } else {
      console.log('Not PMax, using adGroups extraction');
    }

    // Try asset groups first for PMax, then fall back to adGroups
    if (detectedCampaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX' && seg.assetGroups?.length > 0) {
      // PMax with asset groups structure
      try {
        console.log('Processing', seg.assetGroups.length, 'asset groups');
        (seg.assetGroups || []).forEach((ag, idx) => {
          const agName = ag.googleAssetGroup?.name || `Asset Group ${idx + 1}`;
          const assetGroupAssets = ag.assetGroupAssets || [];

          console.log(`Asset Group ${idx}:`, { agName, assetCount: assetGroupAssets.length });
          console.log('Full assetGroup keys:', Object.keys(ag));
          console.log('Full assetGroup object:', ag);

          const headlines = [];
          const descriptions = [];

          assetGroupAssets.forEach((assetItem, aIdx) => {
            const text = assetItem.asset?.googleAsset?.textAsset?.text;
            const fieldType = assetItem.googleAssetGroupAsset?.fieldType;

            if (aIdx === 0) {
              console.log('First asset item:', assetItem);
              console.log('  text path:', text);
              console.log('  fieldType path:', fieldType);
              console.log('  asset keys:', Object.keys(assetItem.asset || {}));
              console.log('  googleAsset keys:', Object.keys(assetItem.asset?.googleAsset || {}));
            }

            if (text && fieldType) {
              // Map field types to ad copy
              if (fieldType === 'HEADLINE') {
                headlines.push({ text });
                console.log(`  [${aIdx}] HEADLINE: "${text}"`);
              } else if (fieldType === 'LONG_HEADLINE') {
                headlines.push({ text });
                console.log(`  [${aIdx}] LONG_HEADLINE: "${text}"`);
              } else if (fieldType === 'DESCRIPTION') {
                descriptions.push({ text });
                console.log(`  [${aIdx}] DESCRIPTION: "${text}"`);
              }
            }
          });

          console.log(`Asset Group ${idx} extracted:`, { headlineCount: headlines.length, descriptionCount: descriptions.length });

          if (headlines.length > 0 || descriptions.length > 0) {
            ads.push({
              url: ag.googleAssetGroup?.finalUrls?.[0] || '',
              adGroupName: agName,
              headlines,
              descriptions,
            });
          }
        });
        console.log('Total ads extracted from assetGroups:', ads.length);
      } catch (e) {
        console.error('Error extracting PMax ads:', e);
      }
    } else {
      // Regular adGroups structure (Search, Display, or fallback for PMax)
      (seg.adGroups || []).forEach(ag => {
        const agName = ag.googleAdGroup?.name || 'Unnamed Ad Group';
        (ag.ads || []).forEach(ad => {
          const urls = ad.googleAdGroupAd?.ad?.finalUrls || [];
          const adObj = { url: urls[0] || '', adGroupName: agName, headlines: [], descriptions: [] };
          let adFound = false;

          // Try Search (responsiveSearchAd)
          const rsa = ad.googleAdGroupAd?.ad?.responsiveSearchAd;
          if (rsa) {
            adObj.headlines = (rsa.headlines || []).filter(h => h.text);
            adObj.descriptions = (rsa.descriptions || []).filter(d => d.text);
            adFound = true;
          }

          // Try Performance Max (performanceMaxAd) if Search not found
          if (!adFound) {
            const pma = ad.googleAdGroupAd?.ad?.performanceMaxAd;
            if (pma) {
              // Try standard PMax structure first (headlines/descriptions arrays)
              adObj.headlines = (pma.headlines || []).filter(h => h?.text);
              adObj.descriptions = (pma.descriptions || []).filter(d => d?.text);

              // Try asset-based structure if arrays are empty
              if (adObj.headlines.length === 0 && adObj.descriptions.length === 0 && pma.assets) {
                const assets = Array.isArray(pma.assets) ? pma.assets : [];
                assets.forEach(asset => {
                  if (asset.headlineAsset?.text) {
                    adObj.headlines.push({ text: asset.headlineAsset.text });
                  }
                  if (asset.descriptionAsset?.text) {
                    adObj.descriptions.push({ text: asset.descriptionAsset.text });
                  }
                });
              }

              if (adObj.headlines.length > 0 || adObj.descriptions.length > 0) adFound = true;
            }
          }

          // Try Display (responsiveDisplayAd) if neither Search nor PMax found
          if (!adFound) {
            const rda = ad.googleAdGroupAd?.ad?.responsiveDisplayAd;
            if (rda) {
              adObj.headlines = (rda.headlines || []).filter(h => h?.text);
              adObj.descriptions = (rda.descriptions || []).filter(d => d?.text);
              if (rda.longHeadline?.text) {
                adObj.headlines.push({ text: rda.longHeadline.text });
              }
              if (adObj.headlines.length > 0 || adObj.descriptions.length > 0) adFound = true;
            }
          }

          // Add ad if any content was found
          if (adFound && (adObj.headlines.length > 0 || adObj.descriptions.length > 0)) {
            ads.push(adObj);
          }
        });
        (ag.positiveKeywords || []).forEach(kw => {
          const text = kw.googleAdGroupCriterion?.keyword?.text;
          const matchType = kw.googleAdGroupCriterion?.keyword?.matchType;
          if (text) keywords.push({ text, matchType });
        });
      });
    }

    const landingPage = seg.segmentUrls?.finalUrl || ads[0]?.url || '';
    setExistingData({ ads, keywords, sitelinks: [], callouts: [], landingPage });
  }

  async function handleGenerate(formData) {
    setGenerating(true);
    setError('');
    try {
      const existingAdsText = (existingData?.ads || []).map(ad =>
        [...(ad.headlines || []).map(h => h.text), ...(ad.descriptions || []).map(d => d.text)].join(' | ')
      ).join('\n');

      // Combine include ad copy from form (both auto-populated and manual)
      const includeHeadlines = (formData.includeAdCopyHeadlines || '').split('\n').map(s => s.trim()).filter(Boolean);
      const includeDescriptions = (formData.includeAdCopyDescriptions || '').split('\n').map(s => s.trim()).filter(Boolean);

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          existingAds: existingAdsText,
          campaignType: formData.campaignType,
          credentialId: selectedCredentialId,
          includeHeadlines,
          includeDescriptions,
        }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.error || 'Generation failed.'); return; }

      const histRes = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow_type: 'matchcraft',
          order_id: selectedOrderId,
          segment_name: selectedSegment.name,
          campaign_type: formData.campaignType,
          credential_id: selectedCredentialId,
          business_focus: formData.businessFocus,
          campaign_focus: formData.campaignFocus,
          ctas: formData.ctas,
          landing_page: formData.landingPage,
          keywords: formData.keywords,
          num_variants: formData.numVariants,
          output: data.output,
        }),
      });
      const hist = await histRes.json();
      setDirty(false);
      navigate(`/output/${hist.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  const selectedOrderName = accountInfo?.orders?.find(o => String(o.id) === String(selectedOrderId))?.name;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => confirmNavigate('/new')} className="text-gray-400 hover:text-brand-700 flex items-center gap-1 text-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
          Back
        </button>
        <h1 className="text-xl font-bold text-gray-900">Matchcraft API Workflow</h1>
      </div>

      <StepIndicator current={step} />

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

      {/* Credential Selector */}
      {!loadingCredentials && credentials.length > 0 && (
        <div className="card p-4 mb-4 bg-blue-50 border-blue-200">
          <label className="label text-sm">API Credentials</label>
          <select
            className="input"
            value={selectedCredentialId || ''}
            onChange={e => handleCredentialChange(parseInt(e.target.value))}
          >
            <option value="">— Select credentials —</option>
            {credentials.map(cred => (
              <option key={cred.id} value={cred.id}>
                {cred.name} {cred.is_default ? '(default)' : ''}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-2">Choose which API credentials to use for this workflow</p>
        </div>
      )}

      {/* Step 0: Account → Order → Segment selection */}
      <div className="card p-6 mb-4">
        <h2 className="font-semibold text-gray-900 mb-4">Step 1: Select a Campaign Segment</h2>

        {/* 1a: Account ID fetch — keyed by credential so its internal
             Account ID input also resets when the credential changes. */}
        <OrderFetcher
          key={selectedCredentialId || 'none'}
          onAccountLoaded={handleAccountLoaded}
          credentialId={selectedCredentialId}
        />

        {/* 1b: Order dropdown — appears after account loaded */}
        {accountInfo && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg mb-4 font-medium">
              {accountInfo.accountName} — {accountInfo.orders.length} order{accountInfo.orders.length !== 1 ? 's' : ''} found
            </div>
            <label className="label">Select Order</label>
            <select
              className="input"
              value={selectedOrderId}
              onChange={e => handleOrderSelect(e.target.value)}
            >
              <option value="">— Select an order —</option>
              {accountInfo.orders.map(o => (
                <option key={o.id} value={o.id}>
                  {o.name} (ID: {o.id}) — {o.userStatus || o.status || 'unknown'}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 1c: Loading indicator while fetching order */}
        {loadingOrder && (
          <p className="text-sm text-brand-600 mt-4 flex items-center gap-2">
            <Spinner /> Loading segments…
          </p>
        )}

        {/* 1d: Segment selector — appears after order data loaded */}
        {!loadingOrder && googleSegments.length > 0 && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-1 font-medium">{selectedOrderName}</p>
            <SegmentSelector
              segments={googleSegments}
              selected={selectedSegment}
              onSelect={handleSegmentSelect}
            />
          </div>
        )}

        {/* 1e: Continue button — appears after segment selected */}
        {selectedSegment && existingData && step === 0 && (
          <button onClick={() => setStep(1)} className="btn-primary mt-4">
            Continue to Review →
          </button>
        )}
      </div>

      {/* Step 1: Review existing data */}
      {step >= 1 && existingData && (
        <div className="card p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Step 2: Review Existing Data</h2>
            <span className="text-xs text-gray-400">Used as reference for generation</span>
          </div>
          <ExistingDataPanel data={existingData} onSelectedAdsChange={setSelectedAds} />
          {step === 1 && (
            <button onClick={() => setStep(2)} className="btn-primary mt-4">
              Continue to Brief →
            </button>
          )}
        </div>
      )}

      {/* Step 2: Brief & Generate */}
      {step >= 2 && (
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Step 3: Brief & Generate</h2>
          <BriefForm
            initialKeywords={existingData?.keywords || []}
            initialLandingPage={existingData?.landingPage || ''}
            onGenerate={handleGenerate}
            loading={generating}
            detectedCampaignType={campaignType}
            selectedAds={selectedAds}
          />
        </div>
      )}
    </div>
  );
}
