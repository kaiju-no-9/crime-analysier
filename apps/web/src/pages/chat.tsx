import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Mic, Send, History, X, ShieldAlert, Sparkles, 
  Paperclip, Plus, ArrowUp, User, Bot, ExternalLink,
  Search, RefreshCw, Loader2, AlertCircle
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link } from "wouter";
import { useLang } from "@/hooks/use-auth";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Card } from "@/components/ui/card";
import { useChatQuery, useChatSessions, useDeleteSession } from "@/hooks/use-chat";
import type { ChatMessage } from "@workspace/api-client";
import { tokenStore } from "@workspace/api-client";

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [activeCitation, setActiveCitation] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { lang } = useLang();

  const { mutate: sendQuery, isPending: isThinking } = useChatQuery();
  const { data: sessions } = useChatSessions();
  const { mutate: deleteSession } = useDeleteSession();

  const suggestionChips = [
    "Theft cases in Koramangala PS",
    "High-risk hotspot areas in Bengaluru South",
    "Active burglary investigations",
    "Recent property offense FIRs"
  ];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const handleSend = (textToSend?: string) => {
    const query = textToSend || inputValue;
    if (!query.trim() || isThinking) return;
    
    const userMsg: ChatMessage = { role: "user", content: query, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputValue("");

    sendQuery(
      { question: query, sessionId, lang: lang as 'en' | 'kn' },
      {
        onSuccess: (res) => {
          if (res.sessionId && !sessionId) setSessionId(res.sessionId);
          setMessages(prev => [...prev, {
            role: "ai",
            content: res.answer,
            citations: res.citations,
            timestamp: new Date().toISOString(),
          }]);
        },
        onError: (err) => {
          const isNetworkError = (err as any)?.code === 'ERR_NETWORK' || (err as any)?.message?.includes('Network Error');
          setMessages(prev => [...prev, {
            role: "ai",
            content: isNetworkError
              ? "Unable to reach the intelligence backend. Please ensure the Python API server is running on port 8000:\n\n```\nPYTHONPATH=packages/ml-models/api uvicorn main:app --reload --port 8000\n```"
              : "The query could not be processed. Please try rephrasing or check the backend logs for details.",
            citations: [],
            timestamp: new Date().toISOString(),
          }]);
        },
      }
    );
  };

  const renderMessageContent = (content: string) => {
    const parts = content.split(/(\[[^\]]+\])/g);
    
    return parts.map((part, i) => {
      if (part.startsWith("[") && part.endsWith("]")) {
        const text = part.slice(1, -1);
        const [type, id] = text.split(":").map(s => s.trim());
        
        let colorClass = "bg-primary/10 text-primary border-primary/25 hover:bg-primary/20";
        if (type === "Accused") colorClass = "bg-destructive/10 text-destructive border-destructive/25 hover:bg-destructive/20";
        if (type === "Section") colorClass = "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20";
        
        return (
          <button
            key={i}
            onClick={() => setActiveCitation(id || text)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-full text-xs font-semibold border ${colorClass} transition-all duration-150 cursor-pointer shadow-2xs hover:scale-105`}
          >
            <span>{text}</span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      {/* Mobile History Backdrop Overlay */}
      {isHistoryOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsHistoryOpen(false)}
        />
      )}

      {/* Mobile History Drawer */}
      <div className={`fixed top-14 left-0 bottom-0 w-64 bg-sidebar border-r border-border z-40 transition-transform duration-200 flex flex-col lg:hidden
        ${isHistoryOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="p-3.5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
            <History className="h-4 w-4 text-primary" /> Chat Threads
          </div>
          <Button variant="ghost" size="sm" onClick={() => setIsHistoryOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1">
            {(sessions ?? []).map((s, i) => (
              <button 
                key={s.id} 
                onClick={() => setIsHistoryOpen(false)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 truncate ${
                  i === 0 
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-2xs" 
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                {s.title ?? `Thread ${i + 1}`}
              </button>
            ))}
            {(!sessions || sessions.length === 0) && (
              <p className="text-xs text-muted-foreground px-3 py-2">No sessions yet</p>
            )}
          </div>
        </ScrollArea>

        <div className="p-3 border-t border-border bg-sidebar/30">
          <AstryxBadge variant="neutral" size="sm" icon={<ShieldAlert className="h-3 w-3 text-sky-500" />}>
            Audited AI Session
          </AstryxBadge>
        </div>
      </div>

      {/* Sidebar - History (Desktop) */}
      <div className="hidden lg:flex w-64 flex-col border-r border-border bg-sidebar/50 backdrop-blur-sm shrink-0">
        <div className="p-3.5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
            <History className="h-4 w-4 text-primary" /> Chat Threads
          </div>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1" onClick={() => { setMessages([]); setSessionId(undefined); }}>
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1">
            {(sessions ?? []).map((s, i) => (
              <button 
                key={s.id} 
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 truncate ${
                  i === 0 
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-2xs" 
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                {s.title ?? `Thread ${i + 1}`}
              </button>
            ))}
            {(!sessions || sessions.length === 0) && (
              <p className="text-xs text-muted-foreground px-3 py-2">No sessions yet</p>
            )}
          </div>
        </ScrollArea>

        <div className="p-3 border-t border-border bg-sidebar/30">
          <AstryxBadge variant="neutral" size="sm" icon={<ShieldAlert className="h-3 w-3 text-sky-500" />}>
            Audited AI Session
          </AstryxBadge>
        </div>
      </div>

      {/* Main Chat Workspace */}
      <div className="flex-1 flex flex-col relative min-w-0">
        {/* Mobile History Toggle Header */}
        <div className="lg:hidden flex items-center justify-between p-3 border-b border-border bg-card/60 backdrop-blur-md shrink-0">
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 text-xs gap-1.5"
            onClick={() => setIsHistoryOpen(true)}
          >
            <History className="h-3.5 w-3.5 text-primary" /> View Threads
          </Button>
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs gap-1" onClick={() => { setMessages([]); setSessionId(undefined); }}>
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
        </div>

        {/* Messages List */}
        <div ref={scrollRef} className="flex-1 overflow-auto p-4 md:p-6 space-y-6 max-w-4xl mx-auto w-full">
          {messages.length === 0 && (
            <div className="py-12 text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto text-primary shadow-md">
                <Sparkles className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Nithya Drishti Intelligence Assistant</h2>
                <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  Ask natural language questions about criminal records, FIR status, associate networks, and spatial hotspots.
                </p>
              </div>

              {/* Suggestion Chips */}
              <div className="flex flex-wrap justify-center gap-2 pt-4 max-w-2xl mx-auto">
                {suggestionChips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(chip)}
                    className="text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:bg-primary/10 hover:border-primary/40 text-foreground transition-all duration-150 shadow-2xs hover:scale-102"
                  >
                    💡 {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "ai" && (
                <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
                  <Bot className="h-4.5 w-4.5" />
                </div>
              )}

              <div className={`max-w-[85%] rounded-2xl p-4 text-sm shadow-xs ${
                msg.role === "user" 
                  ? "bg-primary text-primary-foreground font-medium" 
                  : "bg-card border border-border text-foreground astryx-glass"
              }`}>
                <div className="leading-relaxed whitespace-pre-wrap">
                  {msg.role === "ai" ? renderMessageContent(msg.content) : msg.content}
                </div>
                <div className="text-[10px] opacity-60 mt-2 text-right tabular-nums">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {msg.role === "user" && (
                <div className="h-8 w-8 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0 mt-0.5">
                  <User className="h-4.5 w-4.5" />
                </div>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3 astryx-glass shadow-xs">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
                <span className="text-xs font-medium text-muted-foreground">Querying state crime databases...</span>
              </div>
            </div>
          )}
        </div>

        {/* Floating Chat Composer Bar */}
        <div className="p-4 max-w-4xl mx-auto w-full">
          <Card variant="glass" className="p-2 border-border/80 shadow-lg rounded-2xl">
            <div className="flex flex-col gap-2">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask about cases, accused profiles, locations, sections... (Press Shift+Enter for newline)"
                className="w-full bg-transparent px-3 py-2 text-sm min-h-[44px] max-h-32 resize-none focus:outline-none placeholder:text-muted-foreground"
                rows={1}
              />

              <div className="flex items-center justify-between pt-1 px-1 border-t border-border/40">
                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground">
                    <Paperclip className="h-3.5 w-3.5 mr-1" /> Attach File
                  </Button>
                  <AstryxBadge variant="neutral" size="sm">
                    {lang === 'en' ? 'EN' : 'ಕನ್ನಡ'}
                  </AstryxBadge>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={`h-8 w-8 ${isRecording ? "text-destructive bg-destructive/10" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => setIsRecording(!isRecording)}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  
                  <Button 
                    size="icon" 
                    className="h-8 w-8 rounded-xl bg-primary text-primary-foreground shadow-sm hover:brightness-110" 
                    onClick={() => handleSend()} 
                    disabled={!inputValue.trim() || isThinking}
                  >
                    {isThinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Slide-in Citation Entity Drawer Mobile Backdrop */}
      {activeCitation && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-20 sm:hidden"
          onClick={() => setActiveCitation(null)}
        />
      )}

      {/* Slide-in Citation Entity Drawer */}
      <div 
        className={`fixed top-14 right-0 bottom-0 w-[calc(100vw-32px)] sm:w-96 bg-card/95 backdrop-blur-xl border-l border-border shadow-2xl z-30 transition-transform duration-250 flex flex-col
          ${activeCitation ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {activeCitation && (
          <>
            <div className="h-14 flex items-center justify-between px-5 border-b border-border bg-muted/20 shrink-0">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" />
                <span className="font-bold text-sm text-foreground">Entity Inspector</span>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setActiveCitation(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <ScrollArea className="flex-1 p-5 space-y-6">
              {activeCitation.startsWith("P-") ? (
                <div className="space-y-5">
                  <div>
                    <AstryxBadge variant="destructive" size="sm" dot pulse className="mb-2">
                      High-Risk Accused
                    </AstryxBadge>
                    <h3 className="font-bold text-xl text-foreground">{activeCitation}</h3>
                    <p className="text-xs text-muted-foreground">Known operative — see full dossier below.</p>
                  </div>

                  <Card variant="accent" className="p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between"><span className="text-muted-foreground">Accused ID</span><span className="font-mono font-semibold">{activeCitation}</span></div>
                  </Card>

                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" className="w-full text-xs">View Dossier</Button>
                    <Link href="/network" className="w-full">
                      <Button variant="default" size="sm" className="w-full text-xs">Open Graph</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <AstryxBadge variant="blue" size="sm" dot className="mb-2">FIR Record File</AstryxBadge>
                    <h3 className="font-bold text-xl text-foreground font-mono">{activeCitation}</h3>
                  </div>

                  <Card variant="accent" className="p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between"><span className="text-muted-foreground">Full Crime No</span><span className="font-mono text-[11px] font-semibold">{activeCitation}</span></div>
                  </Card>

                  <div className="pt-2">
                    <Link href={`/case/${activeCitation}`}>
                      <Button variant="default" size="sm" className="w-full text-xs gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5" /> Full Case Details
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </ScrollArea>
          </>
        )}
      </div>
    </div>
  );
}
