---
name: shaadi-onboarding-design
description: Design and review the shaadimovie.com onboarding funnel (upload 2 photos, style preview clips, names, WhatsApp number, free Pehli Jhalak, UPI/card pay) so every screen looks like a designed Indian wedding film brand (maroon, gold, ivory, arch frame, Rozha One) and not a generic quiz app or AI slop. Use when building, restyling or reviewing any shaadimovie screen, the hero, the stepper, the style clips, the Pehli Jhalak result or the order/payment screen, in English, Hinglish or Hindi.
---

# Shaadi Movie: onboarding design skill

Two jobs. Make each screen look like it could only belong to an Indian wedding film. And move a first-time visitor from "2 photos" to "pay with UPI" with as little doubt and as few decisions as possible.

Product rules that always win (from the Claude briefs, do not relitigate them):
- Exactly one AI-made still per lead before payment: the free **Pehli Jhalak** (en "First Look", hi "पहली झलक"). Never call it a poster.
- No AI generation before a valid WhatsApp number is saved **and** a style is picked, and only on a button tap.
- Style previews are **premade** 5–8 s clips. Nothing is generated per visitor.
- Every user-facing string exists in English, Hinglish and Hindi. All colors and fonts go through tokens in `:root`.
- Required inputs before Pay: who (1 tap), 2 photos, consent, look, names, WhatsApp number. Everything else is skippable or defaulted.

If Praveen has pinned a direction in a brief (for example `claude-code-fix-brief.md`), follow it exactly, even where it differs from a generic anti-slop rule below.

## 1. The look: a wedding film title card, not a wedding card shop

The reference is the maroon and gold "first frame" teaser card and the hero mock (`v2/mock/after_hero_*.png`): deep maroon field, a gold jharokha-style arch holding the film, a big Rozha One headline in ivory, one gold CTA. The inner steps today still look like a quiz app: white page, candy-red pills, emoji icons, "Sample film coming soon" boxes, a stepper that wraps. Pull the inner steps toward the hero.

**Palette (tokens already in `wedding.css`, use them, add none without a reason)**
- Ground of brand moments (hero, teaser card, Pehli Jhalak frame): `--maroon-2 #5C1520` to `--maroon #7A1F2B`, radial, darker at the edges.
- Ground of form steps: `--ivory #FBF6EC` page, `--paper #FFFDF8` cards. Never pure white `#fff` for the page.
- Accent: `--gold-top #D7B263` / `--gold #B8893A`, used on **one** thing per screen (the primary CTA, or the arch border). Gold on everything is kitsch.
- Text: `--ink`, `--ink-2`, `--muted` on ivory; `--ivory`, `--ivory-2` on maroon.
- WhatsApp green `--wa` only on the WhatsApp share button.
- Out: candy pink pills, red-and-blue avatar dots, purple or pink gradients, glows.

**Type (checked against Google Fonts metadata on Dec 10, 2026)**
- Display: **Rozha One** (Devanagari + Latin, one weight 400). Headlines only. Its high contrast reads like an old film title card.
- UI and body: **Mukta** (Devanagari + Latin, 200–800). Everything else: buttons, labels, inputs, body.
- Fallbacks: Tiro Devanagari Hindi (serif) and Poppins (sans), both of which also ship Devanagari and Latin.
- **Do not use Cormorant Garamond or Great Vibes for anything a Hindi reader sees.** Cormorant has no Devanagari, so Hindi silently falls back to a different face. Great Vibes is a script face with no Devanagari and reads as wedding-invitation kitsch.
- Hindi: line-height 1.3+ on headings, 1.55+ on body; no uppercase; no letter-spacing. Devanagari matras clip with tight Latin leading.
- Load the Devanagari subset as its own woff2 with `unicode-range`, so English visitors don't download it.
- Two sizes do the hierarchy. Rozha One for the question/headline, Mukta for the rest. No weight 800/900.

**Motifs that say "Indian wedding" without kitsch**
- The arch (jharokha) frame around film and result images. This is the signature; reuse it on style clips and the Pehli Jhalak.
- A thin gold hairline (1–2 px) as a divider or frame, like gold zari edging. One per screen.
- Real footage inside the arch: the couple, the sangeet, the family. Not illustrations of teddy bears, clapperboards or emoji.
- Avoid: mandala clip-art, paisley backgrounds, glitter, sparkle ✨, hearts, "royal" gold textures everywhere, stock sherwani/lehenga illustrations.

