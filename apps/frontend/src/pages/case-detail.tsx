import * as React from 'react';
import { useRoute, Link } from 'wouter';
import { Helmet } from 'react-helmet-async';
import { PiBuildings, PiCalendarBlank, PiMapPin, PiUser, PiWarningCircle, PiFileText, PiUsers, PiLock } from 'react-icons/pi';
import { casesApi } from '@/lib/api';
import { CrimeNoDisplay, StatusBadge, ChargesheetStatusIndicator } from '@/components/ui/cacip-components';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Accused {
  accusedMasterId: number;
  accusedName: string;
  ageYear: number;
  genderId?: number;
  arrestCount?: number;
  occupation?: string;
}

interface Victim {
  victimMasterId: number;
  victimName: string;
  ageYear: number;
  genderId?: number;
  occupation?: string;
}

interface Complainant {
  complainantId: number;
  complainantName: string;
  ageYear?: number;
  occupation?: { occupationName: string };
  religion?: { religionName: string };
  caste?: { casteMasterName: string };
}

interface DBTimelineEvent {
  date: string | null;
  type: string;
  description: string;
  details?: any;
}

interface DetailCase {
  caseMasterId: number;
  crimeNo: string;
  crimeRegisteredDate: string;
  incidentFromDate?: string;
  briefFacts?: string;
  caseCategory?: { categoryName: string };
  caseStatus?: { statusName: string };
  gravityOffence?: { gravityOffenceName: string };
  registeredAtUnit?: { unitName: string; district?: { districtName: string } };
  actSectionAssociations?: Array<{ act: { shortName?: string; actCode: string }; section: { sectionCode: string } }>;
  chargesheetDetails?: { csType: string; csDate: string };
  accused: Accused[];
  victims: Victim[];
  complainants: Complainant[];
}

