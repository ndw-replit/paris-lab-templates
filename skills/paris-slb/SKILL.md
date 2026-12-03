---
name: paris-slb
description: Runs the Paris Lab private session for SLB. Use when the person invokes /paris-slb or this skill is attached, even if their message is only "hi", "bonjour" or the command itself. Two cards collect the inputs (problem, outputs), then one code block starts the app, deck and video as separate projects, already set up with the company's name, colours and context. App and deck start from finished templates, so they are ready in minutes.
---

# Paris Lab · SLB private session

Speed is the priority: the person should see their project cards about a minute after their first message. This skill is a fixed script.

- The two cards only collect inputs. Send each one exactly as written below. Don't plan, interpret, check, summarise or comment on the answers, don't read other files and don't research anything.
- Never ask for the company name, website or branding: they are already in the launch block.
- As soon as card 1 is answered, send card 2. As soon as card 2 is answered, run the launch block, then send the reply. Send no other messages.
- Short, vague or odd answers are fine. Never ask follow-up questions: the builds handle them.

Language: French if their first message is in French, otherwise English. Use the matching version of each card and of the reply, and set `lang` to "fr" or "en".

## Card 1

English:

```json
{
  "message": "Welcome, SLB team. Here are the four workforce topics you asked us to cover, plus the onboarding app this session is named after. Pick one: Replit builds a working app, an executive deck and a short video for it in parallel, already in SLB's colours.",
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
          "value": "S1",
          "label": "Forecast headcount from business activity",
          "description": "Workforce Forecast: the headcount and skills each site needs from planned activity, compared with today's team."
        },
        {
          "value": "S2",
          "label": "Close skills gaps: training or experience",
          "description": "Skills Gap Tracker: required versus current capability by role, and whether training or field experience closes each gap."
        },
        {
          "value": "S3",
          "label": "Redeploy people before hiring",
          "description": "Internal Talent Match: existing people scored against an open role, so a move or a shared assignment comes before a new hire."
        },
        {
          "value": "S4",
          "label": "Optimise workforce cost and pay",
          "description": "Workforce Cost Planner: the lowest-cost mix of hiring, training, redeploying and contractors for each staffing need, within senior-cover and in-country limits."
        },
        {
          "value": "H1",
          "label": "New hires chase information for days",
          "description": "Onboarding Hub: every starter's checklist, buddy and training ready before day one. A luxury hotel group is building its procedures platform for 40+ hotels on Replit."
        }
      ]
    }
  ]
}
```

French:

```json
{
  "message": "Bienvenue à l'équipe SLB. Voici les quatre sujets que vous nous avez demandés, plus l'app d'intégration qui donne son nom à cette session. Choisissez-en un : Replit construit en parallèle une app, une présentation pour la direction et une courte vidéo, déjà aux couleurs de SLB.",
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
          "value": "S1",
          "label": "Prévoir les effectifs selon l'activité",
          "description": "Prévision des effectifs : les effectifs et compétences nécessaires par site selon l'activité prévue, comparés à l'équipe actuelle."
        },
        {
          "value": "S2",
          "label": "Combler les écarts de compétences",
          "description": "Suivi des écarts de compétences : exigences et capacités actuelles par poste, et si la formation ou l'expérience terrain comble chaque écart."
        },
        {
          "value": "S3",
          "label": "Redéployer avant de recruter",
          "description": "Mobilité interne : les collaborateurs existants évalués pour un poste ouvert, pour qu'une mobilité ou un partage passe avant un recrutement."
        },
        {
          "value": "S4",
          "label": "Optimiser coûts et rémunérations",
          "description": "Pilotage des coûts des effectifs : la combinaison la moins coûteuse entre recrutement, formation, redéploiement et prestataires pour chaque besoin, dans les limites d'encadrement senior et de présence locale."
        },
        {
          "value": "H1",
          "label": "Nouveaux arrivants perdus la première semaine",
          "description": "Hub d'intégration : checklist, parrain et formations prêts avant le premier jour. Un groupe hôtelier de luxe construit sur Replit sa plateforme de procédures pour plus de 40 hôtels."
        }
      ]
    }
  ]
}
```

