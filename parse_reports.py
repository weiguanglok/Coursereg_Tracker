import os
import re
import json
import glob
import time
import tempfile
import subprocess
import sys
from pathlib import Path
from collections import defaultdict
import pdfplumber

def parse_int(val):
    if not val:
        return 0
    clean = str(val).replace(',', '').strip()
    try:
        return int(clean)
    except ValueError:
        return 0

def clean_str(val):
    if not val:
        return ""
    return re.sub(r'\s+', ' ', str(val)).strip()

FACULTY_MAP = {
    "Multi Disciplinary": "Multi Disciplinary Programme",
    "NUS Business": "NUS Business School",
    "SSH School of": "SSH School of Public Health",
    "School of": "School of Computing"
}

DEPT_MAP = {
    "Analytics and": "Analytics and Operations",
    "Centre for Future-ready": "Centre for Future-ready Grads",
    "Chua Thian Poh Comm": "Chua Thian Poh Comm Leader Ctr",
    "College of Alice & Peter": "College of Alice & Peter Tan",
    "Computing & Eng": "Computing & Eng Programme",
    "Ctr for Engl Lang": "Ctr for Engl Lang Comms",
    "Food Science &": "Food Science & Technology",
    "Management &": "Management & Organisation",
    "NUS College Dean's": "NUS College Dean's Office",
    "Pharmacy&Pharmaceut": "Pharmacy & Pharmaceutical Sciences",
    "Pharmacy&Pharmaceut icalScience": "Pharmacy & Pharmaceutical Sciences",
    "Ridge View Residential": "Ridge View Residential College",
    "SSH School of Public": "SSH School of Public Health DO",
    "Statistics and Data": "Statistics and Data Science"
}

def clean_faculty(fac):
    cleaned = clean_str(fac)
    return FACULTY_MAP.get(cleaned, cleaned)

def clean_dept(dept):
    cleaned = clean_str(dept)
    return DEPT_MAP.get(cleaned, cleaned)

def extract_meta_from_pdf(first_page_text, filename):
    round_match = re.search(r'Round\s*(\d+)', first_page_text, re.IGNORECASE)
    sem_match = re.search(r'Semester\s*(\d+)', first_page_text, re.IGNORECASE)
    ay_match = re.search(r'AY\s*(\d{4}[/-]\d{4})', first_page_text, re.IGNORECASE)

    fn_match = re.search(r'(\d{2})(\d{2})s(\d)round_?(\d)', filename, re.IGNORECASE)
    
    if not fn_match and not (round_match and sem_match and ay_match):
        raise ValueError(f"Cannot identify report period: {filename}")

    round_num = int(round_match.group(1)) if round_match else (int(fn_match.group(4)) if fn_match else 1)
    sem_num = int(sem_match.group(1)) if sem_match else (int(fn_match.group(3)) if fn_match else 1)
    
    if ay_match:
        ay_str = ay_match.group(1).replace('-', '/')
    else:
        ay_str = f"20{fn_match.group(1)}/20{fn_match.group(2)}"

    start, end = map(int, ay_str.split('/'))
    if end != start + 1 or sem_num not in (1, 2) or round_num not in (1, 2, 3):
        raise ValueError(f"Invalid report period: {filename}")
    if fn_match and (ay_str, sem_num, round_num) != (
        f"20{fn_match.group(1)}/20{fn_match.group(2)}", int(fn_match.group(3)), int(fn_match.group(4))
    ):
        raise ValueError(f"Conflicting report period: {filename}")

    period_key = f"{ay_str}_S{sem_num}_R{round_num}"
    return {
        "ay": ay_str,
        "semester": sem_num,
        "round": round_num,
        "key": period_key,
        "label": f"{ay_str} Sem {sem_num} (Round {round_num})"
    }

