import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OutcomeBadge, RouteBadge, StatusBadge } from "@/components/common";
import { RequestTab } from "@/components/request/request-tab";
import { PolicyTab } from "@/components/request/policy-tab";
import { PacketTab } from "@/components/request/packet-tab";
import { useDrawer } from "@/components/drawer-context";
import { useT } from "@/i18n/context";
import { targetKey } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";

export function RequestDrawer() {
  const { openId, close, tab, setTab } = useDrawer();
  const { state } = useStore();
  const { t } = useT();
  const req = openId ? state.requests.find((r) => r.id === openId) : undefined;
  const packet = req ? state.packets[req.id] : undefined;

  return (
    <Sheet open={!!req} onOpenChange={(o) => { if (!o) close(); }}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[660px]">
        {req && packet && (
          <>
            <SheetHeader className="space-y-0 border-b border-border bg-card px-6 pb-0 pt-5 text-left">
              <div className="flex items-center gap-2">
                <span className="id-mono rounded bg-primary px-1.5 py-0.5 text-primary-foreground" data-testid="text-drawer-id">{req.id}</span>
                <RouteBadge route={req.route} />
                <StatusBadge status={packet.status} />
                {packet.status === "approved" && <OutcomeBadge route={req.route} />}
              </div>
              <SheetTitle className="pt-2 text-[19px] font-semibold tracking-tight" data-testid="text-drawer-employee">{req.employee}</SheetTitle>
              <SheetDescription className="text-[12.5px]">
                {t(`type.${req.type}`)} · {t(targetKey(req.type))} · {t("col.handler")}: {personName(req.handler) ?? t("common.unassigned")}
              </SheetDescription>
              <Tabs value={tab} onValueChange={setTab} className="pt-3">
                <TabsList className="h-auto gap-4 rounded-none bg-transparent p-0">
                  {(["request", "policy", "packet"] as const).map((k) => (
                    <TabsTrigger key={k} value={k} data-testid={`tab-${k}`}
                      className="relative rounded-none border-b-2 border-transparent bg-transparent px-0 pb-2.5 pt-1 text-[13px] text-muted-foreground shadow-none data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">
                      {t(k === "request" ? "drawer.tabRequest" : k === "policy" ? "drawer.tabPolicy" : "drawer.tabPacket")}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsContent value="request" className="mt-0"><RequestTab req={req} /></TabsContent>
                <TabsContent value="policy" className="mt-0"><PolicyTab req={req} onUsed={() => setTab("packet")} /></TabsContent>
                <TabsContent value="packet" className="mt-0"><PacketTab req={req} /></TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