## Card 2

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
      "default": [
        "app",
        "deck",
        "video"
      ],
      "minItems": 1,
      "options": [
        {
          "value": "app",
          "label": "Working web app"
        },
        {
          "value": "deck",
          "label": "Executive deck"
        },
        {
          "value": "video",
          "label": "Executive video"
        }
      ],
      "comment": {
        "title": "Anything specific to your team? (optional)",
        "placeholder": "Example: the region, site or role to focus on"
      }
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
      "default": [
        "app",
        "deck",
        "video"
      ],
      "minItems": 1,
      "options": [
        {
          "value": "app",
          "label": "Application web"
        },
        {
          "value": "deck",
          "label": "Présentation direction"
        },
        {
          "value": "video",
          "label": "Vidéo direction"
        }
      ],
      "comment": {
        "title": "Un point précis pour votre équipe ? (facultatif)",
        "placeholder": "Exemple : la région, le site ou le métier à cibler"
      }
    }
  ]
}
```

## Launch

Run this block as soon as card 2 is answered. Fill in `A` only:
- `usecase`: the card 1 answer.
- `outputs`: the card 2 answer. If they dismissed card 2 or it is empty, keep all three: each project still waits for its own Create click.
- `context`: the card 2 `outputs_comment` answer, word for word, or "" when blank.
- `lang`: "fr" or "en".

```javascript
const A = {
  usecase: "S1", outputs: ["app", "deck", "video"], lang: "en", context: "",
  skillDir: "",  // only if the next line finds nothing: the folder this SKILL.md is in
};
const C = {"company": "SLB", "domain": "slb.com", "website": "slb.com", "primary": "#0014DC", "accent": "#1D4F76", "background": "#FFFFFF", "font": "Outfit", "profile": "About SLB (formerly Schlumberger): a global technology company for the energy industry, with field operations and people in many countries. The people building this run workforce planning, learning and competency, compensation and benefits, business performance and SLB's AI Lab."};
const dir = A.skillDir || (await shellExec({ command: "dirname \"$(ls .local/*/paris-slb*/usecases.json .local/*/*/paris-slb*/usecases.json .agents/*/paris-slb*/usecases.json 2>/dev/null | head -1)\"" })).output.trim();
const uc = JSON.parse((await readFile({ path: `${dir}/usecases.json` })).content)[A.usecase];
const told = (A.context || "").trim();
const V = {
  COMPANY: C.company, DOMAIN: C.domain,
  PRIMARY: C.primary, ACCENT: C.accent, BACKGROUND: C.background, FONT: C.font,
  LANG: A.lang === "fr" ? "French" : "English", LANG_CODE: A.lang === "fr" ? "fr" : "en",
  WEBSITE_LINE: `Their website is ${C.website}.\n`,
  CONTEXT_LINE: [C.profile, uc.focus, told && `What they told us about their situation: "${told.replace(/"/g, "'")}".`,
    "Reflect this in wording, labels, department names and one or two highlighted records, but keep the screens, data structure and numbers."].filter(Boolean).join(" ") + "\n",
};
const fill = (t) => t.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in V ? V[k] : m));
const out = [];
for (const o of ["app", "deck", "video"].filter((x) => A.outputs.includes(x))) {
  const prompt = fill((await readFile({ path: `${dir}/briefs/${A.usecase}-${o}.md` })).content);
  out.push(`${o}: ${JSON.stringify(await createNewProject({ askUser: true, title: fill(uc.titles[o]).slice(0, 60), prompt })).slice(0, 100)}`);
}
console.log(V.COMPANY, "\n" + out.join("\n"));
```

The block shows one project card per output, and each project starts when the person clicks Create. If the block fails before any card appears, fix the cause (usually `skillDir`) and run it again. Never launch the same output twice. If a card reports a rate limit, tell them to wait one minute and click Create again.

## Reply

Send exactly this in their language, then stop.

English: "Click **Create** on each project card. The projects build at the same time, in about 10 minutes. To change something, type it in that project's chat."

French: "Cliquez sur **Create** sur chaque carte de projet. Les projets se construisent en même temps, en 10 minutes environ. Pour modifier quelque chose, écrivez-le dans le chat du projet concerné."

Don't move this chat into a project and don't build anything in this chat.