def process_pdf(pdf_path):
    filename = os.path.basename(pdf_path)
    print(f"Processing: {filename}...")
    t0 = time.time()
    
    with pdfplumber.open(pdf_path) as pdf:
        num_pages = len(pdf.pages)
        p1_text = pdf.pages[0].extract_text() or ""
        meta = extract_meta_from_pdf(p1_text, filename)
        
        records = []
        for page_idx, page in enumerate(pdf.pages):
            tables = page.extract_tables()
            if not tables:
                continue
            for table in tables:
                for row in table:
                    if not row or len(row) < 7:
                        continue
                    code_cell = clean_str(row[2])
                    if not code_cell or code_cell.lower() == 'course' or 'code' in code_cell.lower():
                        continue
                    
                    faculty = clean_faculty(row[0])
                    dept = clean_dept(row[1])
                    course_code = code_cell.upper()
                    course_title = clean_str(row[3])
                    course_class = clean_str(row[4])
                    
                    vacancy = parse_int(row[5])
                    demand = parse_int(row[6])
                    alloc_main = parse_int(row[7]) if len(row) > 7 else 0
                    alloc_reserve = parse_int(row[8]) if len(row) > 8 else 0
                    unalloc_quota = parse_int(row[9]) if len(row) > 9 else 0
                    unalloc_clash = parse_int(row[10]) if len(row) > 10 else 0
                    unalloc_workload = parse_int(row[11]) if len(row) > 11 else 0
                    unalloc_others = parse_int(row[12]) if len(row) > 12 else 0

                    records.append({
                        "faculty": faculty,
                        "dept": dept,
                        "code": course_code,
                        "title": course_title,
                        "class": course_class,
                        "vacancy": vacancy,
                        "demand": demand,
                        "alloc_main": alloc_main,
                        "alloc_reserve": alloc_reserve,
                        "unalloc_quota": unalloc_quota,
                        "unalloc_clash": unalloc_clash,
                        "unalloc_workload": unalloc_workload,
                        "unalloc_others": unalloc_others
                    })
                    
        print(f"  Extracted {len(records)} class rows across {num_pages} pages in {time.time()-t0:.2f}s ({meta['label']})")
        return meta, records

