# Moonii — Mandeep Design Ethos Implementation Specification

**Source:** Mandeep, Creative Director & Founder, *moonii — Design Ethos Deck*, June 2026 (confidential source reference), plus the supplied pastel Home/Community mockup.
**Purpose:** implementation requirements for the existing Moonii application. This file is a distilled engineering specification; it is not a replacement for reviewing the original references.

## 1. Brand nucleus

Moonii is about **Cycle Simplicity**. It is not a symptom tracker or a fitness app, and it should not sound like another voice telling women what they should do. It should feel like a knowledgeable, warm friend who understands science and evidence-backed tradition, takes the user's side, and gives understanding rather than dependency.

The product should leave a woman feeling more capable, not more reliant on the app.

## 2. Wordmark and identity

- Wordmark: `moonii`, all lowercase, italic, calm and unhurried.
- Signature typeface: **Cormorant Garamond Italic**, suitable on light and dark backgrounds.
- App/icon concept: three interlocking circles representing **Movement, Mind and Nourishment** as equal, connected and cyclical pillars.
- Preserve the original logo, bespoke line-art assets and illustration style. Do not replace custom artwork with generic icons, stock art or newly generated substitutes where the approved artwork exists.

## 3. Exact colour palette

| Purpose | Name | Hex |
|---|---|---|
| Menstrual phase | Rose | `#C97B96` |
| Follicular phase | Terracotta | `#D4906A` |
| Ovulatory phase | Sage | `#72AA5A` |
| Luteal phase | Lavender | `#9272C4` |
| Core | Deep Plum | `#1A0E14` |
| Core | Plum | `#2E1A24` |
| Core | Blush | `#F5E8EE` |
| Core | Cream | `#FDF6F4` |

Pastels should be calm and desaturated, never sugary or childish. Plum grounds the palette.

## 4. Four cycle phases

Use each phase colour consistently so the user can recognize her current phase at a glance:

- Menstrual: days 1–5; rest; warm grounding rose.
- Follicular: days 6–13; rising energy; optimistic terracotta.
- Ovulatory: days 14–16; peak energy; confident sage.
- Luteal: days 17–28; wind-down; reflective lavender.

A monthly report should show all four phase colours together. Cycle predictions remain estimates and must not be described as medical certainty.

## 5. Three pillars

The three pillars are exactly:

1. **Movement** — yoga, dance, walking and strength, thoughtfully matched to the user's cycle phase.
2. **Mind** — journalling, breathwork, rest and reflection; phase-synced mental wellbeing is a core pillar, not an afterthought.
3. **Nourishment** — food, herbs and hydration by phase, grounded in science and respectful of tradition.

Do not silently replace Nourishment with Cycle. Cycle is a separate product area, not one of the three pillars.

## 6. Home experience

The Design Ethos direction for Home is a cycle wheel:

- A circular day-of-cycle dial, with the day number inside the ring and current phase named beneath it; this replaces a flat calendar grid as the primary cycle-at-a-glance visual.
- Four phase tabs, each using its own exact phase colour.
- One concise, phase-aware “Today's insight”, written in Moonii's voice. It should not become a long list or overwhelm the user.
- “Today's Plan” should provide one card per pillar, every day: one specific, named suggestion and a second line explaining the gentle rationale.
- The suggestion is a nudge, not an instruction; the second line is permission/reassurance, not a command.

The supplied earlier pastel Home/Community mockup additionally shows:
- Elegant Moonii wordmark and profile affordance in the header.
- A warm greeting and a compact current-phase/day summary.
- A “Your pillars” section and soft pastel cards.
- A pale pink/lavender Community card with the three-women-embracing illustration, title “Community”, subtitle “Articles coming soon”, and a right arrow.
- A “Your daily tip” card with a gentle short message.
- A soft, rounded bottom navigation treatment.

Treat that mockup as a visual source, but reconcile its earlier four-tab navigation with the later agreed product navigation. The currently agreed app structure is five visible tabs: **Home, Cycle, Pillars, Log, Profile**. Community remains accessible through its intended Home card/route; it is not an extra bottom tab. Do not let the older mockup override this later product decision.

## 7. Daily Log experience

The log should feel quick, warm and never clinical. A full-day log should take less than thirty seconds.

- Mood is represented by **eight tappable feeling states**, using soft face/line-art icons rather than form-like text-only choices. The source deck gives examples such as energised, anxious and confident.
- Energy and sleep use a single soft slider each rather than numerical scales.
- Movement and Nourishment use tappable pills/options; free text should not be required to complete a normal daily log.
- Retain optional notes or other existing useful features without making the primary flow feel like a survey.
- Maintain phase-aware and localized labels.

