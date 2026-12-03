import json, os, re, shutil, subprocess, sys, unicodedata, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
SKILLS = os.path.join(REPO, "skills")
GH_REPO = "ndw-replit/paris-lab-templates"
STREAMS = {
    "finance": ("Finance", ["F1", "F2", "F3", "F4", "F5"]),
    "tech-product": ("Tech & Product", ["T1", "T2", "T3", "T4", "T5"]),
    "customer-service": ("Customer Service", ["C1", "C2", "C3", "C4", "C5"]),
    "marketing-sales": ("Marketing & Sales", ["M1", "M2", "M3", "M4", "M5"]),
    "operations-agents": ("Operations & Agents", ["O1", "O2", "O3", "O4", "O5"]),
    "hr-talent": ("HR & Talent", ["H1", "H2", "H3", "H4", "H5"]),
}
EXAMPLES = {
    "finance": ("Example: 3 sites, close takes 6 days, owners answer by email", "Exemple : 3 sites, clôture en 6 jours, réponses par e-mail"),
    "tech-product": ("Example: 20 ideas a quarter, prototypes take 2 months", "Exemple : 20 idées par trimestre, 2 mois par prototype"),
    "customer-service": ("Example: 40 agents, 2,000 tickets a week, SLAs missed", "Exemple : 40 agents, 2 000 tickets par semaine, SLA dépassés"),
    "marketing-sales": ("Example: 12 reps, leads in spreadsheets, quotes take a week", "Exemple : 12 commerciaux, leads dans Excel, devis en une semaine"),
    "operations-agents": ("Example: 3 sites, requests by email and phone, no tracking", "Exemple : 3 sites, demandes par e-mail et téléphone, aucun suivi"),
    "hr-talent": ("Example: 300 hires a year, 5 sites, onboarding by email", "Exemple : 300 recrutements par an, 5 sites, intégration par e-mail"),
}
BANNED = re.compile(r"\b(demo|sample|synthetic|mock|fictional|dummy|placeholder)\b", re.I)

CLONE = (
    "git clone --depth 1 --filter=blob:none --sparse https://github.com/" + GH_REPO + " /tmp/tpl"
    " && git -C /tmp/tpl sparse-checkout set {folder}"
)

APP = """Tailor a finished app template for {{{{COMPANY}}}}. Don't build from scratch: the template is a complete, working Replit app called "{app_name}" ({what}). The job is to set it up as this project's web app, rebrand it and adapt its wording. Aim to finish within 10 minutes.

Step 1. Set up the app. A folder copied into the project is not picked up as an app and gets no preview, so do these three things in this order:
a) Get the template:
  {clone}
  If git asks for access, use the GitHub connection.
b) Before copying anything, create the web app artifact with exactly this slug:
  createArtifact({{ artifactType: "react-vite", slug: "{slug}", previewPath: "/", title: "{app_name}", description: "{app_name} for {{{{COMPANY}}}}: {what}. Built-in data, no sign-in." }})
c) From the workspace root, copy the template over the workspace, keeping the .replit-artifact folder that createArtifact just wrote:
  find artifacts/{slug} -mindepth 1 -maxdepth 1 ! -name .replit-artifact -exec rm -rf {{}} + && rm -rf /tmp/tpl/{folder}/artifacts/{slug}/.replit-artifact && cp -r /tmp/tpl/{folder}/. .
Then install dependencies, restart the API server and app workflows, and check the preview opens before changing anything. artifacts/{slug} stays the project's only web app: don't rename it, move it or create another. replit.md says where the config file, translation file, seed data and AI route are.

Step 2. Rebrand in the config file: company name {{{{COMPANY}}}}, a short name and logo initials derived from it, email domain {{{{DOMAIN}}}}, primary {{{{PRIMARY}}}}, accent {{{{ACCENT}}}}, background {{{{BACKGROUND}}}}, font {{{{FONT}}}} (if it isn't a Google Font, use the closest Google Font), default language {{{{LANG}}}} ({{{{LANG_CODE}}}}). Replace "Kestrel Facilities" and "Kestrel" wherever they still appear in seed data, translations and AI prompts. Make sure text stays readable on the new colours.
{{{{WEBSITE_LINE}}}}{{{{CONTEXT_LINE}}}}If their situation asks for a feature the template doesn't have, add only the simplest version: one panel, field or button on an existing page, with the built-in data and the existing AI route, so you still finish within 10 minutes.

Step 3. Check the preview: every page opens, the header shows {{{{COMPANY}}}} in its colours, the role switcher and EN/FR toggle work, and the AI button returns text. Fix anything broken.

Rules: keep every page, role, approval step, the audit trail and the integrations page; don't add sign-in, a database or real integrations; never show the words demo, sample, synthetic, mock or fictional; don't publish; don't ask questions.
"""

