# Five-minute pitch

Speaker script for the delivered regional-evidence prototype. Timing is a
rehearsal target. The six slide descriptions below are content, not a generated
slide deck. The original November brief described a larger alerting system;
this script reflects the implemented December scope.

## 1. The decision — 0:00–0:45

When a road engineer reviews a moving slope, a map alone is not enough. They need
to know what was observed, when it was observed, and whether the evidence is
strong enough to justify the next field check.

Our starting point is Umka, Serbia, where published research documents an active
landslide affecting State Road 26. We built DeformGuard around the evidence
review that comes before an inspection decision: take satellite observations,
understand their limits, and preserve the question the engineer needs to resolve.

**Slide:** “From ground-motion evidence to the next field question.” A geographic
context image may accompany this, but do not draw a hazard boundary without its
source. Context: [Đurić et al., 2024](https://dr.rgf.bg.ac.rs/files/original/a71c08ee925502d4bf715f7f19df09ffa81bdc72.pdf).

## 2. What works today — 0:45–1:35

The working application connects a real historical archive to a map, dated
charts, exact observations and a regional comparison. We acquired and reviewed
nine native cells around Umka, with 356 acquisition dates between 2016 and 2024.
That is 3,204 dated records. Missing measurements remain missing.

An analyst can select a period, inspect one cell, add an investigation question,
and save a private case. The case retains a copy of its original measurements
and source information. Notes and next actions can evolve without rewriting
that evidence. A briefing and CSV carry the saved revision into a review.

**Slide:** One actual application screenshot with the dates and scale visible.
Use the release that is being demonstrated; avoid account details.

## 3. Why the limits matter — 1:35–2:25

The cells in this source are approximately one kilometre across. They cannot
tell us which short stretch of road or individual building moved. The satellite
measures one line of sight, relative to a reference. A negative trend means
motion away along that direction; it is not automatically subsidence.

We therefore show exploratory trends and their coverage rules. When a period
has inadequate coverage, we withhold the estimate. We do not rank road safety,
predict a collapse, or claim live monitoring from a historical archive.

This narrowed our initial proposal. It also made the prototype defensible:
reviewers can trace the displayed values, and the interface makes unsupported
conclusions visible rather than hiding them behind a score.

**Slide:** “Observed / inferred / still unknown.” Show 31 values, one exploratory
LOS trend, and the outstanding need for independent local measurements. Source:
[reviewed release](../../data/releases/umka-regional-v1/README.md).

## 4. Users, alternatives and value — 2:25–3:15

Our first user hypothesis is a geotechnical or GIS analyst helping a maintenance
planner prepare an evidence briefing. A road authority, municipality or
engineering consultancy could be the buyer, but none is a confirmed customer.

Ground-motion maps and commercial monitoring services already exist. Our
proposal is a focused workflow for taking reviewed evidence into a question,
an accountable next action and a reusable briefing. We are not claiming better
radar accuracy or unique detection technology.

The value to test is the work needed to assemble and explain a review package.
We will compare the existing workflow with ours, measuring preparation time,
source-tracing errors and whether reviewers understand the data's limits.

**Slide:** User → job → testable benefit. Competitor context and sources:
[research](../research/problem-and-data.md#what-exists-already). Do not use a
market-size chart or a savings percentage without supporting research.

## 5. Business and validation — 3:15–4:15

The proposed commercial route is a scoped pilot with an engineering partner,
followed by recurring analysis and support only if the workflow proves useful.
Pricing is unvalidated. Processing, quality review, hosting, onboarding and
support all contribute to cost, even when source data are openly available.

Our next pilot would begin with workflow interviews and a supervised briefing
exercise. In parallel, we need finer local observations and compatible ground
measurements, with their dates, reference and geometry preserved. Independent
engineering review comes before an asset-level ranking.

Machine learning remains a later comparison, not an achievement of this demo.
It must add value over an understandable baseline on an appropriate held-out
test. More model complexity cannot repair inadequate spatial coverage.

**Slide:** Three gates: useful workflow; suitable local evidence; measured
operating cost. The [business canvas](business-model.md) links each to risks.

## 6. The ask — 4:15–5:00

We have built the path from an acquired, reviewed archive to a private case
with preserved evidence and an explicit next action. Next.js and Vercel serve
the application; Supabase stores the approved observations and protects cases;
Python handles the reproducible data preparation.

We are looking for an engineering partner to review that workflow and help
define a useful local validation exercise. The first outcome we want is modest
and measurable: can a reviewer understand the evidence and identify the next
field question more reliably than with their current preparation process?

DeformGuard's promise today is traceability from an observation to an
investigation. Earning a role in operational inspection planning is the next
step, and it requires evidence of its own.

**Slide:** “Seeking an engineering review partner.” Show the public website and
repository link only after access and the final release have been checked.

## Questions to rehearse

| Question | Answer |
| --- | --- |
| Is this live? | No. It is a historical archive ending 27 February 2024. |
| Did you process the raw radar? | We acquired, inspected and normalized a provider-processed product. Raw SLC-to-InSAR processing is not implemented here. |
| Where is the AI detector? | Deferred. The current estimator is Theil–Sen; no validated anomaly detector or prediction accuracy is claimed. |
| Why no road ranking? | The source's approximately 1 km support and missing independent calibration do not justify it. |
| Have engineers validated it? | No independent scientific or customer validation is claimed. Software/data-integrity checks are separate. |
| Is a private case a full audit log? | No. Evidence is immutable and edits carry a revision counter, but full edit history and team collaboration are not implemented. |
| Why would someone pay? | That remains a hypothesis about preparation effort and traceability. The pilot must test it before pricing. |
