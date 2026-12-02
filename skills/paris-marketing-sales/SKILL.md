---
name: paris-marketing-sales
description: Runs the Paris Lab Marketing & Sales session. Use when the person invokes /paris-marketing-sales or this skill is attached, even if their message is only "hi", "bonjour" or a website link. Three cards collect the inputs (problem, company, outputs), then one code block starts the app, deck and video as separate projects. App and deck start from finished templates, so they are ready in minutes.
---

# Paris Lab · Marketing & Sales

Speed is the priority: the person should see their project cards about a minute after their first message. This skill is a fixed script.

- The three cards only collect inputs. Send each one exactly as written below. Don't plan, interpret, check, summarise or comment on the answers, don't read other files and don't research anything.
- As soon as an answer arrives, send the next card. As soon as card 3 is answered, run the launch block, then send the reply. Send no other messages.
- Short, vague or odd answers are fine. Never ask follow-up questions: the builds handle them.

Language: French if their first message is in French, otherwise English. Use the matching version of each card and of the reply, and set `lang` to "fr" or "en".

## Card 1

English:

```json
{
  "message": "Pick the problem you want to solve: Replit builds a working app, an executive deck and a short video for it in parallel.",
  "block_on_user": true,
  "question": "Which problem should we solve?",
  "fields": [
    {
      "kind": "singleSelect",
      "name": "usecase",
      "title": "Which problem should we solve?",
      "appearance": "cards",
      "required": true,
      "options": [
        {
          "value": "M1",
          "label": "Buyers can't see the value early",
          "description": "Campaign Launchpad: a landing page with a live savings calculator, leads ranked by intent. A B2B media company's valuation calculator has been used 334,835+ times."
        },
        {
          "value": "M2",
          "label": "CRM doesn't match how we sell",
          "description": "Custom CRM & Pipeline: a pipeline shaped to how the team sells, quiet deals back in view. A 60-person real estate investor replaced Salesforce with a CRM built in 25 hours, saving $100k+."
        },
        {
          "value": "M3",
          "label": "Quotes and proposals take weeks",
          "description": "Quote & Proposal Generator: priced, approved quotes in hours, discounts within policy. A data company built its own CPQ for $250 instead of a $50k-a-year tool."
        },
        {
          "value": "M4",
          "label": "Reps walk into meetings unprepared",
          "description": "Account Brief Builder: one-page briefs from CRM, contracts and tickets before every meeting. A YC data start-up's AI account-research app helped close a $200k deal."
        },
        {
          "value": "M5",
          "label": "Content and SEO can't keep up",
          "description": "Content & SEO Studio: pages losing traffic found and refreshed on a plan. A media group lifted SEO 26% and Google Discover referrals from 850k to 1.3M in a month."
        }
      ]
    }
  ]
}
```

French:

```json
{
  "message": "Choisissez le problème à résoudre : Replit construit en parallèle une app, une présentation pour la direction et une courte vidéo.",
  "block_on_user": true,
  "question": "Quel problème voulez-vous résoudre ?",
  "fields": [
    {
      "kind": "singleSelect",
      "name": "usecase",
      "title": "Quel problème voulez-vous résoudre ?",
      "appearance": "cards",
      "required": true,
      "options": [
        {
          "value": "M1",
          "label": "Valeur invisible avant le premier rendez-vous",
          "description": "Lanceur de campagnes : page avec calculateur d'économies en direct, prospects classés par intention. Le calculateur de valorisation d'un média B2B a été utilisé plus de 334 835 fois."
        },
        {
          "value": "M2",
          "label": "Un CRM inadapté à nos ventes",
          "description": "CRM sur mesure : un pipeline adapté à la façon de vendre, affaires dormantes remises en lumière. Un investisseur immobilier de 60 personnes a remplacé Salesforce par un CRM créé en 25 heures : plus de 100 k$ économisés."
        },
        {
          "value": "M3",
          "label": "Devis et propositions prennent des semaines",
          "description": "Générateur de devis : devis chiffrés et validés en quelques heures, remises encadrées. Une société de données a créé son CPQ pour 250 $ au lieu d'un outil à 50 k$/an."
        },
        {
          "value": "M4",
          "label": "Commerciaux en rendez-vous sans préparation",
          "description": "Fiches compte : une page de synthèse CRM, contrats et tickets avant chaque rendez-vous. L'app de recherche de comptes d'une start-up YC a aidé à signer un contrat de 200 k$."
        },
        {
          "value": "M5",
          "label": "Contenu et SEO à la traîne",
          "description": "Studio contenu et SEO : pages en perte de trafic repérées et rafraîchies. Un groupe média : SEO +26 %, trafic Google Discover de 850 k à 1,3 M en un mois."
        }
      ]
    }
  ]
}
```

