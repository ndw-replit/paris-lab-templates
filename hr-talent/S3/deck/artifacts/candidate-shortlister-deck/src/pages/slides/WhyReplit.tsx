import { Check, Layers3, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { businessCase } from "@/data/case";
import Frame from "../../components/Frame";

const { why } = businessCase;

const logo = `${import.meta.env.BASE_URL}replit-logo-reverse.svg`;

const controls = [
  "SOC 2 Type 2 audited",
  "Single sign-on (SAML) and automatic user provisioning (SCIM)",
  "Roles, groups and permissions set by IT",
  "Audit logs streamed to your security monitoring",
  "Encrypted in transit (TLS 1.2+) and at rest (AES-256)",
  "Admins can require private deployments and security scans",
  "IT decides which data connectors each group can use",
  "Enterprise data is not used to train AI models",
];

const pillars = [
  {
    Icon: Zap,
    name: "Quickest time to value",
    value: "6",
    unit: "weeks",
    lead: "Proposed division rollout, built by talent partners with Replit Agent",
    extra: "Working app in week 1; IT approval before private rollout",
  },
  {
    Icon: TrendingUp,
    name: "Scoped to this division",
    value: "4",
    unit: "roles",
    lead: "Workforce, talent, operations and read-only productivity roles",
    extra: "Location-scoped access; the maker cannot approve their own proposal",
  },
  {
    Icon: Layers3,
    name: "Rules first, AI explains",
    value: "7 of 8",
    unit: "roles",
    lead: "Filled internally in this model: 5 moves, 1 share, 1 train-and-move",
    extra: "AI drafts from computed fit; managers own the final decision",
  },
];

export default function WhyReplit() {
  return (
    <Frame eyebrow="Why Replit" page={6} title={why.title}>
      <div className="flex min-h-0 flex-1 gap-[1.6vw]">
        <div className="flex w-[36vw] flex-col rounded-[1vw] bg-primary px-[2vw] py-[3vh]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[0.8vw]">
              <ShieldCheck className="h-[2.2vw] w-[2.2vw] text-accent" strokeWidth={2} />
              <p className="text-[1.6vw] font-extrabold text-bg">Secure and governable</p>
            </div>
            <img src={logo} alt="Replit" className="h-[1.9vw] w-auto" />
          </div>
          <p className="mt-[1.2vh] text-[1.05vw] leading-snug text-bg/75">
            Business teams build with AI inside guardrails that IT sets once, for every app.
          </p>
          <div className="mt-[2.4vh] flex flex-1 flex-col justify-between">
            {controls.map((item) => (
              <div key={item} className="flex items-start gap-[0.8vw] border-t border-bg/15 py-[1vh]">
                <Check className="mt-[0.2vh] h-[1.3vw] w-[1.3vw] shrink-0 text-accent" strokeWidth={3} />
                <p className="text-[1.08vw] leading-snug text-bg">{item}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-[1.4vh]">
          {pillars.map(({ Icon, name, value, unit, lead, extra }) => (
            <div key={name} className="flex flex-1 items-center gap-[1.6vw] rounded-[1vw] border border-line bg-white px-[1.8vw] py-[1.8vh]">
              <div className="flex w-[17.5vw] shrink-0 flex-col">
                <div className="flex items-center gap-[0.6vw]">
                  <div className="flex h-[2.4vw] w-[2.4vw] items-center justify-center rounded-full bg-accent text-primary">
                    <Icon className="h-[1.3vw] w-[1.3vw]" strokeWidth={2.2} />
                  </div>
                  <p className="text-[0.95vw] font-bold uppercase leading-tight tracking-[0.08em] text-primary">{name}</p>
                </div>
                <p className="mt-[1.4vh] flex items-baseline gap-[0.5vw] whitespace-nowrap font-display leading-none text-primary">
                  <span className="text-[3.4vw] font-black tracking-tight">{value}</span>
                  <span className="text-[1.5vw] font-bold">{unit}</span>
                </p>
              </div>
              <div className="min-w-0 border-l border-line pl-[1.6vw]">
                <p className="text-[1.3vw] font-semibold leading-snug text-text">{lead}</p>
                <p className="mt-[1vh] text-[1.05vw] leading-snug text-muted">{extra}</p>
              </div>
            </div>
          ))}
          <div className="rounded-[0.8vw] bg-accent/30 px-[1.4vw] py-[1.4vh] text-[1.05vw] leading-snug text-text">
            <span className="font-extrabold text-primary">{why.buildLead}: </span>
            {why.build}
          </div>
        </div>
      </div>
      <p className="mt-[1.4vh] text-[0.85vw] text-muted">Division scope and outcomes are illustrative in this model; delivery is subject to IT approval.</p>
    </Frame>
  );
}
