import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center p-6 text-center">
      <ShieldAlert className="h-12 w-12 text-muted-foreground/30 mb-4" />
      <h1 className="text-2xl font-bold mb-2">404 — Page Not Found</h1>
      <p className="text-muted-foreground text-sm mb-6">The page you're looking for doesn't exist or you don't have access.</p>
      <Link href="/chat">
        <Button variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Button>
      </Link>
    </div>
  );
}
