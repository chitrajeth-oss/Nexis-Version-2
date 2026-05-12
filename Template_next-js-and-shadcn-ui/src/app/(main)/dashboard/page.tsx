import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrioritizedLeads } from "@/data/leads";

export default function TodayPage() {
  const leads = getPrioritizedLeads();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Today</h1>
        <p className="text-muted-foreground">
          Your prioritized queue of leads needing attention
        </p>
      </div>

      <div className="grid gap-4">
        {leads.map((lead) => (
          <Card key={lead.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{lead.name}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      lead.urgency === 'high' ? 'destructive' :
                      lead.urgency === 'medium' ? 'default' : 'secondary'
                    }
                  >
                    {lead.urgency}
                  </Badge>
                  <Badge variant="outline">{lead.status}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-2">
                {lead.lastMessage}
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                {lead.lastMessageTime.toLocaleString()}
              </p>
              {lead.nextAction && (
                <p className="text-sm font-medium mb-3">
                  Next: {lead.nextAction}
                </p>
              )}
              <div className="flex gap-2">
                <Button asChild size="sm">
                  <Link href={`/lead/${lead.id}`}>View Details</Link>
                </Button>
                <Button variant="outline" size="sm">
                  Reply
                </Button>
                <Button variant="outline" size="sm">
                  Call
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
