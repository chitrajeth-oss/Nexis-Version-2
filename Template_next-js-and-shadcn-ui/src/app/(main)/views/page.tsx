import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mockLeads } from "@/data/leads";

const views = {
  'new-leads': {
    title: 'New Leads',
    description: 'Fresh conversations that have not yet been handled.',
    filter: (lead: any) => lead.status === 'new',
  },
  'no-reply-24h': {
    title: 'No Reply 24h',
    description: 'Leads waiting more than a day for your response.',
    filter: (lead: any) => lead.status === 'stale' || lead.lastMessageTime < new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
  'follow-up-today': {
    title: 'Follow Up Today',
    description: 'Leads with a scheduled follow-up or next action due now.',
    filter: (lead: any) => lead.nextAction?.toLowerCase().includes('follow'),
  },
  'hot-leads': {
    title: 'Hot Leads',
    description: 'High-urgency conversations that need immediate attention.',
    filter: (lead: any) => lead.urgency === 'high',
  },
  'long-term-nurture': {
    title: 'Long-Term Nurture',
    description: 'Lower-priority relationships you want to keep warm.',
    filter: (lead: any) => lead.status === 'waiting',
  },
};

export default function ViewsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Saved Views</h1>
        <p className="text-muted-foreground max-w-2xl">
          Switch between high-priority workflows and get the right leads into your daily queue.
        </p>
      </div>

      <Tabs defaultValue="new-leads" className="space-y-6 w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5">
          {Object.entries(views).map(([key, view]) => (
            <TabsTrigger key={key} value={key}>
              {view.title}
            </TabsTrigger>
          ))}
        </TabsList>

        {Object.entries(views).map(([key, view]) => (
          <TabsContent key={key} value={key} className="space-y-4">
            <div className="page-panel rounded-3xl border border-border bg-background p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{view.title}</h2>
                  <p className="text-sm text-muted-foreground mt-1">{view.description}</p>
                </div>
                <Badge variant="secondary">{mockLeads.filter(view.filter).length} leads</Badge>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {mockLeads.filter(view.filter).map((lead) => (
                <Card key={lead.id} className="page-panel border border-border hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <CardTitle className="text-lg">{lead.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">{lead.lastMessage}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant={lead.urgency === 'high' ? 'destructive' : lead.urgency === 'medium' ? 'secondary' : 'outline'}>
                          {lead.urgency}
                        </Badge>
                        <Badge variant="outline">{lead.status}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">{lead.messages.slice(-1)[0]?.channel.toUpperCase()}</Badge>
                      <Badge variant="outline">{lead.lastMessageTime.toLocaleDateString()}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <Link href={`/lead/${lead.id}`}>Open</Link>
                      </Button>
                      <Button variant="outline" size="sm">Action</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}