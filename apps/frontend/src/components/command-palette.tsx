import * as React from 'react';
import { useLocation } from 'wouter';
import { PiMagnifyingGlass, PiFolder, PiUser } from 'react-icons/pi';
import { Command } from 'cmdk';
import { mockCases, mockPersons } from '@/lib/mock-data';

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-start justify-center pt-32">
      <div className="fixed inset-0" onClick={() => setOpen(false)} />
      <Command 
        className="w-[600px] max-w-full bg-card rounded-xl shadow-[var(--shadow-floating)] border border-border overflow-hidden relative z-50 animate-in fade-in slide-in-from-top-4"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
      >
        <div className="flex items-center border-b border-border px-4" cmdk-input-wrapper="">
          <PiMagnifyingGlass className="mr-3 h-5 w-5 text-muted-foreground shrink-0" />
          <Command.Input 
            autoFocus 
            placeholder="Search cases, suspects, or commands..." 
            className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        <Command.List className="max-h-[300px] overflow-y-auto p-2">
          <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
            No results found.
          </Command.Empty>
          
          <Command.Group heading="Cases" className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {mockCases.slice(0, 3).map((c) => (
              <Command.Item
                key={c.id}
                onSelect={() => {
                  setLocation(`/case/${c.id}`);
                  setOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 text-sm rounded-md cursor-pointer hover:bg-muted aria-selected:bg-muted text-foreground mb-1"
              >
                <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <PiFolder className="h-4 w-4" />
                </div>
                <div className="flex flex-col flex-1">
                  <span className="font-medium">{c.crimeNo}</span>
                  <span className="text-xs text-muted-foreground">{c.category} • {c.unit}</span>
                </div>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group heading="Persons" className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-2">
            {mockPersons.slice(0, 2).map((p) => (
              <Command.Item
                key={p.id}
                onSelect={() => {
                  setOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 text-sm rounded-md cursor-pointer hover:bg-muted aria-selected:bg-muted text-foreground mb-1"
              >
                <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0">
                  <PiUser className="h-4 w-4" />
                </div>
                <div className="flex flex-col flex-1">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs text-muted-foreground">{p.role} • Age {p.age}</span>
                </div>
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command>
    </div>
  );
}
