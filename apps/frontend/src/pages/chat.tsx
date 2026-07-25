import * as React from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  PiChatTeardropText, 
  PiPaperPlaneRight, 
  PiTrash, 
  PiTranslate, 
  PiX, 
  PiFileText, 
  PiUser, 
  PiScales, 
  PiArrowSquareOut,
  PiMapPin
} from 'react-icons/pi';
import { chatApi, casesApi } from '@/lib/api';
import { CitationCard, StatusBadge } from '@/components/ui/cacip-components';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

interface Message {
  id: string | number;
  role: 'user' | 'assistant' | 'ai';
  content: string;
  citations?: any[];
  timestamp?: string;
}

interface Session {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}

export default function Chat() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [sessions, setSessions] = React.useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [inputValue, setInputValue] = React.useState('');
  const [language, setLanguage] = React.useState<'EN' | 'KN'>('EN');
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSessionsLoading, setIsSessionsLoading] = React.useState(true);

  // Drawer state for incident narrative preview
  const [drawerCrimeNo, setDrawerCrimeNo] = React.useState<string | null>(null);
  const [drawerCaseData, setDrawerCaseData] = React.useState<any>(null);
  const [isDrawerLoading, setIsDrawerLoading] = React.useState(false);

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  // 1. Fetch sessions list on mount
  const fetchSessions = async (selectFirst = false) => {
    try {
      const res = await chatApi.listSessions();
      const list = Array.isArray(res) ? res : (res as any)?.sessions || [];
      const mapped = list.map((s: any) => ({
        id: s.id || s.chatSessionId,
        title: s.title || 'Untitled Session',
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        messageCount: s.messageCount ?? s._count?.messages ?? 0
      }));
      setSessions(mapped);
      if (selectFirst && mapped.length > 0 && !activeSessionId) {
        setActiveSessionId(mapped[0].id);
      }
    } catch (err: any) {
      console.error('[Chat] Failed to fetch sessions:', err);
    } finally {
      setIsSessionsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchSessions(true);
  }, []);

  // 2. Fetch messages when active session changes
  React.useEffect(() => {
    const fetchMessages = async () => {
      if (!activeSessionId) {
        setMessages([]);
        return;
      }
      setIsLoading(true);
      try {
        const res = await chatApi.getSession(activeSessionId);
        const list = res.messages || (res as any)?.messages || [];
        const mapped = list.map((m: any, idx: number) => ({
          id: m.chatMessageId || m.id || idx,
          role: m.role,
          content: m.content,
          citations: m.citations,
          timestamp: m.createdAt
        }));
        setMessages(mapped);
      } catch (err: any) {
        console.error('[Chat] Failed to fetch messages:', err);
        toast({
          title: 'Error',
          description: 'Failed to load conversation history.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchMessages();
  }, [activeSessionId]);

  // Fetch full case narrative for drawer
  React.useEffect(() => {
    if (!drawerCrimeNo) {
      setDrawerCaseData(null);
      return;
    }
    const fetchDrawerCase = async () => {
      setIsDrawerLoading(true);
      try {
        const data = await casesApi.getCase(drawerCrimeNo);
        setDrawerCaseData(data);
      } catch (err) {
        console.error('[Chat] Failed to fetch case drawer data:', err);
        toast({
          title: 'Incident Fetch Error',
          description: 'Could not retrieve full incident narrative.',
          variant: 'destructive'
        });
      } finally {
        setIsDrawerLoading(false);
      }
    };
    fetchDrawerCase();
  }, [drawerCrimeNo]);

  // Scroll to bottom of chat
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 3. Send message
  const handleSend = async (textToSend = inputValue) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now(),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      const res = await chatApi.query({
        question: textToSend,
        sessionId: activeSessionId || undefined,
        lang: language.toLowerCase() as 'en' | 'kn'
      });

      // Update session ID if newly created
      if (!activeSessionId && res.sessionId) {
        setActiveSessionId(res.sessionId);
      }

      const assistantMsg: Message = {
        id: Date.now() + 1,
        role: 'assistant',
        content: res.answer,
        citations: res.citations,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMsg]);
      fetchSessions();
    } catch (err: any) {
      console.error('[Chat] Query failed:', err);
      toast({
        title: 'Query Failed',
        description: err.response?.data?.error?.message || err.message || 'AI service is unavailable.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Delete session
  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await chatApi.deleteSession(id);
      toast({
        title: 'Session Deleted',
        description: 'Chat session removed successfully.',
      });
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
      fetchSessions();
    } catch (err: any) {
      console.error('[Chat] Delete session failed:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete chat session.',
        variant: 'destructive',
      });
    }
  };

  const getCrimeNo = (c: any) => {
    if (typeof c === 'string') return c;
    return c?.fir_number || c?.crimeNo || '';
  };

  return (
    <div className="h-full flex bg-background relative overflow-hidden">
      <Helmet>
        <title>AI Chat — CACIP</title>
        <meta name="description" content="Ask natural language questions about cases, crime patterns, and persons using the RAG-powered AI assistant with citation-linked answers." />
        <meta property="og:title" content="AI Chat — CACIP" />
        <meta property="og:description" content="RAG-powered conversational AI for querying Karnataka State Police case data." />
      </Helmet>

      {/* Sidebar: Chat History */}
      <div className="w-72 border-r border-border bg-sidebar flex-shrink-0 flex flex-col">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Sessions</h2>
          <button 
            className="p-1.5 rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            onClick={() => setActiveSessionId(null)}
            title="New Session"
          >
            <PiChatTeardropText />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isSessionsLoading ? (
            <div className="text-center text-xs text-muted-foreground p-4">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center text-xs text-muted-foreground p-4">No previous sessions</div>
          ) : (
            sessions.map(session => (
              <button
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                className={cn(
                  "w-full text-left p-3 rounded-md transition-colors flex flex-col gap-1 group relative",
                  activeSessionId === session.id 
                    ? "bg-primary/10 border border-primary/20" 
                    : "hover:bg-muted border border-transparent"
                )}
              >
                <div className="font-medium text-sm text-foreground line-clamp-1 pr-6">{session.title}</div>
                <div className="text-xs text-muted-foreground flex justify-between">
                  <span>{new Date(session.updatedAt || session.createdAt).toLocaleDateString()}</span>
                  {session.messageCount !== undefined && <span>{session.messageCount} messages</span>}
                </div>
                
                <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => handleDeleteSession(e, session.id)}
                    className="p-1.5 text-muted-foreground hover:text-danger rounded"
                    title="Delete Session"
                  >
                    <PiTrash />
                  </button>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-background relative">
        <div className="flex-1 overflow-y-auto p-6" aria-live="polite">
          <div className="max-w-3xl mx-auto space-y-6">
            {!activeSessionId && messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center pt-32 text-center space-y-6">
                <div className="h-16 w-16 bg-primary/10 text-primary rounded-full flex items-center justify-center">
                  <PiChatTeardropText className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">New Intelligence Query</h2>
                  <p className="text-muted-foreground text-sm mt-2 max-w-md">
                    Ask questions across the case database, request network connections, or generate summaries.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 w-full max-w-lg mt-8">
                  {[
                    'Summarize recent vehicle thefts in East Zone.',
                    'Connect accused Ramesh Gowda with known associates.',
                    'Where are the primary crime hotspots in Bengaluru City'
                  ].map((q, i) => (
                    <button 
                      key={i} 
                      className="text-left p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors text-sm text-foreground shadow-sm" 
                      onClick={() => {
                        setInputValue(q);
                        handleSend(q);
                      }}
                    >
                      "{q}"
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className={cn("flex w-full", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] rounded-2xl px-5 py-4",
                    msg.role === 'user' 
                      ? "bg-primary text-primary-foreground rounded-tr-sm shadow-sm" 
                      : "bg-card border border-border text-card-foreground rounded-tl-sm shadow-sm"
                  )}>
                    <div className="text-[15px] leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-border/50">
                        {msg.citations.map((c, idx) => {
                          const cNum = getCrimeNo(c);
                          return (
                            <CitationCard 
                              key={idx} 
                              crimeNo={cNum} 
                              onClick={() => setDrawerCrimeNo(cNum)} 
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex w-full justify-start">
                <div className="max-w-[85%] rounded-2xl px-5 py-4 bg-card border border-border text-card-foreground rounded-tl-sm shadow-sm">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    <span>Analyzing database intelligence...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-border bg-card/80 backdrop-blur shrink-0">
          <div className="max-w-3xl mx-auto relative">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="relative flex items-end gap-2 bg-background border border-input rounded-xl shadow-sm focus-within:ring-1 focus-within:ring-primary focus-within:border-primary p-2 transition-all"
            >
              <button 
                type="button"
                className={cn("p-2 rounded-lg text-xs font-semibold shrink-0 transition-colors", language === 'EN' ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted")}
                onClick={() => setLanguage(l => l === 'EN' ? 'KN' : 'EN')}
                title="Toggle Language"
              >
                <div className="flex items-center gap-1">
                  <PiTranslate /> {language}
                </div>
              </button>
              
              <textarea 
                className="w-full max-h-32 min-h-[44px] bg-transparent text-sm resize-none focus:outline-none p-2 py-3 text-foreground"
                placeholder="Type your query..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              
              <button 
                type="submit"
                className="p-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                disabled={!inputValue.trim() || isLoading}
              >
                <PiPaperPlaneRight className="h-5 w-5" />
              </button>
            </form>
            <div className="text-center mt-2 text-[11px] text-muted-foreground">
              AI-generated responses should be verified with source case files.
            </div>
          </div>
        </div>
      </div>

      {/* Slide-over Incident Intelligence Drawer */}
      {drawerCrimeNo && (
        <div className="w-[420px] border-l border-border bg-card flex flex-col shrink-0 z-30 shadow-2xl transition-all">
          <div className="p-4 border-b border-border flex items-center justify-between bg-secondary/40">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Incident Intelligence</span>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <PiFileText className="text-primary" />
                {drawerCaseData?.caseNo || drawerCrimeNo}
              </h3>
            </div>
            <button 
              onClick={() => setDrawerCrimeNo(null)}
              className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            >
              <PiX className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {isDrawerLoading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Fetching full incident narrative from database...
              </div>
            ) : drawerCaseData ? (
              <>
                {/* Header Badges */}
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div>
                    <span className="text-xs text-muted-foreground block">Police Unit</span>
                    <strong className="text-sm text-foreground flex items-center gap-1 mt-0.5">
                      <PiMapPin className="text-primary" />
                      {drawerCaseData.registeredAtUnit?.unitName || 'Police Station'}
                    </strong>
                  </div>
                  <StatusBadge status={drawerCaseData.caseStatus?.caseStatusName?.includes('Closed') ? 'Closed' : 'Open'} />
                </div>

                {/* Brief Facts Narrative */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                    <PiFileText className="text-primary" /> Incident Brief Facts & Narrative
                  </h4>
                  <div className="p-3.5 rounded-lg bg-secondary/50 border border-border text-sm text-foreground leading-relaxed whitespace-pre-wrap font-sans">
                    {drawerCaseData.briefFacts || 'No detailed incident narrative filed.'}
                  </div>
                </div>

                {/* Classification */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                    <span className="text-muted-foreground block font-medium">Category</span>
                    <strong className="text-foreground text-sm mt-0.5 block">{drawerCaseData.caseCategory?.lookupValue || 'FIR'}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                    <span className="text-muted-foreground block font-medium">Gravity</span>
                    <strong className="text-foreground text-sm mt-0.5 block">{drawerCaseData.gravityOffence?.lookupValue || 'Non-Heinous'}</strong>
                  </div>
                </div>

                {/* Accused Suspects */}
                {drawerCaseData.accused && drawerCaseData.accused.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <PiUser className="text-warning" /> Accused Persons ({drawerCaseData.accused.length})
                    </h4>
                    <div className="space-y-1.5">
                      {drawerCaseData.accused.map((a: any, idx: number) => (
                        <div key={idx} className="p-2.5 rounded border border-border bg-secondary/20 text-xs flex justify-between items-center">
                          <span className="font-semibold text-foreground">{a.accusedName}</span>
                          <span className="text-muted-foreground">Age: {a.ageYear || 'N/A'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* IPC Acts & Sections */}
                {drawerCaseData.actSectionAssociations && drawerCaseData.actSectionAssociations.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <PiScales className="text-info" /> Acts &amp; IPC Sections
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {drawerCaseData.actSectionAssociations.map((sec: any, idx: number) => (
                        <span key={idx} className="px-2.5 py-1 rounded bg-secondary border border-border text-xs font-mono font-medium text-foreground">
                          {sec.actId} Sec. {sec.sectionId}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No case narrative found for #{drawerCrimeNo}.
              </div>
            )}
          </div>

          {/* Drawer Action Footer */}
          <div className="p-4 border-t border-border bg-secondary/40 flex justify-between items-center">
            <span className="text-xs font-mono text-muted-foreground">ID: {drawerCaseData?.crimeNo || drawerCrimeNo}</span>
            <button
              onClick={() => {
                setLocation(`/case/search?q=${encodeURIComponent(drawerCrimeNo)}`);
                setDrawerCrimeNo(null);
              }}
              className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium rounded-md shadow-sm transition-colors flex items-center gap-1.5"
            >
              <PiArrowSquareOut /> Full Case Search Audit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