def build_database(pdf_folder, output_dir, *, enrich=False):
    pdf_files = sorted(glob.glob(os.path.join(pdf_folder, "*.pdf")))
    print(f"Found {len(pdf_files)} PDF files in {pdf_folder}")

    if not pdf_files:
        raise ValueError("No PDF reports found. Existing database unchanged.")

    output = Path(output_dir)
    data_path = output / "coursereg_data.json"
    meta_path = output / "metadata.json"
    if data_path.exists() != meta_path.exists():
        raise ValueError("Incomplete existing database")
    courses_db = json.loads(data_path.read_text(encoding="utf-8")) if data_path.exists() else {}
    metadata = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    periods_meta = metadata.get("periods", [])
    seen_periods = set()

    for pdf_file in pdf_files:
        meta, records = process_pdf(pdf_file)
        period_key = meta["key"]
        if not records or period_key in seen_periods:
            raise ValueError(f"Empty or duplicate report: {pdf_file}")
        seen_periods.add(period_key)
        # A revised report replaces only its own period, including removed classes.
        periods_meta = [p for p in periods_meta if p["key"] != period_key]
        periods_meta.append(meta)
        for course in courses_db.values():
            course["history"].pop(period_key, None)

        period_course_agg = defaultdict(lambda: {
            "vacancy": 0,
            "demand": 0,
            "alloc_main": 0,
            "alloc_reserve": 0,
            "unalloc_quota": 0,
            "unalloc_clash": 0,
            "unalloc_workload": 0,
            "unalloc_others": 0,
            "classes": []
        })

        for r in records:
            code = r["code"]
            fac = r["faculty"]
            dept = r["dept"]
            title = r["title"]
            
            if code not in courses_db:
                courses_db[code] = {
                    "code": code,
                    "title": title,
                    "faculty": fac,
                    "dept": dept,
                    "history": {}
                }
            else:
                if title and not courses_db[code]["title"]:
                    courses_db[code]["title"] = title
                if fac and not courses_db[code]["faculty"]:
                    courses_db[code]["faculty"] = fac
                if dept and not courses_db[code]["dept"]:
                    courses_db[code]["dept"] = dept

            agg = period_course_agg[code]
            agg["vacancy"] += r["vacancy"]
            agg["demand"] += r["demand"]
            agg["alloc_main"] += r["alloc_main"]
            agg["alloc_reserve"] += r["alloc_reserve"]
            agg["unalloc_quota"] += r["unalloc_quota"]
            agg["unalloc_clash"] += r["unalloc_clash"]
            agg["unalloc_workload"] += r["unalloc_workload"]
            agg["unalloc_others"] += r["unalloc_others"]
            agg["classes"].append({
                "class": r["class"],
                "vac": r["vacancy"],
                "dem": r["demand"],
                "main": r["alloc_main"],
                "res": r["alloc_reserve"],
                "quota": r["unalloc_quota"],
                "clash": r["unalloc_clash"],
                "wl": r["unalloc_workload"],
                "oth": r["unalloc_others"]
            })

        for code, agg_data in period_course_agg.items():
            vac = agg_data["vacancy"]
            dem = agg_data["demand"]
            ratio = dem / vac if vac > 0 else 0.0
            diff = dem - vac
            oversubscribed = dem > vac

            courses_db[code]["history"][period_key] = {
                "period": period_key,
                "ay": meta["ay"],
                "semester": meta["semester"],
                "round": meta["round"],
                "label": meta["label"],
                "vacancy": vac,
                "demand": dem,
                "ratio": ratio,
                "diff": diff,
                "oversubscribed": oversubscribed,
                "alloc_main": agg_data["alloc_main"],
                "alloc_reserve": agg_data["alloc_reserve"],
                "unalloc_quota": agg_data["unalloc_quota"],
                "unalloc_clash": agg_data["unalloc_clash"],
                "unalloc_workload": agg_data["unalloc_workload"],
                "unalloc_others": agg_data["unalloc_others"],
                "classes": agg_data["classes"]
            }

    def period_sort_key(p):
        ay_start = int(p["ay"].split("/")[0][-4:])
        return (ay_start, p["semester"], p["round"])

    periods_meta.sort(key=period_sort_key)

    courses_db = {code: c for code, c in courses_db.items() if c["history"]}
    for course in courses_db.values():
        semesters = {row["semester"] for row in course["history"].values()}
        course["sem_offered"] = "both" if len(semesters) == 2 else f"sem{next(iter(semesters))}"
    metadata.update(
        total_courses=len(courses_db), periods=periods_meta,
        faculties=sorted({c["faculty"] for c in courses_db.values() if c["faculty"]}),
        departments=sorted({c["dept"] for c in courses_db.values() if c["dept"]}),
        su_count=sum(bool(c.get("su")) for c in courses_db.values()),
        cscu_count=sum(bool(c.get("cscu")) for c in courses_db.values()),
        last_updated=time.strftime("%Y-%m-%d %H:%M:%S"),
    )

    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output) as tmp:
        staged_data = Path(tmp) / data_path.name
        staged_meta = Path(tmp) / meta_path.name
        staged_data.write_text(json.dumps(courses_db, separators=(',', ':')), encoding="utf-8")
        staged_meta.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
        if enrich:
            script = Path(__file__).with_name("enrich_from_nusmods.py")
            subprocess.run([sys.executable, str(script), "--data-dir", tmp], check=True)

        saved = json.loads(staged_data.read_text(encoding="utf-8"))
        info = json.loads(staged_meta.read_text(encoding="utf-8"))
        keys = {p["key"] for p in info["periods"]}
        if (not saved or len(saved) != info["total_courses"] or saved.keys() != courses_db.keys()
                or keys != {k for c in saved.values() for k in c["history"]}):
            raise ValueError("Generated database failed validation")
        staged_data.replace(data_path)
        staged_meta.replace(meta_path)


if __name__ == "__main__":
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    OUTPUT_DIR = os.path.join(BASE_DIR, "data")

    # Look for PDF reports: in ./reports, or dynamically in the current user's Downloads
    PDF_FOLDER = os.path.join(BASE_DIR, "reports")
    if not os.path.exists(PDF_FOLDER):
        user_downloads = os.path.join(os.path.expanduser("~"), "Downloads", "Course Vacancy Reports")
        if os.path.exists(user_downloads):
            PDF_FOLDER = user_downloads
        else:
            PDF_FOLDER = BASE_DIR

    build_database(PDF_FOLDER, OUTPUT_DIR, enrich=True)
