import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Sparkles, Send, Clock } from "lucide-react";

export default function StrategyChat() {
  return (
    <div className="flex flex-col flex-1">
      <Header title="Strategy Chat" showTimeRange={false} />

      <main className="flex-1 overflow-hidden p-4 md:p-6">
        <div className="h-full flex gap-4">
          <Card className="w-64 hidden md:flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                Conversations
                <Badge variant="secondary" className="text-xs">
                  Coming Soon
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <Clock className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                Previous conversations will appear here
              </p>
            </CardContent>
          </Card>

          <div className="flex-1 flex flex-col">
            <Card className="flex-1 flex flex-col">
              <CardHeader className="border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  New Conversation
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col items-center justify-center p-8">
                <div className="max-w-md text-center">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="text-xl font-semibold mb-2">Strategy Chat</h2>
                  <Badge className="mb-4">Coming Soon</Badge>
                  <p className="text-muted-foreground mb-6">
                    Get AI-powered investment insights, portfolio analysis, and strategic
                    recommendations based on your holdings and market conditions.
                  </p>
                  <ul className="text-sm text-left space-y-2 text-muted-foreground mb-6">
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Portfolio rebalancing suggestions
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Risk analysis and diversification tips
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Market trend insights
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Tax optimization strategies
                    </li>
                  </ul>
                </div>
              </CardContent>
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ask about your portfolio strategy..."
                    className="flex-1 rounded-lg border bg-background px-4 py-2 text-sm"
                    disabled
                    data-testid="input-chat"
                  />
                  <Button disabled data-testid="button-send-chat">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
