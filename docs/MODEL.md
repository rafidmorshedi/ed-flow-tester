# How the model works

The simulation is in [`engine.js`](../engine.js). It is a **discrete-event simulation**: it follows individual patients from one event to the next, such as arriving, getting a space or a scan finishing. This is the most common method in published ED models.

## The patient's path

```mermaid
flowchart LR
  A[Arrive] --> B[Wait for a space]
  B --> C[First doctor]
  C --> D[Bloods and scans]
  C --> E[Treatment]
  D --> E
  E --> F[Specialist review]
  E --> G[Doctor decides]
  F --> G
  G --> H[Home]
  G --> I[Social support] --> H
  G --> J[Wait for ward bed] --> K[Handover] --> L[Ward]
```

A patient holds one treatment space, or a fast-track chair, from the moment they get it until they leave the ED. That includes waiting for a ward bed.

## The rules

### Arrivals

- Patients arrive at random, more often in the day. The average is the same every day of the week.
- There are nine kinds of patient. Each has its own chance of needing bloods, X-ray, CT, ultrasound, a specialist, admission or social support.
- Each patient gets a triage category. Lower numbers are seen first.

### In the ED

- The most urgent patients (category 1) are given a space at once, even if every space is full.
- Less urgent injuries and minor problems (triage 3 to 5) who will go home use the fast-track chairs.
- Doctors spend 60% of their time with a patient at first contact and 40% at the decision. They take the most urgent patient first.
- Bloods and scans run side by side. Scanners serve the most urgent first. CT is slowed by the share of time that wards and clinics use it.
- When ultrasound is closed, patients who need it have CT instead.
- Specialist reviews take longer between 6 pm and 8 am.
- Social support progresses only while the service is open.

### On the wards

- Seven wards: Gen Med, specialist medical, surgical and orthopaedic, mental health, children's, intensive care and short stay.
- Wards fill from the ED and from planned admissions. Surgical planned admissions arrive on weekdays.
- A planned admission is cancelled if there is no bed by 7 pm.
- Patients leave around the average discharge hour. At weekends, a ready patient leaves with a lower chance than on a weekday.
- Some patients are well enough to leave but stuck, waiting for aged care, disability support, housing or something similar.
- After a set wait, a Gen Med, specialist medical or surgical patient may use a free bed on another of those wards.

## Fair comparisons

Every patient, ward stay and planned admission has a private stream of random numbers. Two versions of the hospital therefore see **the same patients with the same luck**, so differences come from the change being tested. This is called using common random numbers.

It is also why a mid-week change leaves the past untouched.

## Matching to a hospital

Two times are rarely recorded: treatment and observation, and handover and transfer. The model adjusts both until average stays match the two figures you give. This is **calibration**. It does not show that the model is right. The [limitations](LIMITATIONS.md) explain why the current match does not hold.

## Comparing changes

1. Each option runs for 12 simulated four-week periods, after a 14-day warm-up.
2. Each run is compared with the same run without the change.
3. An option counts as helping only if it moves the goal by more than 1%, and either the 95% interval is entirely on the better side or at least seven in eight runs improved.
4. The leader is called clear only if it passes the same test against the runner-up.

"Wait to see a doctor" and "time until patients go home" use a fixed mix of patients, so sending some elsewhere cannot flatter the average.

### The ready-made options

| Option | What it changes |
|---|---|
| Open 4 more Gen Med beds | +4 beds |
| Cut social delays on wards by a quarter | Extra stuck days × 0.75, all wards |
| Discharge ward patients 2 hours earlier | Average discharge hour −2 |
| Discharge at weekends like weekdays | Weekend chance to 100% |
| Open 4 more short stay beds | +4 beds |
| Open 4 more treatment spaces | +4 spaces |
| Add 1 day doctor, or 1 evening doctor | +1 on that shift |
| Add a CT scanner | +1 scanner |
| Report CT scans twice as fast | Report time halved |
| Get blood results 20 minutes sooner | −20 minutes |
| Start bloods at triage for half of patients | Up to 50% |
| Get specialist reviews 30 minutes sooner | −30 minutes, including mental health |
| Run ED social support 8 am to 10 pm, every day | Longer hours, weekends added |
| See 10% of minor patients elsewhere | Removes them at random |

### The "wrong guess" check

The strongest options are tested again on six versions of the hospital: a quarter fewer doctors, 10% fewer spaces, 15% more spaces, 2% fewer ward beds, 6% more ward beds, and tests and reviews 30% slower. Each is matched to the same average stays first. Versions that cannot be matched are reported and left out.

## The playable week

`engine.js` can record where every patient was at every moment (`trace: 1`) and apply changes part way through (`changes`). `film.js` draws that record. The screen is worked out from the time alone, so it can run in either direction.

Simulation days start on a Monday. The playable week follows a 14-day warm-up.

## Using the engine in your own code

```js
const ED = require('./engine.js');

// One run. Settings you leave out keep their defaults.
const r = ED.run(ED.settings({ spaces: 60, wards: { gen: { beds: 140 } } }), { seed: 1 });
console.log(r.over8, r.wait, r.stayHome, r.stayAdmitted);

// The same week, with a change on day 16 at noon.
const week = ED.run(ED.settings({}), {
  seed: 18, trace: 1, warm: 14, days: 7,
  changes: [{ t: 16 * 1440 + 720, add: { gen: 4 } }]
});
console.log(week.patients.length);
```

Times are in minutes from the start of the run. The untuned defaults in `engine.js` differ slightly from the matched settings the page opens with, which are in `start.js`.

## What the automated checks cover

- **`test.js`:** arrivals match the setting; the steps add up to the whole stay; Little's law holds (average number present equals arrival rate times average stay); nobody queues when capacity is unlimited; wards never exceed their beds; each input moves results in the expected direction; and the same settings give the same answer.
- **`film-test.js`:** the people drawn match the engine's own counts; changes never alter the past; and each event does what it says.
- **`checks/stability.js`:** the known fault. It reports results and does not pass or fail.

These check that the code does what it is meant to. They do not show that the model matches a real hospital.
