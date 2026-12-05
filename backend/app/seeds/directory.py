"""Larger synthetic directory (milestone M1). EVERYTHING here is fictional.

Cities and regions are real Ethiopian places so search, region and language filters behave
realistically; every organisation, service, person and contact detail is invented. Names all
contain FICTIONAL, contact text contains no digits and no real number (the database enforces
both). Some entries are hidden on purpose (expired, unverified, paused, pending or suspended
organisation) so the hiding rules and administrator actions can be exercised.

Data is compact on purpose: one row per organisation and per service, expanded with the
per-category text templates below.
"""

DEMO_CONTACT = "DEMO ONLY - NOT A NUMBER"

# key, name, org_type, status   ("suspended" organisations were verified, then suspended)
ORGS = [
    ("org-legal-amhara", "FICTIONAL Abay Women's Law Centre", "ngo", "active"),
    ("org-legal-oromia", "FICTIONAL Gadaa Justice Clinic", "ngo", "active"),
    ("org-legal-tigray", "FICTIONAL Tekeze Legal Support Association", "ngo", "active"),
    ("org-legal-univ", "FICTIONAL University Law Clinic", "university", "active"),
    ("org-health-bahirdar", "FICTIONAL Tana Referral Hospital", "hospital", "active"),
    ("org-health-hawassa", "FICTIONAL Lakeside Health Centres", "health_centre", "active"),
    ("org-health-dire", "FICTIONAL Dire Dawa Women's Clinic", "health_centre", "active"),
    ("org-psy-addis", "FICTIONAL Meskel Psychosocial Network", "ngo", "active"),
    ("org-psy-gondar", "FICTIONAL Fasil Healing Circle", "ngo", "active"),
    ("org-psy-jimma", "FICTIONAL Jimma Wellbeing Collective", "ngo", "active"),
    ("org-shelter-adama", "FICTIONAL Adama Safe Haven", "ngo", "active"),
    ("org-shelter-mekelle", "FICTIONAL Mekelle Protection House", "ngo", "active"),
    ("org-shelter-hawassa", "FICTIONAL Hawassa Women's Shelter", "ngo", "active"),
    ("org-police-oromia", "FICTIONAL Oromia Women and Children Police Desk", "government", "active"),
    ("org-disability", "FICTIONAL Equal Access Women's Forum", "ngo", "active"),
    ("org-trafficking", "FICTIONAL Horn Anti-Trafficking Alliance", "ngo", "active"),
    ("org-pending-2", "FICTIONAL New Hope Initiative", "ngo", "pending_verification"),
    ("org-suspended", "FICTIONAL Riverbend Aid Society", "ngo", "suspended"),
]

# Per-category text, so records stay consistent. how_to_reach must contain no digits.
CAT = {
    "legal_aid": dict(
        offers="Sample text: free legal advice and help understanding protection, family and property options. This is not a legal decision.",
        serves="Sample text: women who want to understand their legal options. You do not have to report anything.",
        safe=["phone_call", "sms"], cost="Sample entry: free.",
        how="Ask for the legal advice desk. Phone: " + DEMO_CONTACT + "."),
    "osc": dict(
        offers="Sample text: medical care, a police desk and legal advice together in one hospital.",
        serves="Sample text: women and girls of any age who have experienced violence.",
        safe=["in_person", "phone_call"], cost="Sample entry: free of charge.",
        how="Walk in at any time. You do not need a referral. Phone: " + DEMO_CONTACT + "."),
    "health_facility": dict(
        offers="Sample text: injury care, sexual and reproductive health care, and referral to a larger hospital.",
        serves="Sample text: anyone who needs health care.",
        safe=["in_person"], cost="Sample entry: fees may apply.",
        how="Walk in during opening hours and ask for the nurse in charge."),
    "counselling": dict(
        offers="Sample text: one-to-one counselling, group sessions and help finding other services.",
        serves="Sample text: women and girls who want to talk to someone.",
        safe=["phone_call", "in_person"], cost="Sample entry: free.",
        how="Ask at the sample reception to book a time. Phone: " + DEMO_CONTACT + "."),
    "shelter": dict(
        offers="Sample text: temporary safe housing and counselling for women who are not safe at home.",
        serves="Sample text: women, with or without children.",
        safe=["phone_call"], cost="Sample entry: free.",
        how="Phone intake only. For safety, the location is never shown on KELELA."),
    "police_unit": dict(
        offers="Sample text: taking a statement, investigation and referral for a forensic medical examination.",
        serves="Sample text: women and children. Reporting is your choice and never required to read information on KELELA.",
        safe=["in_person"], cost="Sample entry: no charge.",
        how="Walk in and ask for the women and children desk."),
    "child_protection": dict(
        offers="Sample text: safeguarding advice and case management for children.",
        serves="Sample text: children and young people under 18, and adults who support them.",
        safe=["in_person"], cost="Sample entry: free.",
        how="Walk in, or ask a hospital One-Stop Centre to connect you."),
    "disability_support": dict(
        offers="Sample text: accessible counselling and help getting to other services.",
        serves="Sample text: women and girls with disabilities.",
        safe=["in_person", "sms"], cost="Sample entry: free.",
        how="Ask at the sample reception to book a time."),
    "anti_trafficking": dict(
        offers="Sample text: advice, safe-return planning and protection referrals.",
        serves="Sample text: anyone being exploited or at risk of trafficking.",
        safe=["phone_call"], cost="Sample entry: free.",
        how="Call the sample line (" + DEMO_CONTACT + ")."),
}

