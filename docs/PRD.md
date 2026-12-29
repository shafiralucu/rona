# Product requirements: Rona Personal Analyzer MVP

## Promise

Find the colors that suit your face, then use the result for makeup, hair, jewelry and clothes.

## Who it is for

Indonesian and Southeast Asian users, mostly on phones, often arriving from TikTok or Instagram. Many have been told that sawo matang means warm, or got two different results from two studios. Hijab users and people with dyed hair must be able to finish without hair evidence.

## What makes it different

The method is visible. Users see the colors measured in their photo and how each one led to the result, always get a second season, and are told when the result is not reliable.

## User flow

1. Landing page explains the promise, the method, and its limits.
2. `/analysis`: reminders (daylight, plain white or grey clothes, bare face), camera or upload, then a check of the measured colors and light. `/analysis/questions` is the version without a photo.
3. `/result`: season, runner-up, confidence, palette, explanation, and practical guides.
4. Optional `/analysis/photo`: virtual draping on the same photo.
5. Save, download a card, share a link, or retake.

`/seasons` and `/guide` work on their own for people coming from search.

## In scope

- 12 seasons with 24 best colors, 8 careful colors, makeup shade families, hair, metals, outfits and a shopping checklist
- Weighted, tested scoring with a separate olive flag
- Local persistence, PNG cards (1080x1920 and 1200x1640), share links without personal data
- SEO: static season pages, sitemap, robots, Open Graph

## Not in scope

- Accounts, payment, backend, analytics
- Season classification by a trained model. The face detector only locates the face; the scoring is a formula.
- Exact makeup matching, prices or stock. Real shades are suggested as a starting point from `data/products.ts`
- Indonesian version. The site was first written in Indonesian and is now English only.
- Any claim of medical, dermatological or certified Sci/ART accuracy

## Assumptions

- "Rona Personal Analyzer" is a working name. Trademark and domain availability were not checked.
- Users can judge "clearer" versus "more tired" when asked directly, and the unsure option catches the rest.
- Users own a plain white or light grey top or hijab and can find daylight.
- About 18 short questions fit in roughly 3 minutes. This has not been timed with real users.
- Brown black hair and dark brown eyes are the local baseline, so they count only slightly toward deep.

## How to tell whether it works

Without analytics, these need a moderated test or a comparison with a draping studio:

- Share of users whose studio result matches the primary or the runner-up
- Completion time and where people choose "not sure"
- Whether people with "Needs another drape" actually do it
