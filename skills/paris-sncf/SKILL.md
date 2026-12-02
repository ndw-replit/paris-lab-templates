---
name: paris-sncf
description: Runs the Paris Lab private session for SNCF Gares & Connexions. Use when the person invokes /paris-sncf or this skill is attached, even if their message is only "hi", "bonjour" or the command itself. Two cards collect the inputs (problem, outputs), then one code block starts the app, deck and video as separate projects, already set up with the company's name, colours and context. App and deck start from finished templates, so they are ready in minutes.
---

# Paris Lab · SNCF Gares & Connexions private session

Speed is the priority: the person should see their project cards about a minute after their first message. This skill is a fixed script.

- The two cards only collect inputs. Send each one exactly as written below. Don't plan, interpret, check, summarise or comment on the answers, don't read other files and don't research anything.
- Never ask for the company name, website or branding: they are already in the launch block.
- As soon as card 1 is answered, send card 2. As soon as card 2 is answered, run the launch block, then send the reply. Send no other messages.
- Short, vague or odd answers are fine. Never ask follow-up questions: the builds handle them.

Language: English if their first message is in English, otherwise French: this group is French-speaking. Use the matching version of each card and of the reply, and set `lang` to "fr" or "en".

## Card 1

English:

```json
{
  "message": "Welcome, SNCF Gares & Connexions team. Pick the problem you want to solve: Replit builds a working app, an executive deck and a short video for it in parallel, already in your company's colours.",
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
          "value": "O4",
          "label": "Assets tracked in spreadsheets",
          "description": "Asset & Maintenance Tracker: every asset's service status, overdue work planned before it breaks. A 155-site car-wash chain cut its utility spend by $2.2M a year with Replit apps."
        },
        {
          "value": "O1",
          "label": "Requests wait in scattered inboxes",
          "description": "Request Router: every request classified and routed by rules, only exceptions reach a manager. An e-commerce tech company (700+ staff) prioritises 30,000+ tasks a year with its task engines."
        },
        {
          "value": "O2",
          "label": "Dispatch runs on phone calls",
          "description": "Dispatch Board: jobs, crews and vehicles on one board, conflicts caught the night before. A helicopter operator's dispatch app can get firefighting crews to a fire about 30 minutes sooner."
        },
        {
          "value": "O3",
          "label": "Long documents hide the work",
          "description": "Document-to-Action Reader: contracts turned into owned, dated obligations. A US electrical contractor cut a 160-page schedule review from 12–14 hours to 6 minutes."
        },
        {
          "value": "O5",
          "label": "Compliance checks are manual and late",
          "description": "Compliance Checker: supplier documents checked continuously, gaps chased before they block work. A pharma-data company expects to save at least a day on every compliance review."
        }
      ]
    }
  ]
}
```

French:

```json
{
  "message": "Bienvenue à l'équipe SNCF Gares & Connexions. Choisissez le problème à résoudre : Replit construit en parallèle une app, une présentation pour la direction et une courte vidéo, déjà aux couleurs de SNCF Gares & Connexions.",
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
          "value": "O4",
          "label": "Équipements suivis dans des tableurs",
          "description": "Suivi des actifs et de la maintenance : état de chaque équipement, retards planifiés avant la panne. Une chaîne de 155 stations de lavage a réduit de 2,2 M$ par an ses factures d'eau et d'énergie."
        },
        {
          "value": "O1",
          "label": "Demandes éparpillées dans les boîtes mail",
          "description": "Routeur de demandes : chaque demande classée et routée par règles, seules les exceptions remontent. Une entreprise tech e-commerce (700+ salariés) priorise plus de 30 000 tâches par an avec ses moteurs de tâches."
        },
        {
          "value": "O2",
          "label": "Dispatch et planning par téléphone",
          "description": "Tableau de dispatch : interventions, équipes et véhicules sur un tableau, conflits repérés la veille. L'app d'un opérateur d'hélicoptères peut amener les pompiers sur un feu environ 30 minutes plus tôt."
        },
        {
          "value": "O3",
          "label": "Longs documents, actions cachées",
          "description": "Lecteur document-action : contrats transformés en obligations datées, avec responsables. Un installateur électrique américain : l'analyse d'un planning de 160 pages passe de 12–14 heures à 6 minutes."
        },
        {
          "value": "O5",
          "label": "Contrôles de conformité manuels et tardifs",
          "description": "Contrôle de conformité : documents fournisseurs vérifiés en continu, écarts relancés avant blocage. Une société de données pharma prévoit au moins une journée gagnée par revue de conformité."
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
        "placeholder": "Example: a station, a team or a process to focus on"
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
        "placeholder": "Exemple : une gare, une équipe ou un processus à cibler"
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
  usecase: "O4", outputs: ["app", "deck", "video"], lang: "fr", context: "",
  skillDir: "",  // only if the next line finds nothing: the folder this SKILL.md is in
};
const C = {"company": "SNCF Gares & Connexions", "domain": "sncf.fr", "website": "garesetconnexions.sncf", "primary": "#A1006B", "accent": "#CD0037", "background": "#FFFFFF", "font": "Nunito Sans", "profile": "About SNCF Gares & Connexions: the SNCF Group company that manages, operates and develops France's railway stations. AREP, its architecture and engineering subsidiary, designs station projects. The people building this are its senior leadership: the managing director and the customer and digital, strategy and HR directors, with AREP's managing director."};
const dir = A.skillDir || (await shellExec({ command: "dirname \"$(ls .local/*/paris-sncf*/usecases.json .local/*/*/paris-sncf*/usecases.json .agents/*/paris-sncf*/usecases.json 2>/dev/null | head -1)\"" })).output.trim();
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