DECK = """Tailor a finished executive deck template for {{{{COMPANY}}}}. Don't build from scratch: the template is a complete 7-slide business case for approving "{app_name}" ({what}). The job is to set it up as this project's Replit Slides presentation, rebrand it and adapt its wording. Slide count, style and content are already settled, so skip the slide count, style and outline questions and the outline review. Aim to finish within 10 minutes.

Step 1. Set up the Replit Slides presentation. A folder copied into the project is not picked up as a Slides artifact, so do these three things in this order:
a) Get the template:
  {clone}
  If git asks for access, use the GitHub connection.
b) Before copying anything, create the Slides artifact with exactly this slug:
  createArtifact({{ artifactType: "slides", slug: "{slug}", previewPath: "/", title: "{app_name} · {{{{COMPANY}}}}", description: "A 7-slide executive business case asking the {{{{COMPANY}}}} leadership team to approve {app_name}." }})
c) From the workspace root, copy the template over the workspace, keeping the .replit-artifact folder that createArtifact just wrote:
  find artifacts/{slug} -mindepth 1 -maxdepth 1 ! -name .replit-artifact -exec rm -rf {{}} + && rm -rf /tmp/tpl/{folder}/artifacts/{slug}/.replit-artifact && cp -r /tmp/tpl/{folder}/. .
Then install dependencies, restart the deck's workflow and check the preview shows slide 1 before changing anything. artifacts/{slug} stays the project's only Slides artifact: don't rename it, move it or create another. replit.md says where everything lives.

Step 2. Rebrand in src/brand.ts: company name {{{{COMPANY}}}}, primary {{{{PRIMARY}}}}, accent {{{{ACCENT}}}}, background {{{{BACKGROUND}}}}, font {{{{FONT}}}} (if it isn't a Google Font, use the closest Google Font). Replace "Kestrel Facilities" and "Kestrel" everywhere else too, except in the artifacts/{slug} folder name and package name, which stay as they are. Write every slide and speaker note in {{{{LANG}}}}: slide wording and figures are in src/data/case.ts, fixed labels are in src/pages/slides/ and src/components/, and speaker notes are in src/data/slides-manifest.json.
{{{{WEBSITE_LINE}}}}{{{{CONTEXT_LINE}}}}
Step 3. Keep the 7 slides, their figures and layout; change wording in src/data/case.ts only where their situation calls for it. The figures are sized for one mid-sized business: if {{{{COMPANY}}}} is a large group, describe the scope as one {{{{COMPANY}}}} business unit wherever the case gives company-wide figures such as headcount, revenue or cost base, and never present them as the whole group's. Slide 5 already shows a "Customer proof" line: "{proof}" Keep it, and write the line, its "Customer proof" label, its "Another company's result. Not included in this projection." note and the slide 5 speaker note in {{{{LANG}}}}. It is another company's result: keep its company description and figures exactly, and never present it as a {{{{COMPANY}}}} figure. Check every slide renders without overflow and every slide title stays on one line.

Step 4. Finish in Replit Slides: run `pnpm --filter @workspace/{slug} run validate-slides` and fix anything it reports, restart the deck's workflow, take the slide 1 cover screenshot (app preview of {slug}, path /slide1) and present the deck with presentArtifact.

Rules: never show the words demo, sample, synthetic, mock or fictional; don't publish; don't ask questions.
"""

VIDEO = """Make a 45-second animated executive video (motion graphics) for the leadership team of {{{{COMPANY}}}}: the business case for approving "{app_name}", a solution built on Replit. Length and style are decided, so don't ask: 45 seconds, no voiceover, no music, on-screen captions in {{{{LANG}}}}, colours {{{{PRIMARY}}}}, {{{{ACCENT}}}} and {{{{BACKGROUND}}}}, font {{{{FONT}}}} (if it isn't a Google Font, use the closest Google Font), big numbers and short lines, no stock photos.
{{{{WEBSITE_LINE}}}}{{{{CONTEXT_LINE}}}}
Five scenes, built from the business case below, which follows the executive deck slide by slide:
1 (0–8 s) The problem today, from slide 2.
2 (8–17 s) The solution in three points, from slide 4.
3 (17–27 s) Projected benefit per year, from slide 5, as an animated bar, then its customer proof line as one caption, labelled as another company's result.
4 (27–37 s) Investment, net benefit and payback, from slide 5.
5 (37–45 s) Live in 6 weeks and the decision requested, from slide 7, ending on {{{{COMPANY}}}}'s name.

Business case (use only these figures; replace "Kestrel Facilities" and "Kestrel" with {{{{COMPANY}}}}; if {{{{COMPANY}}}} is a large group, describe the scope as one {{{{COMPANY}}}} business unit wherever the figures are company-wide, such as headcount, revenue or cost base, never as the whole group's):
{deck_body}

Rules: never show the words demo, sample, synthetic, mock or fictional; don't publish; don't ask questions; keep going until the preview plays.
"""


