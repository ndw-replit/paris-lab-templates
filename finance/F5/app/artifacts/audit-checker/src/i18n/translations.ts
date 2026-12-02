import { createContext, useCallback, useContext } from "react";
import type { Language } from "@/lib/types";

const en = {
  nav: { overview: "Overview", lines: "Lines & evidence", review: "Review queue", audit: "Audit trail", admin: "Admin", collapse: "Collapse", expand: "Expand", workspace: "Compliance workspace" },
  common: {
    search: "Search lines, reviews, receipts", searchShort: "Search", noResults: "Nothing matches that search.", cancel: "Cancel", close: "Close", save: "Save", all: "All", clearFilters: "Clear filters", export: "Export CSV", open: "Open", actions: "Actions", lines: "Lines", reviews: "Reviews", receipts: "Receipts", none: "None", retry: "Retry", yes: "Yes", no: "No", from: "From", to: "To", of: "of", rows: "rows", by: "by", today: "Today",
  },
  header: { notifications: "Notifications", markAllRead: "Mark all read", noNotifications: "You are all caught up.", switchPerson: "Acting as", language: "Language", resetWorkspace: "Reset workspace", resetTitle: "Reset the workspace?", resetBody: "Every review, evidence item, check run, integration status and notification returns to its starting state. A reset entry is then added to the audit trail.", resetConfirm: "Reset workspace", unread: "{n} unread" },
  toast: {
    roleSwitched: "Now acting as {name}", roleSwitchedBody: "{role}. Permissions updated.", reset: "Workspace reset", resetBody: "Starting data restored and logged.", draftSaved: "Draft saved", draftSavedBody: "{id} is saved as a draft.", submitted: "Submitted for approval", submittedBody: "{id} is waiting for the CFO.", approved: "Decision approved", approvedBody: "{id} approved. The source line is unchanged.", rejected: "Review rejected", rejectedBody: "{id} returned to the author with your reason.", evidence: "Evidence attached", evidenceBody: "{name} added to {id}.", checks: "Checks complete", checksBody: "{lines} lines, {evals} evaluations, {exceptions} exceptions.", refreshed: "{name} refreshed", refreshedBody: "Last sync updated.", exported: "Export ready", exportedBody: "{n} rows downloaded as CSV.", aiDone: "AI draft ready", aiDoneBody: "Check and edit the note before saving.", disposition: "Proposed action set", dispositionBody: "{id}: {action}.", nothingChanged: "No changes to save",
  },
  status: { not_started: "Not started", draft: "Draft", submitted: "Submitted", approved: "Approved", rejected: "Rejected" },
  disposition: { hold: "Hold", request_evidence: "Request evidence", propose_correction: "Propose correction", clear_with_evidence: "Clear with evidence" },
  outcome: { pass: "Pass", fail: "Fail", na: "Not applicable" },
  roles: { cfo: "CFO", hr_lead: "HR & Talent Lead", expense_accountant: "Expense Accountant", internal_audit: "Internal Audit" },
  domain: { payroll: "Payroll", expense: "Expense" },
  type: { expense: "Expense", payroll: "Payroll" },
  category: { hotel: "Hotel", meal: "Meal", train: "Train", fuel: "Fuel", overtime: "Overtime" },
  receipt: { yes: "Yes", no: "No", "n/a": "n/a" },
  period: { "2026-10": "October 2026", "2026-11": "November 2026" },
  periodStatus: { closed: "Closed", in_review: "In review", open: "Open" },
  rules: {
    R1: { name: "Hotel nightly cap", text: "Hotels: at most EUR 160 a night (EUR 210 in Paris)." },
    R2: { name: "Weekend overtime approval", text: "Weekend overtime needs a manager approval reference." },
    R3: { name: "Duplicate receipt", text: "The same receipt can be claimed only once." },
    R4: { name: "No alcohol", text: "Alcohol is never reimbursed." },
    R5: { name: "Receipt required", text: "Every claim over EUR 25 needs a receipt." },
    R6: { name: "Meal per-person cap", text: "Meals: at most EUR 35 per person." },
  },
  ruleResult: {
    R1: { pass: "EUR {amount} a night in {city} is within the EUR {cap} cap.", fail: "EUR {amount} a night in {city} is EUR {over} over the EUR {cap} cap.", na: "Not a hotel line." },
    R2: { pass: "Weekend overtime approved under reference {ref}.", fail: "Weekend overtime of EUR {amount} has no manager approval reference.", na: "Not an overtime line.", weekday: "Weekday overtime: no approval reference needed." },
    R3: { pass: "Receipt {receipt} is claimed only once (this is the first claim).", fail: "Receipt {receipt} was already claimed on line {original}; this EUR {amount} claim repeats it.", na: "No receipt document to match." },
    R4: { pass: "No alcohol found in the claim.", fail: "The note \"{note}\" shows alcohol on a EUR {amount} claim.", na: "Not an expense line." },
    R5: { pass: "Receipt attached for a claim over EUR {threshold}.", fail: "EUR {amount} claimed without a receipt (required over EUR {threshold}).", na: "Not an expense line.", under: "EUR {threshold} or less: no receipt needed." },
    R6: { pass: "EUR {perPerson} per person, within the EUR {cap} cap.", fail: "EUR {perPerson} per person is EUR {over} over the EUR {cap} cap.", na: "Not a meal line." },
  },
  perm: {
    readOnly: "Internal Audit has read-only access.",
    roleCannot: "Your role cannot perform this action.",
    payrollOnly: "You can only act on payroll reviews.",
    expenseOnly: "You can only act on expense reviews.",
    sod: "Segregation of duties blocks this: you created or last edited this review, so someone else must decide it.",
    notEditable: "Submitted or approved reviews cannot be edited.",
    notSubmitted: "Only submitted reviews can be decided.",
    notDraft: "Save the review as a draft first.",
    needsEvidence: "Attach evidence before clearing with evidence.",
    needsNote: "Write a review note first.",
    needsDisposition: "Choose a proposed action first.",
  },
  notifications: {
    review_submitted: "{user} submitted the review of {lineId} for approval.",
    review_approved: "{user} approved the review of {lineId}.",
    checks_completed: "Checks completed: {lines} lines, {exceptions} exceptions.",
    integration_warning: "{system}: no receipt document for {lineId}.",
    evidence_requested: "{user} requested evidence for {lineId}.",
  },
  integrations: {
    scope: { xero: "Expense lines", workday: "Payroll lines", microsoft365: "Receipts", replit_ai: "Review notes" },
    warning: { missingReceipt: "No receipt document found for {lineId} (EUR {amount})." },
    status: { connected: "Connected", syncing: "Syncing", warning: "Warning" },
    refresh: "Refresh", lastSync: "Last sync", records: "Records synced", simulated: "Refresh re-reads the connector status; source lines are never changed.",
  },
  audit: {
    actions: { create: "Created", edit: "Edited", ai_draft: "AI draft", submit: "Submitted", approve: "Approved", reject: "Rejected", attach_evidence: "Evidence attached", run_checks: "Checks run", role_switch: "Role switched", integration_refresh: "Integration refreshed", export: "Exported", reset: "Workspace reset" },
    fields: { status: "Status", disposition: "Proposed action", note: "Note", proposedRecoverableEur: "Recoverable (EUR)", role: "Role", user: "Person", lastSync: "Last sync", evidence: "Evidence", rejectionReason: "Rejection reason", exceptions: "Exceptions" },
    recordTypes: { review: "Review", line: "Line", run: "Check run", integration: "Integration", user: "Person", workspace: "Workspace", report: "Report" },
    title: "Audit trail", subtitle: "Every change, who made it, in which role, and what it was before.", appendOnly: "Append-only. Entries cannot be edited or deleted, including by administrators.",
    col: { at: "Timestamp", person: "Person", role: "Role", action: "Action", record: "Record", change: "Before → after" },
    allActions: "All actions", allPeople: "All people", empty: "No entries match these filters.", entries: "{n} entries",
  },
  overview: {
    title: "Overview", subtitle: "Six policy rules over every payroll and expense line for the period.", runChecks: "Run checks", running: "Evaluating {n} lines…",
    kpiLines: "Lines checked", kpiRules: "Policy rules", kpiExceptions: "Exceptions", kpiProgress: "Review progress", decided: "decided", linesSub: "{p} payroll · {e} expense", rulesSub: "{n} evaluations per run", exceptionsSub: "{pct}% of lines flagged",
    byRule: "Exceptions by rule", byRuleSub: "Click a rule to see its lines.", latestRun: "Latest run", coverage: "Coverage", evaluations: "evaluations", evaluationsLabel: "Rule evaluations", ranBy: "Run by", history: "Run history",
    value: "Value at stake", gross: "Gross flagged", grossSub: "Sum of exception line amounts", proposed: "Proposed recoverable", proposedSub: "Pending decision", confirmed: "Confirmed recoverable", confirmedSub: "Approved corrections only",
    activity: "Recent activity", noRun: "No check run for this period yet.", emptyTitle: "November 2026 is still open", emptyBody: "No payroll or expense lines have been received for this period yet. Lines arrive from Xero and Workday when the month closes.", viewOctober: "Go to October 2026",
  },
  lines: {
    title: "Lines & evidence", subtitle: "Source lines as received, with every rule result.", employee: "Employee", allEmployees: "All employees", category: "Category", rule: "Rule", allRules: "All rules", exceptionsOnly: "Exceptions only", showing: "{n} of {total} lines", empty: "No lines match these filters.",
    col: { line: "Line", employee: "Employee", type: "Type", category: "Category", amount: "Amount", date: "Date", receipt: "Receipt", approval: "Approval ref", failed: "Failed rule", status: "Review" },
    passed: "Passed",
  },
  drawer: {
    source: "Source", rules: "Rule results", review: "Review", sourceTitle: "Source fields", sourceHint: "Exactly as received from the export. These fields are never modified.", context: "Matched context", contextHint: "Matched from connected systems, kept separate from the source.",
    site: "Site", system: "Source system", receiptDoc: "Receipt document (Microsoft 365)", stayCity: "Hotel stay city", attendees: "Meal attendees", duplicateOf: "Repeats receipt {receipt} of original line {original}.", openOriginal: "Open {id}", reclaimedBy: "{other} re-claims receipt {receipt}. This line is the original claim and is not flagged.", openLine: "Open {id}",
    field: { line_id: "Line ID", employee: "Employee", type: "Type", category: "Category", amount_eur: "Amount (EUR)", date: "Date", receipt: "Receipt", approval_ref: "Approval reference", note: "Note" },
    empty: "(empty)", cleanTitle: "All applicable rules passed", cleanBody: "This line has no exception, so there is nothing to review. Rule results are on the Rule results tab.",
    evidence: "Evidence", attach: "Attach evidence", noEvidence: "No evidence yet.", syncedFrom: "Synced from {source}", addedBy: "Added by {name}",
    disposition: "Proposed action", chooseDisposition: "Choose an action", note: "Review note", notePh: "Explain what the check found and what you propose.", recoverable: "Proposed recoverable (EUR)", aiDraft: "Draft review note", aiDrafting: "Drafting…", aiLabel: "AI draft: check the wording and figures before saving.", aiModel: "Model {model}", aiError: "The AI draft failed: {msg}", aiUnknownError: "No answer from the AI service.",
    saveDraft: "Save draft", submit: "Submit for approval", approve: "Approve", reject: "Reject", history: "Status history", noHistory: "No activity yet.",
    sodTitle: "Segregation of duties", sodBody: "You created or last edited this review, so you cannot approve or reject it. Another person (the CFO) must decide it.",
    rejectedNote: "Rejected: {reason}", decidedBy: "Decided by {name} on {at}", submittedBy: "Submitted by {name} on {at}", owner: "Owner: {name}", readOnly: "You are viewing this review read-only.",
  },
  evidenceForm: { title: "Attach evidence", file: "File", kind: "Kind", description: "Description", descPh: "What does this document show?", attach: "Attach", chooseFile: "Choose a file", kinds: { receipt: "Receipt", folio: "Hotel folio", approval: "Approval", timesheet: "Timesheet", email: "Email", statement: "Statement", note: "Note" }, sources: { microsoft365: "Microsoft 365", workday: "Workday", xero: "Xero", reviewer: "Reviewer" } },
  decision: {
    approveTitle: "Approve review {id}?", approveBody: "Approval records the review decision only. It does not change the payroll or expense line, its source fields, or any payment.", approveConfirm: "Approve decision",
    rejectTitle: "Reject review {id}", rejectBody: "The review goes back to its author. A reason is required and is kept in the audit trail.", reason: "Reason", reasonPh: "What needs to change?", rejectConfirm: "Reject review",
    correctionTitle: "Propose correction for {id}", correctionBody: "Enter the amount to recover. The decision still needs CFO approval.", amount: "Recoverable amount (EUR)", confirm: "Propose correction",
  },
  queue: {
    title: "Review queue", subtitle: "Exceptions from the latest run, with maker-checker decisions.", allStatuses: "All statuses", allDomains: "All domains", empty: "No exceptions match these filters.", emptyPeriod: "No exceptions for this period.",
    col: { exception: "Exception", employee: "Employee", rule: "Rule", evidence: "Evidence", action: "Proposed action", author: "Author", status: "Status", amount: "Amount" },
    gross: "Gross flagged", proposed: "Proposed recoverable", confirmed: "Confirmed recoverable", details: "Open details", setAction: "Set proposed action",
  },
  admin: {
    title: "Admin", subtitle: "Connected systems and who can do what.", integrations: "Integrations", roles: "Roles & permissions", matrix: "Permission matrix", people: "People", action: "Action",
    scope: { all: "All", payroll: "Payroll only", expense: "Expense only", none: "Not permitted" },
    actions: { run_checks: "Run checks", create_review: "Create review", edit_review: "Edit review", ai_draft: "AI review-note draft", attach_evidence: "Attach evidence", submit_review: "Submit for approval", approve_review: "Approve review", reject_review: "Reject review", export_report: "Export exception report", export_audit: "Export audit trail", refresh_integration: "Refresh integration", reset_workspace: "Reset workspace" },
    current: "Current",
  },
  notFound: { title: "Page not found", body: "This page does not exist in the workspace.", back: "Back to overview" },
};

