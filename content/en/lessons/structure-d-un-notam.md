---
title: Role and structure of a NOTAM
---

## [OBJECTIVES] Objectives
- Say when a NOTAM is issued, and when it is not.
- Name each item, from Q to G.
- Read a period of validity without error.

## [INTRODUCTION] Introduction
A taxiway closes tomorrow morning. The AIP is too slow to announce it. A short message, sent by telecommunication, warns all users: the **NOTAM**.

## [EXPLANATION] Definition and use
A NOTAM is a notice about the establishment, condition or change of a facility, service or procedure, or about a hazard, that operations personnel must know **in time**.

| Issued as a NOTAM | Not as a NOTAM |
| --- | --- |
| Runway closure | Routine taxiway maintenance with no effect on safety |
| Failure of a radio navigation aid | Failure of a back-up system with no operational impact |
| Activation of a danger area | General reminder of information already published |
| Significant change made at short notice | Long text or graphics: AIP Supplement |

## [EXPLANATION] Identification
Example: **A0123/27 NOTAMN**

- **A**: the series. GEN 3.1 says what each series contains. The letters S and T are not used.
- **0123/27**: number and year. Numbering starts again at 0001 every 1 January.
- **NOTAMN**: new. **NOTAMR**: replaces an earlier NOTAM. **NOTAMC**: cancels an earlier NOTAM.

A NOTAM replaces or cancels only **one** other NOTAM, of the same series, location and subject. It deals with one subject only.

## [EXPLANATION] The items
| Item | Content |
| --- | --- |
| Q | Qualifiers, for automatic sorting |
| A | Location: indicator of the aerodrome or FIR |
| B | Start of validity |
| C | End of validity, or PERM |
| D | Schedule, if the activity is not continuous |
| E | Text, with ICAO abbreviations |
| F and G | Lower and upper limits, mainly for airspace |

An item with no content is not transmitted.

## [EXPLANATION] The Q line
It has eight fields separated by slashes:

1. **FIR**
2. **NOTAM code**: Q, two letters for the subject, two letters for the condition
3. **Traffic**: I for IFR, V for VFR
4. **Purpose**: N immediate attention, B for the pre-flight bulletin, O concerns flight operations, M miscellaneous
5. **Scope**: A aerodrome, E en-route, W navigation warning
6. **Lower limit**, as a flight level
7. **Upper limit**, as a flight level
8. **Coordinates and radius** in nautical miles

000 and 999 mean that the subject does not concern any particular height.

## [EXPLANATION] Validity
Dates are written with ten figures: year, month, day, hour, minutes, in **UTC**. So 2703051800 is 5 March 2027 at 18:00 UTC.

- A day starts at 0000 and ends at 2359. 2400 does not exist.
- **EST**: estimated end. The NOTAM must be replaced or cancelled before that time.
- **PERM**: permanent information. It goes into the AIP within three months.

## [EXPLANATION verify] Tunisia: still to be verified
The international NOTAM office (**NOF**) is at the head office of OACA's aeronautical information service, in Tunis (SIA website, read on 24 December 2026).

| Information | Item | Status |
| --- | --- | --- |
| Series in use and their content | GEN 3.1.3 | UNVERIFIED |
| Publication in French in addition to English | GEN 3.1.3 | UNVERIFIED |

ICAO rule: every NOTAM is published in English. A version in a national language may be added.

## [TERMINOLOGY] Terminology
| Abbreviation | Meaning | العربية |
| --- | --- | --- |
| NOTAM | Notice distributed by telecommunication | إعلان للطيارين |
| WIP | Work in progress | أشغال جارية |
| CLSD | Closed | مغلق |
| U/S | Unserviceable | معطل |
| OPS | Operational | قيد التشغيل |
| EST | Estimated | تقديري |
| PERM | Permanent | دائم |

إعلان الطيارين رسالة قصيرة تخبر العاملين في مجال الطيران، في الوقت المناسب، بتغيير أو خطر يؤثر على الرحلات.

Abbreviations must be checked in Doc 8400, which was not consulted. The Arabic translation still has to be reviewed.

## [EXAMPLE] Worked example
**Simulated** NOTAM:

```
A0123/27 NOTAMN
Q) XXXX/QMXLC/IV/M/A/000/999/0000N00000E005
A) XXAA  B) 2703010600  C) 2703051800
D) DAILY 0600-1800
E) TWY B CLSD DUE WIP
```

At the fictional aerodrome XXAA, taxiway B is closed for work from 1 to 5 March 2027, every day from 06:00 to 18:00 UTC. On 3 March at 20:00 UTC, it is therefore **open**.

## [SUMMARY] Key points
- N new, R replaces, C cancels.
- A where, B start, C end, D schedule, E what, F and G heights.
- Always UTC. EST needs a follow-up, PERM goes into the AIP.

## [REVISION_QUESTIONS] Revision
1. What does 2712312359 mean in item C?
2. Can a NOTAMR replace two NOTAM?
3. Why read item D as carefully as items B and C?
