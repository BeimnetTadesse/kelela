"""Synthetic directory seed. EVERYTHING here is fictional (SRS 12.2: synthetic demonstrations).

Names say FICTIONAL, contact text contains no digits (the database enforces both), and no
real organisation, number or address is used. Some entries are deliberately hidden (expired,
unverified, paused, unverified organisation) so the hiding rules can be demonstrated.
Dates are relative to the day you seed, so the demo never silently expires on you.
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Organisation, Service, ServiceRegion
from app.seeds.directory import extra_orgs, extra_services
from app.seeds.emergency import seed_regions

SRC = "Fictional demo data created for this prototype. Not a real service."
VERIFIER = "FICTIONAL demo verifier"
DEMO_CONTACT = "DEMO ONLY - NOT A NUMBER"

ORGS = [
    ("org-hospital", "FICTIONAL Demo Hospital", "hospital", "active"),
    ("org-legal", "FICTIONAL Demo Women's Legal Aid", "ngo", "active"),
    ("org-counselling", "FICTIONAL Demo Counselling Collective", "ngo", "active"),
    ("org-housing", "FICTIONAL Demo Safe Housing Network", "ngo", "active"),
    ("org-police", "FICTIONAL Demo Police Women and Children Unit", "government", "active"),
    ("org-child", "FICTIONAL Demo Child Protection Office", "government", "active"),
    ("org-digital", "FICTIONAL Demo Digital Safety Helpers", "ngo", "active"),
    ("org-pending", "FICTIONAL Demo Pending Organisation", "ngo", "pending_verification"),
]

# key, org, category, name, summary, offers, serves, regions, nationwide, languages, access, cost, hours, accessibility, safe_contact, how_to_reach, locality
V = "verified"  # visible
SERVICES = [
    dict(key="svc-osc-addis", org="org-hospital", category="osc", name="FICTIONAL Demo Hospital One-Stop Centre",
         summary="Medical care, police and legal advice together, in one hospital (sample entry).",
         offers="Sample text: medical examination and treatment, a police desk, legal advice and counselling in one place.",
         serves="Sample text: women and girls of any age who have experienced violence.",
         regions=["addis-ababa"], nationwide=False, languages=["en", "am"], access="walk_in", cost="Sample entry: free of charge.",
         hours="Sample text: open every day, all day.", accessibility="Sample text: step-free entrance.",
         safe_contact=["in_person", "phone_call"], how_to_reach=f"Walk in at any time. You do not need a referral. Phone: {DEMO_CONTACT}.",
         locality="Fictional subcity", accepts=True, state=V),
    dict(key="svc-health-oromia", org="org-hospital", category="health_facility", name="FICTIONAL Demo Health Centre",
         summary="Emergency and injury care, including care after sexual violence (sample entry).",
         offers="Sample text: injury care, preventive medicine and referral to a larger hospital.",
         serves="Sample text: anyone who needs health care.",
         regions=["oromia"], nationwide=False, languages=["en", "om"], access="walk_in", cost="Sample entry: fees may apply.",
         hours=None, accessibility=None, safe_contact=["in_person"],
         how_to_reach="Walk in during opening hours. Ask for the nurse in charge.", locality="Fictional town", accepts=True, state=V),
    dict(key="svc-police-addis", org="org-police", category="police_unit", name="FICTIONAL Demo Police Unit for Women and Children",
         summary="A police unit that takes statements from women and children (sample entry).",
         offers="Sample text: taking a statement, investigation and referral for a forensic medical examination.",
         serves="Sample text: women and children. Reporting is your choice and never required to read information on KELELA.",
         regions=["addis-ababa"], nationwide=False, languages=["en", "am"], access="walk_in", cost="Sample entry: no charge.",
         hours=None, accessibility=None, safe_contact=["in_person"],
         how_to_reach="Walk in. Ask for the women and children unit.", locality="Fictional subcity", accepts=True, state=V),
    dict(key="svc-legal-national", org="org-legal", category="legal_aid", name="FICTIONAL Demo Free Legal Advice",
         summary="Free legal advice by appointment (sample entry).",
         offers="Sample text: legal advice about protection, family and property questions. This is not a legal decision.",
         serves="Sample text: women who want to understand their legal options.",
         regions=[], nationwide=True, languages=["en", "am", "om", "ti"], access="appointment", cost="Sample entry: free.",
         hours="Sample text: weekdays, office hours.", accessibility="Sample text: phone and in-person appointments.",
         safe_contact=["phone_call", "sms"], how_to_reach=f"Call the sample advice line ({DEMO_CONTACT}) or ask at the sample centre.",
         locality=None, accepts=True, state=V),
    dict(key="svc-counselling-tigray", org="org-counselling", category="counselling", name="FICTIONAL Demo Counselling Service",
         summary="Talking support and case management (sample entry).",
         offers="Sample text: one-to-one counselling and help finding other services.",
         serves="Sample text: women and girls who want to talk to someone.",
         regions=["tigray"], nationwide=False, languages=["ti", "am", "en"], access="appointment", cost="Sample entry: free.",
         hours=None, accessibility=None, safe_contact=["phone_call", "in_person"],
         how_to_reach="Ask at the sample reception to book a time.", locality="Fictional town", accepts=True, state=V),
    dict(key="svc-shelter-national", org="org-housing", category="shelter", name="FICTIONAL Demo Safe Housing",
         summary="Temporary safe housing. Call to arrange. No address is shown (sample entry).",
         offers="Sample text: temporary housing and counselling for women who are not safe at home.",
         serves="Sample text: women, with or without children.",
         regions=[], nationwide=True, languages=["am", "en"], access="appointment", cost="Sample entry: free.",
         hours=None, accessibility=None, safe_contact=["phone_call"],
         how_to_reach="Phone intake only. For safety, the location is never shown on KELELA.", locality=None, accepts=True, state=V),
    dict(key="svc-child-addis", org="org-child", category="child_protection", name="FICTIONAL Demo Child Protection Office",
         summary="Help for children and young people (sample entry).",
         offers="Sample text: safeguarding advice and case management for children.",
         serves="Sample text: children and young people under 18, and adults who support them.",
         regions=["addis-ababa"], nationwide=False, languages=["en", "am"], access="walk_in_or_appointment", cost="Sample entry: free.",
         hours=None, accessibility=None, safe_contact=["in_person"],
         how_to_reach="Walk in, or ask a hospital One-Stop Centre to connect you.", locality="Fictional subcity", accepts=False, state=V),
    dict(key="svc-online-national", org="org-digital", category="online_abuse", name="FICTIONAL Demo Online Abuse Helpers",
         summary="Guidance about blackmail, leaked images and stalking online (sample entry).",
         offers="Sample text: how to report to platforms and check a device. We never ask for your images or passwords.",
         serves="Sample text: anyone facing online abuse.",
         regions=[], nationwide=True, languages=["en"], access="appointment", cost="Sample entry: free.",
         hours=None, accessibility=None, safe_contact=["sms", "phone_call"],
         how_to_reach="Contact the sample helpers using the sample form at their office.", locality=None, accepts=True, state=V),
    dict(key="svc-disability-amhara", org="org-counselling", category="disability_support", name="FICTIONAL Demo Accessible Support",
         summary="Support that is built for women with disabilities (sample entry).",
         offers="Sample text: accessible counselling and help getting to other services.",
         serves="Sample text: women and girls with disabilities.",
         regions=["amhara"], nationwide=False, languages=["am", "en"], access="appointment", cost="Sample entry: free.",
         hours=None, accessibility="Sample text: sign-language and step-free access.", safe_contact=["in_person", "sms"],
         how_to_reach="Ask at the sample reception to book a time.", locality="Fictional town", accepts=True, state=V),
    dict(key="svc-trafficking-national", org="org-housing", category="anti_trafficking", name="FICTIONAL Demo Anti-Trafficking Help",
         summary="Help for people who are being exploited or trafficked (sample entry).",
         offers="Sample text: advice and protection referrals.",
         serves="Sample text: anyone being exploited or at risk of trafficking.",
         regions=[], nationwide=True, languages=["en", "am"], access="appointment", cost="Sample entry: free.",
         hours=None, accessibility=None, safe_contact=["phone_call"],
         how_to_reach=f"Call the sample line ({DEMO_CONTACT}).", locality=None, accepts=True, state=V),
    # --- Deliberately HIDDEN entries (demonstrate the rules) -----------------------------
    dict(key="svc-hidden-expired", org="org-legal", category="legal_aid", name="FICTIONAL Demo Legal Clinic (verification expired)",
         summary="Hidden: its 90-day check has expired.", offers="Sample text.", serves="Sample text.",
         regions=["oromia"], nationwide=False, languages=["en"], access="appointment", cost="Sample entry.",
         hours=None, accessibility=None, safe_contact=["phone_call"], how_to_reach="Sample text.", locality=None, accepts=True, state="expired"),
    dict(key="svc-hidden-unverified", org="org-counselling", category="counselling", name="FICTIONAL Demo Counselling (not yet verified)",
         summary="Hidden: nobody has verified it yet.", offers="Sample text.", serves="Sample text.",
         regions=["amhara"], nationwide=False, languages=["en"], access="appointment", cost="Sample entry.",
         hours=None, accessibility=None, safe_contact=["phone_call"], how_to_reach="Sample text.", locality=None, accepts=True, state="unverified"),
    dict(key="svc-hidden-paused", org="org-hospital", category="health_facility", name="FICTIONAL Demo Clinic (paused)",
         summary="Hidden: an administrator paused it.", offers="Sample text.", serves="Sample text.",
         regions=["afar"], nationwide=False, languages=["en"], access="walk_in", cost="Sample entry.",
         hours=None, accessibility=None, safe_contact=["in_person"], how_to_reach="Sample text.", locality=None, accepts=True, state="paused"),
    dict(key="svc-hidden-pending-org", org="org-pending", category="legal_aid", name="FICTIONAL Demo Legal Aid (organisation not verified)",
         summary="Hidden: its organisation has not been verified.", offers="Sample text.", serves="Sample text.",
         regions=[], nationwide=True, languages=["en"], access="appointment", cost="Sample entry.",
         hours=None, accessibility=None, safe_contact=["phone_call"], how_to_reach="Sample text.", locality=None, accepts=True, state=V),
]


def seed_services(db: Session, today: date | None = None) -> None:
    today = today or date.today()
    seed_regions(db)

    orgs: dict[str, Organisation] = {}
    for key, name, org_type, status in ORGS + extra_orgs():
        row = db.scalar(select(Organisation).where(Organisation.key == key)) or Organisation(key=key)
        row.name, row.org_type, row.status, row.is_synthetic = name, org_type, status, True
        if status in ("active", "suspended"):
            row.verified_by, row.verified_at, row.verification_source = VERIFIER, today - timedelta(days=30), "Fictional independent-channel check (demo)."
        else:
            row.verified_by = row.verified_at = row.verification_source = None
        db.add(row)
        orgs[key] = row
    db.flush()

    for d in SERVICES + extra_services():
        d = dict(d)
        state, region_list = d.pop("state"), d.pop("regions")
        org_key, nationwide, accepts, access = d.pop("org"), d.pop("nationwide"), d.pop("accepts"), d.pop("access")
        row = db.scalar(select(Service).where(Service.key == d["key"])) or Service(key=d["key"])
        for k, v in d.items():
            if k != "key":
                setattr(row, k, v)
        row.organisation_id = orgs[org_key].id
        row.covers_all_regions, row.accepts_requests, row.access_mode = nationwide, accepts, access
        row.is_synthetic = True
        row.verifier = row.verified_at = row.expires_at = row.source = None
        row.checklist_completed, row.status = False, "draft"
        if state in (V, "paused", "expired"):
            row.verifier, row.source, row.checklist_completed = VERIFIER, SRC, True
            row.verified_at = today - (timedelta(days=120) if state == "expired" else timedelta(days=20))
            row.expires_at = today - timedelta(days=30) if state == "expired" else today + timedelta(days=70)
            row.status = "paused" if state == "paused" else "active"
        db.add(row)
        db.flush()
        db.query(ServiceRegion).filter(ServiceRegion.service_id == row.id).delete()
        for slug in region_list:
            db.add(ServiceRegion(service_id=row.id, region_slug=slug))
    db.commit()
