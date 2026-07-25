import * as React from 'react';
import { Link } from 'wouter';
import { Helmet } from 'react-helmet-async';
import { PiMagnifyingGlass, PiFunnel, PiX, PiCaretLeft, PiCaretRight, PiEye } from 'react-icons/pi';
import { casesApi, apiClient } from '@/lib/api';
import { CrimeNoDisplay, StatusBadge } from '@/components/ui/cacip-components';

interface DbCase {
  caseMasterId: number;
  crimeNo: string;
  registeredDate?: string;
  crimeRegisteredDate?: string;
  category?: string;
  caseCategory?: { categoryName: string };
  status?: string;
  caseStatus?: { statusName: string };
  unit?: string;
  registeredAtUnit?: { unitName: string };
  accusedCount?: number;
  accused?: any[];
  briefFacts?: string;
}

export default function CaseSearch() {
  const [dbCases, setDbCases] = React.useState<DbCase[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  
  // Dynamic filter lists from lookups
  const [categories, setCategories] = React.useState<Array<{ id: number; name: string }>>([]);
  const [statuses, setStatuses] = React.useState<Array<{ id: number; name: string }>>([]);
  const [units, setUnits] = React.useState<Array<{ id: number; name: string }>>([]);

  const [filters, setFilters] = React.useState({
    categoryId: '',
    statusId: '',
    unitId: ''
  });

  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: 50,
    total: 0
  });

  // Fetch filters from lookups on mount
  const fetchLookups = async () => {
    try {
      const [catRes, statRes, unitRes] = await Promise.all([
        apiClient.get('/lookups/case-categories').catch(() => ({ data: [] })),
        apiClient.get('/lookups/case-statuses').catch(() => ({ data: [] })),
        apiClient.get('/lookups/districts').catch(() => ({ data: [] })) // using districts for unit selection
      ]);

      const cats = (catRes.data as any) || [];
      const stats = (statRes.data as any) || [];
      const dits = (unitRes.data as any) || [];

      setCategories(cats.map((c: any) => ({ id: c.caseCategoryId, name: c.categoryName })));
      setStatuses(stats.map((s: any) => ({ id: s.caseStatusMasterId, name: s.statusName })));
      setUnits(dits.map((d: any) => ({ id: d.districtId, name: d.districtName })));
    } catch (err) {
      console.error('[CaseSearch] Lookup fetch failed:', err);
    }
  };

  // Fetch cases
  const fetchCases = async () => {
    setIsLoading(true);
    try {
      const queryParams: any = {
        page: pagination.page,
        limit: pagination.limit
      };

      if (filters.categoryId) queryParams.case_category_id = filters.categoryId;
      if (filters.statusId) queryParams.case_status_id = filters.statusId;
      if (filters.unitId) queryParams.police_station_id = filters.unitId;

      const res = await casesApi.list(queryParams);
      
      // Handle the API's pagination unwrapping envelope safety checks
      let casesArray: DbCase[] = [];
      let totalCount = 0;

      if (Array.isArray(res)) {
        casesArray = res;
        totalCount = res.length;
      } else if (res && Array.isArray((res as any).items)) {
        casesArray = (res as any).items;
        totalCount = (res as any).meta?.total || casesArray.length;
      } else if (res && (res as any).data && Array.isArray((res as any).data)) {
        casesArray = (res as any).data;
        totalCount = (res as any).meta?.total || casesArray.length;
      }

      setDbCases(casesArray);
      setPagination(p => ({ ...p, total: totalCount }));
    } catch (err) {
      console.error('[CaseSearch] Failed to fetch cases:', err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLookups();
  }, []);

  React.useEffect(() => {
    fetchCases();
  }, [pagination.page, filters]);

  // Clientside filtering for fulltext search on brief facts or crime number
  const filteredCases = dbCases.filter(c => {
    if (!searchTerm) return true;
    const crimeNum = c.crimeNo || '';
    const facts = c.briefFacts || '';
    return (
      crimeNum.includes(searchTerm) || 
      facts.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className="h-full flex flex-col md:flex-row bg-background">
      <Helmet>
        <title>Case Search — CACIP</title>
        <meta name="description" content="Search and filter FIR case records by date, status, crime type, district, and police unit." />
        <meta property="og:title" content="Case Search — CACIP" />
        <meta property="og:description" content="Search and filter Karnataka State Police FIR case records." />
      </Helmet>
      {/* Sidebar Filters */}
      <div className="w-full md:w-64 border-r border-border bg-card flex-shrink-0 p-5 flex flex-col gap-6 overflow-y-auto">
        <div className="flex items-center gap-2 font-semibold pb-2 border-b border-border">
          <PiFunnel className="h-5 w-5" />
          <h2>Filters</h2>
          {activeFilterCount > 0 && (
            <span className="ml-auto bg-primary text-primary-foreground text-[10px] rounded-full px-2 py-0.5">
              {activeFilterCount}
            </span>
          )}
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</label>
          <select 
            className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
            value={filters.statusId}
            onChange={(e) => setFilters(f => ({ ...f, statusId: e.target.value }))}
          >
            <option value="">All Statuses</option>
            {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Crime Category</label>
          <select 
            className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
            value={filters.categoryId}
            onChange={(e) => setFilters(f => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">District</label>
          <select 
            className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
            value={filters.unitId}
            onChange={(e) => setFilters(f => ({ ...f, unitId: e.target.value }))}
          >
            <option value="">All Districts</option>
            {units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        
        {activeFilterCount > 0 && (
          <button 
            className="text-sm text-destructive hover:underline font-medium text-left mt-2"
            onClick={() => setFilters({ categoryId: '', statusId: '', unitId: '' })}
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-5 border-b border-border bg-card flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shrink-0">
          <div className="relative w-full max-w-md">
            <PiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by Crime No or narrative..." 
              className="w-full h-10 pl-9 pr-4 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground whitespace-nowrap">
            Showing <span className="font-semibold text-foreground">{filteredCases.length}</span> cases
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <div className="bg-card border border-border rounded-lg shadow-sm">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[140px]">Crime No</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[180px]">Category</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[120px]">Status</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Unit / Police Station</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[140px]">Registered</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right w-[100px]">Accused</th>
                  <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right w-[80px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground text-sm">
                      Retrieving live records from API Gateway...
                    </td>
                  </tr>
                ) : filteredCases.length > 0 ? (
                  filteredCases.map((c) => {
                    const category = c.category || c.caseCategory?.categoryName || 'Unknown';
                    const status = c.status || c.caseStatus?.statusName || 'Open';
                    const unit = c.unit || c.registeredAtUnit?.unitName || 'State Police HQ';
                    const registeredDate = c.registeredDate || c.crimeRegisteredDate || new Date().toISOString();
                    const accusedCount = c.accusedCount ?? (c.accused ? c.accused.length : 0);

                    return (
                      <tr key={c.caseMasterId} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-5 py-3.5"><CrimeNoDisplay crimeNo={c.crimeNo} /></td>
                        <td className="px-5 py-3.5 text-sm font-medium">{category}</td>
                        <td className="px-5 py-3.5"><StatusBadge status={status} /></td>
                        <td className="px-5 py-3.5 text-sm">{unit}</td>
                        <td className="px-5 py-3.5 text-sm tabular-nums text-muted-foreground">
                          {new Date(registeredDate).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 text-sm tabular-nums text-right">
                          {accusedCount > 0 ? (
                            <span className="inline-flex items-center justify-center bg-danger/10 text-danger h-6 w-6 rounded-full font-semibold">
                              {accusedCount}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link href={`/case/${c.caseMasterId}`} className="inline-flex items-center justify-center p-1.5 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors">
                            <PiEye className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground text-sm">
                      No cases found matching your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            
            {/* Pagination Controls */}
            <div className="p-4 border-t border-border flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Page {pagination.page} of {totalPages} ({pagination.total} total cases)</span>
              <div className="flex gap-1">
                <button 
                  className="p-1.5 rounded hover:bg-muted disabled:opacity-50" 
                  disabled={pagination.page <= 1}
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                >
                  <PiCaretLeft />
                </button>
                <button 
                  className="p-1.5 rounded hover:bg-muted disabled:opacity-50" 
                  disabled={pagination.page >= totalPages}
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                >
                  <PiCaretRight />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
