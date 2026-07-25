import * as React from 'react';
import { Helmet } from 'react-helmet-async';
import { PiShieldWarning, PiCheckCircle, PiArrowClockwise } from 'react-icons/pi';
import { analyticsApi, tokenStore } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface RiskFlag {
  accused_name?: string;
  accusedName?: string;
  reasons: string[];
  reviewed: boolean;
}

export default function RiskFlags() {
  const { toast } = useToast();
  const [suspects, setSuspects] = React.useState<RiskFlag[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [showOnlyUnreviewed, setShowOnlyUnreviewed] = React.useState(true);

  // Get current logged in user details to submit as the reviewer name
  const userProfile = tokenStore.getUser<{ name?: string; email: string }>();
  const reviewerName = userProfile?.name || userProfile?.email?.split('@')[0] || 'Analyst';

  const fetchRiskFlags = async () => {
    setIsLoading(true);
    try {
      const res = await analyticsApi.getRiskFlags();
      const list = Array.isArray(res) ? res : (res as any)?.flagged ?? [];
      setSuspects(list);
    } catch (err: any) {
      console.error('[RiskFlags] Failed to load risk flags:', err);
      toast({
        title: 'Error Loading Flags',
        description: err.response?.data?.error?.message || err.message || 'ML analytics service is offline.',
        variant: 'destructive'
      });
      setSuspects([]);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchRiskFlags();
  }, []);

  const handleReview = async (name: string, decision: 'approved' | 'dismissed') => {
    try {
      await analyticsApi.reviewRiskFlag(name, reviewerName, decision);
      toast({
        title: 'Decision Logged',
        description: `Risk flag for ${name} was successfully ${decision}.`
      });
      // Refresh local suspect state
      setSuspects(prev => (Array.isArray(prev) ? prev : []).map(s => {
        const sName = s.accused_name || s.accusedName || '';
        return sName === name ? { ...s, reviewed: true } : s;
      }));
    } catch (err: any) {
      console.error('[RiskFlags] Failed to review suspect:', err);
      toast({
        title: 'Review Failed',
        description: 'Failed to record review action.',
        variant: 'destructive'
      });
    }
  };

  const safeSuspects = Array.isArray(suspects) ? suspects : [];
  const filteredSuspects = safeSuspects.filter(s => {
    if (showOnlyUnreviewed && s.reviewed) return false;
    return true;
  });

  return (
    <div className="p-6 h-full flex flex-col bg-background text-foreground overflow-y-auto">
      <Helmet>
        <title>Risk Flags — CACIP</title>
        <meta name="description" content="XGBoost-flagged repeat offenders with human-reviewable explanations. Approve or dismiss analyst risk assessments." />
        <meta property="og:title" content="Risk Flags — CACIP" />
        <meta property="og:description" content="ML-powered repeat offender risk flags for Karnataka State Police analysts." />
      </Helmet>
      
      <div className="flex items-center justify-between mb-6 shrink-0 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3 text-foreground">
            <PiShieldWarning className="text-danger" /> Risk-Flagged Suspects
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            XGBoost model identifies individuals with high probability of re-offending or network escalation based on historical patterns, associates, and geographic mobility.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input 
              type="checkbox" 
              className="rounded border-border bg-secondary text-primary focus:ring-primary" 
              checked={showOnlyUnreviewed}
              onChange={(e) => setShowOnlyUnreviewed(e.target.checked)}
            />
            <span className="text-foreground font-medium">Show only unreviewed</span>
          </label>

          <button 
            onClick={fetchRiskFlags}
            className="flex items-center gap-2 px-3 py-1.5 bg-secondary hover:bg-muted border border-border rounded-md text-sm font-medium transition-colors"
          >
            <PiArrowClockwise className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-5 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[240px]">Accused Suspect</th>
                <th className="px-5 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Algorithmic Reasoning (SHAP Attributes)</th>
                <th className="px-5 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[120px]">Status</th>
                <th className="px-5 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right w-[220px]">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground text-sm">
                    <PiArrowClockwise className="animate-spin inline h-5 w-5 mr-2" />
                    Querying machine learning pipeline...
                  </td>
                </tr>
              ) : filteredSuspects.length > 0 ? (
                filteredSuspects.map((suspect, idx) => {
                  const name = suspect.accused_name || suspect.accusedName || 'Unknown Accused';
                  return (
                    <tr key={idx} className="hover:bg-secondary/40 transition-colors">
                      <td className="px-5 py-4 font-semibold text-foreground">
                        <div>{name}</div>
                        <div className="text-xs text-muted-foreground mt-1 font-mono">Repeat Offender Profile</div>
                      </td>
                      <td className="px-5 py-4">
                        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                          {suspect.reasons?.map((flag, i) => (
                            <li key={i} className="text-foreground">{flag}</li>
                          )) || <li>No ML explanations returned</li>}
                        </ul>
                      </td>
                      <td className="px-5 py-4">
                        {suspect.reviewed ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-success/10 text-success text-xs font-semibold uppercase tracking-wider border border-success/20">
                            <PiCheckCircle /> Reviewed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-warning/10 text-warning text-xs font-semibold uppercase tracking-wider border border-warning/20">
                            Pending Review
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right space-x-2">
                        {!suspect.reviewed ? (
                          <>
                            <button 
                              onClick={() => handleReview(name, 'dismissed')}
                              className="px-3 py-1.5 bg-danger/10 text-danger border border-danger/20 hover:bg-danger/20 rounded text-xs font-medium transition-colors"
                            >
                              Dismiss
                            </button>
                            <button 
                              onClick={() => handleReview(name, 'approved')}
                              className="px-3 py-1.5 bg-primary text-primary-foreground hover:opacity-90 rounded text-xs font-medium transition-colors shadow-sm"
                            >
                              Approve Flag
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground font-medium">Action logged</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground text-sm">
                    No risk flags requiring review.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
