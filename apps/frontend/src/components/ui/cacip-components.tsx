import * as React from 'react';
import { PiCheck, PiCopy } from 'react-icons/pi';
import { cn } from '@/lib/utils';
import { casesApi } from '@/lib/api';

interface CrimeNoDisplayProps {
  crimeNo: string;
  className?: string;
}

export function CrimeNoDisplay({ crimeNo, className }: CrimeNoDisplayProps) {
  const [copied, setCopied] = React.useState(false);

  const copy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(crimeNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 400);
  };

  return (
    <button
      data-testid="crime-no-display"
      onClick={copy}
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-[13px] hover:text-primary transition-colors focus:outline-none rounded-md px-1 -ml-1',
        className
      )}
      title="Copy Crime No"
    >
      {crimeNo}
      {copied ? (
        <PiCheck className="text-success h-3.5 w-3.5 animate-in zoom-in" />
      ) : (
        <PiCopy className="text-muted-foreground hover:text-primary h-3.5 w-3.5 transition-colors" />
      )}
    </button>
  );
}

export function StatusBadge({
  status,
  className
}: {
  status: string;
  className?: string;
}) {
  let colorClass = 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  
  if (status.toLowerCase() === 'open') {
    colorClass = 'bg-[#3E8FB0]/10 text-info dark:bg-[#3E8FB0]/20';
  } else if (status.toLowerCase() === 'closed' || status.toLowerCase() === 'filed') {
    colorClass = 'bg-[#2F9E5B]/10 text-success dark:bg-[#2F9E5B]/20';
  } else if (status.toLowerCase() === 'pending') {
    colorClass = 'bg-[#C98A1D]/10 text-warning dark:bg-[#C98A1D]/20';
  } else if (status.toLowerCase() === 'overdue') {
    colorClass = 'bg-[#C2453A]/10 text-danger dark:bg-[#C2453A]/20';
  }

  return (
    <span className={cn('px-2 py-0.5 rounded-full text-[12px] font-medium tracking-wide uppercase', colorClass, className)}>
      {status}
    </span>
  );
}

export function ChargesheetStatusIndicator({ status }: { status: string }) {
  const steps = ['Filed', 'Pending', 'Overdue'];
  const isActive = (step: string) => status === step;
  
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1.5 flex-1">
        {steps.map((step) => {
          let bgClass = 'bg-border/50';
          if (isActive(step)) {
            if (step === 'Filed') bgClass = 'bg-success';
            if (step === 'Pending') bgClass = 'bg-warning';
            if (step === 'Overdue') bgClass = 'bg-danger';
          } else if (status === 'Filed' && step === 'Pending') {
            bgClass = 'bg-success/40';
          }
          
          return (
            <div 
              key={step} 
              className={cn('h-1.5 flex-1 rounded-full transition-colors', bgClass)}
              title={step}
            />
          );
        })}
      </div>
      <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground w-16 text-right">
        {status}
      </span>
    </div>
  );
}

export function CitationCard({ crimeNo, onClick }: { crimeNo: string; onClick?: () => void }) {
  const [caseDetails, setCaseDetails] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const [fetched, setFetched] = React.useState(false);

  const loadPreview = async () => {
    if (fetched || loading) return;
    setLoading(true);
    try {
      const data = await casesApi.getCase(crimeNo);
      setCaseDetails(data);
      setFetched(true);
    } catch (err) {
      console.error('[CitationCard] Failed to fetch case preview:', err);
    } finally {
      setLoading(false);
    }
  };

  const statusName = caseDetails?.caseStatus?.caseStatusName || 'Under Investigation';
  const brief = caseDetails?.briefFacts || 'Registered case file incident brief facts.';
  const unit = caseDetails?.registeredAtUnit?.unitName || 'Police Station';
  const regDate = caseDetails?.crimeRegisteredDate 
    ? new Date(caseDetails.crimeRegisteredDate).toLocaleDateString() 
    : '2026';

  return (
    <div className="group relative inline-block" onMouseEnter={loadPreview}>
      <button 
        onClick={onClick}
        className="inline-flex cursor-pointer items-center rounded bg-primary/10 px-2 py-0.5 font-mono text-[12px] font-medium text-primary hover:bg-primary/20 transition-colors border border-primary/20"
      >
        FIR #{crimeNo}
      </button>
      <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 opacity-0 scale-95 transition-all group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto z-50">
        <div className="bg-card text-card-foreground p-3.5 rounded-lg shadow-xl border border-border">
          <div className="flex justify-between items-start mb-2">
            <div>
              <span className="font-mono text-[13px] font-bold text-foreground block">{caseDetails?.caseNo || crimeNo}</span>
              <span className="text-[11px] text-muted-foreground">{unit} • {regDate}</span>
            </div>
            <StatusBadge status={statusName.includes('Closed') ? 'Closed' : 'Open'} />
          </div>
          <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed mt-1">
            {loading ? 'Fetching case narrative...' : brief}
          </p>
          <div className="mt-3 pt-2 border-t border-border flex justify-end">
            <button 
              onClick={onClick}
              className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Open Incident Drawer &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