def git(*args):
    return subprocess.run(["git", "-C", REPO, *args], capture_output=True, text=True, check=True).stdout


def artifact_slug(folder, kind):
    names = [p.rsplit("/", 1)[-1] for p in git("ls-tree", "--name-only", "HEAD", f"{folder}/artifacts/").split()]
    found = [n for n in names if n not in ("api-server", "mockup-sandbox")
             and re.search(rf'^kind = "{kind}"', git("show", f"HEAD:{folder}/artifacts/{n}/.replit-artifact/artifact.toml"), re.M)]
    if len(found) != 1:
        raise SystemExit(f"expected one {kind} artifact in {folder}, found {found}")
    return found[0]


def read_spec(path):
    s = open(path).read()
    head, body = s.split("\n---\n", 1)
    meta = {}
    for line in head.splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, body.strip()


def write_zip(src_dir, zip_path):
    parent = os.path.dirname(src_dir)
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(src_dir):
            dirs.sort()
            rel = os.path.relpath(root, parent)
            d = zipfile.ZipInfo(rel + "/", (1980, 1, 1, 0, 0, 0))
            d.external_attr = 0o40755 << 16
            z.writestr(d, "")
            for f in sorted(files):
                i = zipfile.ZipInfo(os.path.join(rel, f), (1980, 1, 1, 0, 0, 0))
                i.external_attr = 0o644 << 16
                i.compress_type = zipfile.ZIP_DEFLATED
                z.writestr(i, open(os.path.join(root, f), "rb").read())


def card1(codes, cards, lang):
    msg = {"en": "Pick the problem you want to solve: Replit builds a working app, an executive deck and a short video for it in parallel.",
           "fr": "Choisissez le problème à résoudre : Replit construit en parallèle une app, une présentation pour la direction et une courte vidéo."}[lang]
    q = {"en": "Which problem should we solve?", "fr": "Quel problème voulez-vous résoudre ?"}[lang]
    opts = [{"value": c, "label": cards[c][lang]["pick"], "description": cards[c][lang]["description"]} for c in codes]
    for o in opts:
        assert len(o["label"].split()) <= 6, o["label"]
    return {"message": msg, "block_on_user": True, "question": q,
            "fields": [{"kind": "singleSelect", "name": "usecase", "title": q, "appearance": "cards", "required": True, "options": opts}]}


def card2(slug, lang):
    en = lang == "en"
    return {"message": "Tell us about your company: the app, deck and video will carry its name, colours and situation." if en else
            "Parlez-nous de votre entreprise : l'app, la présentation et la vidéo reprendront son nom, ses couleurs et son contexte.",
            "block_on_user": True,
            "question": "Tell us about your company" if en else "Parlez-nous de votre entreprise",
            "fields": [
                {"kind": "text", "name": "company", "title": "Company name" if en else "Nom de l'entreprise",
                 "placeholder": "Example: Acme Group" if en else "Exemple : Groupe Acme"},
                {"kind": "text", "name": "website", "title": "Company website" if en else "Site web de l'entreprise",
                 "placeholder": "Example: acme.com" if en else "Exemple : acme.fr"},
                {"kind": "text", "name": "context", "multiline": True,
                 "title": "Your situation and pain points" if en else "Votre contexte et vos irritants",
                 "placeholder": EXAMPLES[slug][0 if en else 1]}]}


def visible_text(card):
    out = [card["message"], card["question"]]
    for f in card["fields"]:
        out += [f.get("title", ""), f.get("placeholder", "")] + list(f.get("comment", {}).values())
        for o in f.get("options", []):
            out += [o["label"], o.get("description", "")]
    return " ".join(out)


