// Onboarding-site (landing) copy, kept in its own module like
// lib/onboardingI18n.ts. Full English and Russian copy ships now; the
// other 15 locales fall back to English for this marketing page only
// (the app itself remains fully localized in all 17 languages via
// lib/i18n.ts + lib/i18nAppLabels.ts). Landing keys deliberately do NOT
// live in appLabels: the localization audit requires every appLabels
// key to exist in all 17 locales, and machine-translating marketing
// copy into 15 languages without Mandeep's review would break her
// voice. Add a locale here when its copy is approved — landingText()
// picks it up automatically.
export const LANDING_TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
    heroEyebrow: "Cycle simplicity, made gentle",
    heroBody:
      "Moonii is a warm, knowledgeable friend for your cycle — phase-aware guidance for movement, mind and nourishment, so each week of the month feels a little more like you.",
    ctaBegin: "Begin with moonii",
    heroNote: "Free to begin · 17 languages · Your data stays yours",
    previewHint: "Tap a phase to preview it",
    phasesTitle: "Four phases, one rhythm",
    phasesBody:
      "Your energy, mood and appetite move in a rhythm. Moonii simply helps you notice it — and meet each phase with what it actually needs.",
    phaseMenstrualDays: "Days 1–5 · Rest",
    phaseMenstrualLine:
      "Gentle movement, warming food and permission to slow down. Rest is the work of this phase.",
    phaseFollicularDays: "Days 6–13 · Rising",
    phaseFollicularLine:
      "Energy returns. A kind week to begin something new, move a little more and eat brightly.",
    phaseOvulatoryDays: "Days 14–16 · Peak",
    phaseOvulatoryLine:
      "Your most expressive days. Connection, confidence and colour — lean in, at your own pace.",
    phaseLutealDays: "Days 17–28 · Wind-down",
    phaseLutealLine:
      "A reflective turn inward. Steady nourishment, softer evenings and patience with yourself.",
    pillarsTitle: "Three pillars, held together",
    pillarsBody:
      "Every day, Moonii offers one small, named idea for each pillar — a gift, never a task. Keep what feels right; skip what doesn't.",
    pillarMovementLine:
      "Yoga, dance, walking and strength, thoughtfully matched to the phase you're in.",
    pillarMindLine:
      "Journalling, breathwork, rest and reflection — your inner weather matters here.",
    pillarNourishmentLine:
      "Food, herbs and hydration by phase, grounded in science and respectful of tradition.",
    howTitle: "How moonii works",
    step1Title: "Tell moonii about your cycle",
    step1Body:
      "Seven gentle questions — when your last period began, what support you want most, and a little about your life.",
    step2Title: "Receive daily, phase-aware guidance",
    step2Body:
      "Each morning: where you are in your cycle, one concise insight, and a small plan across the three pillars.",
    step3Title: "Log a little, learn your patterns",
    step3Body:
      "Thirty seconds a day — mood, energy, sleep. Over time, your own rhythm becomes visible, and more yours.",
    communityBody:
      "Moonii is made with women, for women. Stories, articles and shared wisdom from the community are on their way.",
    trustTitle: "Your cycle, your data",
    trustBody:
      "Your profile and logs belong to your account alone — never shared with another user, never sold. Moonii is here to give you understanding, not to make you dependent.",
    languagesLine:
      "Moonii speaks 17 languages, from Arabic to Korean — because feeling at home in your body shouldn't depend on the language you dream in.",
    finalTitle: "Feel more like you, every phase of the month.",
    finalBody:
      "Begin with seven gentle questions. Your first insight is waiting on the other side.",
    footerNote:
      "Moonii offers general wellbeing support. Cycle predictions are estimates — not medical advice, diagnosis or contraception.",
  },
  ru: {
    heroEyebrow: "Простота цикла — мягко и по-доброму",
    heroBody:
      "Moonii — тёплая и знающая подруга для твоего цикла: подсказки по движению, ментальному здоровью и питанию в ритме каждой фазы, чтобы каждая неделя месяца была немного больше похожа на тебя.",
    ctaBegin: "Начать с moonii",
    heroNote: "Бесплатный старт · 17 языков · Твои данные остаются твоими",
    previewHint: "Нажми на фазу, чтобы посмотреть её",
    phasesTitle: "Четыре фазы, один ритм",
    phasesBody:
      "Энергия, настроение и аппетит движутся в своём ритме. Moonii просто помогает его замечать — и встречать каждую фазу тем, что ей действительно нужно.",
    phaseMenstrualDays: "Дни 1–5 · Отдых",
    phaseMenstrualLine:
      "Мягкое движение, тёплая еда и разрешение замедлиться. Отдых — главная работа этой фазы.",
    phaseFollicularDays: "Дни 6–13 · Подъём",
    phaseFollicularLine:
      "Энергия возвращается. Хорошая неделя, чтобы начать что-то новое, двигаться чуть больше и есть ярко.",
    phaseOvulatoryDays: "Дни 14–16 · Пик",
    phaseOvulatoryLine:
      "Твои самые выразительные дни. Общение, уверенность и краски — в своём собственном темпе.",
    phaseLutealDays: "Дни 17–28 · Снижение",
    phaseLutealLine:
      "Тихий поворот внутрь. Ровное питание, мягкие вечера и терпение к себе.",
    pillarsTitle: "Три столпа, вместе",
    pillarsBody:
      "Каждый день Moonii предлагает по одной маленькой конкретной идее для каждого столпа — подарок, а не задание. Бери то, что откликается, остальное пропускай.",
    pillarMovementLine:
      "Йога, танцы, прогулки и сила — бережно подобранные под твою текущую фазу.",
    pillarMindLine:
      "Дневник, дыхание, отдых и рефлексия — твоя внутренняя погода здесь важна.",
    pillarNourishmentLine:
      "Еда, травы и вода по фазам — на основе науки и с уважением к традициям.",
    howTitle: "Как работает moonii",
    step1Title: "Расскажи moonii о своём цикле",
    step1Body:
      "Семь мягких вопросов: когда началась последняя менструация, какая поддержка нужна больше всего, и немного о твоей жизни.",
    step2Title: "Получай ежедневные подсказки по фазе",
    step2Body:
      "Каждое утро: где ты в своём цикле, одна короткая подсказка дня и маленький план по трём столпам.",
    step3Title: "Отмечай понемногу и узнавай свои ритмы",
    step3Body:
      "Тридцать секунд в день: настроение, энергия, сон. Со временем твой собственный ритм становится видимым — и всё больше твоим.",
    communityBody:
      "Moonii создаётся вместе с женщинами и для женщин. Истории, статьи и общая мудрость сообщества уже в пути.",
    trustTitle: "Твой цикл — твои данные",
    trustBody:
      "Твой профиль и записи принадлежат только твоему аккаунту: они никогда не попадут к другой пользовательнице и никогда не продаются. Moonii даёт понимание, а не зависимость.",
    languagesLine:
      "Moonii говорит на 17 языках — от арабского до корейского. Потому что чувствовать себя дома в своём теле не должно зависеть от языка, на котором ты видишь сны.",
    finalTitle: "Чувствуй себя собой в каждой фазе месяца.",
    finalBody:
      "Начни с семи мягких вопросов. Твоя первая подсказка уже ждёт по ту сторону.",
    footerNote:
      "Moonii — это общая поддержка благополучия. Прогнозы цикла являются оценками, а не медицинской консультацией, диагнозом или контрацепцией.",
  },
};

export function landingText(language: string | undefined, key: string): string {
  const lang = language && LANDING_TRANSLATIONS[language] ? language : "en";
  return LANDING_TRANSLATIONS[lang][key] ?? LANDING_TRANSLATIONS.en[key] ?? key;
}
