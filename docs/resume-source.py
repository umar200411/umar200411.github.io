"""Generate Umar Saeed Qureshi's one-page, searchable portfolio resume.

Run with ReportLab installed:
    python docs/resume-source.py

Everything printed comes from the RESUME data below. Any field still set to
TODO is left out of the PDF (never printed as a placeholder), and the script
lists what is missing when it runs. Fill in the TODO(umar) fields, then run it
again to regenerate assets/Umar-Saeed-Qureshi-Resume.pdf.
"""

from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "Umar-Saeed-Qureshi-Resume.pdf"
INK = colors.HexColor("#100c27")
PURPLE = colors.HexColor("#7043de")
MUTED = colors.HexColor("#514b62")
LIME = colors.HexColor("#d7ff64")
RULE = colors.HexColor("#ded9e9")


class ResumeDoc(BaseDocTemplate):
    def __init__(self, filename):
        super().__init__(
            str(filename),
            pagesize=A4,
            leftMargin=17 * mm,
            rightMargin=17 * mm,
            topMargin=15 * mm,
            bottomMargin=14 * mm,
            title="Umar Saeed Qureshi | Flutter & Web Developer",
            author="Umar Saeed Qureshi",
            subject="Professional resume",
        )
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="main")
        self.addPageTemplates(PageTemplate(id="resume", frames=frame, onPage=self.draw_page))

    @staticmethod
    def draw_page(canvas, document):
        canvas.saveState()
        canvas.setFillColor(INK)
        canvas.rect(0, A4[1] - 5 * mm, A4[0], 5 * mm, fill=1, stroke=0)
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(.5)
        canvas.line(17 * mm, 10 * mm, A4[0] - 17 * mm, 10 * mm)
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(MUTED)
        canvas.drawString(17 * mm, 6.5 * mm, "UMAR SAEED QURESHI  /  PORTFOLIO RESUME")
        canvas.drawRightString(A4[0] - 17 * mm, 6.5 * mm, str(document.page))
        canvas.restoreState()


styles = getSampleStyleSheet()
styles.add(ParagraphStyle(
    name="Name", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=24,
    leading=27, textColor=INK, alignment=TA_LEFT, spaceAfter=2,
))
styles.add(ParagraphStyle(
    name="Role", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=11,
    leading=14, textColor=PURPLE, spaceAfter=5,
))
styles.add(ParagraphStyle(
    name="Contact", parent=styles["Normal"], fontName="Helvetica", fontSize=8.1,
    leading=11, textColor=MUTED,
))
styles.add(ParagraphStyle(
    name="Section", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=10,
    leading=12, textColor=PURPLE, spaceBefore=8, spaceAfter=4, keepWithNext=True,
))
styles.add(ParagraphStyle(
    name="BodySmall", parent=styles["BodyText"], fontName="Helvetica", fontSize=8.3,
    leading=11.2, textColor=INK, spaceAfter=2,
))
styles.add(ParagraphStyle(
    name="ProjectTitle", parent=styles["BodyText"], fontName="Helvetica-Bold",
    fontSize=8.8, leading=11, textColor=INK, spaceAfter=1,
))
styles.add(ParagraphStyle(
    name="Tagline", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.7,
    leading=10, textColor=INK,
))


def link(label, href):
    return f'<link href="{escape(href)}" color="#7043de">{escape(label)}</link>'


# ---------------------------------------------------------------------------
# Resume data. Keep it in step with the Experience section of index.html.
# TODO = not confirmed yet: the field is skipped in the PDF.
# ---------------------------------------------------------------------------
TODO = None

RESUME = {
    "summary": (
        "Flutter and web developer. I build mobile apps end to end (screens, Firebase, maps, "
        "notifications and the Play Store release) and fast, responsive websites. I built and "
        "published Beautify, a two-sided salon booking app, on Google Play on my own, built the "
        "Magnet Masala online store, and I'm currently building Pulse, an all-in-one app for students."
    ),
    "skills": [
        ("Mobile", "Flutter, Dart, GetX, Provider, BLoC (learning)"),
        ("Backend", "Firebase Authentication, Cloud Firestore, Cloud Functions, Cloud Storage, FCM, Node.js REST APIs"),
        ("APIs", "REST, WebSockets, Google Maps, OpenAI and Gemini APIs, Postman"),
        ("Web", "Responsive websites, e-commerce interfaces, accessibility"),
        ("Workflow", "Git, GitHub, testing on many screen sizes, Google Play publishing"),
    ],
    "projects": [
        {
            "name": "Beautify — salon booking app (Flutter)",
            "bullets": [
                "Built and published on Google Play on my own: customers find salons nearby, compare services and book a time.",
                "Two account types in one app: customers book, salons list services and prices and manage bookings.",
                "Flutter, Dart, Firebase Auth, Cloud Firestore, FCM notifications, Google Maps, GetX.",
                # TODO(umar): add a results bullet with real Play Console numbers (installs, rating, salons).
            ],
            "links": [("Google Play", "https://play.google.com/store/apps/details?id=com.umar.beautify"),
                      ("Case study", "https://umarsaeedqureshi.com/projects/beautify/")],
        },
        {
            "name": "Magnet Masala — online store (web)",
            "bullets": [
                "Responsive store for a Pakistani spice brand: catalogue with categories and search, pack sizes and a basket.",
                "Orders go out as a ready-made WhatsApp message instead of a card checkout.",
                # TODO(umar): add the stack you used and any real outcome (orders, visits) the client is happy to share.
            ],
            "links": [("Live site", "https://magnetmasala.com/"),
                      ("Case study", "https://umarsaeedqureshi.com/projects/magnet-masala/")],
        },
        {
            "name": "Pulse — student productivity app (in development)",
            "bullets": [
                "Classes, tasks, study sessions, routines and prayer times around one Today dashboard; teacher-approved class groups.",
            ],
            "links": [("Concept", "https://umarsaeedqureshi.com/projects/pulse/")],
        },
    ],
    "experience": [
        {
            "company": "Zamindar Technologies",
            "title": TODO,       # TODO(umar): exact job title, e.g. "Flutter Developer"
            "dates": TODO,       # TODO(umar): e.g. "Jun 2024 – Dec 2024"
            "fallback": "Mobile app development.",
            "bullets": [],       # TODO(umar): 2–3 bullets about what you built
            "link": ("Company website", "https://zamindartech.com/"),
        },
        {
            "company": "Token Talent",
            "title": TODO,       # TODO(umar): exact job title
            "dates": TODO,       # TODO(umar): dates
            "fallback": "Mobile app development for an employee self-service (ESS) app.",
            "bullets": [],       # TODO(umar): 2–3 bullets about the ESS screens you built
            "link": ("Company website", "https://tokentalent.co/"),
        },
    ],
    "education": {
        "degree": TODO,          # TODO(umar): e.g. "BS Computer Science"
        "institution": TODO,     # TODO(umar): university or college
        "dates": TODO,           # TODO(umar): e.g. "2022 – 2026" or "expected 2026"
    },
}