V = "verified"
# key, org, category, name, city, region slug, languages, access, hours, accepts requests, state
# state: verified (visible) | expired | unverified | paused
S = [
    # --- legal aid ---
    ("svc-legal-addis", "org-legal", "legal_aid", "Women's Legal Aid Addis Ababa Centre", "Bole, Addis Ababa", "addis-ababa", "am,en,om", "appointment", "Weekdays, office hours.", True, V),
    ("svc-legal-adama", "org-legal", "legal_aid", "Women's Legal Aid Adama Office", "Adama", "oromia", "om,am,en", "appointment", "Weekdays, morning only.", True, V),
    ("svc-legal-hawassa", "org-legal", "legal_aid", "Women's Legal Aid Hawassa Desk", "Hawassa", "sidama", "am,en", "walk_in_or_appointment", "Tuesdays and Thursdays.", True, V),
    ("svc-legal-bahirdar", "org-legal-amhara", "legal_aid", "Abay Law Centre Bahir Dar", "Bahir Dar", "amhara", "am,en", "appointment", "Weekdays, office hours.", True, V),
    ("svc-legal-gondar", "org-legal-amhara", "legal_aid", "Abay Mobile Legal Clinic Gondar", "Gondar", "amhara", "am,en", "walk_in_or_appointment", "Market days.", True, V),
    ("svc-legal-jimma", "org-legal-oromia", "legal_aid", "Gadaa Justice Clinic Jimma", "Jimma", "oromia", "om,am,en", "appointment", "Weekdays, office hours.", True, V),
    ("svc-legal-shashemene", "org-legal-oromia", "legal_aid", "Gadaa Paralegal Desk Shashemene (information only)", "Shashemene", "oromia", "om,am", "walk_in", "Mondays to Wednesdays.", False, V),
    ("svc-legal-mekelle", "org-legal-tigray", "legal_aid", "Tekeze Legal Support Mekelle", "Mekelle", "tigray", "ti,am,en", "appointment", "Weekdays, office hours.", True, V),
    ("svc-legal-univ-addis", "org-legal-univ", "legal_aid", "University Law Clinic Addis Ababa", "Kirkos, Addis Ababa", "addis-ababa", "am,en", "appointment", "Term time only.", True, V),
    ("svc-legal-univ-dire", "org-legal-univ", "legal_aid", "University Law Clinic Dire Dawa (not yet verified)", "Dire Dawa", "dire-dawa", "om,am,en", "appointment", None, True, "unverified"),
    ("svc-legal-gambela-pending", "org-pending-2", "legal_aid", "New Hope Legal Help Gambela (organisation not verified)", "Gambela", "gambela", "en,am", "appointment", None, True, V),
    ("svc-legal-semera-susp", "org-suspended", "legal_aid", "Riverbend Legal Desk Semera (organisation suspended)", "Semera", "afar", "am,en", "appointment", None, True, V),
    # --- health and one-stop centres ---
    ("svc-hosp-womens", "org-hospital", "health_facility", "Demo Hospital Women's Health Clinic", "Yeka, Addis Ababa", "addis-ababa", "am,en", "walk_in", "Weekdays, 8 hours.", True, V),
    ("svc-osc-bahirdar", "org-health-bahirdar", "osc", "Tana Hospital One-Stop Centre", "Bahir Dar", "amhara", "am,en", "walk_in", "Every day, all day.", True, V),
    ("svc-osc-gondar", "org-health-bahirdar", "osc", "Tana Hospital Gondar One-Stop Centre", "Gondar", "amhara", "am,en", "walk_in", "Every day, all day.", True, V),
    ("svc-health-hawassa", "org-health-hawassa", "health_facility", "Lakeside Health Centre Hawassa", "Hawassa", "sidama", "am,en", "walk_in", "Weekdays and Saturday morning.", True, V),
    ("svc-health-arbaminch", "org-health-hawassa", "health_facility", "Lakeside Health Centre Arba Minch", "Arba Minch", "south-ethiopia", "am,en", "walk_in", "Weekdays.", True, V),
    ("svc-health-welkite", "org-health-hawassa", "health_facility", "Lakeside Health Centre Welkite", "Welkite", "central-ethiopia", "am,en", "walk_in", "Weekdays.", True, V),
    ("svc-health-dire", "org-health-dire", "health_facility", "Women's Clinic Dire Dawa", "Dire Dawa", "dire-dawa", "om,am,en", "walk_in", "Weekdays and Saturday.", True, V),
    ("svc-osc-dire", "org-health-dire", "osc", "Dire Dawa One-Stop Centre (paused)", "Dire Dawa", "dire-dawa", "om,am,en", "walk_in", "Every day.", True, "paused"),
    ("svc-health-jijiga", "org-health-dire", "health_facility", "Women's Clinic Jijiga outreach", "Jijiga", "somali", "en,am", "appointment", "Fridays only.", True, V),
    # --- psychosocial ---
    ("svc-psy-addis", "org-psy-addis", "counselling", "Meskel Counselling Centre Addis Ababa", "Bole, Addis Ababa", "addis-ababa", "am,en", "appointment", "Weekdays and Saturday.", True, V),
    ("svc-psy-addis-group", "org-psy-addis", "counselling", "Meskel Women's Support Group", "Kirkos, Addis Ababa", "addis-ababa", "am", "appointment", "Evenings.", True, V),
    ("svc-psy-gondar", "org-psy-gondar", "counselling", "Fasil Healing Circle Gondar", "Gondar", "amhara", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-psy-bahirdar", "org-psy-gondar", "counselling", "Fasil Counselling Bahir Dar", "Bahir Dar", "amhara", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-psy-assosa", "org-psy-gondar", "counselling", "Fasil Counselling Assosa", "Assosa", "benishangul-gumuz", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-psy-jimma", "org-psy-jimma", "counselling", "Wellbeing Collective Jimma", "Jimma", "oromia", "om,am,en", "appointment", "Weekdays.", True, V),
    ("svc-psy-harar", "org-psy-jimma", "counselling", "Wellbeing Collective Harar", "Harar", "harari", "om,am,en", "appointment", "Weekdays.", True, V),
    ("svc-psy-bonga", "org-psy-jimma", "counselling", "Wellbeing Collective Bonga (verification expired)", "Bonga", "south-west-ethiopia", "am,en,om", "appointment", "Weekdays.", True, "expired"),
    ("svc-psy-gambela-susp", "org-suspended", "counselling", "Riverbend Counselling Gambela (organisation suspended)", "Gambela", "gambela", "en,am", "appointment", None, True, V),
    # --- shelter and protection ---
    ("svc-shelter-adama", "org-shelter-adama", "shelter", "Adama Safe Haven", None, "oromia", "om,am,en", "appointment", "Phone intake, all hours.", True, V),
    ("svc-shelter-mekelle", "org-shelter-mekelle", "shelter", "Mekelle Protection House", None, "tigray", "ti,am", "appointment", "Phone intake, all hours.", True, V),
    ("svc-shelter-hawassa", "org-shelter-hawassa", "shelter", "Hawassa Women's Shelter", None, "sidama", "am,en", "appointment", "Phone intake, daytime.", True, V),
    ("svc-shelter-hawassa-annex", "org-shelter-hawassa", "shelter", "Hawassa Women's Shelter annex (paused)", None, "sidama", "am,en", "appointment", None, True, "paused"),
    ("svc-police-adama", "org-police-oromia", "police_unit", "Women and Children Police Desk Adama", "Adama", "oromia", "om,am,en", "walk_in", "Every day.", False, V),
    ("svc-police-jimma", "org-police-oromia", "police_unit", "Women and Children Police Desk Jimma", "Jimma", "oromia", "om,am,en", "walk_in", "Every day.", False, V),
    ("svc-child-hawassa", "org-child", "child_protection", "Child Protection Office Hawassa", "Hawassa", "sidama", "am,en", "walk_in_or_appointment", "Weekdays.", False, V),
    ("svc-traffic-addis", "org-trafficking", "anti_trafficking", "Horn Alliance Addis Ababa Helpdesk", "Bole, Addis Ababa", "addis-ababa", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-traffic-jijiga", "org-trafficking", "anti_trafficking", "Horn Alliance Jijiga Helpdesk", "Jijiga", "somali", "en,am", "appointment", "Weekdays.", True, V),
    ("svc-traffic-semera", "org-trafficking", "anti_trafficking", "Horn Alliance Semera Helpdesk", "Semera", "afar", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-disability-addis", "org-disability", "disability_support", "Equal Access Support Addis Ababa", "Yeka, Addis Ababa", "addis-ababa", "am,en", "appointment", "Weekdays.", True, V),
    ("svc-disability-bahirdar", "org-disability", "disability_support", "Equal Access Support Bahir Dar", "Bahir Dar", "amhara", "am,en", "appointment", "Weekdays.", True, V),
]


def extra_orgs():
    return list(ORGS)


def extra_services():
    out = []
    for key, org, cat, name, city, region, langs, access, hours, accepts, state in S:
        c = CAT[cat]
        out.append(dict(
            key=key, org=org, category=cat, name="FICTIONAL " + name,
            summary=f"Sample entry in {city or region.replace('-', ' ').title()} (fictional).",
            offers=c["offers"], serves=c["serves"], regions=[region], nationwide=False,
            languages=langs.split(","), access=access, cost=c["cost"],
            hours=("Sample text: " + hours) if hours else None,
            accessibility="Sample text: step-free entrance." if cat in ("osc", "health_facility", "disability_support") else None,
            safe_contact=list(c["safe"]), how_to_reach=c["how"],
            locality=None if cat == "shelter" else city,
            accepts=bool(accepts) and cat != "child_protection", state=state,
        ))
    return out