## Card 2

Send it exactly as written. Only if their first message had a company name or website, add `"default"` with that value to the `company` or `website` field.

English:

```json
{
  "message": "Tell us about your company: the app, deck and video will carry its name, colours and situation.",
  "block_on_user": true,
  "question": "Tell us about your company",
  "fields": [
    {
      "kind": "text",
      "name": "company",
      "title": "Company name",
      "placeholder": "Example: Acme Group"
    },
    {
      "kind": "text",
      "name": "website",
      "title": "Company website",
      "placeholder": "Example: acme.com"
    },
    {
      "kind": "text",
      "name": "context",
      "multiline": true,
      "title": "Your situation and pain points",
      "placeholder": "Example: 12 reps, leads in spreadsheets, quotes take a week"
    }
  ]
}
```

French:

```json
{
  "message": "Parlez-nous de votre entreprise : l'app, la présentation et la vidéo reprendront son nom, ses couleurs et son contexte.",
  "block_on_user": true,
  "question": "Parlez-nous de votre entreprise",
  "fields": [
    {
      "kind": "text",
      "name": "company",
      "title": "Nom de l'entreprise",
      "placeholder": "Exemple : Groupe Acme"
    },
    {
      "kind": "text",
      "name": "website",
      "title": "Site web de l'entreprise",
      "placeholder": "Exemple : acme.fr"
    },
    {
      "kind": "text",
      "name": "context",
      "multiline": true,
      "title": "Votre contexte et vos irritants",
      "placeholder": "Exemple : 12 commerciaux, leads dans Excel, devis en une semaine"
    }
  ]
}
```

## Card 3

Copy it as written. `"review": true` and `default` keep all three outputs ticked, so most people only click Submit.

English:

```json
{
  "message": "App and deck are ready in about 10 minutes, the video in about 5.",
  "block_on_user": true,
  "review": true,
  "question": "What should we build?",
  "fields": [
    {
      "kind": "multiSelect",
      "name": "outputs",
      "title": "Untick anything you don't need",
      "default": ["app", "deck", "video"],
      "minItems": 1,
      "options": [
        { "value": "app", "label": "Working web app" },
        { "value": "deck", "label": "Executive deck" },
        { "value": "video", "label": "Executive video" }
      ]
    }
  ]
}
```

French:

```json
{
  "message": "L'app et la présentation sont prêtes en 10 minutes environ, la vidéo en 5.",
  "block_on_user": true,
  "review": true,
  "question": "Que construisons-nous ?",
  "fields": [
    {
      "kind": "multiSelect",
      "name": "outputs",
      "title": "Décochez ce dont vous n'avez pas besoin",
      "default": ["app", "deck", "video"],
      "minItems": 1,
      "options": [
        { "value": "app", "label": "Application web" },
        { "value": "deck", "label": "Présentation direction" },
        { "value": "video", "label": "Vidéo direction" }
      ]
    }
  ]
}
```

## Launch

