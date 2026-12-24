# Background

## The problem

When an ED is overcrowded, the cause is often somewhere else. A patient who needs a ward bed that is not free stays in an ED space, and the next person waits outside. The ward bed may not be free because someone well enough to leave has nowhere suitable to go.

These links are hard to see from inside any one part of a hospital. Good simulation studies show them, but most are written by specialists for one hospital and never shared. In one review, only [8.3% of 564 healthcare simulation papers](https://pythonhealthdatascience.github.io/stars/pages/publications/2024/monks2024towards/paper.pdf) shared their model or code.

## The aim

To give clinicians, managers, planners and policymakers something free that they can open, understand and argue with, so that decisions rest less on gut feel. The contribution is meant to be **access and clarity**, not new mathematics.

It is **not the first** open or browser-based patient flow simulator. The [KHP Patient Flow Simulator](https://github.com/KHP-Informatics/patient-flow-simulator) from London and [PathSimR](https://github.com/nhs-bnssg-analytics/PathSimR) from Bristol came earlier. The [literature review](LITERATURE.md#open-tools-that-already-exist) lists others.

## Why Geelong

University Hospital Geelong is the pilot because it is a large regional hospital with published figures on patient numbers and average stays. Everything else had to be assumed. Nothing here uses unpublished data from Barwon Health.

## Design choices

| Choice | Reason |
|---|---|
| Follow individual patients | Queues, priorities and time of day matter, and averages hide them |
| Include the wards | Leaving them out would hide the most likely cause of long stays |
| Model bloods, scans, specialists and social support separately | Different patients get stuck in different places |
| Let people edit nearly every input | Hospitals differ, and local staff know things a model does not |
| Show a playable week as well as averages | People trust and question what they can see |
| Run in the browser | No cost, no installation, and settings stay on the user's device |
| Test the advice against wrong guesses | Many inputs are uncertain |
| Publish the faults | A tool that hides them would not deserve trust |

## How it developed

1. **First version.** Lumped everything after the first doctor into one delay. It could not say *why* people waited.
2. **Second version.** Added separate tests, reviews and social support, seven wards, stuck patients and nine kinds of patient.
3. **Literature review.** Checked the approach and the early results against published evidence.
4. **Testing the claims.** Repeat runs showed that the match to published stays did not hold. The ranking now carries a warning.
5. **Playable department.** Added the floor plan, process flow, timeline and mid-week changes.

## What comes next

In priority order. The first three come before anyone relies on a ranking.

1. **Fix the match.** Rework ward pressure and warm-up until averages settle, then tune and test on different random numbers.
2. **Use realistic doctor numbers** from a real or typical roster.
3. **Make options comparable.** Let people set the size of each change, and show benefit against size.
4. Show how uncertain the ranking is when beds, stays, delays and rosters all vary together.
5. Add nurses, patients who leave, ambulance arrivals, and winter and summer.
6. Offer templates for small, medium and large EDs.
7. **Validate.** Set the model up on one period of real data, predict a later one, and publish the errors.
8. Test whether clinicians and managers can use it and read its uncertainty correctly.

## What would help most

From any hospital willing to share approved totals, not patient records:

1. How average ED stay for admitted patients is counted, and any changes to it.
2. ED doctor and nurse rosters by hour.
3. Staffed beds, occupancy by hour and length of stay for each ward.
4. Discharges by hour and weekday.
5. The number, length and causes of delayed discharges.
6. Times from request to result for bloods and scans, and to specialist review.