def company_card2(co, lang):
    en = lang == "en"
    return {"message": "App and deck are ready in about 10 minutes, the video in about 5." if en else
            "L'app et la présentation sont prêtes en 10 minutes environ, la vidéo en 5.",
            "block_on_user": True, "review": True,
            "question": "What should we build?" if en else "Que construisons-nous ?",
            "fields": [{"kind": "multiSelect", "name": "outputs",
                        "title": "Untick anything you don't need" if en else "Décochez ce dont vous n'avez pas besoin",
                        "default": ["app", "deck", "video"], "minItems": 1,
                        "options": [{"value": "app", "label": "Working web app" if en else "Application web"},
                                    {"value": "deck", "label": "Executive deck" if en else "Présentation direction"},
                                    {"value": "video", "label": "Executive video" if en else "Vidéo direction"}],
                        "comment": {"title": "Anything specific to your team? (optional)" if en else "Un point précis pour votre équipe ? (facultatif)",
                                    "placeholder": co["example"][lang]}}]}


def write_briefs(slug, code, cards, d, report):
    """Writes the app, deck and video briefs for one use case into d/briefs and returns its usecases.json entry."""
    ameta, _ = read_spec(os.path.join(HERE, "prd", slug, code, "app.md"))
    dbody = open(os.path.join(HERE, "cases", f"{code}.md")).read().strip()
    c = cards[code]
    app_name = ameta["APP_NAME"]
    short = c.get("short", app_name)
    u = {
        "app_name": app_name,
        "card": {"en": {"label": c["en"]["label"], "description": c["en"]["description"]},
                 "fr": {"label": c["fr"]["label"], "description": c["fr"]["description"]}},
        "titles": {"app": f"{short} · {{{{COMPANY}}}}", "deck": f"{short} deck · {{{{COMPANY}}}}",
                   "video": f"{short} video · {{{{COMPANY}}}}"},
        "templates": {"app": f"{slug}/{code}/app", "deck": f"{slug}/{code}/deck"},
    }
    what = c["what"]
    assert '"' not in what and '"' not in app_name, code
    for kind, t in (("app", APP), ("deck", DECK)):
        folder = f"{slug}/{code}/{kind}"
        aslug = artifact_slug(folder, "slides" if kind == "deck" else "web")
        txt = t.format(app_name=app_name, what=what, folder=folder, clone=CLONE.format(folder=folder), proof=c["proof"]["en"], slug=aslug)
        open(os.path.join(d, "briefs", f"{code}-{kind}.md"), "w").write(txt)
    vid = VIDEO.format(app_name=app_name, deck_body=dbody)
    open(os.path.join(d, "briefs", f"{code}-video.md"), "w").write(vid)
    for kind in ("app", "deck", "video"):
        t = open(os.path.join(d, "briefs", f"{code}-{kind}.md")).read()
        hits = BANNED.findall(re.sub(r"never show the words[^;]*;", "", t))
        report.append((code, kind, len(t), hits))
    return u