def missing_fields():
    gaps = []
    for job in RESUME["experience"]:
        for key in ("title", "dates"):
            if job[key] is TODO:
                gaps.append(f"experience / {job['company']} / {key}")
        if not job["bullets"]:
            gaps.append(f"experience / {job['company']} / bullets")
    for key, value in RESUME["education"].items():
        if value is TODO:
            gaps.append(f"education / {key}")
    return gaps


story = []
story.append(Paragraph("Umar Saeed Qureshi", styles["Name"]))
story.append(Paragraph("FLUTTER &amp; WEB DEVELOPER", styles["Role"]))
contact = "Pakistan  ·  " + link("umar@umarsaeedqureshi.com", "mailto:umar@umarsaeedqureshi.com")
contact += "  ·  " + link("Website", "https://umarsaeedqureshi.com/")
contact += "  ·  " + link("GitHub", "https://github.com/umar200411/")
contact += "  ·  " + link("LinkedIn", "https://www.linkedin.com/in/umar-saeed-qureshi-8a6484296/")
story.append(Paragraph(contact, styles["Contact"]))
story.append(Spacer(1, 3 * mm))

styles.add(ParagraphStyle(
    name="ResumeBullet", parent=styles["BodySmall"], leftIndent=9, bulletIndent=0, spaceAfter=1.5,
))
styles.add(ParagraphStyle(
    name="Meta", parent=styles["BodySmall"], textColor=MUTED, spaceAfter=2,
))


def heading(title):
    story.append(Paragraph(title.upper(), styles["Section"]))


def bullets(items):
    for item in items:
        story.append(Paragraph(escape(item), styles["ResumeBullet"], bulletText="•"))


heading("Professional Summary")
story.append(Paragraph(escape(RESUME["summary"]), styles["BodySmall"]))

heading("Experience")
for job in RESUME["experience"]:
    title = f"<b>{escape(job['company'])}</b>"
    if job["title"]:
        title += f"  ·  {escape(job['title'])}"
    story.append(Paragraph(title, styles["ProjectTitle"]))
    meta = [escape(job["dates"])] if job["dates"] else []
    meta.append(link(*job["link"]))
    story.append(Paragraph("  ·  ".join(meta), styles["Meta"]))
    if job["bullets"]:
        bullets(job["bullets"])
    else:
        story.append(Paragraph(escape(job["fallback"]), styles["BodySmall"]))
    story.append(Spacer(1, 1.5 * mm))

heading("Selected Projects")
for project in RESUME["projects"]:
    story.append(Paragraph(f"<b>{escape(project['name'])}</b>", styles["ProjectTitle"]))
    bullets(project["bullets"])
    story.append(Paragraph("  ·  ".join(link(*item) for item in project["links"]), styles["Meta"]))
    story.append(Spacer(1, 1.5 * mm))

heading("Technical Skills")
for label, value in RESUME["skills"]:
    story.append(Paragraph(f"<b>{escape(label)}:</b> {escape(value)}", styles["BodySmall"]))

education = RESUME["education"]
if education["degree"] and education["institution"]:
    heading("Education")
    line = f"<b>{escape(education['degree'])}</b>  ·  {escape(education['institution'])}"
    if education["dates"]:
        line += f"  ·  {escape(education['dates'])}"
    story.append(Paragraph(line, styles["BodySmall"]))


OUTPUT.parent.mkdir(parents=True, exist_ok=True)
doc = ResumeDoc(OUTPUT)
doc.build(story)
print(OUTPUT)
gaps = missing_fields()
if gaps:
    print("Left out until confirmed (TODO):")
    for gap in gaps:
        print("  -", gap)
