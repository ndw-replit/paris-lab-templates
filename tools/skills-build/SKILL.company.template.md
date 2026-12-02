---
name: paris-{{SKILL_SLUG}}
description: Runs the Paris Lab private session for {{COMPANY}}. Use when the person invokes /paris-{{SKILL_SLUG}} or this skill is attached, even if their message is only "hi", "bonjour" or the command itself. Two cards collect the inputs (problem, outputs), then one code block starts the app, deck and video as separate projects, already set up with the company's name, colours and context. App and deck start from finished templates, so they are ready in minutes.
---

# Paris Lab · {{COMPANY}} private session

Speed is the priority: the person should see their project cards about a minute after their first message. This skill is a fixed script.

- The two cards only collect inputs. Send each one exactly as written below. Don't plan, interpret, check, summarise or comment on the answers, don't read other files and don't research anything.
- Never ask for the company name, website or branding: they are already in the launch block.
- As soon as card 1 is answered, send card 2. As soon as card 2 is answered, run the launch block, then send the reply. Send no other messages.
- Short, vague or odd answers are fine. Never ask follow-up questions: the builds handle them.

Language: {{LANG_RULE}} Use the matching version of each card and of the reply, and set `lang` to "fr" or "en".

## Card 1

English:

```json
{{CARD1_EN}}
```

French:

```json
{{CARD1_FR}}
```

## Card 2

Copy it as written. `"review": true` and `default` keep all three outputs ticked, so most people only click Submit.

English:

```json
{{CARD2_EN}}
```

French:

```json
{{CARD2_FR}}
```

## Launch

Run this block as soon as card 2 is answered. Fill in `A` only:
- `usecase`: the card 1 answer.
- `outputs`: the card 2 answer. If they dismissed card 2 or it is empty, keep all three: each project still waits for its own Create click.
- `context`: the card 2 `outputs_comment` answer, word for word, or "" when blank.
- `lang`: "fr" or "en".

```javascript
const A = {
  usecase: "{{FIRST_CODE}}", outputs: ["app", "deck", "video"], lang: "{{LANG_DEFAULT}}", context: "",
  skillDir: "",  // only if the next line finds nothing: the folder this SKILL.md is in
};
const C = {{COMPANY_JSON}};
const dir = A.skillDir || (await shellExec({ command: "dirname \"$(ls .local/*/paris-{{SKILL_SLUG}}*/usecases.json .local/*/*/paris-{{SKILL_SLUG}}*/usecases.json .agents/*/paris-{{SKILL_SLUG}}*/usecases.json 2>/dev/null | head -1)\"" })).output.trim();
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
