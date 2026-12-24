# User guide

The page has two halves. The top is a **playable week** in one simulated department. The rest **compares changes** over many simulated weeks. Use the top to understand and the rest to test, after reading the [limitations](LIMITATIONS.md).

## Part 1: the playable week

### Reading the picture

| You see | It means |
|---|---|
| Pink person | Waiting for something: a space, a doctor, a scan, results or a specialist |
| Black person (white in dark mode) | Being tested or treated |
| Green person | Needs a ward bed, or is moving to one |
| Gold edge | Has been in the ED for more than eight hours |
| Pink waiting room | More than two people waiting; darker above nine |
| Thick pink outline | Where the main hold-up is now |
| Green bar on a ward | Beds in use |
| Pink part of that bar | "Stuck": patients well enough to leave who have nowhere suitable to go |

A dotted treatment space is an extra one, used when the sickest patients arrive and every normal space is full, or a space you have closed.

### Two views

- **Floor plan** shows where people are. Each patient keeps one treatment space until they leave, which is why ward delays fill the ED.
- **Process flow** shows what people are waiting for. Boxes for waiting steps get pinker as they fill. Arrows get thicker when more people have moved that way in the last three hours.

The floor plan is a schematic. It is not the layout of any real hospital.

### Moving through time

- **Play** and **Pause**, or step by 15 minutes or 1 hour in either direction.
- Drag along the timeline. Pink is people in the waiting room. Green is people waiting for, or moving to, a ward.
- **Quiet, Filling up, Worst queue, Easing** jump to those moments in this week.
- On a keyboard, the left and right arrows step 15 minutes.

### Changing something

A change starts **at the time shown**. Everything before it stays exactly the same, because every simulated patient has their own fixed luck.

| Control | What it does |
|---|---|
| Gen Med beds, treatment spaces, CT scanners | Adds or removes them from now on |
| Extra doctors on every shift | Adds or removes that many on day, evening and night |
| Coach crash | 15 extra patients over 45 minutes, mostly injuries |
| CT breaks for 4 hours | No scans until it is fixed |
| Send 6 Gen Med patients home early | Six patients leave at least a day before they would have |

The **score** compares the rest of the week with and without your changes. The dotted line on the timeline is the week without them. **Try another week** gives you different patients.

One week is mostly luck. A better score does not show that a change works.

### Following one patient

Select anyone in the picture to see each step and how long it took. **Follow whoever has been here longest** picks for you, and works without a mouse or touch.

## Part 2: comparing changes

> The ranking in this part is not reliable yet. It is shown so people can see and criticise the method.

1. **Pick a goal:** long stays for admitted patients, wait to see a doctor, or time until patients go home.
2. **Read "Where the time goes"** to see which steps take longest.
3. **Read "Which change helps most".** The thin pink line shows how far the answer moves by chance. The changes are different sizes and do not cost the same.
4. **Read "Does the advice survive a wrong guess?"** It repeats the test for six different versions of the hospital.

### Using your own figures

1. Under **Your hospital, and your ideas**, stay on **How it works today**.
2. Start with patients a day and the two average stays. Then change beds, spaces and doctors. Those matter most.
3. Select **Update results**. The model adjusts two hidden times until its averages match yours. If it cannot, it tells you what to check.
4. Switch to **My change**, alter anything, and select **Test my change**.
5. Select **Watch this change in the department** to see it play out.

Your settings are saved in your own browser and are not sent anywhere. Use published or approved totals and averages only.

## Worked examples

### Why does the waiting room fill when doctors are free?

1. Select **Worst queue** in the opening week. It lands on Thursday at 2:15 pm.
2. Note the doctors busy. Several are free, yet people are waiting.
3. Look at the treatment spaces. All are taken, some by green patients who need a ward.
4. The waiting room is a shortage of *spaces*, and part of that is a shortage of *ward beds*.

In this model, doctors are often free because the assumed roster is generous. Your hospital may differ.

### What does a surge do on a bad day compared with a good one?

1. Select **Filling up** (Thursday, 10 am), then **Coach crash**. The score shows about 375 hours spent in the waiting room instead of 232, or roughly 143 extra.
2. Select **Clear changes**. Drag the timeline to about 10 am on Saturday, then select **Coach crash** again. Now it is about 91 hours instead of 39, or roughly 51 extra.
3. The same 15 patients add nearly three times as much waiting on Thursday. When there is no slack, a surge spreads to everyone behind it.

This is one simulated week, so treat the size of the difference as an illustration.

### Does closing a scanner matter?

1. Select **Filling up**, then take away one CT scanner.
2. Switch to **Process flow**, select **Play**, and watch "Wait for a scan". In the opening week the CT queue reaches 13 people instead of 3.
3. Now look at the waiting room. People waiting for scans keep their treatment space, so a scanner problem becomes a waiting room problem.

## Questions to take to a meeting

- What is limiting *our* ED: spaces, doctors, tests or ward beds?
- How many of our ED spaces hold patients waiting for a ward at 10 am?
- How many ward patients are well enough to leave today, and what are they waiting for?
- Which of the numbers in this tool do we actually know, and who has the rest?

## If something goes wrong

| Problem | Try |
|---|---|
| The clock or picture looks wrong | Refresh. If it persists, wait 10 minutes and refresh again, as browsers keep old files for a while |
| The week will not play | Reload the page. If motion is turned off on your device, select **Play** |
| "No match yet" | Check beds, days in the ward and stuck patients together. They may not fit each other |
| Results take a long time | Keep the page open. Matching and testing run hundreds of simulated periods |
