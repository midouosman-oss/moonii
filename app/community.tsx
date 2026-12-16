import React, { useState } from "react";
import LoadingState from "@/components/LoadingState";
import { BASE_THEME, PHASE_THEME } from "@/lib/phaseTheme";
import BrandLockup from "@/components/BrandLockup";
import { ScrollView, Text, StyleSheet, View, Image, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useCycle, type Phase } from "@/context/CycleContext";
import { translate, isRTL } from "@/lib/i18n";
import { ARTICLES, publishedArticles } from "@/data/articles";
import {
  ArticleTagChip,
  articleTextFor,
  articlesUseFallback,
} from "@/components/ArticleShared";
import { FONT_HEADING, FONT_MEDIUM } from "@/lib/fonts";
import { useIsDesktop, desktopContentStyle, DESKTOP_READING_WIDTH } from "@/lib/layout";

/** Community (inner destination, not a tab): the approved three-women
 * artwork, then the real article list — replacing "Articles coming soon".
 * Articles are English + Russian; other languages see English with a notice. */
export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isDesktop = useIsDesktop();
  const { ready, hasOnboarded, settings, currentPhase } = useCycle();
  if (!ready) return <LoadingState language={settings?.language} />;
  if (!hasOnboarded) return <Redirect href="/onboarding" />;
  const rtl = isRTL(settings.language);
  const fallback = articlesUseFallback(settings.language);
  // F11: only owner-approved articles are shown; drafts stay in data/articles.ts.
  const articles = publishedArticles();

  return (
    <ScrollView
      style={[styles.screen,{backgroundColor:PHASE_THEME[currentPhase].bg}]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24 },
        
        desktopContentStyle(isDesktop, DESKTOP_READING_WIDTH),
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.column}>
        <BrandLockup />
        <Text style={[styles.heading,{color:PHASE_THEME[currentPhase].dark},rtl && styles.rtlText]}>
          {translate(settings.language, "nav_community")}
        </Text>

        <View style={[styles.artworkCard,{backgroundColor:PHASE_THEME[currentPhase].soft}]}>
          <Image
            source={require("../assets/design-reference/community-three-women.png")}
            style={styles.artwork}
            resizeMode="contain"
            accessibilityLabel={translate(settings.language, "nav_community")}
          />
          <Text style={[styles.artworkText,{color:PHASE_THEME[currentPhase].dark},rtl && styles.rtlText]}>
            {translate(settings.language, "articles_intro")}
          </Text>
        </View>

        {articles.length === 0 ? (
          <View testID="community-coming-soon" style={[styles.card,{backgroundColor:PHASE_THEME[currentPhase].card}]}>
            <Text style={[styles.cardTitle,{color:PHASE_THEME[currentPhase].dark},rtl && styles.rtlText]}>{translate(settings.language, "articles_coming_soon")}</Text>
            <Text style={[styles.cardIntro,{color:PHASE_THEME[currentPhase].ink},rtl && styles.rtlText]}>{translate(settings.language, "coming_soon_body")}</Text>
          </View>
        ) : (<>
        <Text style={[styles.sectionHeading,{color:PHASE_THEME[currentPhase].dark},rtl && styles.rtlText]}>
          {translate(settings.language, "articles_title")}
        </Text>
        {fallback ? (
          <Text style={[styles.languageNote,{color:PHASE_THEME[currentPhase].ink},rtl && styles.rtlText]}>
            {translate(settings.language, "articles_language_note")}
          </Text>
        ) : null}

        <View style={styles.list}>
          {articles.map((article) => {
            const text = articleTextFor(article, settings.language);
            const first = text.blocks.find((b) => b.type === "p");
            const intro = first && first.type === "p" ? first.text.replace(/\*\*/g, "") : "";
            return (
              <ArticleCard
                key={article.slug}
                title={text.title}
                intro={intro}
                minutes={article.minutes}
                tag={article.tag}
                language={settings.language}
                rtl={rtl}
                phase={currentPhase}
                onPress={() =>
                  router.push({ pathname: "/article", params: { id: article.slug } })
                }
              />
            );
          })}
        </View>
        </>)}
      </View>
    </ScrollView>
  );
}

function ArticleCard({
  title,
  intro,
  minutes,
  tag,
  language,
  rtl,
  phase,
  onPress,
}: {
  title: string;
  intro: string;
  minutes: number;
  tag: (typeof ARTICLES)[number]["tag"];
  language?: string;
  rtl: boolean;
  phase: Phase;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const theme = PHASE_THEME[phase];
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: hovered ? theme.pill : theme.card },
        hovered && styles.cardHovered,
        pressed && { opacity: 0.85 },
      ]}
    >
      <ArticleTagChip tag={tag} language={language} />
      <Text style={[styles.cardTitle,{color:theme.dark},rtl && styles.ltrText]}>{title}</Text>
      <Text numberOfLines={2} style={[styles.cardIntro,{color:theme.ink},rtl && styles.ltrText]}>
        {intro}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={[styles.readTime,{color:theme.ink}]}>
          {translate(language, "article_min_read", { minutes })}
        </Text>
        <Feather name={rtl ? "chevron-left" : "chevron-right"} size={18} color={theme.ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BASE_THEME.bg },
  content: { paddingHorizontal: 22, paddingBottom: 40, alignItems: "center" },
  column: { width: "100%", maxWidth: 720 },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  // Article titles/intros are English or Russian (LTR) even in an RTL UI.
  ltrText: { textAlign: "left", writingDirection: "ltr" },
  heading: {
    color: BASE_THEME.dark,
    fontSize: 32,
    fontFamily: FONT_HEADING, fontWeight: "300",
    marginTop: 5,
    marginBottom: 18,
  },
  artworkCard: {
    backgroundColor: BASE_THEME.soft,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    gap: 10,
    marginBottom: 26,
  },
  artwork: { width: 168, height: 168 },
  artworkText: {
    color: BASE_THEME.dark,
    fontFamily: FONT_HEADING, fontWeight: "300",
    fontSize: 19,
    textAlign: "center",
  },
  sectionHeading: {
    color: BASE_THEME.dark,
    fontSize: 27,
    fontFamily: FONT_HEADING, fontWeight: "300",
    marginBottom: 6,
  },
  languageNote: {
    color: BASE_THEME.muted,
    fontFamily: "DMSans_400Regular",
    fontSize: 13,
    marginBottom: 14,
  },
  list: { gap: 14, marginTop: 8 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  cardHovered: { transform: [{ scale: 1.01 }] },
  cardTitle: {
    color: BASE_THEME.dark,
    fontFamily: FONT_HEADING, fontWeight: "300",
    fontSize: 24,
    lineHeight: 29,
  },
  cardIntro: {
    color: BASE_THEME.muted,
    fontFamily: "DMSans_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  readTime: { color: BASE_THEME.muted, fontFamily: FONT_MEDIUM, fontSize: 12 },
});