## 2. Anti-slop rules (audit every screen against these)

From Anthropic's frontend-design skill, unslop, Hallmark and Impeccable:
- One memorable element per screen. Everything around it stays quiet. (frontend-design: "spend your boldness in one place".)
- No emoji as icons, labels or decoration (clapperboard, teddy bear, lock, sparkle). Use one line-icon set at one stroke, or nothing.
- No "coming soon" boxes, empty frames or placeholder blobs on screen. If a sample clip isn't ready, show the user's two photos inside the arch with the style's grade/treatment, or hide the slot.
- No pill-shaped everything. Radius by role: CTA 14, cards 14–18, chips 14. Not 999 on buttons.
- No one word in italic or another color inside a headline.
- No tracked ALL-CAPS eyebrow on every step. The hero eyebrow ("Your wedding film") is pinned by the brief, keep it there only.
- No middle-dot strings except the pinned hero trust line.
- No invented social proof: no "10,000+ couples", fake stars or fake reviews. Use only true claims: free Pehli Jhalak, UPI, ready in 48 hours, checked by our team, 30-day photo deletion, full refund if we can't make the film.
- Spacing on a 4 px scale. Sibling cards share padding and height. Groups closer inside than between.
- Motion only to answer a tap (a clip starting, a photo dropping into its slot, the arch revealing the result). No pulsing, floating, hover-scale or fade-up on every section. Respect `prefers-reduced-motion`.
- Copy says what happens: "See the film styles", "Make my free Pehli Jhalak", "Pay ₹4,500 with UPI". Not "Next", "Submit", "Unlock".
- The stepper must tell the truth: its label matches the screen, no label wraps ("First Look" on one line), and it maps 1:1 to real steps (Baymard).

## 3. Mobile-first rules (design at 390 × 844)

- One decision per screen. Tapping an answer on a choice screen moves on (auto-advance), with back always available.
- Primary CTA: full width, height 56, in a sticky bottom bar inside the thumb zone, with `env(safe-area-inset-bottom)`. One primary action per screen; a skip is a quiet text link.
- Tap targets at least 48 × 48. Consent checkbox: whole row tappable, box 28.
- Inputs: `inputmode="numeric"` and `autocomplete="tel"` for the WhatsApp number, fixed +91 prefix, 16 px font so iOS doesn't zoom. Names with `autocomplete="name"`.
- The first viewport of every step shows the question, the input and the CTA. No cookie sheet covering options on first visit; put it at the bottom as one line plus two buttons, or show it after the first tap.
- Videos: muted, loop, `playsinline`, poster image, lazy-loaded below the fold, ≤1.5 MB for the hero. Only one clip plays at a time on the styles screen.
- Draft survives reload at every step (existing localStorage draft).
- Performance floor: Lighthouse mobile performance ≥ 90, accessibility 100.

## 4. Funnel psychology: patterns and how sure we are

