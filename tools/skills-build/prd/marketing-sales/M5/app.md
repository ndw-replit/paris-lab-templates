APP_NAME: Content & SEO Studio
PROBLEM: Content refreshes lag behind search demand, leaving the website down 2,520 visits from September to October and reducing inbound sales opportunities.
---
Pages:
1. Overview: comparison selector Sep → Oct 2026; cards for total visits, net visits lost, percentage change and pages flagged over 20%; grouped bars of visits by page and a ranked drop chart. Click a bar to open the page; change the drop threshold to preview priorities without altering source traffic.
2. Page performance: sortable table with URL, keyword, current rank, Sep visits, Oct visits, delta, delta %, editorial SEO score, owner and refresh status; filter by page type, drop flag, owner and score. A drawer has Traffic, Checklist and Evidence tabs; edit checklist results and an investigation note, assign an owner and open a refresh. The single rank is current, not a rank-change series.
3. Refresh editor: choose article or landing page; edit target keyword, title, description, headings, body and FAQ; preview the formatted page beside its traffic and checklist. Save versions and submit; approval drawer compares versions and approves or rejects. Diagnosis text must distinguish a hypothesis from a measured cause; no live publishing action.
4. Editorial planner: board columns Backlog, Draft, Submitted, Approved with a calendar toggle; cards show URL, owner, due date, loss and approval status. Filter by owner and format, assign or reschedule a refresh, create a new draft from Backlog and export an approved content pack. Status changes follow the review actions rather than free dragging into Approved.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Ines Morel, Sales & Marketing Director: approves or rejects refreshes; views performance and exports approved content packs.
- Camille Roux, Content Manager: creates, edits and submits refreshes; assigns owners and dates; edits editorial checklists.
- Julien Faure, SEO Specialist: investigates traffic losses, edits checklist results and hypotheses, drafts and submits refreshes.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one article or landing-page refresh version for a website URL.

AI feature: "Draft refresh" writes an editable title, description, structured body and short FAQ for the selected page's keyword, using its editorial checklist and traffic facts. A person checks technical claims and submits the edited version.

Integrations (simulated): HubSpot (website page inventory), Google Analytics (page visits), Google Search Console (current keyword ranks), Microsoft 365 (editorial calendar), Replit AI (content-refresh drafting).

Before you finish, check the preview: total visits move from 8,000 to 5,480, a net loss of 2,520 or 31.5%; exactly three pages exceed a 20% drop; boiler error codes loses 1,300 visits, HVAC maintenance 700 and school heating costs 480; emergency loses 50 while energy audit gains 10 and neither is flagged; checking one additional editorial criterion raises the score by 20 without changing traffic or rank; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Website pages and SEO.csv ===
page,keyword,rank,visits_sep,visits_oct
/services/hvac-maintenance,hvac maintenance lyon,3,2100,1400
/services/emergency,emergency electrician lyon,5,1800,1750
/blog/school-heating-costs,school heating costs,8,900,420
/services/energy-audit,energy audit business,12,600,610
/blog/boiler-error-codes,boiler error codes,4,2600,1300

=== Editorial review register ===
Editorial SEO score is an internal checklist, not a search-engine metric: 20 points each for keyword in title, useful description, structured headings, FAQ and internal links. Values below are editorial assessments for review; traffic data does not establish why a page lost visits.
page,title,description,headings,faq,links,hypothesis,proposed_fix
/services/hvac-maintenance,yes,no,yes,no,yes,Offer may lack clarity,Refresh offer and add FAQ
/services/emergency,yes,yes,yes,no,yes,Small change needs monitoring,Review again next month
/blog/school-heating-costs,yes,no,yes,no,no,Cost guidance may be dated,Refresh cost guidance and links
/services/energy-audit,yes,yes,yes,no,yes,Traffic stable,Monitor
/blog/boiler-error-codes,yes,no,no,no,yes,Troubleshooting may lack structure,Restructure headings and add safe troubleshooting FAQ
Initial scores in row order: 60,80,40,80,40. Three flagged pages begin in Backlog with no approved refresh; owner Camille Roux; due date 2026-11-30. Unsafe electrical or boiler repair instructions must not appear in the content.
