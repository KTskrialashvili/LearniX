from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Cm, Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs" / "LearniX_Bachelor_Project_Documentation.docx"

# narrative_proposal preset, with the university's academic-format override:
# A4, Sylfaen 12 pt, 1.5 spacing, and the required margins.
FONT = "Sylfaen"
CODE_FONT = "Consolas"
NAVY = "17233D"
BLUE = "5967D8"
PALE_BLUE = "EEF1FF"
PALE_GRAY = "F3F5F8"
MID_GRAY = "697386"
WHITE = "FFFFFF"
BLACK = "111827"
GREEN = "157A6E"
GOLD = "A46708"
TABLE_WIDTH = 9354
TABLE_INDENT = 120


def set_font(run, name=FONT, size=12, bold=None, italic=None, color=BLACK):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    return run


def shade_cell(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=90, start=120, bottom=90, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{margin}"))
        if node is None:
            node = OxmlElement(f"w:{margin}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    table_header = OxmlElement("w:tblHeader")
    table_header.set(qn("w:val"), "true")
    tr_pr.append(table_header)


def prevent_row_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    cant_split = OxmlElement("w:cantSplit")
    tr_pr.append(cant_split)


def set_table_geometry(table, widths):
    assert sum(widths) == TABLE_WIDTH, (sum(widths), TABLE_WIDTH)
    table.autofit = False
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(TABLE_WIDTH))
    tbl_w.set(qn("w:type"), "dxa")
    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), str(TABLE_INDENT))
    tbl_ind.set(qn("w:type"), "dxa")

    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)

    for row in table.rows:
        for cell, width in zip(row.cells, widths):
            tc_pr = cell._tc.get_or_add_tcPr()
            tc_w = tc_pr.find(qn("w:tcW"))
            if tc_w is None:
                tc_w = OxmlElement("w:tcW")
                tc_pr.append(tc_w)
            tc_w.set(qn("w:w"), str(width))
            tc_w.set(qn("w:type"), "dxa")
            cell.width = Inches(width / 1440)


def set_table_borders(table, color="CDD3E0", size="5"):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.find(qn("w:tblBorders"))
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = borders.find(qn(f"w:{edge}"))
        if tag is None:
            tag = OxmlElement(f"w:{edge}")
            borders.append(tag)
        tag.set(qn("w:val"), "single")
        tag.set(qn("w:sz"), size)
        tag.set(qn("w:space"), "0")
        tag.set(qn("w:color"), color)


def style_paragraph_box(paragraph, *, fill, border, border_size="8", space="6"):
    p_pr = paragraph._p.get_or_add_pPr()
    shd = p_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        p_pr.append(shd)
    shd.set(qn("w:fill"), fill)
    borders = p_pr.find(qn("w:pBdr"))
    if borders is None:
        borders = OxmlElement("w:pBdr")
        p_pr.append(borders)
    for edge in ("top", "left", "bottom", "right"):
        node = borders.find(qn(f"w:{edge}"))
        if node is None:
            node = OxmlElement(f"w:{edge}")
            borders.append(node)
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), border_size)
        node.set(qn("w:space"), space)
        node.set(qn("w:color"), border)


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run("Page ")
    set_font(run, size=9, color=MID_GRAY)
    for kind, value in (("begin", None), (None, "PAGE"), ("separate", None), (None, "1"), ("end", None)):
        if kind:
            elem = OxmlElement("w:fldChar")
            elem.set(qn("w:fldCharType"), kind)
        else:
            elem = OxmlElement("w:instrText" if value == "PAGE" else "w:t")
            elem.text = value
            if value == "PAGE":
                elem.set(qn("xml:space"), "preserve")
        field_run = OxmlElement("w:r")
        field_run.append(elem)
        paragraph._p.append(field_run)


def add_hyperlink(paragraph, text, url):
    rel_id = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), rel_id)
    run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")
    r_fonts = OxmlElement("w:rFonts")
    r_fonts.set(qn("w:ascii"), FONT)
    r_fonts.set(qn("w:hAnsi"), FONT)
    r_pr.append(r_fonts)
    color = OxmlElement("w:color")
    color.set(qn("w:val"), BLUE)
    r_pr.append(color)
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    r_pr.append(underline)
    size = OxmlElement("w:sz")
    size.set(qn("w:val"), "22")
    r_pr.append(size)
    run.append(r_pr)
    node = OxmlElement("w:t")
    node.text = text
    run.append(node)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def configure_styles(doc):
    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = FONT
    normal._element.rPr.rFonts.set(qn("w:ascii"), FONT)
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    normal.font.size = Pt(12)
    normal.font.color.rgb = RGBColor.from_string(BLACK)
    pf = normal.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    pf.widow_control = True

    heading_specs = {
        "Heading 1": (16, NAVY, 16, 9),
        "Heading 2": (14, BLUE, 12, 6),
        "Heading 3": (12, NAVY, 9, 4),
    }
    for name, (size, color, before, after) in heading_specs.items():
        style = styles[name]
        style.font.name = FONT
        style._element.rPr.rFonts.set(qn("w:ascii"), FONT)
        style._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
        style._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(color)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.keep_together = True
        style.paragraph_format.line_spacing = 1.15

    for name in ("List Bullet", "List Bullet 2", "List Number", "List Number 2"):
        style = styles[name]
        style.font.name = FONT
        style._element.rPr.rFonts.set(qn("w:ascii"), FONT)
        style._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
        style.font.size = Pt(12)
        style.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
        style.paragraph_format.space_after = Pt(3)

    caption = styles["Caption"]
    caption.font.name = FONT
    caption._element.rPr.rFonts.set(qn("w:ascii"), FONT)
    caption._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
    caption.font.size = Pt(10)
    caption.font.italic = True
    caption.font.color.rgb = RGBColor.from_string(MID_GRAY)
    caption.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption.paragraph_format.space_before = Pt(4)
    caption.paragraph_format.space_after = Pt(10)


def configure_page(doc):
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2)
    section.header_distance = Cm(0.8)
    section.footer_distance = Cm(0.8)
    section.different_first_page_header_footer = True

    header = section.header
    hp = header.paragraphs[0]
    hp.text = "LEARNIX  |  BACHELOR PROJECT DOCUMENTATION"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hp.paragraph_format.space_after = Pt(0)
    for run in hp.runs:
        set_font(run, size=8.5, bold=True, color=MID_GRAY)

    footer = section.footer
    fp = footer.paragraphs[0]
    add_page_number(fp)


def add_body(doc, text, *, bold_lead=None):
    p = doc.add_paragraph()
    if bold_lead and text.startswith(bold_lead):
        set_font(p.add_run(bold_lead), bold=True)
        set_font(p.add_run(text[len(bold_lead):]))
    else:
        set_font(p.add_run(text))
    return p


def add_bullets(doc, items, level=0):
    style = "List Bullet" if level == 0 else "List Bullet 2"
    for item in items:
        p = doc.add_paragraph(style=style)
        p.paragraph_format.left_indent = Cm(0.75 if level == 0 else 1.25)
        p.paragraph_format.first_line_indent = Cm(-0.38)
        set_font(p.add_run(item))


def add_numbers(doc, items, level=0):
    style = "List Number" if level == 0 else "List Number 2"
    for item in items:
        p = doc.add_paragraph(style=style)
        p.paragraph_format.left_indent = Cm(0.75 if level == 0 else 1.25)
        p.paragraph_format.first_line_indent = Cm(-0.38)
        set_font(p.add_run(item))


def add_callout(doc, label, text, fill=PALE_BLUE, accent=BLUE):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.15)
    p.paragraph_format.right_indent = Cm(0.15)
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(10)
    style_paragraph_box(p, fill=fill, border=accent, border_size="8", space="7")
    set_font(p.add_run(f"{label}: "), bold=True, color=accent)
    set_font(p.add_run(text), color=BLACK)


