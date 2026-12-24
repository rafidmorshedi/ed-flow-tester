# Literature review

What published evidence says about simulating EDs and improving flow, and what it means for this tool. Compiled in December 2026.

## How to read this

This is a **focused review, not a systematic one**. There was no registered protocol, no second reviewer and no formal quality scoring. It was done with AI research tools that extract answers from web pages, so **check any figure against the original before citing it**.

- *Abstract only* and *part read* mark sources not read in full.
- "Not searched" means nobody looked. It does not mean there is no evidence.
- Judgements about what this means for the tool are ours.

**Contents:** [In short](#in-short) · [Wards and occupancy](#wards-drive-long-ed-stays) · [What helps](#what-helps-and-how-sure-is-the-evidence) · [Harm](#why-long-waits-matter) · [Simulation methods](#simulation-methods) · [Planning guidelines](#australian-planning-guidelines) · [Existing tools](#open-tools-that-already-exist) · [Gaps](#gaps)

## In short

1. Australian studies agree that long ED stays for admitted patients depend mainly on ward beds.
2. Sending patients with minor problems elsewhere does little for those long stays.
3. Weekend discharge is a plausible target, but no study was found that measured its effect on ED stays.
4. The evidence on discharging earlier in the day conflicts.
5. What limits flow differs between hospitals, so a tool should show that before ranking changes.
6. ED simulations are often weakly validated, seldom shared and seldom reported as used.

## Wards drive long ED stays

**The closest study to this tool** is a [2026 simulation of three large Queensland hospitals](https://www.mja.com.au/system/files/2026-03/mja270142.pdf) (Hassanzadeh and others, *Medical Journal of Australia*). Its measure was access block: admitted patients staying more than eight hours in the ED.

| Change tested | Hospital A | Hospital B | Hospital C |
|---|---|---|---|
| 5% fewer admitted patients | −9.7% | −21.9% | −39.0% |
| 5% fewer non-admitted patients | about −0.1% | about −0.1% | about −0.1% |
| Removing maintenance-care patients | 27 to 25 | 17 to 15 | 15 to 10 |

The first two rows are relative changes. The last is the access block rate, probably a percentage of admitted patients, though the extraction could not confirm the unit.

Its limits: no staffing data, no bed-cleaning time, and no uncertainty ranges. A model without doctors could not have found a doctor shortage.

**A [companion study of 25 Queensland hospitals](https://pmc.ncbi.nlm.nih.gov/articles/PMC12946772/)** (Riahi and others) linked a 10% rise in bed occupancy with about 19 more minutes in the ED overall, and about 33 to 35 for admitted patients. This is an association, not adjusted for other causes.

**There was no single safe occupancy.** Discharges began to fall behind at about 86% in large hospitals, 91% in medium and 117% in small ones. The authors picked these points by eye, and argue against 85% as a target for every hospital. This tool therefore draws no occupancy "red line".

## What helps, and how sure is the evidence?

| Change | Evidence | Our reading |
|---|---|---|
| Fewer patients stuck on wards | The Queensland model above | Best supported here, but modelled and not observed |
| More weekend discharges | Queensland's peak hourly discharges were about 340 on weekdays and 135 at weekends (Riahi and others). A [2018 study](https://www.pubmed.gov/29786937/) also found the fewest at weekends (*abstract only*). [Victoria's guide](https://www.health.vic.gov.au/sites/default/files/2026-05/10-increasing-weekend-discharges.pdf) reports no measured results | Plausible and untested against ED stay |
| Weekend allied health on wards | [Two Melbourne trials](https://pmc.ncbi.nlm.nih.gov/articles/PMC5663333) (*part read*) gave opposite results | Adding one staff group does not reliably free beds |
| Discharging earlier in the day | The Queensland model cut average waits by at least 10 minutes. An [Ontario study of 189,781 admissions](https://www.mdedge.com/content/morning-discharges-and-patient-length-stay-inpatient-general-internal-medicine) found no overall link with ED or hospital stay | Contested |
| Sharing beds between wards | One Queensland hospital's access block fell from 15 to 9 in the model | Promising, modelled |
| Fast track for minor cases | [Umbrella review](https://eprints.whiterose.ac.uk/134810/1/De%20Freitas%20Interventions%20to%20improve%20patient%20flow%20in%20emergency%20departments%20an%20umbrella%20review%20EMJ%202018.pdf): median 27 minutes shorter | Moderate. Mostly helps people who go home |
| Nurses starting tests at triage | Same review: 37 minutes shorter in one randomised trial | Limited |
| Extra doctors or changed staffing | [Canadian review](https://www.cambridge.org/core/product/AB1FA3D762D2FE9A771840AB84526ACC/core-reader) (*part read*): from 2 minutes longer to 76 minutes shorter across three studies, and too little evidence to recommend | Uncertain |
| Urgent care clinics | [National evaluation](https://www.health.gov.au/sites/default/files/2026-02/medicare-urgent-care-clinics-program-evaluation-second-interim-report.pdf) (*part read*): 4.6% to 10% fewer comparable ED visits, no clear change in ED waits | Useful for other reasons, but not a fix for long admitted stays |
| Extra CT scanners | Nothing found either way | Unknown |

**How this compares with the tool.** The tool also finds that wards matter most for admitted patients, and that sending minor patients elsewhere changes little. That agreement is encouraging but weak, because both are models with similar logic. The tool is more optimistic about earlier discharge than the Ontario study, probably because it assumes every discharge moves successfully.

## Why long waits matter

A study of [major EDs in England](https://dx.doi.org/10.1136/emermed-2021-211572) found 30-day deaths 8% higher than expected among admitted patients who waited six to eight hours from arrival. In [59 Australian hospitals](https://www.mja.com.au/node/12208), better four-hour performance went with fewer emergency deaths, up to about 83% compliance.

Both are associations. The tool shows how many patients stay a long time and does **not** convert that into deaths.

## Simulation methods

### Is this the right kind of model?

Probably. In a [review of 21 UK studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC5566625/), 19 used discrete-event simulation, the method used here. A [broader review](https://ore.exeter.ac.uk/repository/handle/10871/32405) of 254 publications (*abstract only*) also found it the most common.

### Common weaknesses

- **Validation.** Of 90 ED simulation studies, [23% reported none](https://www.sciencedirect.com/science/article/abs/pii/S2211692322000029) (*abstract only*).
- **Reporting.** In the UK review, 12 of 21 did not give the run length, warm-up or number of runs.
- **Use.** Only 3 of those 21 reported that changes were made as a result. Not reporting it does not prove it did not happen.
- **Reproducibility.** Of eight open healthcare models tested, [four could be fully reproduced](https://arxiv.org/html/2501.13137v1).

### Matching is not validating

Different inputs can fit the same averages and still give different advice. In a [cancer-modelling example](https://pmc.ncbi.nlm.nih.gov/articles/PMC6156799), two sets of inputs fitted survival almost equally well but predicted gains of 0.67 and 0.31 years. Adding one more target settled it.

For this tool, that means keeping some measures out of the matching, publishing the errors, and repeating the ranking across every version that fits.

### What limits an ED varies

A [US model](https://pmc.ncbi.nlm.nih.gov/articles/PMC4059027) of a typical ED found that one more doctor cut the average stay by about an hour, and a second added nothing. A typical academic ED was short of beds instead.

### Doctors do not work at a constant rate

- Senior doctors in [five Victorian EDs](https://pmc.ncbi.nlm.nih.gov/articles/PMC6353062/) saw 1.13 patients an hour (Walker and others, *BMJ*, 2019).
- A [Canadian study](https://pubsonline.informs.org/doi/10.1287/msom.2023.0081) (*abstract only*) found that time since the start of a shift best predicted how many new patients a doctor saw. Models with a constant rate missed real waiting patterns. This tool uses a constant rate.

## Australian planning guidelines

- **[Australasian Health Facility Guidelines, ED unit](https://aushfg-prod-com-au.s3.amazonaws.com/HPU_B.0300_8_2.pdf)** (April 2025). Gives example EDs of 6, 18, 36 and 60 bays, and leaves the choice to local planning. No ratio of patients to spaces was found in it.
- **[ACEM P963, ED design principles](https://policy.acem.org.au/images/PDFs/P963_ED_Design_Principles_V1_FINAL.pdf)** (2025). Replaced the older [G15 design guideline](https://acem.org.au/Documents/Guidelines/Emergency-Department-Design) (2014).
- **[ACEM G23, senior workforce](https://acem.org.au/Documents/Guidelines/Constructing-and-Retaining-a-Senior-Emergency-Medi)**. The November 2023 version was used for the doctor numbers here. A later version from August 2024 was not read.

## Open tools that already exist

This was not a systematic search, and commercial packages were not compared.

| Tool | What it is |
|---|---|
| [KHP Patient Flow Simulator](https://github.com/KHP-Informatics/patient-flow-simulator) | Runs in the browser. An ED and seven wards, built for teaching ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6312944/)). The closest precedent |
| [PathSimR](https://github.com/nhs-bnssg-analytics/PathSimR) | From the English NHS. Models any care pathway and writes a report. Runs in R |
| [EDSim](https://github.com/denoslab/EDSim) | Uses AI agents as patients and staff. Early proof of concept |
| [vidigi](https://github.com/hsma-tools/vidigi) | Animates patient flow from simulation or real data |
| [HSMA teaching app](https://github.com/hsma-programme/Teaching_DES_Concepts_Streamlit) | Teaches simulation ideas in the browser |

None of those looked at combined Australian defaults, tests and scans, delayed discharge and a ranking checked against wrong guesses.

**Being free is not enough.** When [28 English health organisations](https://eprints.soton.ac.uk/197615/) were given a simulation tool, some never started and some gave up (*abstract only*). Local owners, templates and training matter too.

## Gaps

**Not searched, or not searched individually:** criteria-led discharge, discharge lounges, rapid specialist review, social work in the ED, dedicated ED imaging, real-world trials of extra ward beds, and staffing mathematics.

**Looked for and not found:** a measured effect of weekend discharge on ED stay; Australian X-ray and ultrasound rates; imaging report and specialist review times; a full hourly arrival curve; and Geelong's adult ED spaces, ward beds and rosters.

**Located but not opened:** a paper on [discharge timing and hospital crowding](https://pubmed.ncbi.nlm.nih.gov/26845068/), and the detailed national data tables from the Australian Institute of Health and Welfare.

Know of something that should be here? [Open an issue](https://github.com/rafidmorshedi/ed-flow-tester/issues).
