# Limitations

Read this before using any number from the tool.

## In one paragraph

The tool shows convincingly *how* queues form. It does not yet show reliably *how much* any change would help a particular hospital. Most inputs are assumptions, the match to published figures does not hold in repeat runs, and the model has never been tested against a hospital's own records.

## Known faults

### 1. The match to published stays does not hold

The model is tuned to two Barwon Health averages for 2024–25: 257 minutes for patients who go home and 442 minutes for admitted patients. With fresh random numbers and the same settings:

| Check | Sent home | Admitted |
|---|---|---|
| Published target | 257 min | 442 min |
| 240 fresh runs | 276 min | 503 min |

Only 4 of 20 sets of 12 runs kept the admitted stay within 6% of the target. Twelve runs is what the page uses.

### 2. It starts measuring too early

The model runs for 14 days before it starts measuring. Longer warm-ups give longer stays:

| Warm-up | Admitted stay, 60 runs | 95% interval |
|---|---|---|
| 14 days | 512 min | 464 to 561 |
| 28 days | 621 min | 540 to 703 |
| 56 days | 619 min | 541 to 696 |
| 112 days | 702 min | 550 to 853 |

The likely cause is that three wards run at about 92 to 94% full, so small changes in luck cause long queues that take weeks to clear. The intervals are wide and overlap, so a longer warm-up alone may not fix it.

Run `node checks/stability.js` to reproduce both tables.

### 3. Extra doctors can hardly win

The roster is a guideline minimum of 48 shifts a day, not a real roster. It gives about 0.5 patients per doctor-hour, and doctors are busy only about 55% of the time. Senior doctors in a [Victorian trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC6353062/) saw 1.13 an hour. Junior doctors were not in that trial and will be slower, but the gap is large. **Do not conclude from this tool that more doctors would not help.**

### 4. The options are not the same size

"Discharge at weekends like weekdays" lifts weekend discharge from 60% to 100% of the weekday rate. "Cut social delays" trims delays by a quarter. In 24 fresh runs, the fall in admitted patients staying over eight hours was:

| Change | Fall, percentage points |
|---|---|
| Weekend discharge, 60% to 100% | 9.1 |
| Weekend discharge, 60% to 80% | 6.1 |
| Weekend discharge, 60% to 70% | 3.4 |
| Ward social delays cut by a quarter | 4.6 |
| Discharge two hours earlier | 4.3 |
| Four more Gen Med beds | 3.2 |

A smaller weekend improvement falls behind social delays. The ranking is partly a ranking of ambition.

### 5. Some benefits are assumed

Each option works perfectly, with no extra staff and no failures. Earlier discharge moves every patient. Weekend discharge assumes the patients are ready and the pharmacy, allied health, transport and carers are there.

### 6. The published target may itself be wrong

Barwon Health's reports give 442 minutes for admitted patients in [2024–25](https://www.barwonhealth.org.au/wp-content/uploads/2025/12/14038_AnnualReport2024-25_Digital_FA04.pdf) and 612 in [2025–26](https://www.barwonhealth.org.au/wp-content/uploads/2026/12/14301_AnnualReport2025-26_DV-Final.pdf). No explanation was found. A change in counting cannot be ruled out. The tool uses the older figure.

## What the model leaves out

- **Nurses.** Often what decides how many spaces can open.
- **Patients who leave before being seen.** The national figure was [4.6% in 2023–24](https://www.pc.gov.au/ongoing/report-on-government-services/health/public-hospitals/). Leaving them out makes bad queues look worse than they would be, and hides people giving up.
- **Ambulances** and handover delays.
- **Seasons, public holidays and epidemics.** Every week has the same demand, and every day has the same number of arrivals on average.
- **Doctors slowing or stopping new patients** late in a shift. This makes its advice on shift times weak.
- **Bed cleaning as its own step.** It is folded into transfer time.
- **Operating theatres,** and elective surgery beyond simple planned admissions.
- **People coming back** after discharge.
- **Cost, safety, quality of care and staff wellbeing.**

## What the picture simplifies

- The floor plan is a schematic, not a real layout. Walking is shown for clarity and takes no time.
- Patients stay in one treatment space throughout. Real EDs move people around.
- When a patient needs two kinds of scan at once, the model can run them at the same time, and the picture shows one.
- The headline that names the hold-up uses simple rules, listed in `jam()` in `film.js`. It updates every second or two while playing, so its numbers can briefly trail the picture.
- Large waiting numbers can appear, because nobody ever leaves without being seen.

## Checking against reality

| Measure | This model | Published | Used for tuning? |
|---|---|---|---|
| Sent home within 4 hours | 65% | [64%](https://www.aihw.gov.au/hospitals/topics/emergency-departments/time-spent-in-emergency) national | No |
| Admitted within 4 hours | 33% | [30%](https://www.aihw.gov.au/hospitals/topics/emergency-departments/time-spent-in-emergency) national | No |
| Seen on time | 88% | [67%](https://www.aihw.gov.au/hospitals/topics/emergency-departments/waiting-times) national | No, and a **poor match** |

These model figures come from the opening 12 runs, so fault 1 applies to them too. National figures are for comparison only. They do not validate the model for one hospital.

**There has been no validation against a hospital's own records.** Matching two averages is calibration, which is a much weaker test.

## Sound uses

- Explaining how ward delays fill an ED.
- Teaching how queues behave when there is little slack.
- Finding out which numbers your hospital does not know.
- Building a list of ideas worth investigating.
- Studying or improving the method.

## Do not use it for

- Deciding care for a patient.
- Setting a roster, a budget or a building size.
- Claiming that a change will work at a named hospital.
- Comparing hospitals, wards or staff.
- Forecasting tomorrow's demand.

## Privacy

The page runs in your browser and has no accounts or tracking code. It stores your settings in your own browser. It loads its typeface from Google Fonts, and GitHub hosts the page, so both see ordinary web requests. Never enter patient details or unpublished hospital data.