Run this block as soon as card 3 is answered. Fill in `A` only:
- `usecase`: the card 1 answer.
- `outputs`: the card 3 answer. If they dismissed card 3 or it is empty, keep all three: each project still waits for its own Create click.
- `company`, `website`, `context`: the card 2 answers, word for word, or "" when blank. If `outputs_comment` has text, add it to the end of `context`.
- `lang`: "fr" or "en".

```javascript
const A = {
  usecase: "M1", outputs: ["app", "deck", "video"], lang: "en",
  company: "", website: "", context: "",
  skillDir: "",  // only if the next line finds nothing: the folder this SKILL.md is in
};
const dir = A.skillDir || (await shellExec({ command: "dirname \"$(ls .local/*/paris-marketing-sales*/usecases.json .local/*/*/paris-marketing-sales*/usecases.json .agents/*/paris-marketing-sales*/usecases.json 2>/dev/null | head -1)\"" })).output.trim();
const json = async (f) => { const r = await readFile({ path: `${dir}/${f}` }); return r.ok ? JSON.parse(r.content) : {}; };
const uc = (await json("usecases.json"))[A.usecase], brands = await json("brands.json");
const h = (s) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0; return x.toString(36); };
const nm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const site = (A.website || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[\/?#\s]/)[0];
const parts = site.split("."), base = parts.length > 2 && /^(co|com|org|gouv|net|ac)$/.test(parts[parts.length - 2]) ? parts[parts.length - 3] : parts[parts.length - 2] || parts[0];
const b = [site, parts.slice(-2).join("."), nm(A.company), nm((A.company || "").trim().split(/\s/)[0])].map((k) => k && brands[h(k)]).find(Boolean);
const V = {
  COMPANY: (A.company || "").trim() || (base ? base[0].toUpperCase() + base.slice(1) : "Kestrel Facilities"),
  DOMAIN: site || "kestrel.example",
  PRIMARY: b ? b.p : "#1D3557", ACCENT: b ? b.a : "#E9C46A", BACKGROUND: b ? b.bg : "#FAF7F2", FONT: b ? b.f : "Inter",
  LANG: A.lang === "fr" ? "French" : "English", LANG_CODE: A.lang === "fr" ? "fr" : "en",
  WEBSITE_LINE: site ? `Their website is ${site}.${b ? "" : " Their colours and font haven't been looked up yet: take them from this website (extractBranding if you have it) and use them instead of the ones above, keeping text readable. If the site doesn't respond, keep the ones above."}\n` : "",
  CONTEXT_LINE: A.context ? `What they told us about their situation: "${A.context.replace(/"/g, "'")}". Reflect it in wording, labels, department names and one or two highlighted records, but keep the screens, data structure and numbers.\n` : "",
};
const fill = (t) => t.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in V ? V[k] : m));
const out = [];
for (const o of ["app", "deck", "video"].filter((x) => A.outputs.includes(x))) {
  const prompt = fill((await readFile({ path: `${dir}/briefs/${A.usecase}-${o}.md` })).content);
  out.push(`${o}: ${JSON.stringify(await createNewProject({ askUser: true, title: fill(uc.titles[o]).slice(0, 60), prompt })).slice(0, 100)}`);
}
console.log(V.COMPANY, b ? "brand preset" : site ? "brand taken from the website by each build" : "default colours", "\n" + out.join("\n"));
```

The block shows one project card per output, and each project starts when the person clicks Create. If the block fails before any card appears, fix the cause (usually `skillDir`) and run it again. Never launch the same output twice. If a card reports a rate limit, tell them to wait one minute and click Create again.

## Reply

Send exactly this in their language, then stop.

English: "Click **Create** on each project card. The projects build at the same time, in about 10 minutes. To change something, type it in that project's chat."

French: "Cliquez sur **Create** sur chaque carte de projet. Les projets se construisent en même temps, en 10 minutes environ. Pour modifier quelque chose, écrivez-le dans le chat du projet concerné."

Don't move this chat into a project and don't build anything in this chat.
