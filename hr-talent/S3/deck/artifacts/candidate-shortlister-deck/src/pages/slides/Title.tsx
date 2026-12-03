import { brand } from "@/brand";
import { businessCase } from "@/data/case";

const background = `${import.meta.env.BASE_URL}title-bg.jpg`;

export default function Title() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-primary font-body text-bg">
      <img src={background} alt="" className="absolute right-0 top-0 h-full w-[64vw] object-cover object-center" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, var(--slide-primary) 0%, var(--slide-primary) 36%, color-mix(in srgb, var(--slide-primary) 72%, transparent) 50%, color-mix(in srgb, var(--slide-primary) 18%, transparent) 72%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[34vh]"
        style={{ background: "linear-gradient(0deg, color-mix(in srgb, var(--slide-primary) 80%, transparent), transparent)" }}
      />
      <div className="absolute left-[6vw] top-[8vh] flex items-center gap-[0.9vw]">
        <span className="h-[1.1vw] w-[1.1vw] bg-accent" />
        <p className="text-[1.1vw] font-bold uppercase tracking-[0.22em] text-bg/85">Business case · {businessCase.stream}</p>
      </div>
      <div className="absolute left-[6vw] top-[27vh] w-[50vw]">
        <h1 className="font-display text-[6.6vw] font-black leading-[0.98] tracking-tighter text-bg [text-wrap:balance]">
          {brand.companyName}
        </h1>
        <div className="mt-[4.5vh] h-[0.7vh] w-[7vw] bg-accent" />
        <p className="mt-[4vh] whitespace-nowrap text-[2.7vw] font-bold leading-tight text-bg">{brand.productName}</p>
        <p className="mt-[1.8vh] max-w-[38vw] text-[1.7vw] leading-snug text-bg/80">{businessCase.tagline}</p>
      </div>
      <p className="absolute bottom-[7vh] left-[6vw] text-[1.15vw] font-medium text-bg/70">{businessCase.audience}</p>
    </div>
  );
}
