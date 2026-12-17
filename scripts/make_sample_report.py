"""Render actual exported product outputs; not the candidate's personal write-up."""
import json
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image
from reportlab.lib.pagesizes import A4

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT.parent / 'output' / 'datepe-submission'
OUT.mkdir(parents=True, exist_ok=True)
quality = json.loads((ROOT / 'artifacts/real-photo-quality-evidence.json').read_text())['reports']
edge = json.loads((ROOT / 'artifacts/real-photo-edge-evidence.json').read_text())['reports']
assert all(r['version'] == '2.0.0' for r in quality + edge)
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='GreenTitle',fontName='Helvetica-Bold',fontSize=23,leading=26,textColor=colors.HexColor('#405d2e'),spaceAfter=8))
styles.add(ParagraphStyle(name='Small',fontSize=8.5,leading=11,textColor=colors.HexColor('#4c5c44')))
styles.add(ParagraphStyle(name='Score',fontName='Helvetica-Bold',fontSize=27,leading=30,textColor=colors.HexColor('#405d2e')))
styles['BodyText'].fontSize=9.5
styles['BodyText'].leading=13
styles['Heading2'].fontSize=13
styles['Heading2'].textColor=colors.HexColor('#405d2e')
styles['Heading2'].spaceBefore=9
styles['Heading2'].spaceAfter=6
story=[]
def p(text,style='BodyText'): return Paragraph(escape(str(text)),styles[style])
def table(rows,widths):
    t=Table(rows,colWidths=widths,repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e8efdf')),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,-1),.3,colors.HexColor('#d6dfcc')),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7)]))
    return t
story += [p('DatePe | Photo Studio','GreenTitle'),p('REAL-PHOTO REFERENCE TEST / VERSION 2.0','Heading2'),p('Product output and validation evidence, 17 December 2026. AI-assisted engineering artifact, not Jaymin\'s required personal write-up. This uses one public-domain reference photograph, not a real candidate dating profile or a population-level accuracy/fairness benchmark.','Small'),Spacer(1,12)]
preview=Image(str(ROOT/'public/reference/nasa-portrait.png'),width=130,height=130)
intro=p('Local BlazeFace face detection + pixel measurements. Original portrait and controlled blur, clipping, group-composite, blank and downsample tests. All numerical quality points are automatic. Safety, recency, representativeness and permission remain human checks. The reference uses unknown authenticity, so no output is approved as a dating profile.','BodyText')
intro_table = Table([[preview,intro]],colWidths=[150,337])
intro_table.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP')]))
story += [intro_table,Spacer(1,12),p('Observed results from the live browser','Heading2')]
rows=[[p('Reference case'),p('Faces'),p('Quality'),p('Disposition')]]
for r in quality+edge:
    rows.append([p(r['name'].replace('reference-','').replace('.png',''),'Small'),p(r['metrics']['faceCount'],'Small'),p('Not scored' if r['score'] is None else f"{r['score']}/10",'Small'),p('Review; no reliable face' if r['score'] is None else 'Review; group + unknown consent' if r['metrics']['faceCount']>1 else 'Review; unknown dating recency/consent','Small')])
story += [table(rows,[132,42,62,251]),Spacer(1,9),p('What this verifies','Heading2'),p('The original scores above blur, clipped light and low resolution. Two face regions are detected in the labelled composite. A blank image receives no invented rating. Scores and per-factor explanations replay exactly through the current scoring code. The single-photo file chooser and text/JSON exports were also exercised.'),p('Important limitations','Heading2'),p('The model does not recognize or match identities, classify sunglasses or explicit content, or establish recency and permission. Eye contact, expression and sensitive traits are not scored. Sharpness can be fooled by noise, texture and editing; background edges are only a low-weight proxy. Severe degradation can defeat detection; that correctly withholds the score. No guarantee of 100/100 marks or dating outcomes.','Small'),Spacer(1,7),p('Source: NASA public-domain photograph via scikit-image v0.25.2 (astronaut.png). Public-domain status permits this engineering reference; it does not establish personal dating-profile consent.','Small'),Paragraph('<link href="https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut">Source and public-domain notice</link> | <link href="https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector">MediaPipe model documentation</link>',styles['Small'])]
for r in quality:
    story += [PageBreak(),p('Photo presentation report','GreenTitle'),p(r['name'],'Heading2'),p(f"{r['score']}/10",'Score'),p(r['verdict'],'Heading2'),p('Measured quality only, never attractiveness or predicted likes. Reference recency/consent is unknown. No publication recommendation.','Small'),Spacer(1,9)]
    rows=[[p('Factor'),p('Points'),p('Measured explanation')]]
    for f in r['factors']:
        rows.append([p(f['key'].title(),'Small'),p(f"{f['points']}/{f['maximum']}",'Small'),p(f['reason'],'Small')])
    story += [table(rows,[72,54,361]),Spacer(1,8),p('Prioritized next steps','Heading2')]
    for tip in r['improvements'][:4]: story += [p('- '+tip),Spacer(1,4)]
    story += [p(r['projection'],'Small'),Spacer(1,7),p('Evidence: '+r['metrics']['model']+f"; face confidence {r['metrics']['face']['confidence']:.3f}; 64px analysis patch. Quality weights: clarity 25, lighting 15, resolution 15, framing 20, visibility 20, background 5. All thresholds are uncalibrated prototype choices.",'Small')]
    story += [Spacer(1,6),Paragraph('Live demo: <link href="https://datepe-photo-studio-jaymin.lonekey512.chatgpt.site">datepe-photo-studio-jaymin.lonekey512.chatgpt.site</link>',styles['Small'])]
def footer(canvas,doc):
    canvas.setFont('Helvetica',8);canvas.setFillColor(colors.HexColor('#5b6a50'))
    canvas.drawString(54,29,'Real-photo engineering reference | Not a candidate profile or personal write-up')
    canvas.drawRightString(A4[0]-54,29,f'Page {doc.page}')
path=OUT/'DatePe_Sample_Report_REAL_PHOTO.pdf'
SimpleDocTemplate(str(path),pagesize=A4,leftMargin=54,rightMargin=54,topMargin=40,bottomMargin=48,title='DatePe Photo Studio - Real Photo Reference Report',author='DatePe Photo Studio prototype').build(story,onFirstPage=footer,onLaterPages=footer)
print(path)