def build_companies(cards, report):
    """Private-session skills: the requested stream's briefs, a fixed company and brand, and two cards instead of three.
    A custom use case with a `base` reuses that use case's briefs; one without has its own templates in <stream>/<code>/."""
    companies = json.load(open(os.path.join(HERE, "companies.json")))
    brands = json.load(open(os.path.join(HERE, "brands.source.json")))
    tpl = open(os.path.join(HERE, "SKILL.company.template.md")).read()
    for key, co in companies.items():
        src = os.path.join(SKILLS, f"paris-{co['stream']}")
        stream_uc = json.load(open(os.path.join(src, "usecases.json")))
        custom = co.get("custom", {})
        d = os.path.join(SKILLS, f"paris-{key}")
        if os.path.exists(d):
            shutil.rmtree(d)
        os.makedirs(os.path.join(d, "briefs"))
        uc = {}
        for code in co["order"]:
            cu = custom.get(code)
            if cu and "base" not in cu:
                u = write_briefs(co["stream"], code, cards, d, report)
            else:
                base = cu["base"] if cu else code
                u = dict(stream_uc[base])
                for kind in ("app", "deck", "video"):
                    shutil.copyfile(os.path.join(src, "briefs", f"{base}-{kind}.md"), os.path.join(d, "briefs", f"{code}-{kind}.md"))
            if cu:
                short = cu["short"]
                u["card"] = {lang: {"label": cu[lang]["pick"], "description": cu[lang]["description"]} for lang in ("en", "fr")}
                u["titles"] = {"app": f"{short} · {{{{COMPANY}}}}", "deck": f"{short} deck · {{{{COMPANY}}}}",
                               "video": f"{short} video · {{{{COMPANY}}}}"}
                u["focus"] = cu["focus"]
            uc[code] = u
        json.dump(uc, open(os.path.join(d, "usecases.json"), "w"), ensure_ascii=False, indent=1)
        b = brands[co["brand"]]
        cj = {"company": co["name"], "domain": co["domain"], "website": co["website"], "primary": b["p"], "accent": b["a"],
              "background": b["bg"], "font": b["f"], "profile": co["profile"]}
        s = tpl
        for k, v in (("COMPANY_JSON", json.dumps(cj, ensure_ascii=False)), ("SKILL_SLUG", key), ("COMPANY", co["name"]),
                     ("LANG_RULE", co["lang_rule"]), ("FIRST_CODE", co["order"][0]), ("LANG_DEFAULT", co["lang_default"])):
            s = s.replace("{{" + k + "}}", v)
        report.append((f"{key} text", "companies.json", 0, BANNED.findall(json.dumps(co, ensure_ascii=False))))
        for lang in ("en", "fr"):
            c1 = card1(co["order"], {**cards, **custom}, lang)
            c1["message"] = co["welcome"][lang]
            for k, card in ((f"CARD1_{lang.upper()}", c1), (f"CARD2_{lang.upper()}", company_card2(co, lang))):
                report.append((f"{key} card", k, 0, BANNED.findall(visible_text(card))))
                s = s.replace("{{" + k + "}}", json.dumps(card, ensure_ascii=False, indent=2))
        assert not re.search(r"\{\{[A-Z_0-9]+\}\}", s), key
        open(os.path.join(d, "SKILL.md"), "w").write(s)
        write_zip(d, os.path.join(SKILLS, "zips", f"paris-{key}.zip"))


def fnv(s):
    x = 2166136261
    for ch in s:
        x = ((x ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    out = ""
    while True:
        x, r = divmod(x, 36)
        out = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + out
        if not x:
            return out


def nm(s):
    s = "".join(ch for ch in unicodedata.normalize("NFD", s) if not 0x300 <= ord(ch) <= 0x36F)
    return re.sub(r"[^a-z0-9]", "", s.lower())


def brand_presets():
    """Brand colours keyed by a hash of each website/email domain and company name, so the zips don't list attendee companies."""
    out = {}
    for b in json.load(open(os.path.join(HERE, "brands.source.json"))).values():
        for k in b["keys"]:
            key = k.strip().lower() if "." in k else nm(k)
            out[fnv(key)] = {x: b[x] for x in ("p", "a", "bg", "f")}
    return out


def main():
    cards = json.load(open(os.path.join(HERE, "cards.json")))
    presets = brand_presets()
    tpl = open(os.path.join(HERE, "SKILL.template.md")).read()
    os.makedirs(os.path.join(SKILLS, "zips"), exist_ok=True)
    report = []
    for slug, (name, codes) in STREAMS.items():
        d = os.path.join(SKILLS, f"paris-{slug}")
        if os.path.exists(d):
            shutil.rmtree(d)
        os.makedirs(os.path.join(d, "briefs"))
        uc = {code: write_briefs(slug, code, cards, d, report) for code in codes}
        json.dump(uc, open(os.path.join(d, "usecases.json"), "w"), ensure_ascii=False, indent=1)
        s = tpl.replace("{{STREAM_SLUG}}", slug).replace("{{STREAM_NAME}}", name).replace("{{FIRST_CODE}}", codes[0])
        for key, card in (("CARD1_EN", card1(codes, cards, "en")), ("CARD1_FR", card1(codes, cards, "fr")),
                          ("CARD2_EN", card2(slug, "en")), ("CARD2_FR", card2(slug, "fr"))):
            report.append((f"{slug} card", key, 0, BANNED.findall(visible_text(card))))
            s = s.replace("{{" + key + "}}", json.dumps(card, ensure_ascii=False, indent=2))
        assert "{{CARD" not in s
        open(os.path.join(d, "SKILL.md"), "w").write(s)
        json.dump(presets, open(os.path.join(d, "brands.json"), "w"), separators=(",", ":"), sort_keys=True)
        write_zip(d, os.path.join(SKILLS, "zips", f"paris-{slug}.zip"))
    build_companies(cards, report)
    problems = [r for r in report if r[3] or r[2] > 12000]
    for r in problems:
        print("CHECK", r)
    print("built", len(report), "checks: stream and company skills in skills/paris-*/ and skills/zips/")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