| Pattern | Evidence | Shaadi Movie use |
|---|---|---|
| **Show the output before asking for anything** | Duolingo moved sign-up after the first lesson: about +20% DAU (Gina Gotthilf, First Round Review). Photo apps: Lensa shows before/after videos in onboarding; Remini puts a before/after beside the upload. | Hero shows a real sample film inside the arch. Styles screen shows premade clips with the user's two photos beside each. |
| **Invest first, ask for contact later** | Opinion built on the delayed-signup result; Praveen's own idea. | Photos at step 2, before names and WhatsApp number. They've already given their photos, so giving a number feels small. |
| **Progress cues that start partway** | Endowed progress: Nunes & Drèze 2006, 34% of loyalty cards handed out with 2 of 10 stamps already filled were completed, vs 19% of blank 8-stamp cards. One field study, not replicated digitally. | 6-dot bar starting at Photos with the first dot filled once photos are in. Never "Step 3 of 17". |
| **One question per screen, few fields** | Baymard: the number of form fields matters more than the number of steps; 17% of shoppers abandon because checkout is too long or complex. | Keep names and the WhatsApp number as separate screens, one question each. Move the optional email off the main path. |
| **Make the wait show work (labor illusion)** | Buell & Norton 2011 (Management Science): showing the work behind a result raises perceived value. | Pehli Jhalak loading: show their teaser card at once, then honest stages ("Matching your faces", "Setting the sangeet lights", "Adding the film grain"). No fake spinner-only wait; no fake progress past real time. |
| **Personalize from one early tap** | Headspace asks the user's goal to tailor the first session (Growth.Design critique: frame goals positively). | "Who is this film for?" (own wedding / son or daughter / brother or sister / friend) changes the pronoun and tone of later copy. |
| **Trust right before a commitment** | Cal AI places "Join over 10 million people" before its notification ask and paywall (teardown). Placement is observed, lift isn't public. | Put real trust near the WhatsApp field and the Pay button: privacy line, "full refund if we can't make your film", "every film checked by our team". Never invented counts. |
| **WhatsApp as the trust channel** | Kantar study cited by Meta: 91% of online adults in India chat with a business every week. | WhatsApp number is the contact. WhatsApp help link on every screen. Share the Pehli Jhalak to the family group. Copy like "finish later or let Papa pay". |
| **UPI first at pay** | PYMNTS India 2023: 53% of surveyed Indian consumers prefer UPI for online retail. Razorpay: NPCI is deprecating UPI Collect (enter UPI ID) from 28 Feb 2026 in favor of Intent/QR. | Pay button reads "Pay ₹X with UPI", opens the UPI app via intent on mobile. Card is the second option, not the first. |
| **Paywall shows the product** | Photo/video paywalls convert better when they show the result itself (Purchasely roundup, opinion). Cal AI's paywall hero is its own dashboard. | Order screen shows the user's Pehli Jhalak in the arch above the tiers, plus a 5 s premade sample per tier. |
| **Thumb-zone CTA** | Hoober: about 49% of people use their phone one-handed with the thumb (Smashing Magazine). | Sticky bottom CTA, 56 px tall. |

## 5. Per-screen checklist

Tick every box at 390 px in en, Hinglish and hi before calling a screen done.

**Hero / first screen**
- [ ] Maroon ground, gold arch with a real sample film or the two-photo placeholder, Rozha One ivory headline, one gold CTA.
- [ ] Headline, subline and CTA all visible without scrolling; first row of "Who is this film for?" chips peeking in.
- [ ] No "coming soon", no emoji, no pill row of badges, no white page.
- [ ] Trust line under the CTA (pinned copy), price line quiet below it.

**Who is this film for**
- [ ] Four chips, 2 × 2, min-height 56, no emoji, one tap advances.

**Photos (investment step)**
- [ ] Two arch-shaped slots side by side, "Bride" and "Groom" labels, each slot ≥ 140 px wide.
- [ ] Good / avoid example thumbnails are real photos, not colored blocks.
- [ ] Privacy line visible, not small grey: photos stay on this phone until they ask for the free Pehli Jhalak or order.
- [ ] CTA "See the film styles"; quiet link "See samples first, add photos later".

**Tradition (optional)**
- [ ] Chips for tradition/region, a visible "Skip". Used only to order the sample clips.

**Styles (show the output)**
- [ ] Each look is an arch-framed 5–8 s premade clip, autoplays muted when in view, one at a time.
- [ ] The user's two photos sit beside each clip ("Your film: you two in this look"), inside the same arch style.
- [ ] Selected look: gold border, check mark in a line icon, not a red ring.
- [ ] CTA names the choice: "Use this look".

**Teaser card (frame)**
- [ ] This is the best-looking card on the site; it uses the same maroon, arch and Rozha One as the hero.
- [ ] WhatsApp share is the green button; continue is secondary.

**Names**
- [ ] Bride and groom name fields only; nicknames collapsed behind "Add nicknames".
- [ ] The teaser card updates live with the names.

**WhatsApp number (contact)**
- [ ] One field: +91 and 10 digits. Email optional, below the fold or removed.
- [ ] Explain why in one line: "We'll send your film link here on WhatsApp."
- [ ] Marketing consent is short, unchecked, and not a wall of text.
- [ ] CTA says what happens: "Make my free Pehli Jhalak".

