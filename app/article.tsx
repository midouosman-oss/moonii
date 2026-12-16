import React, { useState } from "react";
import LoadingState from "@/components/LoadingState";
import BrandLockup from "@/components/BrandLockup";
import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";
import { FONT_HEADING } from "@/lib/fonts";
import { ScrollView, Text, StyleSheet, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { publishedArticles, ARTICLES } from "@/data/articles";
import {
  ArticleTagChip,
  RichText,
  TAG_COLORS,
  articleTextFor,
  articlesUseFallback,
} from "@/components/ArticleShared";

/** Article reading view (inner destination, not a tab), opened from the
 * Community article list as /article?id=<slug>. English + Russian texts;
 * other languages read English with a notice. Every article ends with its
 * medical disclaimer from the editorial draft. */
export default function ArticleScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;

  const rtl = isRTL(settings.language);
  // F11: the route stays valid, but only owner-approved articles render.
  const published = publishedArticles();
  const index = published.findIndex((a) => a.slug === params.id);
  const article = index >= 0 ? published[index] : undefined;
  const next = article && published.length > 1 ? published[(index + 1) % published.length] : undefined;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/community");
  };

  return (
    <ScrollView
      style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24 },
        
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.column}>
        <BrandLockup />
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={translate(settings.language, "article_back")}
          style={({ pressed }) => [styles.backRow, pressed && { opacity: 0.7 }]}
        >
          <Feather name={rtl ? "chevron-right" : "chevron-left"} size={20} color={PHASE_THEME[currentPhase].ink} />
          <Text style={[styles.backText,{color:PHASE_THEME[currentPhase].dark}]}>
            {translate(settings.language, "articles_title")}
          </Text>
        </Pressable>

        {!article ? (
          <View testID="article-unavailable">
            <Text style={[styles.notFound,{color:PHASE_THEME[currentPhase].dark}, rtl && styles.rtlText]}>
              {translate(settings.language, "articles_coming_soon")}
            </Text>
            <Text style={[{color:PHASE_THEME[currentPhase].ink,fontFamily:"DMSans_400Regular",fontSize:14,lineHeight:22}, rtl && styles.rtlText]}>
              {translate(settings.language, "coming_soon_body")}
            </Text>
          </View>
        ) : (
          <ArticleBody
            key={article.slug}
            article={article}
            next={next}
            language={settings.language}
            rtl={rtl}
            phase={currentPhase}
            onNext={(slug) =>
              router.push({ pathname: "/article", params: { id: slug } })
            }
          />
        )}
      </View>
    </ScrollView>
  );
}