## 8. Monthly report and insights

The source design references:
- A visual mood map and habit insights.
- A monthly report showing the four cycle-phase colours together.
- A view of how the same screen/content adapts across the four phases.

If monthly reporting is not yet implemented, identify it as a gap and implement only if it fits the existing product architecture and scope. Do not claim it exists unless present and tested.

## 9. Community visual reference

A separate standalone original artwork reference has also been located in the project materials under the filename **`Тёплые объятия трёх подруг.png`**. It is a square transparent PNG showing three women in a close embrace, with closed eyes and calm expressions; one has long dark burgundy hair, one has auburn/brown hair, and one has dark hair in a bun. Clothing is in warm pink, rose, mauve and plum tones. This is the actual standalone artwork reference, distinct from the full-screen composite mockup. Search existing repository assets for this exact artwork before creating or substituting anything. If it is not yet present in the repo, treat importing this exact source asset as required; do not generate a replacement.

## 9.1. Composite Community/Home mockup reference

The supplied standalone mockup depicts:
- Three women embracing, with peaceful closed-eye expressions, different hair/skin tones and soft pink, purple and cream clothing.
- A small heart above them and a gentle embracing composition.
- A pale lavender/pink Community card on Home.
- “Community” and “Articles coming soon” copy, with a right arrow.
- A matching app/community icon concept using the same illustration.

Use the original supplied artwork asset when available. Do not redraw, regenerate, substitute, crop away key subjects or distort its proportions. Keep the “Articles coming soon” state if that remains the approved product state. The Home card should navigate to the intended Community route if that route is implemented.

## 10. Voice and writing principles

The five voice qualities are:

- **Knowledgeable:** grounded in science or evidence-backed tradition; knowledge serves the user and is never performative.
- **Empathic:** meets the user where she is, including on difficult days; never demands that she be further along.
- **Supportive:** consistently on her side; present, not conditional cheerleading.
- **Empowering:** gives understanding, leaves her more capable and less dependent.
- **Encouraging:** believes in her, frames difficulty as temporary and never catastrophises.

The governing editorial test is:

> **A gift, never a task.**

Before publishing any tip, ask: “Does this feel like a gift or a task?” If it feels like a task, rewrite it. Prefer conversational explanations over clinical jargon, while keeping claims accurate and evidence-grounded. Read each line aloud; it should sound natural as something a knowledgeable friend would say over coffee.

Examples of the intended shift:
- Avoid rigid commands such as “You should be getting eight hours of sleep during this phase.” Prefer a gentle observation that even a little extra rest may make tomorrow feel better.
- Avoid unexplained clinical terms when a clear human explanation is possible.
- Do not turn every insight into a list of instructions.

## 11. Visual implementation and QA checklist

Review the actual app against this specification and the supplied reference mockup. Record for each major item whether it is:
- Matched to the source;
- Partially implemented;
- Missing;
- Intentionally superseded by a later approved product decision.

Inspect at minimum:
- Wordmark/font treatment and app icon.
- Exact palette values and their use across the four phases.
- Cycle wheel and four phase tabs.
- The three distinct pillars and their navigation/content.
- Home insight and per-pillar daily plan cards.
- Eight mood states, sliders and tappable pills in Daily Log.
- Community card, original three-women artwork and “Articles coming soon” state.
- Monthly report / mood map / habit insights.
- Mobile and web responsive behaviour.
- All 17 supported languages and text wrapping.

Do not call the design complete just because colours or rounded cards are similar. The actual structure, artwork, copy tone and interaction patterns matter.

## 12. Source conflicts and precedence

The pastel mockup shows an earlier four-tab concept: Home, Cycle, Community, Profile. The later agreed app navigation is five tabs: Home, Cycle, Pillars, Log, Profile. Keep the later five-tab structure.

The Design Ethos defines Movement, Mind and Nourishment as the three pillars. Keep those three; Cycle is a separate area.

Where a visual detail conflicts with later explicitly agreed product decisions, follow the later decision and document the conflict rather than silently inventing a resolution.

## 13. Confidentiality note

This document is a practical implementation specification distilled from Mandeep's June 2026 Design Ethos Deck and the supplied mockup. The original deck is marked confidential; do not publish the complete original presentation. Use this document as the project reference and keep only approved app assets in the repository.
