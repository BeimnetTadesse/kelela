"""Synthetic knowledge cards. PROTOTYPE TEXT.

The wording was drafted by the prototype team. The approvals recorded here are made by
FICTIONAL demo reviewers so the review gate can be demonstrated; they are NOT real GBV
practitioner, clinician, lawyer or native-speaker reviews, and the guide says so.
Content rules (enforced by tests): no digits, no law citations, no promise of safety or
anonymity, no advice to confront, leave or report.
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import KnowledgeCard, KnowledgeSource, ReviewDecision
from app.modules.knowledge.governance import compute_hash

AUTHOR = "Prototype team"
SRC = ("prototype-draft", "Prototype team draft (unreviewed by real experts)", "KELELA prototype",
       "General, cautious wording written for the demo. Replace with sourced, expert-reviewed text before real use.")

R = {  # fictional reviewers, one per role, distinct people
    "gbv_practitioner": "FICTIONAL Reviewer A (GBV practitioner)",
    "clinician": "FICTIONAL Reviewer B (clinician)",
    "lawyer": "FICTIONAL Reviewer C (lawyer)",
    "native_speaker": "FICTIONAL Reviewer D (native speaker)",
}

# slug, topic, risk, title, summary, body, keywords
CARDS = [
    ("what-is-gbv", "understanding", "general", "What is gender-based violence?",
     "Harm done to someone because of their gender. It takes many forms and is never the survivor's fault.",
     "Gender-based violence is harm done to a person because of their gender or because of unequal power. It can be physical, sexual, emotional, economic, or happen online.\n\n"
     "It can happen at home, at work, at school, in public or on a phone. It can come from a partner, a relative, a colleague, an employer, a stranger or someone in authority.\n\n"
     "It is not the survivor's fault. You do not have to name what happened, or decide anything today, to read this information.",
     "gender based violence gbv abuse harm what is definition meaning types forms"),
    ("my-partner-hurts-me", "partner", "general", "When a partner or spouse is hurting you",
     "Hurt from a partner can be physical, emotional, sexual or about money and control. Support exists, and you choose the pace.",
     "Harm from a partner or spouse includes hitting, threats, controlling who you see, taking your money or documents, forcing sex, or making you afraid. Many people feel confused, ashamed or still care about the person. All of that is common.\n\n"
     "You are the one who knows how safe it is to act. Some people find it helps to talk with a trusted person or a support service first, with no obligation to do anything else.\n\n"
     "If you are in danger right now, use the Get help now button.",
     "husband wife spouse partner boyfriend hits beats hurt control afraid domestic violence intimate abuse marriage"),
    ("safety-planning-basics", "safety", "general", "Thinking about your safety",
     "A safety plan is a private list of ideas for staying safer. You decide what goes in it, and you do not have to write it down.",
     "A safety plan is a set of ideas you think through for yourself: where you could go, who you could contact, what you would need to take, and how to get help quickly.\n\n"
     "Only you know what is safe in your situation. Writing things down can itself be risky if someone checks your belongings or your phone, so many people keep the plan in their head.\n\n"
     "The safety plan page on this site has a tick list that stays on your screen only and saves nothing.",
     "safety plan safe escape leave prepare bag documents plan hide danger planning"),
    ("sexual-violence-medical", "sexual_violence", "clinical", "After sexual violence: medical care",
     "Medical care can treat injuries and lower some health risks. A health worker can explain options in person.",
     "If you have been sexually assaulted, you may want to see a health worker. They can check for injuries, offer care, and explain what help is available and what each option involves.\n\n"
     "Some treatments work best when started soon, so do not wait if you can go. A health worker can tell you what applies to you. You can ask for a person you feel comfortable with, and you can say no to anything.\n\n"
     "This information is general and cannot replace a health worker. You can also use Find services to see places that offer care.",
     "rape sexual assault raped medical hospital clinic injury pregnancy infection health pill post exposure treatment"),
    ("sexual-violence-feelings", "sexual_violence", "general", "Feelings after sexual violence",
     "Shock, shame, anger, numbness or no feeling at all are all common reactions. None of them means you did something wrong.",
     "People react in many ways after sexual violence. Some feel fear, shame or guilt. Some feel numb, angry, or fine one day and not the next. There is no correct way to react.\n\n"
     "What happened was the responsibility of the person who harmed you. Talking with a counsellor or someone you trust can help, when you are ready and not before.",
     "feelings shame guilt blame numb trauma cry scared mental health counselling emotions"),
    ("online-abuse-basics", "online", "general", "When someone abuses or threatens you online",
     "Online abuse is a form of violence. Threats, shared images and constant messages are not your fault.",
     "Online abuse includes threats, constant unwanted messages, sharing or threatening to share private images, pretending to be you, or watching what you do.\n\n"
     "Do not send money to someone threatening you, because it often leads to more demands. If it feels safe, keep screenshots of what was sent. Most platforms let you block and report an account.\n\n"
     "The online abuse page on this site goes through each situation step by step. KELELA never asks you to send images or passwords.",
     "online abuse blackmail sextortion nude photos image threat facebook telegram tiktok messages harassment leaked stalking phone"),
    ("device-safety", "online", "general", "Keeping your phone and accounts safer",
     "Someone who controls your phone may see your searches and messages. Small steps can help, but none is perfect.",
     "If another person can use your phone, they may see messages, call lists and what you open. Possible steps include changing passcodes they do not know, logging out of accounts, and checking which apps are installed.\n\n"
     "Changing things suddenly can sometimes alert a controlling person, so think about what is safe for you. Using a friend's device or a shared one can be safer for sensitive searches.\n\n"
     "Closing this site does not erase everything from the device. The quick exit button helps but cannot remove all traces.",
     "phone spy tracking monitored password device hacked account secure browser history delete safe"),
    ("under-18", "children", "general", "If you are under 18",
     "Young people have a right to be safe. Trusted adults and child protection services exist to help.",
     "If you are under 18 and someone is hurting or abusing you, it is not your fault. Many young people worry about getting in trouble or being disbelieved. Telling a trusted adult, such as a teacher, relative or health worker, can be a first step.\n\n"
     "KELELA shows information and a directory of services for young people. It does not send help requests for people under 18 through this prototype. Child protection offices can explain what they do.",
     "child children minor teen girl boy school uncle abuse young kid under age 18 student teacher"),
    ("helping-a-friend", "support", "general", "Supporting someone who tells you they were hurt",
     "Listening without blame is the most helpful thing. Let them lead.",
     "If someone tells you they have been hurt, listen calmly and believe them. Avoid asking why they did not leave or what they did wrong. Let them decide what happens next and at what pace.\n\n"
     "Offer to help them find information or support, and respect their choices even if you would choose differently. Look after yourself too, and keep what they told you private unless they agree.",
     "friend sister relative help someone supporting listen told me disclosed daughter colleague"),
    ("trusted-person", "support", "general", "Choosing someone you trust",
     "A trusted person can be a friend, relative, counsellor or faith leader. You choose who and what to share.",
     "Some people find it easier to carry difficult events with someone they trust. Think about who listens without blame, keeps things private, and respects your choices.\n\n"
     "You do not have to tell anyone. KELELA does not contact anyone on your behalf.",
     "trusted person tell someone talk who to tell friend relative confide share secret"),
    ("legal-options", "rights", "legal", "Legal information",
     "This prototype does not publish legal rules. A legal aid service can explain your options for free or at low cost.",
     "Laws and procedures differ and change, and this prototype has no lawyer-reviewed legal text. For that reason it does not describe what the law says.\n\n"
     "Legal aid services can explain your options in plain language and tell you what each step involves before you decide. Find services lists places that offer legal advice.",
     "law legal court police report lawyer rights justice divorce custody case complaint prosecute marriage"),
    ("workplace-harassment", "work", "general", "Harassment at work or school",
     "Unwanted comments, touching or pressure from someone with power over you is a form of violence.",
     "Harassment includes unwanted sexual comments, touching, pressure for favours in return for a job or marks, or threats if you refuse. It is not your responsibility and not a sign of weakness.\n\n"
     "Some people find it helps to note dates and what happened, if that is safe, and to talk with someone they trust or a support service about options.",
     "harassment work office boss manager employer teacher lecturer university school job promotion touching comments"),
    ("what-kelela-does", "kelela", "general", "What KELELA does and does not do",
     "KELELA shows reviewed information and a service directory. It is not an emergency service.",
     "KELELA shows information and helps you find services. You can use it without an account. This prototype uses made-up data only.\n\n"
     "KELELA is not an emergency service and cannot send someone to you. In danger, use Get help now. KELELA does not contact anyone unless you choose to ask a service for contact.",
     "kelela app what is this how does it work about privacy account register data stored emergency"),
    ("asking-for-contact", "kelela", "general", "Asking a service to contact you",
     "You choose the service and what to share. Nothing is sent without your clear yes.",
     "When you ask a service to contact you, you pick the service, see exactly what would be shared and how they would reach you, and agree before anything is sent. You can withdraw the request afterwards.\n\n"
     "This feature is simulated in the prototype: no real service receives anything.",
     "referral request contact me service share consent withdraw call me reach me how"),
    ("emotions-and-selfcare", "wellbeing", "general", "Looking after yourself",
     "Small, ordinary routines can help while you are coping. You do not have to be strong all the time.",
     "Rest, food, a walk, time with someone safe, prayer or quiet can help. Strong feelings come and go. It is fine to ask for help, and fine to take a break from thinking about it.\n\n"
     "If thoughts of ending your life come, please speak with a health worker or someone close to you today, or use Get help now.",
     "sad depressed tired stress anxiety sleep cope selfcare worried lonely hopeless suicide feelings wellbeing"),
]


def seed_knowledge(db: Session, today: date | None = None) -> None:
    today = today or date.today()
    key, title, publisher, note = SRC
    src = db.scalar(select(KnowledgeSource).where(KnowledgeSource.key == key))
    if src is None:
        src = KnowledgeSource(key=key, title=title, publisher=publisher, note=note)
        db.add(src)
        db.flush()
    for slug, topic, risk, ctitle, summary, body, kw in CARDS:
        card = db.scalar(select(KnowledgeCard).where(KnowledgeCard.slug == slug, KnowledgeCard.language == "en"))
        h = compute_hash(ctitle, summary, body)
        if card is None:
            card = KnowledgeCard(slug=slug, language="en", author=AUTHOR, source_id=src.id, content_hash=h)
            db.add(card)
        card.topic, card.risk_class, card.title, card.summary, card.body, card.keywords = topic, risk, ctitle, summary, body, kw
        card.content_hash = h
        card.status = "active"
        card.review_expires_at = today + timedelta(days=180)
        db.flush()
        db.query(ReviewDecision).filter(ReviewDecision.card_id == card.id).delete()
        roles = ["gbv_practitioner"] + (["clinician"] if risk == "clinical" else []) + (["lawyer"] if risk == "legal" else [])
        for role in roles:
            db.add(ReviewDecision(card_id=card.id, reviewer=R[role], role=role, decision="approve",
                                  content_hash=h, decided_on=today))
    # Placeholder translation: exists only to show that unreviewed translations are never served (D10).
    am = db.scalar(select(KnowledgeCard).where(KnowledgeCard.slug == "what-is-gbv", KnowledgeCard.language == "am"))
    if am is None:
        t, s, b = "[Amharic draft - awaiting review]", "[draft]", "[draft - not reviewed by a native speaker]"
        db.add(KnowledgeCard(slug="what-is-gbv", language="am", topic="understanding", title=t, summary=s, body=b,
                             keywords="", author=AUTHOR, source_id=src.id, content_hash=compute_hash(t, s, b),
                             status="draft"))
    db.commit()