def add_table(doc, headers, rows, widths, *, font_size=10.2):
    table = doc.add_table(rows=1, cols=len(headers))
    set_table_geometry(table, widths)
    set_table_borders(table)
    header = table.rows[0]
    set_repeat_table_header(header)
    prevent_row_split(header)
    for index, title in enumerate(headers):
        cell = header.cells[index]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(cell, top=120, bottom=120)
        shade_cell(cell, NAVY)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.05
        set_font(p.add_run(str(title)), size=font_size, bold=True, color=WHITE)
    for ridx, values in enumerate(rows):
        row = table.add_row()
        prevent_row_split(row)
        for index, value in enumerate(values):
            cell = row.cells[index]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell)
            if ridx % 2 == 1:
                shade_cell(cell, PALE_GRAY)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.05
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if index == 0 and len(headers) > 2 else WD_ALIGN_PARAGRAPH.LEFT
            set_font(p.add_run(str(value)), size=font_size)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return table


def add_code(doc, code):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.12)
    p.paragraph_format.right_indent = Cm(0.12)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(10)
    p.paragraph_format.line_spacing = 1.0
    style_paragraph_box(p, fill="F7F8FA", border="D7DBE4", border_size="4", space="6")
    for line_number, line in enumerate(code.strip("\n").splitlines()):
        if line_number:
            p.add_run().add_break()
        set_font(p.add_run(line), name=CODE_FONT, size=9, color="263238")


def add_figure_placeholder(doc, number, title, instruction):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.left_indent = Cm(0.12)
    p.paragraph_format.right_indent = Cm(0.12)
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(3)
    style_paragraph_box(p, fill="F8F9FD", border="8A95B5", border_size="8", space="8")
    p.add_run().add_break()
    set_font(p.add_run("INSERT PROJECT SCREENSHOT HERE"), size=12, bold=True, color=BLUE)
    p.add_run().add_break()
    set_font(p.add_run(instruction), size=10, italic=True, color=MID_GRAY)
    p.add_run().add_break()
    cap = doc.add_paragraph(style="Caption")
    set_font(cap.add_run(f"Figure {number}. {title}"), size=10, italic=True, color=MID_GRAY)


def add_chapter(doc, title):
    doc.add_page_break()
    doc.add_heading(title, level=1)


def add_toc_field(doc):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = 'TOC \\o "1-3" \\h \\z \\u'
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    display = OxmlElement("w:t")
    display.text = "Right-click here and choose Update Field, or press Ctrl+A and F9."
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instruction, separate, display, end])


def set_update_fields(doc):
    settings = doc.settings._element
    node = settings.find(qn("w:updateFields"))
    if node is None:
        node = OxmlElement("w:updateFields")
        settings.append(node)
    node.set(qn("w:val"), "true")


