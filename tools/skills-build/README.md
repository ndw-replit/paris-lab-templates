# Skills build

`build_skills.py` writes the six stream skills and the four private-session company skills in `skills/paris-*/`, and their upload zips in `skills/zips/`. Don't edit those outputs by hand: change the inputs here, rebuild, and commit inputs and outputs together.

```
python3 tools/skills-build/build_skills.py
```

Cards 1 and 2 are generated as exact MessageUser JSON per stream, so the chat agent copies them instead of composing them. It works in a full or sparse clone. It exits with an error and prints `CHECK` lines if a brief contains a banned word (demo, sample, synthetic, mock, fictional, dummy, placeholder) or is longer than 12,000 characters. The zips are reproducible: the same inputs give byte-identical zips.

| Input | What it holds |
| --- | --- |
| `build_skills.py` | The app, deck and video brief text (`APP`, `DECK`, `VIDEO`) and the build steps |
| `SKILL.template.md` | The skill flow: cards 1 to 3, the launch block and the reply |
| `cards.json` | Per use case: card 1 option label (`pick`, 6 words at most, en and fr) and description, short name, one-line summary and customer proof |
| `brands.source.json` | Brand colours and font per registered company, with the website domains, email domains and company names that select it. The build writes them to each stream skill's `brands.json` keyed by a hash, and the company skills use them directly |
| `companies.json` | Per private-session company: the stream it asked for, card 1 order and welcome, language, website, email domain and a short profile with no names or figures. `custom` adds extra card 1 options with a `focus` line. One with `base` reuses that use case's briefs; one without has its own templates in `<stream>/<code>/`, its spec in `prd/`, its case in `cases/` and its entry in `cards.json`, like a stream use case, but isn't added to the stream skill |
| `SKILL.company.template.md` | The company skill flow: card 1 (problem), card 2 (outputs and optional context), the launch block with the company fixed, and the reply |
| `prd/<stream>/<code>/app.md` | The app spec; the build uses its `APP_NAME` |
| `cases/<code>.md` | The deck's business case, which the video brief quotes |

Artifact slugs come from each template's `.replit-artifact/artifact.toml` as committed (kind `web` for apps, `slides` for decks), so commit a template rename before rebuilding.

When several chats work on the lab at once, only one of them runs this build and pushes the zips. The others change inputs or templates, commit them, and leave the rebuild to that one.