function ArticleBody({
  article,
  next,
  language,
  rtl,
  phase,
  onNext,
}: {
  article: (typeof ARTICLES)[number];
  next?: (typeof ARTICLES)[number];
  language?: string;
  rtl: boolean;
  phase: Phase;
  onNext: (slug: string) => void;
}) {
  const text = articleTextFor(article, language);
  const nextText = next ? articleTextFor(next, language) : undefined;
  const [nextHovered, setNextHovered] = useState(false);
  const theme = PHASE_THEME[phase];

  return (
    <View>
      <View style={styles.metaRow}>
        <ArticleTagChip tag={article.tag} language={language} />
        <Text style={styles.readTime}>
          {translate(language, "article_min_read", { minutes: article.minutes })}
        </Text>
      </View>

      {/* Article body is English or Russian: always LTR, even in an RTL UI. */}
      <View>
        <Text style={[styles.title,{color:theme.dark}]}>{text.title}</Text>
        <View style={[styles.rule, { backgroundColor: TAG_COLORS[article.tag] }]} />
        {articlesUseFallback(language) ? (
          <Text style={[styles.languageNote, rtl && styles.rtlText]}>
            {translate(language, "articles_language_note")}
          </Text>
        ) : null}

        {text.blocks.map((block, i) =>
          block.type === "p" ? (
            <RichText key={i} text={block.text} style={[styles.paragraph,{color:theme.dark}]} />
          ) : (
            <View key={i} style={styles.list}>
              {block.items.map((item, j) => (
                <View key={j} style={styles.listRow}>
                  <View
                    style={[styles.bullet, { backgroundColor: TAG_COLORS[article.tag] }]}
                  />
                  <RichText text={item} style={[styles.paragraph, styles.listText,{color:theme.dark}]} />
                </View>
              ))}
            </View>
          )
        )}

        <View style={[styles.disclaimerBox,{backgroundColor:theme.pill}]}>
          <Text style={[styles.disclaimer,{color:theme.ink}]}>{text.disclaimer}</Text>
        </View>
      </View>

      {next && nextText ? (
        <Pressable
          onPress={() => onNext(next.slug)}
          onHoverIn={() => setNextHovered(true)}
          onHoverOut={() => setNextHovered(false)}
          accessibilityRole="button"
          accessibilityLabel={nextText.title}
          style={({ pressed }) => [
            styles.nextCard,
            {backgroundColor:nextHovered?theme.pill:theme.card},
            nextHovered && styles.nextCardHovered,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.nextLabel,{color:theme.ink},rtl && styles.rtlText]}>
            {translate(language, "articles_next").toUpperCase()}
          </Text>
          <View style={styles.nextRow}>
            <Text style={[styles.nextTitle,{color:theme.dark},rtl && styles.ltrText]}>{nextText.title}</Text>
            <Feather
              name={rtl ? "chevron-left" : "chevron-right"}
              size={20}
              color={theme.ink}
            />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FDF6F4" },
  content: { paddingHorizontal: 22, paddingBottom: 44, alignItems: "center" },
  column: { width: "100%", maxWidth: 680 },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  ltrText: { textAlign: "left", writingDirection: "ltr" },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    alignSelf: "flex-start",
    marginTop: 10,
    marginBottom: 18,
    paddingVertical: 4,
  },
  backText: { color: "#2E1A24", fontFamily: "DMSans_500Medium", fontSize: 14 },
  notFound: {
    color: BASE_THEME.muted,
    fontFamily: FONT_HEADING,
    fontSize: 24,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  readTime: { color: BASE_THEME.muted, fontFamily: "DMSans_500Medium", fontSize: 12 },
  
  title: {
    color: "#1A0E14",
    fontFamily: FONT_HEADING,
    fontSize: 34,
    lineHeight: 42,
    textAlign: "left",
  },
  rule: { width: 56, height: 3, borderRadius: 2, marginTop: 16, marginBottom: 22 },
  languageNote: {
    color: BASE_THEME.muted,
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    marginBottom: 18,
  },
  paragraph: {
    color: "#2E1A24",
    fontFamily: "DMSans_400Regular",
    fontSize: 16.5,
    lineHeight: 27,
    marginBottom: 18,
    textAlign: "left",
  },
  list: { gap: 4, marginBottom: 14 },
  listRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  bullet: { width: 7, height: 7, borderRadius: 4, marginTop: 10 },
  listText: { flex: 1, marginBottom: 10 },
  disclaimerBox: {
    backgroundColor: "#F5E8EE",
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
  },
  disclaimer: {
    color: BASE_THEME.muted,
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    lineHeight: 19,
    fontStyle: "italic",
    textAlign: "left",
  },
  nextCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    marginTop: 26,
    gap: 6,
  },
  nextCardHovered: { transform: [{ scale: 1.01 }] },
  nextLabel: {
    color: "#C97B96",
    fontFamily: "DMSans_700Bold",
    fontSize: 10,
    letterSpacing: 1.2,
  },
  nextRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  nextTitle: {
    flex: 1,
    color: "#1A0E14",
    fontFamily: FONT_HEADING,
    fontSize: 24,
    lineHeight: 29,
  },
});