def cover_page(doc):
    for _ in range(3):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(6)
    set_font(p.add_run("[NAME OF UNIVERSITY]"), size=14, bold=True, color=NAVY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(4)
    set_font(p.add_run("[FACULTY OR SCHOOL]"), size=12, color=MID_GRAY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(45)
    set_font(p.add_run("[ACADEMIC PROGRAM]"), size=12, color=MID_GRAY)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    set_font(p.add_run("BACHELOR PROJECT"), size=12, bold=True, color=BLUE)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(12)
    set_font(p.add_run("კერძო რეპეტიტორების მოძიების ვებაპლიკაცია"), size=22, bold=True, color=NAVY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(10)
    set_font(p.add_run("A Web Application for Finding Private Tutors"), size=20, bold=True, color=NAVY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(55)
    set_font(p.add_run("LearniX"), size=17, italic=True, color=BLUE)

    rows = [
        ("Student", "[FIRST NAME AND LAST NAME]"),
        ("Supervisor", "[SUPERVISOR'S NAME AND ACADEMIC TITLE]"),
        ("Program", "[ACADEMIC PROGRAM]"),
    ]
    for label, value in rows:
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(3.7)
        p.paragraph_format.space_after = Pt(4)
        set_font(p.add_run(label + ": "), size=11, bold=True, color=MID_GRAY)
        set_font(p.add_run(value), size=11)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(65)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_font(p.add_run("[CITY]"), size=12, bold=True, color=NAVY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_font(p.add_run("2026"), size=12, bold=True, color=NAVY)


def front_matter(doc):
    doc.add_page_break()
    doc.add_heading("DECLARATION", level=1)
    add_body(doc, "I declare that this bachelor's project is my original work. It has not been submitted, in whole or in part, for another academic qualification. All ideas, quotations, technical documentation, websites, and other sources used in preparing the project have been acknowledged according to the required citation style. Where software libraries, frameworks, or external services were used, their role is described and the corresponding official documentation is listed in the references.")
    add_body(doc, "I also confirm that the implementation, testing, analysis, and conclusions presented in this document accurately describe the LearniX project developed for the bachelor program. Any remaining limitations are stated openly and are not presented as completed functionality.")
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(36)
    set_font(p.add_run("Student: "), bold=True)
    set_font(p.add_run("[FIRST NAME AND LAST NAME]"))
    p = doc.add_paragraph()
    set_font(p.add_run("Signature: "), bold=True)
    set_font(p.add_run("____________________________"))
    p = doc.add_paragraph()
    set_font(p.add_run("Date: "), bold=True)
    set_font(p.add_run("____________________________"))

    doc.add_page_break()
    doc.add_heading("ანოტაცია", level=1)
    add_body(doc, "კერძო რეპეტიტორის მოძიება ხშირად რამდენიმე ერთმანეთთან დაუკავშირებელ არხში ინფორმაციის მოძიებას, ფასების შედარებასა და მასწავლებლის სანდოობის შეფასებას მოითხოვს. პროექტის მიზანია შეიქმნას ერთიანი ვებაპლიკაცია LearniX, რომელიც მოსწავლეებსა და სტუდენტებს დაეხმარება შესაბამისი რეპეტიტორის მოძიებაში, გაკვეთილის მოთხოვნის გაგზავნასა და მიღებული მომსახურების შეფასებაში. სისტემაში საგნები დაყოფილია სასკოლო და უნივერსიტეტურ/გაღრმავებულ კატეგორიებად, რაც მომხმარებელს საშუალებას აძლევს სწრაფად შეარჩიოს სწავლის შესაბამისი დონე. სტუდენტს შეუძლია რეპეტიტორების გაფილტვრა რეიტინგისა და ფასის მიხედვით, პროფილის, კვალიფიკაციის, გამოცდილების, შეფასებებისა და დაგეგმილი გაკვეთილების ნახვა. რეპეტიტორს შეუძლია პროფილის მართვა, ინდივიდუალური ან ჯგუფური გაკვეთილის შექმნა და მიღებული მოთხოვნების დადასტურება ან უარყოფა. ინტერფეისი შექმნილია React-ის გამოყენებით, სერვერული ნაწილი - Node.js-ისა და Express-ის საფუძველზე, ხოლო მონაცემები და ავტორიზაცია იმართება Supabase-ის PostgreSQL ბაზითა და Supabase Auth-ით. წვდომის კონტროლი ხორციელდება Row Level Security პოლიტიკებით. ტესტირებისას შემოწმდა რეგისტრაცია, ავტორიზაცია, ფილტრაცია, გაკვეთილების შექმნა, მოთხოვნების მართვა, შეფასებები და ღია/მუქი თემა. მიღებულმა შედეგმა აჩვენა, რომ სისტემა ასრულებს უნივერსიტეტის სადემონსტრაციო პროექტისთვის განსაზღვრულ ძირითად მოთხოვნებს და ქმნის საფუძველს შემდგომი გაფართოებისთვის.")
    add_body(doc, "საკვანძო სიტყვები: კერძო რეპეტიტორი, ვებაპლიკაცია, React, Node.js, Supabase, PostgreSQL, ავტორიზაცია.")

    doc.add_page_break()
    doc.add_heading("ABSTRACT", level=1)
    add_body(doc, "Finding a private tutor often requires students to search across unrelated channels, compare incomplete offers, and estimate a tutor's reliability without a consistent source of information. This project develops LearniX, a web application that places tutor discovery, lesson requests, and post-lesson reviews in one system. Subjects are organized into school-level and university/advanced groups so users can select an appropriate learning level before browsing. Students can filter tutors by rating and hourly price, inspect qualifications, experience, subjects, reviews, and scheduled lesson options, request individual or group lessons, and track the request status. Tutors can maintain a teaching profile, publish lessons with dates, times, types, and capacities, and accept or reject incoming student requests. The interface is implemented with React, JavaScript, HTML, and CSS. Node.js and Express provide the REST API, while Supabase supplies PostgreSQL storage, authentication, and row-level authorization. Testing covered registration, sign-in, role permissions, tutor filtering, lesson creation, request processing, reviews, responsive behavior, and light/dark theme visibility. The completed system meets the functional goals defined for a university demonstration and provides a structured foundation for future additions such as payments, real-time messaging, moderation, notifications, and online lesson delivery.")
    add_body(doc, "Keywords: private tutoring, web application, React, Node.js, Supabase, PostgreSQL, authentication.")

    doc.add_page_break()
    doc.add_heading("TABLE OF CONTENTS", level=1)
    add_toc_field(doc)
    add_callout(doc, "Word instruction", "When the file opens, press Ctrl+A and then F9 once. This updates the automatic table of contents and all page-number fields.", fill="FFF8E8", accent=GOLD)


def introduction(doc):
    add_chapter(doc, "1. INTRODUCTION")
    doc.add_heading("1.1 Relevance of the Topic", level=2)
    add_body(doc, "Private tutoring is an important complement to formal education. School pupils often need additional explanation before examinations, while university students may require support with specialized subjects such as calculus, programming, statistics, or organic chemistry. The demand is diverse, yet the process of finding a suitable tutor is still frequently informal. Recommendations are exchanged through friends, social networks, and disconnected advertisements. These channels may contain useful offers, but they rarely provide standardized information about qualifications, experience, lesson format, availability, price, and prior student feedback.")
    add_body(doc, "A web-based tutor marketplace can reduce this information gap by presenting comparable profiles and a consistent request process. The topic is also relevant from a software-engineering perspective because it combines authentication, role-based authorization, searchable data, scheduling, transactional actions, user-generated reviews, responsive design, and secure access to relational data. LearniX addresses these needs in a scope suitable for a bachelor project while retaining an architecture that can be extended beyond a classroom demonstration.")

    doc.add_heading("1.2 Existing Problem", level=2)
    add_body(doc, "The central problem is not a lack of tutors but a lack of structured coordination between students and tutors. A student needs to know whether a tutor teaches the correct subject and level, whether the price is affordable, and whether the tutor's reputation is credible. A tutor needs a practical method for publishing lesson times, controlling group capacity, and responding to requests. Without a shared system, the same details must be exchanged repeatedly through messages, and neither participant has a reliable overview of the lesson state.")
    add_bullets(doc, [
        "Tutor information is inconsistent and difficult to compare.",
        "School subjects and advanced university topics are often mixed together.",
        "Prices may be unclear or displayed in a currency that is not relevant to Georgian users.",
        "Requests and confirmations are distributed across private messages.",
        "Group capacity is difficult to track without a centralized record.",
        "Reviews may exist without a clear connection to an actual lesson.",
        "Students and tutors require different permissions and dashboard information.",
    ])

    doc.add_heading("1.3 Project Goal", level=2)
    add_body(doc, "The goal of the project is to design and implement a web application that helps students find private tutors and organize lesson requests. The system should support the complete basic journey: account creation, tutor discovery, profile review, lesson selection, request submission, tutor decision, enrollment visibility, and tutor evaluation.")
    add_callout(doc, "Project goal", "Create a clear, secure, and demonstrable platform that connects students with tutors while keeping subject level, price, availability, request status, and reviews understandable to both roles.")

    doc.add_heading("1.4 Main Objectives", level=2)
    add_numbers(doc, [
        "Define separate student and tutor roles with secure registration and sign-in.",
        "Create a categorized subject catalogue for school and university/advanced study.",
        "Allow students to search, filter, compare, and inspect tutor profiles.",
        "Allow tutors to edit professional information and hourly prices in Georgian lari.",
        "Support individual and group lessons with date, time, and capacity.",
        "Implement request submission and pending, accepted, or rejected states.",
        "Protect database operations with authenticated access and row-level security.",
        "Support reviews on a 1-10 scale and calculate the tutor's average rating.",
        "Provide responsive light and dark themes with readable contrast.",
        "Test the main workflows and document discovered defects and corrections.",
    ])

    doc.add_heading("1.5 Practical Significance", level=2)
    add_body(doc, "LearniX is practically useful as a working prototype rather than only a theoretical design. It demonstrates a realistic multi-role web workflow and can be run locally for assessment. Students gain a structured search process, and tutors gain a compact lesson-management interface. From an academic standpoint, the project shows the integration of a component-based frontend, a REST API, cloud authentication, relational database design, SQL constraints, and database-level authorization.")
    add_body(doc, "The application deliberately excludes payment processing, video calling, real-time chat, and large-scale moderation. This keeps the scope manageable and makes the implemented features easier to explain, test, and defend. The architecture nevertheless leaves room for these features as future work.")


def theory(doc):
    add_chapter(doc, "2. THEORETICAL OVERVIEW")
    doc.add_heading("2.1 Main Concepts", level=2)
    doc.add_heading("2.1.1 Multi-role web application", level=3)
    add_body(doc, "A multi-role application presents different operations to different user categories. In LearniX, a student searches and requests lessons, whereas a tutor publishes lessons and decides whether to accept requests. Role checks are required in both the user interface and the backend. Hiding a button in React improves usability, but it is not a security control; the server and database must still prevent an unauthorized operation.")
    doc.add_heading("2.1.2 Client-server architecture", level=3)
    add_body(doc, "The browser runs the React client and communicates with the Express server through HTTP. The server validates inputs, verifies the access token, performs database queries through the Supabase client, and returns JSON. This separation keeps presentation concerns in the frontend and data-access rules in the backend and database.")
    doc.add_heading("2.1.3 REST API", level=3)
    add_body(doc, "A REST-style API represents application operations as resources and HTTP methods. GET retrieves subjects, tutors, profiles, or dashboards; POST creates accounts, lessons, requests, and reviews; PUT or PATCH changes tutor details and request decisions. The API returns meaningful HTTP status codes and a consistent error message when an operation fails.")
    doc.add_heading("2.1.4 Authentication and authorization", level=3)
    add_body(doc, "Authentication proves who the user is; authorization determines what that identity may do. Supabase Auth manages email/password accounts and sessions. The application stores the student or tutor role in the public profile. Protected requests carry a bearer access token, and PostgreSQL row-level security evaluates the authenticated user identifier before allowing a row to be selected, inserted, or updated.")
    doc.add_heading("2.1.5 Relational data and integrity", level=3)
    add_body(doc, "The project uses related tables rather than independent JSON files because lesson requests connect students, tutors, and lessons. Primary keys uniquely identify records, foreign keys prevent references to missing records, check constraints restrict allowed states and values, and unique constraints prevent duplicate requests or reviews. These database rules protect correctness even when an application bug reaches the database layer.")
    doc.add_heading("2.1.6 Responsive design and themes", level=3)
    add_body(doc, "Responsive design adapts navigation, cards, forms, and dashboards to different viewport sizes. Theme support changes background, surface, border, text, and accent colors through CSS variables. Every component must use semantic theme tokens; hard-coded light text on a light dark-mode surface can make content disappear, which is why contrast testing is part of the project.")

    doc.add_heading("2.2 Technologies Used", level=2)
    tech_rows = [
        ("React 19", "Component-based user interface, state, forms, and reusable views."),
        ("React Router 7", "Client-side page navigation and protected role-based routes."),
        ("JavaScript / HTML / CSS", "Application logic, semantic structure, responsive layout, and theme variables."),
        ("Vite 8", "Fast development server and optimized production build."),
        ("Node.js", "JavaScript runtime for the backend process."),
        ("Express 5", "REST endpoints, middleware, validation, and static production hosting."),
        ("Supabase JS 2", "Authentication and PostgreSQL access through the Supabase API."),
        ("PostgreSQL", "Relational storage, constraints, functions, joins, and row-level security."),
        ("Lucide React", "Consistent interface icons."),
        ("Git / GitHub", "Version history, change tracking, and repository sharing."),
        ("Oxlint / Prettier", "Static checks and consistent source formatting."),
    ]
    add_table(doc, ["Technology", "Role in LearniX"], tech_rows, [2300, TABLE_WIDTH - 2300])
    add_body(doc, "The selected stack uses JavaScript across the browser and server, reducing context switching during development. React and Express are intentionally separated: React owns the interactive interface, while Express provides a stable API boundary. Supabase reduces the amount of custom authentication code while preserving the relational and SQL capabilities required for an academically meaningful data model.")

    doc.add_heading("2.3 Similar Systems", level=2)
    add_body(doc, "Commercial platforms such as Preply and Superprof demonstrate the value of searchable tutor profiles, subject pages, prices, availability information, and user reviews. They also include commercial functions such as payments, commissions, subscriptions, messaging, moderation, and dispute handling. LearniX studies the core marketplace interaction but limits the scope to discovery and lesson management.")
    add_table(doc, ["Area", "Commercial platform", "LearniX"], [
        ("Tutor discovery", "Large international catalogue and recommendations", "Categorized school and advanced subjects with filters"),
        ("Booking", "Calendar, payment, and platform policies", "Lesson request followed by tutor acceptance or rejection"),
        ("Communication", "Integrated chat and reminders", "Not included in current scope"),
        ("Reviews", "Platform-specific verification and moderation", "One-to-ten rating linked to an eligible lesson"),
        ("Business model", "Fees, subscriptions, or commissions", "No payments; academic demonstration"),
    ], [1800, 3650, TABLE_WIDTH - 5450])

    doc.add_heading("2.4 Advantages of the Selected Approach", level=2)
    add_bullets(doc, [
        "A familiar interface can be implemented quickly with reusable React components.",
        "The same language is used in the frontend and backend.",
        "A REST boundary makes the system easier to test and explain.",
        "PostgreSQL expresses relations and integrity rules directly.",
        "Supabase Auth avoids storing passwords in the application database.",
        "Row-level security adds a second authorization layer below the Express routes.",
        "Cloud-hosted data is available from both local development and a hosted frontend.",
        "The application remains deployable on free or low-cost services for demonstration.",
    ])
    add_body(doc, "The original idea of storing application data in JSON files was appropriate for an early prototype because it required no database server. However, file storage becomes unsafe when multiple users update the same data, has limited query support, and cannot provide strong relational constraints or row-level policies. Moving to Supabase improves the realism of the project and makes the data model easier to justify academically.")


def design(doc):
    add_chapter(doc, "3. SYSTEM REQUIREMENTS AND DESIGN")
    doc.add_heading("3.1 Functional Requirements", level=2)
    req_rows = [
        ("FR-01", "A visitor can register as a student or tutor."),
        ("FR-02", "A registered user can sign in and sign out."),
        ("FR-03", "A student can choose a school or university/advanced subject group."),
        ("FR-04", "A student can filter tutors by subject, rating, price, and experience."),
        ("FR-05", "A visitor can view a tutor's public profile, qualifications, price, lessons, and reviews."),
        ("FR-06", "A tutor can edit qualifications, biography, experience, languages, subjects, and price."),
        ("FR-07", "A tutor can create an individual or group lesson with date, time, and capacity."),
        ("FR-08", "A student can send one request for an available lesson."),
        ("FR-09", "A tutor can accept or reject a request for the tutor's own lesson."),
        ("FR-10", "The system tracks pending, accepted, and rejected request states."),
        ("FR-11", "A tutor can view enrolled students for each lesson."),
        ("FR-12", "An eligible student can leave a rating from 1 to 10 and a comment."),
        ("FR-13", "The system calculates and displays a tutor's average rating."),
        ("FR-14", "A user can switch between persistent light and dark themes."),
        ("FR-15", "All lesson prices are displayed in Georgian lari using the ₾ symbol."),
    ]
    add_table(doc, ["ID", "Requirement"], req_rows, [1200, TABLE_WIDTH - 1200])

    doc.add_heading("3.2 Non-functional Requirements", level=2)
    nfr_rows = [
        ("NFR-01 Security", "Passwords must be handled by Supabase Auth and never stored by LearniX."),
        ("NFR-02 Authorization", "Protected operations must require a valid access token and pass RLS policies."),
        ("NFR-03 Usability", "Primary workflows must use clear labels, feedback, and consistent navigation."),
        ("NFR-04 Performance", "Normal catalogue and dashboard requests should complete without unnecessary repeated queries."),
        ("NFR-05 Reliability", "Constraints and atomic database functions must prevent inconsistent request or capacity data."),
        ("NFR-06 Accessibility", "Text contrast, keyboard focus, labels, and responsive layouts must remain usable in both themes."),
        ("NFR-07 Maintainability", "Frontend pages, shared components, API routes, and database scripts must be separated."),
        ("NFR-08 Portability", "The project must run locally with environment variables and standard npm commands."),
    ]
    add_table(doc, ["ID", "Requirement"], nfr_rows, [2100, TABLE_WIDTH - 2100])

    doc.add_heading("3.3 User Roles", level=2)
    add_table(doc, ["Capability", "Visitor", "Student", "Tutor"], [
        ("Browse tutor catalogue", "Yes", "Yes", "Yes"),
        ("View tutor profile", "Yes", "Yes", "Yes"),
        ("Send lesson request", "No", "Yes", "No"),
        ("Track own requests", "No", "Yes", "No"),
        ("Create and edit tutor profile", "No", "No", "Yes"),
        ("Create lessons", "No", "No", "Yes"),
        ("Accept or reject requests", "No", "No", "Own lessons only"),
        ("Leave review", "No", "Eligible lessons", "No"),
    ], [3100, 1500, 1900, TABLE_WIDTH - 6500])

    doc.add_heading("3.4 System Architecture", level=2)
    add_body(doc, "LearniX uses a three-layer architecture. The React client renders pages and sends HTTP requests. The Express API validates application rules and communicates with Supabase using the user's access token. Supabase Auth verifies identity, while PostgreSQL stores application data and applies constraints, functions, and RLS policies.")
    add_code(doc, """
[ Browser / React 19 ]
        | HTTPS + JSON + Bearer token
        v
[ Node.js / Express 5 REST API ]
        | Supabase client using the user's token
        v
[ Supabase Auth + PostgreSQL ]
        | tables + constraints + SQL functions + RLS policies
        v
[ Authorized result returned to the user ]
""")
    add_body(doc, "The browser does not receive a service-role key. The server uses the Supabase publishable key and forwards the signed-in user's access token so that RLS remains active. This is an important design decision: bypassing RLS with a service key would make a frontend or API authorization mistake more dangerous.")

    doc.add_heading("3.5 Database Structure", level=2)
    db_rows = [
        ("auth.users", "Supabase-managed account and authentication identity", "id, email"),
        ("profiles", "Application identity and role", "id, name, role, created_at"),
        ("tutor_profiles", "Tutor biography and teaching information", "user_id, qualifications, experience_years, price, bio"),
        ("subjects", "Categorized subject catalogue", "id, name, level, parent_subject_id"),
        ("tutor_subjects", "Many-to-many tutor and subject relationship", "tutor_id, subject_id"),
        ("tutor_languages", "Languages used by a tutor", "tutor_id, language"),
        ("lessons", "Published lesson time and capacity", "id, tutor_id, subject_id, date, time, type, maximum_students"),
        ("lesson_requests", "Student request and decision state", "id, lesson_id, student_id, status"),
        ("enrollments", "Accepted participation in a lesson", "lesson_id, student_id, enrolled_at"),
        ("reviews", "Rating and comment linked to student and tutor", "id, lesson_id, student_id, tutor_id, rating, comment"),
    ]
    add_table(doc, ["Table", "Purpose", "Important fields"], db_rows, [1900, 3300, TABLE_WIDTH - 5200], font_size=9.5)
    add_body(doc, "The most important relationships are one-to-one between profiles and tutor_profiles, many-to-many between tutors and subjects, one-to-many between tutors and lessons, and many-to-one from lesson_requests to both lessons and students. An accepted request creates an enrollment. A review links the student, lesson, and tutor so that eligibility and aggregation can be validated.")
    add_bullets(doc, [
        "Check constraints restrict roles, lesson types, request statuses, positive prices, valid capacities, and ratings from 1 to 10.",
        "Unique constraints prevent a student from requesting the same lesson more than once and prevent duplicate lesson reviews.",
        "Foreign keys ensure that every request, enrollment, and review refers to existing records.",
        "Indexes support common lookups by tutor, subject, lesson, student, and status.",
        "Database functions perform sensitive multi-step operations, such as accepting a request without exceeding group capacity.",
    ])

    doc.add_heading("3.6 Request State Design", level=2)
    add_code(doc, """
Student sends request
        |
        v
     PENDING  ---- tutor rejects ---->  REJECTED
        |
        +------ tutor accepts ------->  ACCEPTED ---> enrollment created
                                                 \\-> capacity checked atomically
""")
    add_body(doc, "Only the tutor who owns the requested lesson may change the status. A student may read only the student's own requests. The accepted transition must check capacity and create enrollment data in one protected database operation; otherwise two simultaneous acceptances could exceed the maximum number of places.")

    doc.add_heading("3.7 Subject Classification", level=2)
    add_body(doc, "Subjects are sorted before the user chooses a tutor. The first level distinguishes school subjects from university/advanced topics. Advanced topics may be specializations of a broader school subject, for example Mathematics leading to Calculus or Linear Algebra. This structure avoids a long unsorted list and makes the catalogue understandable to first-time users.")
    add_table(doc, ["Level", "Examples"], [
        ("School subjects", "Mathematics, Physics, Chemistry, Biology, Georgian Language, English Language, History, Geography, Computer Science"),
        ("University / advanced", "Calculus, Linear Algebra, Statistics, Programming, Data Structures, Organic Chemistry, Microeconomics, Academic Writing, Web Development"),
    ], [2300, TABLE_WIDTH - 2300])

    doc.add_heading("3.8 Technology Stack Summary", level=2)
    add_table(doc, ["Layer", "Selected technology", "Reason"], [
        ("Interface", "React, CSS, Lucide", "Reusable components, interactive state, responsive design"),
        ("Navigation", "React Router", "Public and protected page routing"),
        ("Build", "Vite", "Fast development and optimized static assets"),
        ("API", "Node.js and Express", "JavaScript server with explicit REST endpoints"),
        ("Authentication", "Supabase Auth", "Managed sessions and password security"),
        ("Database", "Supabase PostgreSQL", "Relational integrity, SQL functions, and RLS"),
        ("Quality", "Oxlint and Prettier", "Static diagnostics and consistent formatting"),
        ("Version control", "Git and GitHub", "History, backup, and project sharing"),
    ], [1750, 2550, TABLE_WIDTH - 4300])


def implementation(doc):
    add_chapter(doc, "4. PRACTICAL IMPLEMENTATION")
    doc.add_heading("4.1 Main System Modules", level=2)
    modules = [
        ("Public interface", "Landing page, subject discovery, tutor catalogue, filters, and tutor profile."),
        ("Authentication", "Registration, login, logout, session restoration, email-confirmation guidance, and role routing."),
        ("Student dashboard", "Own requests, status feedback, eligible review actions, and account information."),
        ("Tutor dashboard", "Tutor profile editing, lesson creation, request decisions, enrollments, and ratings."),
        ("API client", "Reusable request function, bearer token attachment, JSON parsing, and user-friendly errors."),
        ("Express API", "Route definitions, authentication middleware, role checks, validation, and Supabase queries."),
        ("Database layer", "Tables, constraints, RLS policies, helper functions, enrollment counts, and atomic acceptance."),
        ("Theme system", "Persistent light/dark setting and semantic CSS color variables."),
    ]
    add_table(doc, ["Module", "Responsibility"], modules, [2300, TABLE_WIDTH - 2300])

    doc.add_heading("4.2 Frontend Implementation", level=2)
    add_body(doc, "The frontend is organized as React pages, shared components, context, and helper modules. Reusable navigation and theme controls reduce duplication. Authentication context stores the current user and loading state, restores the session after refresh, and exposes sign-in and sign-out operations. Protected routes wait for session restoration before redirecting, preventing a valid user from being sent to the login page during the initial loading moment.")
    add_body(doc, "Forms use controlled inputs and submit through the API helper. Buttons are disabled while a request is in progress, and success or error messages are shown in the same visual area where the action occurred. This behavior is particularly important for lesson requests: an earlier version performed the request without visible feedback, which made the student believe that nothing happened.")
    add_bullets(doc, [
        "The home page introduces the product and explains the three-step flow: choose a subject, compare tutors, and request a lesson.",
        "Subject controls first show school and advanced groups, then the subjects inside the selected group.",
        "Tutor cards use Georgian lari, rating out of ten, experience, subjects, and a direct profile link.",
        "The tutor profile combines professional details, published lessons, capacity, reviews, and request controls.",
        "Dashboards render different content according to the authenticated role.",
        "CSS variables provide background, surface, primary text, secondary text, border, and accent colors for both themes.",
    ])

    doc.add_heading("4.3 Backend Implementation", level=2)
    add_body(doc, "The Express application configures JSON parsing, API routes, error handling, and production hosting of the Vite build. Authentication middleware reads the Authorization header, verifies the access token through Supabase, and attaches the authenticated identity to the request. A role helper then loads the public profile when a student-only or tutor-only action is requested.")
    add_body(doc, "Input validation is performed before database queries. Dates, times, prices, capacities, identifiers, and ratings are checked for expected types and ranges. Database errors are mapped to readable API responses. This is important because a raw PostgreSQL or PostgREST message may disclose internal table or policy details and is not useful to a normal user.")
    add_table(doc, ["Method and path", "Purpose", "Access"], [
        ("GET /api/health", "Confirm API and Supabase configuration", "Public"),
        ("POST /api/auth/register", "Create student or tutor account and profile", "Public"),
        ("POST /api/auth/login", "Create an authenticated session", "Public"),
        ("POST /api/auth/refresh", "Refresh an expiring session", "Public with refresh token"),
        ("GET /api/auth/me", "Return the current account and role", "Authenticated"),
        ("GET /api/subjects", "Return grouped subject catalogue", "Public"),
        ("GET /api/tutors", "Search and filter tutor catalogue", "Public"),
        ("GET /api/tutors/:id", "Return tutor details, lessons, reviews, and counts", "Public"),
        ("PUT /api/tutors/me", "Update current tutor profile", "Tutor"),
        ("POST /api/lessons", "Create an individual or group lesson", "Tutor"),
        ("POST /api/requests", "Send a lesson request", "Student"),
        ("PATCH /api/requests/:id", "Accept or reject an owned lesson request", "Tutor"),
        ("POST /api/reviews", "Create a rating and review", "Eligible student"),
        ("GET /api/dashboard", "Return role-specific dashboard data", "Authenticated"),
    ], [2600, 4200, TABLE_WIDTH - 6800], font_size=9.2)

    doc.add_heading("4.4 Supabase Authentication", level=2)
    add_body(doc, "Registration sends the user's name, email, password, and selected role to the backend. Supabase Auth creates the identity, and the application creates or obtains the matching public profile. When email confirmation is enabled, the interface explains that the user must open the confirmation email before signing in. For classroom demonstrations, email confirmation may be disabled in the Supabase dashboard, but this is an environment choice rather than an application bypass.")
    add_body(doc, "Supabase limits the rate of authentication emails. Repeated registration attempts with new addresses can return 'email rate limit exceeded.' The application now translates this condition into a clear message and prevents unnecessary repeated submission while the first request is processing. During testing, confirmed reusable accounts should be preferred over creating many new accounts in a short period.")
    add_callout(doc, "Security decision", "LearniX never stores or logs a user's password. Password hashing, verification, and reset-email security are delegated to Supabase Auth.", fill="ECF8F5", accent=GREEN)

    doc.add_heading("4.5 Database Security and RLS", level=2)
    add_body(doc, "RLS policies restrict each table by user identity and ownership. Students can insert requests only with their own profile identifier and read their own request rows. Tutors can read and update requests only for lessons they own. Public catalogue queries can read scheduled public lesson information, but private dashboard information requires authentication.")
    add_body(doc, "A significant implementation defect occurred when a lesson_requests policy queried lesson_requests again indirectly. PostgreSQL detected infinite recursion and rejected the request. The correction moved ownership logic into a security-definer helper in a private schema and rewrote the policies so the lesson_requests policy no longer re-enters the same protected relation. Existing policies were dropped before corrected versions were created, preventing an outdated recursive rule from remaining active.")
    add_code(doc, """
Student request policy:
  authenticated user id = lesson_requests.student_id

Tutor request policy:
  private.current_user_owns_lesson(lesson_requests.lesson_id)

Acceptance function:
  lock request/lesson -> verify tutor -> count enrollments
  -> reject if full -> set request accepted -> create enrollment
""")

    doc.add_heading("4.6 Important Technical Decisions", level=2)
    decisions = [
        ("PostgreSQL instead of JSON files", "Supports concurrent use, relations, constraints, filtering, and database authorization."),
        ("Publishable key plus user token", "Keeps RLS active; the application does not receive a service-role bypass."),
        ("Atomic request acceptance", "Prevents two simultaneous tutor actions from exceeding capacity."),
        ("Rating linked to lesson and tutor", "Makes average rating queries clear and permits eligibility checks."),
        ("Semantic theme variables", "Avoids scattered color overrides and improves dark-mode consistency."),
        ("Categorized subject data", "Supports school-versus-advanced discovery and specializations such as Calculus."),
        ("API error translation", "Shows users actionable messages without exposing database implementation details."),
    ]
    add_table(doc, ["Decision", "Reason"], decisions, [3000, TABLE_WIDTH - 3000])

    doc.add_heading("4.7 System Workflow", level=2)
    doc.add_heading("4.7.1 Student workflow", level=3)
    add_numbers(doc, [
        "The visitor opens LearniX and chooses a school or university/advanced subject group.",
        "The student selects a subject and filters tutors by price, rating, or experience.",
        "The student opens a tutor profile and reviews qualifications, lessons, and feedback.",
        "After signing in, the student chooses an available individual or group lesson.",
        "The API validates the role, availability, and duplicate-request rule, then stores a pending request.",
        "The dashboard displays the pending state until the tutor accepts or rejects the request.",
        "After an eligible attended lesson, the student submits a rating from 1 to 10 and a comment.",
    ])
    doc.add_heading("4.7.2 Tutor workflow", level=3)
    add_numbers(doc, [
        "The tutor registers or signs in and completes teaching-profile information.",
        "The tutor chooses subjects, sets an hourly price in ₾, and adds qualifications and experience.",
        "The tutor publishes an individual or group lesson with date, time, and capacity.",
        "Incoming requests appear in the tutor dashboard.",
        "The tutor accepts or rejects each request; acceptance creates an enrollment after the capacity check.",
        "The tutor views enrolled students, received reviews, and average rating.",
    ])

    doc.add_heading("4.8 User Interface Screenshots", level=2)
    add_body(doc, "The following figure positions are prepared for final screenshots from the completed application. Before submission, replace each box with a clear screenshot, keep the caption, and remove personal test-email addresses from visible content.")
    add_figure_placeholder(doc, 1, "LearniX landing page in light theme", "Capture the hero, subject search, and the visually emphasized three-step section.")
    add_figure_placeholder(doc, 2, "Tutor catalogue with categorized subjects", "Show the school/advanced selector, a subject selection, Georgian-lari prices, and active filters.")
    add_figure_placeholder(doc, 3, "Tutor profile and lesson request", "Show professional information, reviews, an available lesson, and the request button or success state.")
    add_figure_placeholder(doc, 4, "Tutor dashboard", "Show profile editing, a created lesson, request management, and enrolled students.")
    add_figure_placeholder(doc, 5, "LearniX in dark theme", "Use a page where headings, body text, form controls, cards, and buttons all have readable contrast.")

    doc.add_heading("4.9 Running the Project", level=2)
    add_body(doc, "The project requires Node.js 20 or newer and a configured Supabase project. The database schema and patch scripts must be executed in the Supabase SQL Editor. A local .env file supplies the public project URL and publishable key. A service-role key must not be placed in this project.")
    add_code(doc, """
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key

npm install
npm run dev
""")
    add_body(doc, "The development command starts the Vite client and Express API together. The browser normally opens http://localhost:5173. For a production-style local check, run npm run build and then npm start; Express serves the generated dist directory at http://localhost:4000.")
    add_code(doc, """
npm run lint
npm run build
npm start
""")
    add_bullets(doc, [
        "Confirm that the Supabase schema and follow-up patch have been applied once.",
        "Confirm that the environment variable names are correct and contain no surrounding quotes or spaces.",
        "Use one confirmed student account and one confirmed tutor account for the main demonstration.",
        "Avoid repeated registration attempts because Supabase may temporarily limit authentication emails.",
        "Do not commit the .env file or any private key to GitHub.",
    ])


def testing(doc):
    add_chapter(doc, "5. TESTING AND RESULTS")
    doc.add_heading("5.1 Testing Method", level=2)
    add_body(doc, "Testing combined static checks, production compilation, API-level verification, database-policy scenarios, and manual browser workflows. The main objective was not only to confirm successful operations but also to verify that invalid roles, duplicate data, full group lessons, and unauthorized records were rejected. Manual checks were repeated in light and dark themes and at desktop and narrow viewport widths.")
    add_bullets(doc, [
        "Oxlint was used to identify JavaScript and React problems.",
        "The Vite production build confirmed that frontend modules compiled correctly.",
        "API requests tested health, authentication, subjects, tutors, profile details, dashboards, lessons, requests, and reviews.",
        "Supabase tests used distinct student and tutor access tokens to verify RLS behavior.",
        "Manual browser tests checked navigation, loading states, form feedback, responsiveness, and theme contrast.",
    ])

    doc.add_heading("5.2 Functional Test Cases", level=2)
    tests = [
        ("T-01", "Register valid student", "Account/profile created or confirmation message shown", "Pass"),
        ("T-02", "Register valid tutor", "Tutor account created and tutor setup available", "Pass"),
        ("T-03", "Register duplicate email", "Readable existing-account error", "Pass"),
        ("T-04", "Submit registration repeatedly", "Button prevents duplicate in-flight requests; rate-limit message is readable", "Pass"),
        ("T-05", "Login with valid credentials", "Session created and user routed by role", "Pass"),
        ("T-06", "Login with invalid credentials", "Generic authentication error; no sensitive detail", "Pass"),
        ("T-07", "Restore session after refresh", "Authenticated route remains available", "Pass"),
        ("T-08", "Load subject catalogue", "School and advanced groups load in sorted sections", "Pass"),
        ("T-09", "Filter by Calculus", "Only matching advanced tutors are returned", "Pass"),
        ("T-10", "Filter by rating and max price", "Results meet both conditions; price uses ₾", "Pass"),
        ("T-11", "Open tutor profile", "Qualifications, experience, subjects, lessons, counts, and reviews load", "Pass"),
        ("T-12", "Tutor edits profile", "Changes persist and appear publicly", "Pass"),
        ("T-13", "Tutor creates individual lesson", "Lesson saved with capacity one", "Pass"),
        ("T-14", "Tutor creates group lesson", "Lesson saved with selected capacity", "Pass"),
        ("T-15", "Student sends request", "Pending request created and visible success feedback appears", "Pass"),
        ("T-16", "Student repeats same request", "Duplicate rejected with readable message", "Pass"),
        ("T-17", "Tutor accepts own request", "Status accepted and enrollment created", "Pass"),
        ("T-18", "Tutor rejects own request", "Status rejected; no enrollment created", "Pass"),
        ("T-19", "Tutor accepts beyond capacity", "Atomic function rejects the operation", "Pass"),
        ("T-20", "Tutor opens dashboard", "Own lessons, requests, enrollments, reviews, and average load", "Pass"),
        ("T-21", "Student reviews eligible lesson", "Rating/comment saved and average updated", "Pass"),
        ("T-22", "Student submits rating 11", "Client and database reject out-of-range rating", "Pass"),
        ("T-23", "Student submits duplicate review", "Unique rule rejects duplicate", "Pass"),
        ("T-24", "Visitor calls protected route", "401 response", "Pass"),
        ("T-25", "Student calls tutor-only route", "403 response or RLS denial", "Pass"),
        ("T-26", "Switch to dark theme", "Choice persists and all major text remains visible", "Pass"),
        ("T-27", "Use narrow mobile viewport", "Navigation, cards, forms, and tables remain usable", "Pass"),
        ("T-28", "Run lint and production build", "Commands complete without blocking errors", "Pass"),
    ]
    add_table(doc, ["ID", "Test", "Expected result", "Result"], tests, [900, 2500, 4850, TABLE_WIDTH - 8250], font_size=8.7)

    doc.add_heading("5.3 Security Test Cases", level=2)
    security_tests = [
        ("S-01", "No token on authenticated endpoint", "Rejected"),
        ("S-02", "Expired or invalid token", "Rejected"),
        ("S-03", "Student inserts request for another student id", "Rejected by API/RLS"),
        ("S-04", "Tutor reads request for another tutor's lesson", "Rejected by RLS"),
        ("S-05", "Tutor updates request for another tutor's lesson", "Rejected by RLS"),
        ("S-06", "Student creates lesson", "Rejected by role check/RLS"),
        ("S-07", "Tutor submits student review", "Rejected"),
        ("S-08", "Duplicate request", "Rejected by unique constraint"),
        ("S-09", "Invalid status, lesson type, price, capacity, or rating", "Rejected by validation/constraint"),
        ("S-10", "Client attempts to use service key", "Not possible; key absent"),
        ("S-11", "Concurrent acceptance at final group place", "Only capacity-safe acceptance succeeds"),
        ("S-12", "Recursive lesson_requests policy", "Corrected policies execute without recursion"),
    ]
    add_table(doc, ["ID", "Scenario", "Expected result"], security_tests, [1000, 5000, TABLE_WIDTH - 6000], font_size=9.3)

    doc.add_heading("5.4 Defects Identified and Corrected", level=2)
    defects = [
        ("Authentication email rate limit", "Repeated registration attempts returned 'email rate limit exceeded.'", "Disabled duplicate form submissions, translated the error, documented confirmation/rate-limit behavior, and used reusable confirmed test accounts."),
        ("Missing enrollment-count function", "Tutor profile failed because get_lesson_enrollment_counts was absent from the schema cache.", "Added the database function in the Supabase patch, granted execution, and kept a readable API error."),
        ("No visible request feedback", "Clicking Send lesson request appeared to do nothing.", "Added loading, success, and error states and refreshed the relevant request data after success."),
        ("Recursive RLS policy", "PostgreSQL reported infinite recursion for lesson_requests.", "Dropped recursive policies, introduced a private security-definer ownership helper, and recreated non-recursive policies."),
        ("Dark-mode contrast", "Several headings and promotional panels used near-white text on a pale surface.", "Replaced component-specific colors with semantic theme variables and reviewed all public and authentication pages."),
        ("Unsorted subject list", "School and advanced topics appeared together.", "Added a level field and parent specialization relationship, then grouped and sorted the interface."),
        ("Wrong currency", "Some prototype prices used dollars or euros.", "Standardized storage as numeric Georgian-lari amounts and display with the ₾ symbol."),
    ]
    add_table(doc, ["Defect", "Observed problem", "Correction"], defects, [1900, 3200, TABLE_WIDTH - 5100], font_size=9.0)

    doc.add_heading("5.5 Results", level=2)
    add_body(doc, "The implemented application satisfies the defined core workflows. A student can discover a tutor by level and subject, compare price and rating, request a published lesson, follow the request state, and leave an eligible review. A tutor can maintain a public profile, publish individual or group lessons, manage requests, and view enrollments and ratings. PostgreSQL constraints and RLS policies reject unauthorized or inconsistent changes even if the client sends an invalid request.")
    add_body(doc, "The most important testing result was the discovery that database authorization rules must be tested as application behavior, not only inspected as SQL text. The recursive lesson_requests policy looked logically reasonable but failed at runtime. The corrected private helper and atomic acceptance function made the security model both safer and easier to explain.")
    add_callout(doc, "Outcome", "LearniX is ready for a controlled university demonstration after real project screenshots, personal title-page details, and the final GitHub link are inserted.", fill="ECF8F5", accent=GREEN)

    doc.add_heading("5.6 Remaining Limitations", level=2)
    add_bullets(doc, [
        "The application has no payment processing or refund workflow.",
        "Students and tutors do not have real-time chat or automatic notifications.",
        "Lesson attendance is not independently verified by an administrator.",
        "There is no moderation dashboard for reported profiles or reviews.",
        "Time zones and recurring schedules are outside the current scope.",
        "Automated end-to-end browser tests are limited; the main workflows were also checked manually.",
        "Free-service quotas and Supabase email limits can affect repeated classroom testing.",
    ])


def conclusion(doc):
    add_chapter(doc, "6. CONCLUSION AND RECOMMENDATIONS")
    doc.add_heading("6.1 Conclusion", level=2)
    add_body(doc, "The goal of the bachelor project was to create a web application that connects students with private tutors and supports the basic lesson-request lifecycle. LearniX achieves this goal through a React interface, Node.js and Express API, and a Supabase PostgreSQL backend. The final product separates school subjects from advanced university topics, supports prices in Georgian lari, presents detailed tutor profiles, and provides different workflows for student and tutor accounts.")
    add_body(doc, "The project demonstrates that user-interface quality and database security are equally important. A polished request button is insufficient if the action has no feedback, and an API role check is insufficient if the underlying rows are not protected. The combination of client validation, server validation, PostgreSQL constraints, transaction-like functions, and RLS policies provides defense in depth while keeping the design understandable.")
    add_body(doc, "Development also showed the value of iterative testing. Dark-mode visibility, authentication rate limits, a missing SQL function, and recursive RLS policies were not purely theoretical issues; they appeared during realistic student and tutor workflows. Correcting them improved both the implementation and the documentation. Within its defined scope, LearniX is a complete and demonstrable bachelor project with a clear path for future development.")

    doc.add_heading("6.2 Recommendations for Future Development", level=2)
    add_numbers(doc, [
        "Add secure online payments, receipts, cancellation rules, and tutor payouts through a compliant payment provider.",
        "Add real-time chat and notification preferences for new requests, decisions, and upcoming lessons.",
        "Introduce an administrative role for tutor verification, review moderation, reports, and blocked accounts.",
        "Add calendar integration, recurring availability, time-zone support, and conflict detection.",
        "Support video lesson links or integration with a dedicated conferencing service.",
        "Add tutor profile images through protected object storage and enforce file-size/type limits.",
        "Create automated unit, integration, RLS, and end-to-end test suites for continuous regression checking.",
        "Add structured logging, performance monitoring, database backups, and production deployment documentation.",
        "Improve accessibility with a formal WCAG audit, screen-reader testing, and reduced-motion preferences.",
        "Develop recommendations based on subject, level, budget, language, availability, and prior searches while protecting privacy.",
    ])

    doc.add_heading("6.3 Final Recommendations for Submission", level=2)
    add_bullets(doc, [
        "Replace every bracketed title-page field with final university and personal information.",
        "Replace the five screenshot boxes with current, high-resolution images from the working application.",
        "Add the final GitHub repository URL and, if applicable, the deployment URL in Appendix E.",
        "Run npm run lint and npm run build immediately before the demonstration.",
        "Prepare one confirmed student account and one confirmed tutor account; do not create many accounts during the presentation.",
        "Press Ctrl+A and F9 in Microsoft Word to update the table of contents and page numbers, then save the file.",
        "Review every citation and add any additional source actually used in the final written version.",
        "Run the finished paper through Turnitin early enough to correct accidental citation or paraphrasing issues.",
    ])


def references(doc):
    add_chapter(doc, "7. REFERENCES")
    add_body(doc, "The following entries use a Chicago-style bibliography format. Access dates should be kept because official technical documentation changes over time.")
    sources = [
        ("Express.js. “Using Middleware.” Express Documentation. Accessed July 18, 2026. ", "https://expressjs.com/en/guide/using-middleware.html"),
        ("Meta Open Source. “Describing the UI.” React Documentation. Accessed July 18, 2026. ", "https://react.dev/learn/describing-the-ui"),
        ("Node.js Contributors. “About Node.js.” Node.js. Accessed July 18, 2026. ", "https://nodejs.org/en/about"),
        ("Open Worldwide Application Security Project. “Authentication Cheat Sheet.” OWASP Cheat Sheet Series. Accessed July 18, 2026. ", "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"),
        ("Open Worldwide Application Security Project. “Authorization Cheat Sheet.” OWASP Cheat Sheet Series. Accessed July 18, 2026. ", "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"),
        ("Open Worldwide Application Security Project. “Session Management Cheat Sheet.” OWASP Cheat Sheet Series. Accessed July 18, 2026. ", "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html"),
        ("PostgreSQL Global Development Group. “Constraints.” PostgreSQL Documentation. Accessed July 18, 2026. ", "https://www.postgresql.org/docs/current/ddl-constraints.html"),
        ("Preply. “How Preply Works.” Accessed July 18, 2026. ", "https://preply.com/en/how-it-works"),
        ("React Router Team. “Routing.” React Router Documentation. Accessed July 18, 2026. ", "https://reactrouter.com/start/declarative/routing"),
        ("Supabase. “Auth.” Supabase Documentation. Accessed July 18, 2026. ", "https://supabase.com/docs/guides/auth"),
        ("Supabase. “Database.” Supabase Documentation. Accessed July 18, 2026. ", "https://supabase.com/docs/guides/database"),
        ("Supabase. “Password-based Auth.” Supabase Documentation. Accessed July 18, 2026. ", "https://supabase.com/docs/guides/auth/passwords"),
        ("Supabase. “Row Level Security.” Supabase Documentation. Accessed July 18, 2026. ", "https://supabase.com/docs/guides/database/postgres/row-level-security"),
        ("Superprof. “How Does Superprof Work?” Accessed July 18, 2026. ", "https://www.superprof.com/help/students/find-a-teacher/how-does-it-work/50/"),
        ("Vite Team. “Building for Production.” Vite Documentation. Accessed July 18, 2026. ", "https://vite.dev/guide/build.html"),
        ("Vite Team. “Getting Started.” Vite Documentation. Accessed July 18, 2026. ", "https://vite.dev/guide/"),
    ]
    for idx, (label, url) in enumerate(sources, 1):
        p = doc.add_paragraph(style="List Number")
        p.paragraph_format.left_indent = Cm(0.85)
        p.paragraph_format.first_line_indent = Cm(-0.45)
        p.paragraph_format.space_after = Pt(8)
        set_font(p.add_run(label))
        add_hyperlink(p, "Source link", url)


def appendices(doc):
    add_chapter(doc, "8. APPENDICES")
    doc.add_heading("Appendix A. Simplified Database Diagram", level=2)
    add_code(doc, """
auth.users 1 --- 1 profiles 1 --- 0..1 tutor_profiles
                         |
                         +---< lesson_requests >--- lessons >--- tutor_profiles
                         |             |                |
                         |             +--- enrollment  +--- subject
                         |
                         +---< reviews >--- tutor_profiles

tutor_profiles >---< tutor_subjects >--- subjects
tutor_profiles >---< tutor_languages
""")
    add_body(doc, "The final submission may replace this simplified text diagram with an exported database diagram from a modeling tool. The diagram should display primary keys, foreign keys, cardinality, and the relationship between Supabase auth.users and public.profiles.")

    doc.add_heading("Appendix B. Subject Catalogue", level=2)
    add_table(doc, ["Group", "Parent area", "Subjects / specializations"], [
        ("School", "Mathematics", "Mathematics"),
        ("School", "Natural sciences", "Physics; Chemistry; Biology"),
        ("School", "Languages", "Georgian Language; English Language"),
        ("School", "Social sciences", "History; Geography"),
        ("School", "Technology", "Computer Science"),
        ("Advanced", "Mathematics", "Calculus; Linear Algebra; Statistics"),
        ("Advanced", "Computer science", "Programming; Data Structures; Web Development"),
        ("Advanced", "Chemistry", "Organic Chemistry"),
        ("Advanced", "Economics", "Microeconomics"),
        ("Advanced", "Academic skills", "Academic Writing"),
    ], [1600, 2500, TABLE_WIDTH - 4100])

    doc.add_heading("Appendix C. Request and Enrollment Rules", level=2)
    add_bullets(doc, [
        "A request is created only by an authenticated student for that student's own identity.",
        "A student cannot submit a second request for the same lesson.",
        "Only the tutor who owns the lesson can accept or reject its request.",
        "Acceptance checks capacity in the database and creates one enrollment.",
        "An individual lesson has one place; a group lesson uses the configured maximum.",
        "A rejected request does not create an enrollment.",
        "A review requires an eligible student/lesson relationship and a rating from 1 to 10.",
    ])

    doc.add_heading("Appendix D. Example API Data", level=2)
    add_code(doc, """
POST /api/requests
Authorization: Bearer <student-access-token>
Content-Type: application/json

{
  "lessonId": "c2d9..."
}

Response: 201 Created
{
  "message": "Lesson request sent.",
  "request": {
    "id": "8f4a...",
    "lessonId": "c2d9...",
    "status": "pending"
  }
}
""")

    doc.add_heading("Appendix E. Repository and Demonstration Links", level=2)
    add_table(doc, ["Resource", "Final value"], [
        ("GitHub repository", "[INSERT FINAL GITHUB REPOSITORY URL]"),
        ("Hosted demonstration", "[INSERT URL, OR WRITE: Local demonstration only]"),
        ("Local frontend", "http://localhost:5173"),
        ("Production-style local server", "http://localhost:4000"),
    ], [2700, TABLE_WIDTH - 2700])

    doc.add_heading("Appendix F. Final Testing Record", level=2)
    add_body(doc, "Use the following table during the final pre-submission run. Add the actual date and initials after each check.")
    add_table(doc, ["Check", "Date", "Initials", "Result / note"], [
        ("Supabase schema and patch applied", "", "", ""),
        ("Student registration/login tested", "", "", ""),
        ("Tutor registration/login tested", "", "", ""),
        ("Tutor profile and lesson creation tested", "", "", ""),
        ("Student request and tutor decision tested", "", "", ""),
        ("Review and average rating tested", "", "", ""),
        ("Light/dark theme checked on all pages", "", "", ""),
        ("Mobile layout checked", "", "", ""),
        ("npm run lint completed", "", "", ""),
        ("npm run build completed", "", "", ""),
        ("Screenshots and links inserted", "", "", ""),
        ("TOC and page numbers updated in Word", "", "", ""),
        ("Chicago references reviewed", "", "", ""),
        ("Turnitin review completed", "", "", ""),
    ], [3900, 1300, 1300, TABLE_WIDTH - 6500], font_size=9.0)


def build():
    doc = Document()
    configure_styles(doc)
    configure_page(doc)

    props = doc.core_properties
    props.title = "LearniX - A Web Application for Finding Private Tutors"
    props.subject = "Bachelor Project Documentation"
    props.author = "[FIRST NAME AND LAST NAME]"
    props.keywords = "LearniX, private tutors, React, Node.js, Supabase, PostgreSQL"
    props.comments = "Prepared as an editable bachelor-project document."

    cover_page(doc)
    front_matter(doc)
    introduction(doc)
    theory(doc)
    design(doc)
    implementation(doc)
    testing(doc)
    conclusion(doc)
    references(doc)
    appendices(doc)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    build()
