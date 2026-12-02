APP_NAME: Quote & Proposal Generator
PROBLEM: Quotes take weeks of manual pricing and discount negotiation, delaying revenue and risking unapproved concessions such as €18,552 a year on Clinique Serenval.
---
Pages:
1. Overview: date and customer filters; cards for quote count, annual list value, annual discount value and pending approvals; a stacked bar of list price split into net price and discount by quote. Click a card to filter the quote register or start a quote.
2. Quotes: table with customer, version, annual list, discount %, annual net, term, required authority, owner and status; filter by customer, discount band and approval status. A detail drawer has Request, Versions and Output tabs; duplicate a quote, compare versions and open the branded one-page print view with approval status. Only approved versions can export a customer-ready PDF.
3. Quote builder: add services from the locked 2027 list, change quantity, term and discount; line table shows service, unit, quantity, unit price and annual total. Live totals show annual list, annual saving, annual net and full-term net; enter rationale and draft the proposal. Policy panel distinguishes rep authority up to 5%, director authority above 5% through 10%, and CFO authority over 10%. Editing an authorised version clears its authorisation.
4. Approvals: queue with quote, version, discount, required authority, director authorisation, submitter and status; filter by discount band and status. Ines can record director authorisation for the middle band on another maker's quote; Thomas gives final quote approval, including the CFO discount decision above 10%, or rejects. Submission is blocked if a required director authorisation is absent; no customer sending action.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects final quotes at every band; explicitly authorises discounts over 10%; cannot edit pricing.
- Ines Morel, Sales & Marketing Director: creates, edits and submits quotes; records separate 5–10% director discount authorisation only on another maker's version.
- Julien Faure, Sales Executive: creates, edits and submits quotes; can set discounts up to 5% within rep authority and request higher discounts.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one priced quote version; director discount authorisation is a prerequisite where required, not final quote approval.

AI feature: "Draft proposal" writes an editable scope summary and discount rationale from the selected services, customer request and calculated totals. The maker reviews it before submitting the priced version.

Integrations (simulated): Xero (2027 prices), HubSpot (customer requests), Gmail (quote-request emails), DocuSign (approved document handoff status), Replit AI (proposal drafting).

Before you finish, check the preview: Clinique Serenval has 2 sites, 60 HVAC units and 4 inspections; annual list is €154,600 and 12% discount saves €18,552, leaving €136,048; three-year net is €408,144; 5% uses rep authority, 10% needs director authorisation and 12% needs Thomas Petit; unapproved output is visibly marked and cannot export a customer-ready PDF; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== Gmail - shared mailboxes / 2026-11-24 Quote request - Clinique Serenval.txt ===
From: Purchasing <purchasing@kestrel.example>
To: Ines Morel <ines.morel@kestrel.example>
Date: 2026-11-24 09:15
Subject: Quote request – Clinique Serenval

Hello, please quote 24/7 emergency call-out cover for 2 sites, preventive maintenance for 60 HVAC units and 4 electrical safety inspections, as a 3-year contract. We expect at least 12% discount. Purchasing, Clinique Serenval

=== Xero - accounting / Price list 2027.csv ===
service,unit,price_eur
Emergency call-out cover 24/7,site per year,38000
HVAC preventive maintenance,unit per year,1150
Electrical safety inspection,building,2400
Technician hour,hour,78
Energy audit,site,3900

=== Xero - accounting / Discount policy.md ===
# Discount policy
Up to 5%: sales rep. 5–10%: sales director approval. Over 10%: CFO approval.

=== Quote calculation conventions ===
Initial quote: Clinique Serenval, version 1, Draft, maker Julien Faure, term 3 years, discount 12%. Four electrical inspections are included in each annual service schedule. Annual list = 2 × 38000 + 60 × 1150 + 4 × 2400 = 154600. No indexation or tax is included in the three-year comparison. At exactly 5% use rep authority; above 5% through 10% use director authority. Independent final quote approval is required even within rep authority.