export default function CaseDetail() {
  const [, params] = useRoute('/case/:id');
  const caseId = params?.id;
  const { toast } = useToast();

  const [caseData, setCaseData] = React.useState<DetailCase | null>(null);
  const [timeline, setTimeline] = React.useState<DBTimelineEvent[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const loadData = async () => {
      if (!caseId) return;
      setIsLoading(true);
      try {
        const [detailRes, timelineRes] = await Promise.all([
          casesApi.getCase(caseId),
          casesApi.getTimeline(caseId)
        ]);

        setCaseData(detailRes as any);
        
        // Handle timeline mapping safely
        const timelineEvents = (timelineRes as any)?.timeline_events || timelineRes || [];
        setTimeline(timelineEvents);
      } catch (err: any) {
        console.error('[CaseDetail] Failed to load case:', err);
        toast({
          title: 'Error Loading Case',
          description: err.response?.data?.error?.message || err.message || 'Case not found.',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [caseId]);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <span>Retrieving case record from intelligence gateway...</span>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="p-12 text-center text-muted-foreground">
        Case record not found. Please verify the Case ID.
      </div>
    );
  }

  const category = caseData.caseCategory?.categoryName || 'General IPC';
  const status = caseData.caseStatus?.statusName || 'Open';
  const severity = caseData.gravityOffence?.gravityOffenceName || 'Medium';
  const unit = caseData.registeredAtUnit?.unitName || 'State Police HQ';
  const district = caseData.registeredAtUnit?.district?.districtName || 'Karnataka';
  const registeredDate = caseData.crimeRegisteredDate;
  const narrative = caseData.briefFacts || 'No brief facts or narrative text recorded in the CCTNS database for this case.';

  const actsAndSections = caseData.actSectionAssociations?.map(
    a => `${a.act?.shortName || a.act?.actCode || 'IPC'} Sec ${a.section?.sectionCode}`
  ) || [];

  const chargesheetStatus = caseData.chargesheetDetails ? 'Filed' : (status === 'Closed' ? 'Closed' : 'Pending');

  return (
    <div className="h-full flex flex-col md:flex-row bg-background overflow-hidden animate-in fade-in">
      <Helmet>
        <title>{`Case ${caseData.crimeNo} — CACIP`}</title>
        <meta name="description" content={`Case record for ${caseData.crimeNo}: ${category}, ${unit}. View accused, victims, timeline, and chargesheet status.`} />
        <meta property="og:title" content={`Case ${caseData.crimeNo} — CACIP`} />
        <meta property="og:description" content="Detailed FIR case record on the Karnataka State Police crime analytics platform." />
      </Helmet>
      {/* Main Content */}
      <div className="flex-[65%] border-r border-border overflow-y-auto">
        <div className="p-6 md:p-8 space-y-8 max-w-4xl">
          {/* Header */}
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-3 mb-2">
                  <CrimeNoDisplay crimeNo={caseData.crimeNo} className="text-lg bg-muted px-2 py-1 rounded" />
                  <StatusBadge status={status} className="text-sm px-3 py-1" />
                  {(severity.toLowerCase() === 'grave' || severity.toLowerCase() === 'high') && (
                    <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wider text-danger bg-danger/10 px-2 py-1 rounded-full">
                      <PiWarningCircle /> High Severity
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-tight">{category} Case</h1>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-sm text-muted-foreground border-t border-b border-border py-4">
              <div className="flex items-center gap-2">
                <PiBuildings className="h-4 w-4" />
                <span className="font-medium text-foreground">{unit}</span>
              </div>
              <div className="flex items-center gap-2">
                <PiMapPin className="h-4 w-4" />
                <span>{district}</span>
              </div>
              <div className="flex items-center gap-2">
                <PiCalendarBlank className="h-4 w-4" />
                <span>Registered: {new Date(registeredDate).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Narrative */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Incident Narrative</h2>
            <div className="bg-card border border-border p-5 rounded-lg shadow-sm">
              <p className="text-foreground leading-relaxed">
                {narrative}
              </p>
            </div>
          </div>

          {/* Acts & Sections + Chargesheet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Acts & Sections</h2>
              <div className="flex flex-wrap gap-2">
                {actsAndSections.length > 0 ? actsAndSections.map(act => (
                  <span key={act} className="px-3 py-1.5 bg-secondary text-secondary-foreground text-sm font-medium rounded-md border border-border shadow-sm">
                    {act}
                  </span>
                )) : (
                  <span className="text-sm text-muted-foreground">No sections attached.</span>
                )}
              </div>
            </div>
            
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Investigation Status</h2>
              <div className="bg-card border border-border p-4 rounded-lg shadow-sm">
                <ChargesheetStatusIndicator status={chargesheetStatus} />
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Case Timeline</h2>
            <div className="bg-card border border-border p-6 rounded-lg shadow-sm relative ml-3">
              {/* Vertical line */}
              <div className="absolute left-6 top-6 bottom-6 w-0.5 bg-border z-0"></div>
              
              <div className="space-y-6 relative z-10">
                {timeline.length > 0 ? timeline.map((event, idx) => (
                  <div key={idx} className="flex gap-4 group animate-in slide-in-from-bottom-2 duration-200">
                    <div className="mt-1 shrink-0 relative">
                      <div className={cn(
                        "w-3.5 h-3.5 rounded-full border-2 bg-card -translate-x-[5.5px] border-primary"
                      )}></div>
                    </div>
                    <div className="flex flex-col gap-1 flex-1">
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-foreground">
                          {event.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {event.date ? new Date(event.date).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{event.description}</p>
                    </div>
                  </div>
                )) : (
                  <div className="text-sm text-muted-foreground ml-6">No timeline events recorded yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Side Panel (Entities) */}
      <div className="flex-[35%] bg-muted/20 border-t md:border-t-0 md:border-l border-border overflow-y-auto">
        <div className="p-6 space-y-8">
          
          {/* Accused Block */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <PiLock className="text-danger" /> Accused ({caseData.accused.length})
              </h3>
              {caseData.accused.length > 0 && (
                <Link href={`/network?accused_id=${caseData.accused[0].accusedMasterId}`} className="text-xs font-medium text-primary hover:underline">
                  View network
                </Link>
              )}
            </div>
            
            <div className="space-y-2">
              {caseData.accused.length > 0 ? caseData.accused.map(a => (
                <EntityCard key={a.accusedMasterId} person={{ name: a.accusedName, age: a.ageYear, occupation: a.occupation || 'Suspect', id: a.accusedMasterId }} type="accused" />
              )) : (
                <div className="p-4 rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
                  No accused identified yet
                </div>
              )}
            </div>
          </div>

          {/* Victim Block */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <PiUsers className="text-info" /> Victims ({caseData.victims.length})
            </h3>
            <div className="space-y-2">
              {caseData.victims.length > 0 ? caseData.victims.map(v => (
                <EntityCard key={v.victimMasterId} person={{ name: v.victimName, age: v.ageYear, id: v.victimMasterId }} type="victim" />
              )) : (
                <div className="p-4 rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
                  No victims recorded
                </div>
              )}
            </div>
          </div>

          {/* Complainant Block */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <PiFileText className="text-warning" /> Complainant
            </h3>
            <div className="space-y-2">
              {caseData.complainants.length > 0 ? caseData.complainants.map(c => (
                <EntityCard key={c.complainantId} person={{ name: c.complainantName, age: c.ageYear || 40, occupation: c.occupation?.occupationName || 'Complainant', id: c.complainantId }} type="complainant" />
              )) : (
                <div className="p-4 rounded-md border border-dashed border-border text-center text-sm text-muted-foreground">
                  No complainant recorded
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

interface LocalPerson {
  id: number;
  name: string;
  age: number;
  occupation?: string;
  arrestCount?: number;
}

function EntityCard({ person, type }: { person: LocalPerson, type: 'accused' | 'victim' | 'complainant' }) {
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
  
  let bgClass = 'bg-secondary';
  let textClass = 'text-secondary-foreground';
  
  if (type === 'accused') {
    bgClass = 'bg-danger/10'; textClass = 'text-danger';
  } else if (type === 'victim') {
    bgClass = 'bg-info/10'; textClass = 'text-info';
  } else if (type === 'complainant') {
    bgClass = 'bg-warning/10'; textClass = 'text-warning';
  }

  return (
    <div className="bg-card border border-border p-3 rounded-lg flex items-center gap-3 shadow-sm hover:border-muted-foreground/30 transition-colors cursor-pointer">
      <div className={cn("h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0", bgClass, textClass)}>
        {getInitials(person.name)}
      </div>
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm truncate">{person.name}</span>
          {type === 'accused' && (person.arrestCount || 1) > 0 && (
            <span className="text-[10px] font-bold uppercase tracking-wide bg-danger text-white px-1.5 rounded-sm">
              {person.arrestCount || 1} Arrests
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-2 truncate">
          <span>Age {person.age || 'N/A'}</span>
          {person.occupation && (
            <>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50"></span>
              <span className="truncate">{person.occupation}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