**Pehli Jhalak (free first-look image)**
- [ ] Teaser card shows instantly as placeholder, then the AI still appears inside the arch with one reveal.
- [ ] Loading shows honest stages (labor illusion), no fake percentages.
- [ ] No sparkle emoji, no duplicated heading ("Your free First Look" then "Here's your First Look").
- [ ] Actions: WhatsApp share (green), then the bridge "Pasand aayi? Poori film ₹X mein" leading to order.
- [ ] Limit or failure: show the teaser card and a clear next step, never an error-only screen.

**Story and extras (optional)**
- [ ] Every screen has "Skip, the team will write it". Defaults preselected.
- [ ] Keep the look consistent: ivory page, Rozha One question, Mukta body, gold CTA.

**Order and pay**
- [ ] The user's Pehli Jhalak in the arch at the top.
- [ ] Tiers as rows, each with a 5 s premade sample thumbnail and one use line (WhatsApp status / family group / sangeet screen). The live "Most chosen" label on the 2-minute tier stays only if order data backs it; otherwise remove it.
- [ ] No emoji icons on tiers.
- [ ] Pay button: "Pay ₹X with UPI", UPI-intent first, card second. Under it: refund promise, "film link goes to WhatsApp +91 …".

## 6. Review loop before handing back

1. Screenshot every step at 390 × 844 in en, Hinglish and hi (test data only; stop before Pay/OTP; block generation and lead calls to the server).
2. Put the hero and each step side by side. Ask: does this step look like it came from the same film as the hero? If not, list what differs (ground, font, radius, icons, pills).
3. Run the anti-slop list in section 2 and the screen's checklist in section 5.
4. If Impeccable or Hallmark is installed, run its detector too (`npx impeccable detect <file>` or Hallmark's `sloplint.mjs --render`).
5. Check Devanagari: no clipped matras, no letter-spacing, same display face as Latin.
6. Report: what changed, what you left and why, screenshots attached.

## Sources

Design skills (all verified live Dec 10, 2026)
- Anthropic frontend-design skill: https://github.com/anthropics/skills/tree/main/skills/frontend-design
- Anthropic, "Improving frontend design through Skills": https://claude.com/resources/articles/improving-frontend-design-through-skills
- unslop by Damir Sokolovsky (CC BY 4.0): https://github.com/heydamir/unslop
- Hallmark by Together AI (MIT): https://github.com/Nutlope/hallmark
- Impeccable by Paul Bakaus (Apache-2.0): https://github.com/pbakaus/impeccable
- Taste Skill (MIT): https://github.com/Leonxlnx/taste-skill

Onboarding and psychology
- Duolingo delayed sign-up: https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker/
- Endowed progress (Nunes & Drèze 2006), author PDF: https://students.marshall.usc.edu/sites/default/files/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf
- Headspace onboarding, Growth.Design: https://growth.design/case-studies/headspace-user-onboarding
- Cal AI teardowns: https://asoitis.com/case-studies/cal-ai and https://superwall.com/case-studies/cal-ai
- Photo/video paywalls incl. Lensa: https://www.purchasely.com/blog/paywall-examples
- Baymard progress indicators: https://baymard.com/blog/progress-indicator-ui-ux ; form fields: https://baymard.com/research-articles/checkout-flow-average-form-fields
- Thumb zone: https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/
- UPI Intent and Collect deprecation: https://razorpay.com/docs/payments/payment-methods/upi/upi-intent
- India UPI preference (PYMNTS 2023): https://www.pymnts.com/report/playbook/2023-global-digital-shopping-india-ecommerce-retail-payments/
- WhatsApp business chats in India (Kantar via Meta): https://www.deccanherald.com/technology/artificial-intelligence/meta-brings-business-ai-agent-for-indian-enterprise-owners-on-whatsapp-business-3994706
- Labor illusion (Buell & Norton 2011), HBS PDF: https://www.hbs.edu/ris/Publication%20Files/Norton_Michael_The%20labor%20illusion%20How%20operational%20f4269b70-3732-4fc4-8113-72d0c47533e0.pdf
- Fonts: https://fonts.google.com/specimen/Rozha+One , https://fonts.google.com/specimen/Mukta
