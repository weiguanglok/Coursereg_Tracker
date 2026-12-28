# NUS CourseReg Vacancy & Demand Tracker 📊

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel&logoColor=white)](https://coursereg-tracker.vercel.app/)
[![Vibecoded](https://img.shields.io/badge/Vibecoded%20with-Antigravity%20%26%20Gemini-7928CA?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

An interactive, responsive web application for NUS students to search course demand and vacancies, see oversubscription ratios, analyze historical competition trends, and compare metrics year-over-year.

🌐 **Live Website**: [https://coursereg-tracker.vercel.app/](https://coursereg-tracker.vercel.app/)

---

## 🌟 Key Features

- **Course explorer** — Press `/` to search by code or title. Browsing starts with the selected round. Searching includes historical courses. Use Filters to include all rounds while browsing.
- 📈 **Oversubscription Analysis**: Instantly identify modules where `Demand > Vacancy`, with calculated competition ratios (e.g. `2.45x Oversubscribed`) and quota deficit metrics.
- 📅 **Year-over-Year Historical Comparison**:
  - Compare current round statistics with the **exact same round from the previous academic year** (e.g. AY26/27 Sem 1 Round 1 vs AY25/26 Sem 1 Round 1).
  - Visual side-by-side comparative charts powered by Chart.js.
- 🏫 **Class-Level Granularity**: View individual lecture and tutorial classes (D1, L1, etc.), showing actual quotas, timetable clashes, and workload limit rejections.
- 🎯 **Advanced Filtering**: Filter by Faculty/School, round view, and "Only Oversubscribed" courses.
- **Compare** — Pick up to four courses with the plus buttons. Compare applications, vacancies, competition and allocation history, including a per-round heatmap.
- **Personal views** — Bookmarks, the last 24 courses opened, desktop layout and theme preferences stay in this browser. If storage is unavailable, they last for this session.
- **Share and export** — Copy a course link with the selected report period. CSV exports include every matching row across all pages. Blank cells indicate missing data or an undefined ratio.
- **Offline access** — Open once online over HTTPS or localhost. Wait for the offline status under Use offline. Reopen online for updated reports. Install from a supported browser or add to the home screen.

---

## 📁 Project Structure

```
nus-coursereg-tracker/
├── index.html                   # Main web application UI
├── style.css                    # Modern, responsive styling
├── app.js                       # Explorer, filters, bookmarks, export and motion
├── details.js                   # Course details, charts and comparison
├── manifest.webmanifest         # Installable web app
├── sw.js                        # Offline cache and network refresh
├── assets/                      # Icons, fonts, Chart.js and GSAP
├── parse_reports.py             # Python script to parse PDF vacancy reports into JSON
├── data/
│   ├── coursereg_data.json      # Indexed course database (generated)
│   └── metadata.json            # Available rounds, faculties, and summary
├── .github/workflows/
│   └── deploy.yml               # GitHub Actions for automated GitHub Pages deployment
└── README.md
```

---

## 🚀 How to Deploy to GitHub Pages

You can publish this project to GitHub Pages in under 2 minutes:

### Option A: Standard GitHub Pages Deployment (Recommended)
1. Initialize a git repository in this folder (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit of NUS CourseReg Tracker"
   ```
2. Create a new public repository on GitHub (e.g. `nus-coursereg-tracker`).
3. Link and push your repository:
   ```bash
   git remote add origin https://github.com/weiguanglok/Coursereg_Tracker.git
   git branch -M main
   git push -u origin main
   ```
4. On your GitHub repository page:
   - Go to **Settings** &rarr; **Pages** (in the left sidebar).
   - Under **Build and deployment** &gt; **Source**, select **Deploy from a branch**.
   - Select branch: `main` and folder: `/ (root)`.
   - Click **Save**.
5. Your site will be live at: `https://weiguanglok.github.io/Coursereg_Tracker/` !

---

## 🔄 Adding New CourseReg PDF Reports in the Future

When NUS releases new CourseReg round vacancy reports:

Each report replaces its entire academic year, semester and round combination. Other periods are preserved. Use one complete PDF per period. Empty and duplicate inputs abort the import.

1. Place the new PDF into your `reports/` folder (e.g. `2627s2round_1.pdf`).
2. Run the parser script:
   ```bash
   python parse_reports.py
   ```
3. Commit and push the updated `data/coursereg_data.json` and `data/metadata.json` to GitHub. The live site will automatically update!

---

## NUSMods availability

The report import checks the NUSMods `moduleList.json` catalog for each academic year.
To refresh availability without reimporting reports, run `python enrich_from_nusmods.py --availability-only`.
The footer shows the snapshot date. Switching periods uses the local snapshot and works offline.

Each course's `offerings` maps academic years to semester numbers (3 and 4 are special terms).
An empty list means a code known in another catalog appears in neither this year's catalog nor
its CourseReg reports. Only these courses are hidden by the availability filter. A missing year
means unconfirmed. A listed course missing from the selected round is marked Outside round.

With Playwright and Chromium installed, run `node tests/availability.cjs` to check the interface
at four viewport widths against the bundled data.

## 💻 Running Locally

To test locally without an internet connection:
```bash
# In this directory:
python -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your browser. No frontend build step is required. Update the file list and cache version in `sw.js` when deploying changes to the offline shell.

The bundled dependencies retain their own terms. See the notices in `assets/` for Chart.js 4.4.9, Plus Jakarta Sans and JetBrains Mono, and the [GSAP standard license](https://gsap.com/standard-license/) for GSAP 3.13.0.

---

## ⚡ Vibecoded Declaration

This project was 100% **vibecoded** using [Antigravity](https://deepmind.google/) & Google Gemini. From extracting and structuring official NUS PDF vacancy reports to enriching canonical faculty/grading data from the NUSMods API and crafting the real-time comparative Chart.js interface, the entire codebase was built interactively through agentic pair programming.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) — feel free to use, modify, and distribute it for personal, academic, or open-source projects.

---

## 📜 Disclaimer
This project is an independent tool built for NUS students to make informed course registration decisions. All course data is parsed directly from official NUS CourseReg Demand & Allocation Reports. Not affiliated with or endorsed by the National University of Singapore (NUS).

