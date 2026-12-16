// Moonii launch articles — editorial drafts prepared 2026-12-11 for owner
// (Mandeep) review, in her voice. Texts are reproduced exactly from the
// approved draft (articles-en-ru.md); every article keeps its medical
// disclaimer. Articles exist in English and Russian only for now — the
// other 15 app languages intentionally fall back to English with a notice
// (see app/community.tsx) rather than machine-translated health content.
// DO NOT machine-translate these into the other locales without review.

// Russian texts live in data/articlesRu.ts (same slugs, same order) so each
// file stays small enough for the GitHub file-write size limit.

export type ArticleTag =
  | "all"
  | "menstrual"
  | "follicular"
  | "ovulatory"
  | "luteal"
  | "mind"
  | "nourishment";

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] };

export interface ArticleText {
  title: string;
  blocks: ArticleBlock[];
  disclaimer: string;
}

export interface Article {
  slug: string;
  tag: ArticleTag;
  minutes: number;
  en: ArticleText;
}

export const ARTICLES: Article[] = [
  {
    "slug": "understanding-your-four-phases",
    "tag": "all",
    "minutes": 2,
    "en": {
      "title": "Understanding Your Four Phases",
      "blocks": [
        {
          "type": "p",
          "text": "Your cycle is not one long stretch of \"the same\". It moves through four phases, and each one has its own energy, mood and needs. Knowing which phase you are in can make the whole month feel less mysterious — and a little kinder."
        },
        {
          "type": "p",
          "text": "The **menstrual phase** (roughly days 1–5) is when bleeding happens. Energy is often at its lowest, and rest genuinely helps. Think of it as the body's winter: a time to slow down, keep warm, and do less without guilt."
        },
        {
          "type": "p",
          "text": "Then comes the **follicular phase** (roughly days 6–13). Oestrogen rises, and with it often comes a lift in energy, mood and focus. Many women find this is when they feel most like starting things — a new routine, a project, a plan. It is a good time to lean into that brightness."
        },
        {
          "type": "p",
          "text": "Around the middle of the cycle, roughly days 14–16, is **ovulation**. Energy and confidence often peak, and social ease can feel higher. Some women notice a little extra glow in their skin or a shift in mood. It passes quickly, and that is normal."
        },
        {
          "type": "p",
          "text": "Finally, the **luteal phase** (roughly days 17–28) is the wind-down. Progesterone rises, energy often softens, and sleep, appetite and mood can shift. This is not a failing — it is the body preparing, and it is the phase where gentleness pays off most."
        },
        {
          "type": "p",
          "text": "Day counts are averages, and every body keeps its own rhythm. Your cycle may be shorter or longer, and phases may not match these days exactly. Moonii shows your phase as an estimate, based on the dates you enter — a guide, not a verdict."
        },
        {
          "type": "p",
          "text": "Once you start noticing the pattern, the month stops feeling random. You can plan around it, rest when rest helps, and enjoy the bright days when they come."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "moving-gently-through-your-period",
    "tag": "menstrual",
    "minutes": 2,
    "en": {
      "title": "Moving Gently Through Your Period",
      "blocks": [
        {
          "type": "p",
          "text": "On period days, the idea of a workout can feel far away — and that is completely fine. Movement during your period does not have to look like exercise at all. It can look like care."
        },
        {
          "type": "p",
          "text": "Many women find that gentle movement actually eases the heavy, achy feeling: a slow walk, a few minutes of stretching, or soft yoga on the floor. The goal is not to push through anything. It is to help your body feel a little less stuck. Warmth helps too — a warm shower, a hot water bottle on your belly, loose comfortable clothes."
        },
        {
          "type": "p",
          "text": "If you do feel like moving more, listen to the day you are having. Day one is often the hardest; by day three or four, energy sometimes starts to return, and a slightly longer walk or a light swim can feel good. There is no score to keep and no streak to protect. Some months you will move a lot, and some months you will mostly rest, and both are fine."
        },
        {
          "type": "p",
          "text": "What tends not to help is forcing yourself into something intense and then feeling bad about it — either because it hurt or because you \"failed\". Your period is not a test of willpower. It is a few days when your body is doing real work, and rest counts as taking care of yourself."
        },
        {
          "type": "p",
          "text": "A small idea for the hardest day: pick the tiniest movement that still feels kind — a ten-minute walk around the block, or five slow breaths with a stretch. If even that feels like too much, staying warm and resting is the right choice for today."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "follicular-phase-rising-energy",
    "tag": "follicular",
    "minutes": 2,
    "en": {
      "title": "Follicular Phase: Riding the Rising Energy",
      "blocks": [
        {
          "type": "p",
          "text": "A few days after your period ends, something often shifts. The fog lifts, energy comes back, and the world feels a little more possible. Welcome to the follicular phase — roughly days 6 to 13 — when oestrogen is rising and many women feel their brightest."
        },
        {
          "type": "p",
          "text": "This is a lovely time to use that energy, but it helps to use it kindly. Your body is rebuilding, and the lift you feel is real, not a resource to spend all at once. A walk that turns into a run, a strength session you have been meaning to try, a project you keep putting off — the follicular phase is often when these feel easiest to start."
        },
        {
          "type": "p",
          "text": "It is also a good time for things that need focus: planning, learning, sorting out the week ahead. Many women notice clearer thinking and a lighter mood in these days. If you have something important to do, this window can be a gentle ally."
        },
        {
          "type": "p",
          "text": "One thing to watch: the rising energy can tempt you to say yes to everything. A full calendar made on a bright follicular morning can feel heavy by the time the luteal phase arrives. So enjoy the brightness, and leave a little room in it — for rest, for quiet, for the days when energy dips again."
        },
        {
          "type": "p",
          "text": "Think of this phase as spring. Not a race, and not a deadline — just a season when things grow more easily. Plant what you can, and let the rest wait."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "ovulation-what-you-might-notice",
    "tag": "ovulatory",
    "minutes": 2,
    "en": {
      "title": "Ovulation: What You Might Notice",
      "blocks": [
        {
          "type": "p",
          "text": "Ovulation sits in the middle of the cycle — roughly days 14 to 16 in a 28-day cycle — and it is the shortest phase of all. An egg is released, and for a day or two the body is at its most fertile. You may notice it, or you may notice nothing at all. Both are normal."
        },
        {
          "type": "p",
          "text": "Some women feel a small twinge or ache on one side of the lower belly, sometimes called ovulation pain. Some notice a change in cervical fluid — it can become clearer and more slippery, a bit like raw egg white. Energy, mood and confidence often feel higher around these days, and some women notice their skin looks brighter or they feel more social."
        },
        {
          "type": "p",
          "text": "None of these signs are a reliable way to confirm ovulation on their own. Bodies are subtle, and signs vary from month to month and from woman to woman. The app's ovulation day is an estimate based on your cycle dates, not a measurement — so it is best treated as a rough guide."
        },
        {
          "type": "p",
          "text": "One thing worth knowing: ovulation is the phase most often misunderstood. It is not a guarantee of anything, and it is not something you can force or schedule. If you are trying to conceive, or trying not to, timing based on an app alone is not a reliable method — a doctor or a proper fertility consultation is the right place for that conversation."
        },
        {
          "type": "p",
          "text": "For most women, ovulation is simply a brief bright moment in the middle of the month: a day or two of feeling a little more alive, and then the cycle moves on into its quieter half. Noticing it is a pleasure, not a task."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "luteal-phase-wind-down",
    "tag": "luteal",
    "minutes": 2,
    "en": {
      "title": "Luteal Phase: Taking Care of the Wind-Down",
      "blocks": [
        {
          "type": "p",
          "text": "The luteal phase — roughly days 17 to 28 — is the longest stretch of the cycle, and for many women it is also the most demanding. After ovulation, progesterone rises, and with it can come tiredness, tender breasts, bloating, food cravings, restless sleep and a mood that feels thinner than usual. If the second half of your cycle often feels harder, you are not imagining it."
        },
        {
          "type": "p",
          "text": "This phase asks for something simple and often hard to give: gentleness. The things that help are usually small and unglamorous. Going to bed a little earlier. Drinking enough water. Eating regularly instead of skipping meals and then craving everything at once. A warm bath, a walk in fresh air, ten quiet minutes with a book instead of a screen. None of this is a cure — it is just making the days a little easier to live in."
        },
        {
          "type": "p",
          "text": "It can also help to expect the dip rather than be surprised by it. If you know that days 24 to 28 are usually the tender ones, you can plan around them: fewer hard deadlines, more breathing room, a kind word to yourself in advance. That is not giving up. It is working with your body instead of against it."
        },
        {
          "type": "p",
          "text": "One more thing: the luteal phase is when many women are hardest on themselves. The inner voice gets louder and less kind. If you catch yourself thinking \"I should be coping better\", try answering the way you would answer a friend: you are coping with a real, physical change, and it will pass. It always does."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "sleep-across-your-cycle",
    "tag": "mind",
    "minutes": 2,
    "en": {
      "title": "Sleep Across Your Cycle",
      "blocks": [
        {
          "type": "p",
          "text": "If your sleep changes through the month, your cycle may be part of the reason. Hormones shape body temperature, mood and restlessness, and sleep often follows that rhythm — lighter in some phases, deeper in others."
        },
        {
          "type": "p",
          "text": "In the first half of the cycle, sleep often comes more easily. In the luteal phase, many women find it harder to fall asleep, wake up more during the night, or feel less rested in the morning. A slightly higher body temperature and a busier mind can both play a part. And during your period itself, cramps or the worry of leaking can interrupt the night."
        },
        {
          "type": "p",
          "text": "There is no single fix, but small routines tend to help more than big ones. A regular bedtime, even on weekends, gives your body something steady to hold on to. A cooler, darker bedroom helps, because your body cools as it falls asleep. A screen-free wind-down — a book, a warm drink, a few slow breaths — tells your nervous system the day is over. Caffeine late in the day and heavy meals close to bedtime are common sleep thieves, and the luteal phase is when they tend to cost the most."
        },
        {
          "type": "p",
          "text": "If your period nights are the problem, a little preparation can buy real peace of mind: extra protection, dark sheets, a hot water bottle by the bed. Comfort is not a luxury here — it is what lets you sleep."
        },
        {
          "type": "p",
          "text": "And if poor sleep lasts for weeks, leaves you exhausted during the day, or comes with loud snoring, gasping or low mood, that is worth a conversation with a doctor. Sleep is not a willpower issue, and you deserve to rest properly."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "eating-with-your-phases",
    "tag": "nourishment",
    "minutes": 2,
    "en": {
      "title": "Eating With Your Phases",
      "blocks": [
        {
          "type": "p",
          "text": "Food is not a treatment for your cycle, and no food can \"fix\" a phase. But eating in a way that matches what your body is asking for can make the month feel steadier — and a little kinder."
        },
        {
          "type": "p",
          "text": "During your period, iron-rich foods can be a gentle friend: lentils, beans, leafy greens, red meat if you eat it, and a little vitamin C alongside (an orange, some bell pepper) helps your body absorb the iron. Warm foods — soups, stews, herbal tea — often feel better than cold ones when your belly is cramping."
        },
        {
          "type": "p",
          "text": "In the follicular phase, as energy rises, many women enjoy lighter, fresher food: salads, fruit, whole grains, plenty of water. Your appetite may feel steady here, and it is a good time to eat regularly and well, without making a project of it."
        },
        {
          "type": "p",
          "text": "Around ovulation, there is nothing special you need to eat. Just keep drinking water — energy is high, and it is easy to forget."
        },
        {
          "type": "p",
          "text": "The luteal phase is when food gets complicated. Cravings arrive, often for sweet or salty things, and the usual advice is to resist them. A kinder approach is to make room for them: eat regularly, include protein and fibre so you stay full, and let yourself enjoy the chocolate or the chips without turning it into a failure. Cravings are information, not weakness — often they are your body asking for energy, comfort or salt."
        },
        {
          "type": "p",
          "text": "Through the whole month, the basics matter most: regular meals, enough water, and not skipping food to \"make up\" for anything. Your cycle is not a diet plan, and food is not a reward you have to earn."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "mood-pms-days-before-your-period",
    "tag": "mind",
    "minutes": 2,
    "en": {
      "title": "Mood, PMS and the Days Before Your Period",
      "blocks": [
        {
          "type": "p",
          "text": "A few days before your period, the world can feel sharper. Small things irritate, tears come faster, confidence dips, and the inner critic gets louder. If this happens to you most months, it has a name — premenstrual syndrome, or PMS — and it is far more common than it looks from the outside."
        },
        {
          "type": "p",
          "text": "PMS is real, and it is physical: it comes from the hormonal shifts of the luteal phase, not from a lack of willpower or a bad attitude. Symptoms vary widely — low mood, anxiety, irritability, tearfulness, tiredness, bloating, tender breasts, headaches, food cravings — and they usually ease within a few days of bleeding starting."
        },
        {
          "type": "p",
          "text": "What helps is rarely dramatic. Sleep matters more than usual in these days, so protecting bedtime is a genuine act of care. Gentle movement — a walk, stretching — can soften both body and mood. Eating regularly helps, because hunger and low blood sugar make irritability worse. And telling the people around you can help too: \"these are my hard days\" is not an excuse, it is information that lets others be kinder."
        },
        {
          "type": "p",
          "text": "It also helps to write it down. If you log your mood for two or three months, a pattern often appears — and seeing the pattern changes everything. Instead of \"why am I like this\", it becomes \"ah, this is day 26 again\". That distance is a gift."
        },
        {
          "type": "p",
          "text": "A note of care: if the days before your period regularly feel unmanageable — deep low mood, strong anxiety, anger that damages relationships, or thoughts of harming yourself — that is more than ordinary PMS, and it deserves proper medical attention. You do not have to carry it alone, and a doctor can help."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "cycle-tracking-basics",
    "tag": "all",
    "minutes": 2,
    "en": {
      "title": "Cycle Tracking Basics: Start Where You Are",
      "blocks": [
        {
          "type": "p",
          "text": "Starting to track your cycle can feel like one more thing to do. It is not. At its simplest, tracking means writing down one thing: the first day of your period. Everything else is optional, and it can grow slowly."
        },
        {
          "type": "p",
          "text": "Here is the gentlest way to begin. On the first day of bleeding, mark day one. That is the whole job. After two or three months, you will start to see your own pattern: how long your cycles usually are, how long bleeding lasts, and roughly when the harder days arrive. That pattern is the most useful thing tracking gives you."
        },
        {
          "type": "p",
          "text": "If you like, add one small note a day: how you slept, how your mood felt, anything that stood out. A few seconds is enough. Over time, those notes become a map of your month — and the map makes the hard days less surprising and the bright days easier to use."
        },
        {
          "type": "p",
          "text": "A few things worth knowing. First, cycles are rarely exact: a range of about 21 to 35 days is common, and an occasional longer or shorter month is usually nothing to worry about. Second, predictions are estimates — the app guesses based on your past cycles, and it will be wrong sometimes, especially if your cycle is irregular. Third, tracking works best when it stays light. If it starts to feel like an obligation, take a break. The app will wait."
        },
        {
          "type": "p",
          "text": "You do not need a perfect record. You need a record that is yours, kept kindly, in your own time."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  },
  {
    "slug": "when-to-see-a-doctor",
    "tag": "all",
    "minutes": 2,
    "en": {
      "title": "When to See a Doctor",
      "blocks": [
        {
          "type": "p",
          "text": "Most cycles have their quirks, and most quirks are normal. But some signs are worth a conversation with a doctor — not because something is wrong, but because you deserve to know."
        },
        {
          "type": "p",
          "text": "Consider booking an appointment if you notice any of these:"
        },
        {
          "type": "list",
          "items": [
            "Your periods suddenly change — much heavier, much lighter, much more painful, or very irregular after being regular.",
            "Bleeding that soaks through a pad or tampon every hour for several hours, large clots, or bleeding between periods or after sex.",
            "Period pain that stops you living your life, or pain that does not ease with rest and ordinary pain relief.",
            "Cycles shorter than 21 days or longer than 35 days, again and again — or no period for three months when you are not pregnant, breastfeeding or in menopause.",
            "The days before your period regularly feel unmanageable: deep low mood, strong anxiety, anger that harms your relationships, or thoughts of harming yourself.",
            "You have been trying to conceive for a year (or six months if you are over 35) without success.",
            "Anything new that worries you — unusual discharge, a bad smell, fever with pelvic pain, or pain during sex."
          ]
        },
        {
          "type": "p",
          "text": "None of this is a diagnosis, and reading a list like this is not a reason to panic. It is a reason to get a proper answer from someone who can examine you and run tests if needed. Doctors hear about cycles every day; there is nothing embarrassing about bringing it up."
        },
        {
          "type": "p",
          "text": "A small tip for the appointment: bring your tracked dates — first days of your last few periods, how long they lasted, and any symptoms you noticed. A few notes from the app can turn a vague worry into a clear, useful conversation."
        },
        {
          "type": "p",
          "text": "Your body is worth listening to, and worth proper care."
        }
      ],
      "disclaimer": "This article shares general wellbeing information. It is not medical advice, and it does not diagnose or treat any condition. If you have a health concern, please speak to a qualified healthcare professional."
    }
  }
];

// ─── Publication approval (F11) ─────────────────────────────────────────────
// The articles above are DRAFTS awaiting Mandeep's review. Nothing is shown
// to users until its slug is listed here. To publish an article after review,
// add its slug to this list (one reviewable commit per approval). Community
// shows "Articles coming soon" while the list is empty.
export const APPROVED_ARTICLE_SLUGS: readonly string[] = [];

export function isArticlePublished(slug: string | undefined, approved: readonly string[] = APPROVED_ARTICLE_SLUGS): boolean {
  return !!slug && approved.includes(slug) && ARTICLES.some((a) => a.slug === slug);
}

/** Only owner-approved articles, in their original order. */
export function publishedArticles(approved: readonly string[] = APPROVED_ARTICLE_SLUGS): Article[] {
  return ARTICLES.filter((a) => approved.includes(a.slug));
}
