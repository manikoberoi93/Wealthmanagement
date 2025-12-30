import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface APIBannerProps {
  hasApiKey: boolean;
}

export function APIBanner({ hasApiKey }: APIBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (hasApiKey || dismissed) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900 px-4 py-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">
            Market data not connected — stock prices won't update automatically.{" "}
            <Link href="/settings" className="underline hover:no-underline font-medium">
              Add API key in Settings
            </Link>
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => setDismissed(true)}
          data-testid="button-dismiss-banner"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