type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

const fr: DeepString<typeof en> = {
  nav: { overview: "Vue d'ensemble", lines: "Lignes et justificatifs", review: "File de revue", audit: "Piste d'audit", admin: "Administration", collapse: "Réduire", expand: "Déplier", workspace: "Espace conformité" },
  common: {
    search: "Rechercher lignes, revues, reçus", searchShort: "Rechercher", noResults: "Aucun résultat.", cancel: "Annuler", close: "Fermer", save: "Enregistrer", all: "Tous", clearFilters: "Effacer les filtres", export: "Exporter CSV", open: "Ouvrir", actions: "Actions", lines: "Lignes", reviews: "Revues", receipts: "Reçus", none: "Aucun", retry: "Réessayer", yes: "Oui", no: "Non", from: "Du", to: "Au", of: "sur", rows: "lignes", by: "par", today: "Aujourd'hui",
  },
  header: { notifications: "Notifications", markAllRead: "Tout marquer comme lu", noNotifications: "Vous êtes à jour.", switchPerson: "Agir en tant que", language: "Langue", resetWorkspace: "Réinitialiser l'espace", resetTitle: "Réinitialiser l'espace ?", resetBody: "Revues, justificatifs, contrôles, statuts d'intégration et notifications reviennent à leur état initial. Une entrée de réinitialisation est ensuite ajoutée à la piste d'audit.", resetConfirm: "Réinitialiser", unread: "{n} non lues" },
  toast: {
    roleSwitched: "Vous agissez en tant que {name}", roleSwitchedBody: "{role}. Droits mis à jour.", reset: "Espace réinitialisé", resetBody: "Données initiales restaurées et tracées.", draftSaved: "Brouillon enregistré", draftSavedBody: "{id} est enregistrée en brouillon.", submitted: "Soumise pour approbation", submittedBody: "{id} attend le DAF.", approved: "Décision approuvée", approvedBody: "{id} approuvée. La ligne source reste inchangée.", rejected: "Revue rejetée", rejectedBody: "{id} renvoyée à son auteur avec votre motif.", evidence: "Justificatif ajouté", evidenceBody: "{name} ajouté à {id}.", checks: "Contrôles terminés", checksBody: "{lines} lignes, {evals} évaluations, {exceptions} exceptions.", refreshed: "{name} actualisé", refreshedBody: "Dernière synchronisation mise à jour.", exported: "Export prêt", exportedBody: "{n} lignes téléchargées en CSV.", aiDone: "Brouillon IA prêt", aiDoneBody: "Vérifiez et modifiez la note avant d'enregistrer.", disposition: "Action proposée définie", dispositionBody: "{id} : {action}.", nothingChanged: "Aucune modification à enregistrer",
  },
  status: { not_started: "Non commencée", draft: "Brouillon", submitted: "Soumise", approved: "Approuvée", rejected: "Rejetée" },
  disposition: { hold: "Suspendre", request_evidence: "Demander un justificatif", propose_correction: "Proposer une correction", clear_with_evidence: "Lever avec justificatif" },
  outcome: { pass: "Conforme", fail: "Non conforme", na: "Non applicable" },
  roles: { cfo: "DAF", hr_lead: "Responsable RH & Talents", expense_accountant: "Comptable notes de frais", internal_audit: "Audit interne" },
  domain: { payroll: "Paie", expense: "Notes de frais" },
  type: { expense: "Note de frais", payroll: "Paie" },
  category: { hotel: "Hôtel", meal: "Repas", train: "Train", fuel: "Carburant", overtime: "Heures sup." },
  receipt: { yes: "Oui", no: "Non", "n/a": "s.o." },
  period: { "2026-10": "Octobre 2026", "2026-11": "Novembre 2026" },
  periodStatus: { closed: "Clôturée", in_review: "En revue", open: "Ouverte" },
  rules: {
    R1: { name: "Plafond hôtel par nuit", text: "Hôtels : 160 EUR maximum par nuit (210 EUR à Paris)." },
    R2: { name: "Approbation heures sup. week-end", text: "Les heures supplémentaires du week-end exigent une référence d'approbation du manager." },
    R3: { name: "Reçu en double", text: "Un même reçu ne peut être remboursé qu'une seule fois." },
    R4: { name: "Pas d'alcool", text: "L'alcool n'est jamais remboursé." },
    R5: { name: "Reçu obligatoire", text: "Toute dépense de plus de 25 EUR exige un reçu." },
    R6: { name: "Plafond repas par personne", text: "Repas : 35 EUR maximum par personne." },
  },
  ruleResult: {
    R1: { pass: "{amount} EUR la nuit à {city}, dans le plafond de {cap} EUR.", fail: "{amount} EUR la nuit à {city}, soit {over} EUR au-dessus du plafond de {cap} EUR.", na: "Pas une ligne d'hôtel." },
    R2: { pass: "Heures sup. du week-end approuvées sous la référence {ref}.", fail: "Heures sup. du week-end de {amount} EUR sans référence d'approbation du manager.", na: "Pas une ligne d'heures supplémentaires.", weekday: "Heures sup. en semaine : aucune référence requise." },
    R3: { pass: "Le reçu {receipt} n'est réclamé qu'une fois (première demande).", fail: "Le reçu {receipt} a déjà été réclamé sur la ligne {original} ; cette demande de {amount} EUR le répète.", na: "Aucun reçu à rapprocher." },
    R4: { pass: "Aucun alcool détecté.", fail: "La note « {note} » indique de l'alcool sur une dépense de {amount} EUR.", na: "Pas une note de frais." },
    R5: { pass: "Reçu joint pour une dépense de plus de {threshold} EUR.", fail: "{amount} EUR réclamés sans reçu (obligatoire au-delà de {threshold} EUR).", na: "Pas une note de frais.", under: "{threshold} EUR ou moins : pas de reçu requis." },
    R6: { pass: "{perPerson} EUR par personne, dans le plafond de {cap} EUR.", fail: "{perPerson} EUR par personne, soit {over} EUR au-dessus du plafond de {cap} EUR.", na: "Pas une ligne de repas." },
  },
  perm: {
    readOnly: "L'audit interne a un accès en lecture seule.",
    roleCannot: "Votre rôle ne permet pas cette action.",
    payrollOnly: "Vous ne pouvez agir que sur les revues de paie.",
    expenseOnly: "Vous ne pouvez agir que sur les revues de notes de frais.",
    sod: "La séparation des tâches l'interdit : vous avez créé ou modifié en dernier cette revue, une autre personne doit décider.",
    notEditable: "Une revue soumise ou approuvée ne peut plus être modifiée.",
    notSubmitted: "Seules les revues soumises peuvent être décidées.",
    notDraft: "Enregistrez d'abord la revue en brouillon.",
    needsEvidence: "Joignez un justificatif avant de lever avec justificatif.",
    needsNote: "Rédigez d'abord une note de revue.",
    needsDisposition: "Choisissez d'abord une action proposée.",
  },
  notifications: {
    review_submitted: "{user} a soumis la revue de {lineId} pour approbation.",
    review_approved: "{user} a approuvé la revue de {lineId}.",
    checks_completed: "Contrôles terminés : {lines} lignes, {exceptions} exceptions.",
    integration_warning: "{system} : aucun reçu pour {lineId}.",
    evidence_requested: "{user} a demandé un justificatif pour {lineId}.",
  },
  integrations: {
    scope: { xero: "Lignes de notes de frais", workday: "Lignes de paie", microsoft365: "Reçus", replit_ai: "Notes de revue" },
    warning: { missingReceipt: "Aucun reçu trouvé pour {lineId} ({amount} EUR)." },
    status: { connected: "Connecté", syncing: "Synchronisation", warning: "Alerte" },
    refresh: "Actualiser", lastSync: "Dernière synchro", records: "Enregistrements", simulated: "L'actualisation relit l'état du connecteur ; les lignes sources ne sont jamais modifiées.",
  },
  audit: {
    actions: { create: "Création", edit: "Modification", ai_draft: "Brouillon IA", submit: "Soumission", approve: "Approbation", reject: "Rejet", attach_evidence: "Justificatif ajouté", run_checks: "Contrôles lancés", role_switch: "Changement de rôle", integration_refresh: "Intégration actualisée", export: "Export", reset: "Réinitialisation" },
    fields: { status: "Statut", disposition: "Action proposée", note: "Note", proposedRecoverableEur: "Récupérable (EUR)", role: "Rôle", user: "Personne", lastSync: "Dernière synchro", evidence: "Justificatif", rejectionReason: "Motif de rejet", exceptions: "Exceptions" },
    recordTypes: { review: "Revue", line: "Ligne", run: "Contrôle", integration: "Intégration", user: "Personne", workspace: "Espace", report: "Rapport" },
    title: "Piste d'audit", subtitle: "Chaque modification, son auteur, son rôle et la valeur précédente.", appendOnly: "Ajout seul. Les entrées ne peuvent être ni modifiées ni supprimées, y compris par les administrateurs.",
    col: { at: "Horodatage", person: "Personne", role: "Rôle", action: "Action", record: "Enregistrement", change: "Avant → après" },
    allActions: "Toutes les actions", allPeople: "Toutes les personnes", empty: "Aucune entrée ne correspond.", entries: "{n} entrées",
  },
  overview: {
    title: "Vue d'ensemble", subtitle: "Six règles appliquées à chaque ligne de paie et de notes de frais de la période.", runChecks: "Lancer les contrôles", running: "Évaluation de {n} lignes…",
    kpiLines: "Lignes contrôlées", kpiRules: "Règles", kpiExceptions: "Exceptions", kpiProgress: "Avancement des revues", decided: "décidées", linesSub: "{p} paie · {e} notes de frais", rulesSub: "{n} évaluations par contrôle", exceptionsSub: "{pct} % des lignes signalées",
    byRule: "Exceptions par règle", byRuleSub: "Cliquez sur une règle pour voir ses lignes.", latestRun: "Dernier contrôle", coverage: "Couverture", evaluations: "évaluations", evaluationsLabel: "Évaluations de règles", ranBy: "Lancé par", history: "Historique",
    value: "Montants en jeu", gross: "Montant brut signalé", grossSub: "Somme des lignes en exception", proposed: "Récupérable proposé", proposedSub: "En attente de décision", confirmed: "Récupérable confirmé", confirmedSub: "Corrections approuvées uniquement",
    activity: "Activité récente", noRun: "Aucun contrôle pour cette période.", emptyTitle: "Novembre 2026 est encore ouvert", emptyBody: "Aucune ligne de paie ou de notes de frais n'a encore été reçue pour cette période. Les lignes arrivent de Xero et Workday à la clôture du mois.", viewOctober: "Aller à octobre 2026",
  },
  lines: {
    title: "Lignes et justificatifs", subtitle: "Lignes sources telles que reçues, avec chaque résultat de règle.", employee: "Salarié", allEmployees: "Tous les salariés", category: "Catégorie", rule: "Règle", allRules: "Toutes les règles", exceptionsOnly: "Exceptions uniquement", showing: "{n} sur {total} lignes", empty: "Aucune ligne ne correspond.",
    col: { line: "Ligne", employee: "Salarié", type: "Type", category: "Catégorie", amount: "Montant", date: "Date", receipt: "Reçu", approval: "Réf. approbation", failed: "Règle en échec", status: "Revue" },
    passed: "Conforme",
  },
  drawer: {
    source: "Source", rules: "Résultats", review: "Revue", sourceTitle: "Champs sources", sourceHint: "Tels que reçus de l'export. Ces champs ne sont jamais modifiés.", context: "Contexte rapproché", contextHint: "Rapproché depuis les systèmes connectés, séparé de la source.",
    site: "Site", system: "Système source", receiptDoc: "Reçu (Microsoft 365)", stayCity: "Ville du séjour", attendees: "Convives", duplicateOf: "Répète le reçu {receipt} de la ligne d'origine {original}.", openOriginal: "Ouvrir {id}", reclaimedBy: "{other} réclame à nouveau le reçu {receipt}. Cette ligne est la demande d'origine et n'est pas signalée.", openLine: "Ouvrir {id}",
    field: { line_id: "ID ligne", employee: "Salarié", type: "Type", category: "Catégorie", amount_eur: "Montant (EUR)", date: "Date", receipt: "Reçu", approval_ref: "Référence d'approbation", note: "Note" },
    empty: "(vide)", cleanTitle: "Toutes les règles applicables sont conformes", cleanBody: "Cette ligne n'a pas d'exception, il n'y a donc rien à revoir. Les résultats sont dans l'onglet Résultats.",
    evidence: "Justificatifs", attach: "Joindre un justificatif", noEvidence: "Aucun justificatif.", syncedFrom: "Synchronisé depuis {source}", addedBy: "Ajouté par {name}",
    disposition: "Action proposée", chooseDisposition: "Choisir une action", note: "Note de revue", notePh: "Expliquez ce que le contrôle a trouvé et ce que vous proposez.", recoverable: "Récupérable proposé (EUR)", aiDraft: "Rédiger la note", aiDrafting: "Rédaction…", aiLabel: "Brouillon IA : vérifiez la formulation et les montants avant d'enregistrer.", aiModel: "Modèle {model}", aiError: "Le brouillon IA a échoué : {msg}", aiUnknownError: "Aucune réponse du service d'IA.",
    saveDraft: "Enregistrer le brouillon", submit: "Soumettre pour approbation", approve: "Approuver", reject: "Rejeter", history: "Historique du statut", noHistory: "Aucune activité.",
    sodTitle: "Séparation des tâches", sodBody: "Vous avez créé ou modifié en dernier cette revue : vous ne pouvez ni l'approuver ni la rejeter. Une autre personne (le DAF) doit décider.",
    rejectedNote: "Rejetée : {reason}", decidedBy: "Décidée par {name} le {at}", submittedBy: "Soumise par {name} le {at}", owner: "Responsable : {name}", readOnly: "Vous consultez cette revue en lecture seule.",
  },
  evidenceForm: { title: "Joindre un justificatif", file: "Fichier", kind: "Type", description: "Description", descPh: "Que montre ce document ?", attach: "Joindre", chooseFile: "Choisir un fichier", kinds: { receipt: "Reçu", folio: "Facture d'hôtel", approval: "Approbation", timesheet: "Feuille de temps", email: "E-mail", statement: "Relevé", note: "Note" }, sources: { microsoft365: "Microsoft 365", workday: "Workday", xero: "Xero", reviewer: "Réviseur" } },
  decision: {
    approveTitle: "Approuver la revue {id} ?", approveBody: "L'approbation enregistre uniquement la décision de revue. Elle ne modifie ni la ligne de paie ou de frais, ni ses champs sources, ni aucun paiement.", approveConfirm: "Approuver la décision",
    rejectTitle: "Rejeter la revue {id}", rejectBody: "La revue retourne à son auteur. Un motif est obligatoire et conservé dans la piste d'audit.", reason: "Motif", reasonPh: "Que faut-il changer ?", rejectConfirm: "Rejeter la revue",
    correctionTitle: "Proposer une correction pour {id}", correctionBody: "Saisissez le montant à récupérer. La décision doit encore être approuvée par le DAF.", amount: "Montant récupérable (EUR)", confirm: "Proposer la correction",
  },
  queue: {
    title: "File de revue", subtitle: "Exceptions du dernier contrôle, avec décisions à quatre yeux.", allStatuses: "Tous les statuts", allDomains: "Tous les domaines", empty: "Aucune exception ne correspond.", emptyPeriod: "Aucune exception pour cette période.",
    col: { exception: "Exception", employee: "Salarié", rule: "Règle", evidence: "Justif.", action: "Action proposée", author: "Auteur", status: "Statut", amount: "Montant" },
    gross: "Montant brut signalé", proposed: "Récupérable proposé", confirmed: "Récupérable confirmé", details: "Ouvrir le détail", setAction: "Définir l'action proposée",
  },
  admin: {
    title: "Administration", subtitle: "Systèmes connectés et droits de chacun.", integrations: "Intégrations", roles: "Rôles et droits", matrix: "Matrice des droits", people: "Personnes", action: "Action",
    scope: { all: "Tout", payroll: "Paie uniquement", expense: "Frais uniquement", none: "Non autorisé" },
    actions: { run_checks: "Lancer les contrôles", create_review: "Créer une revue", edit_review: "Modifier une revue", ai_draft: "Brouillon IA de note", attach_evidence: "Joindre un justificatif", submit_review: "Soumettre pour approbation", approve_review: "Approuver une revue", reject_review: "Rejeter une revue", export_report: "Exporter le rapport", export_audit: "Exporter la piste d'audit", refresh_integration: "Actualiser une intégration", reset_workspace: "Réinitialiser l'espace" },
    current: "Actuel",
  },
  notFound: { title: "Page introuvable", body: "Cette page n'existe pas dans l'espace.", back: "Retour à la vue d'ensemble" },
};

export const translations: Record<Language, DeepString<typeof en>> = { en, fr };

export type TParams = Record<string, string | number> | undefined;
export type TFn = (key: string, params?: TParams) => string;

export function translate(lang: Language, key: string, params?: TParams): string {
  let node: unknown = translations[lang];
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in (node as Record<string, unknown>)) node = (node as Record<string, unknown>)[part];
    else {
      // allow keys containing dots in the final segment (e.g. receipt "n/a" is fine; period ids have dashes)
      return key;
    }
  }
  if (typeof node !== "string") return key;
  if (!params) return node;
  return node.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export const LanguageContext = createContext<Language>("en");

export function useT(): TFn {
  const lang = useContext(LanguageContext);
  return useCallback((key: string, params?: TParams) => translate(lang, key, params), [lang]);
}

export function useLang(): Language {
  return useContext(LanguageContext);
}
