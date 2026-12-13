import React from "react";
import { Text, View, StyleSheet } from "react-native";
import { translate } from "@/lib/i18n";
import type { Article, ArticleTag, ArticleText } from "@/data/articles";
import { ARTICLES_RU } from "@/data/articlesRu";

// ─── Articles shared bits ────────────────────────────────────────────────────
// Articles live inside Community (inner destination, not a tab) and exist in
// English + Russian only. Other app languages fall back to English with a
// translated notice — health content is never machine-translated silently.

export const TAG_COLORS: Record<ArticleTag, string> = {
  all: "#2E1A24",
  menstrual: "#C97B96",
  follicular: "#D4906A",
  ovulatory: "#72AA5A",
  luteal: "#9272C4",
  mind: "#9272C4",
  nourishment: "#D4906A",
};

const TAG_LABEL_KEYS: Record<ArticleTag, string> = {
  all: "articles_tag_all",
  menstrual: "menstrual",
  follicular: "follicular",
  ovulatory: "ovulatory",
  luteal: "luteal",
  mind: "mind",
  nourishment: "nourishment",
};

/** True when the app language has no article translation (15 of 17). */
export function articlesUseFallback(language?: string): boolean {
  return language !== "en" && language !== "ru";
}

/** Article text in the reader's language: Russian for ru, English otherwise. */
export function articleTextFor(article: Article, language?: string): ArticleText {
  if (language === "ru" && ARTICLES_RU[article.slug]) return ARTICLES_RU[article.slug];
  return article.en;
}

export function ArticleTagChip({ tag, language }: { tag: ArticleTag; language?: string }) {
  const color = TAG_COLORS[tag];
  return (
    <View style={[styles.chip, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.chipText, { color }]}>
        {translate(language, TAG_LABEL_KEYS[tag]).toUpperCase()}
      </Text>
    </View>
  );
}

/** Renders **bold** spans from the editorial draft; plain text otherwise. */
export function RichText({ text, style, boldStyle }: { text: string; style?: any; boldStyle?: any }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={boldStyle ?? styles.bold}>
            {part}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#fff",
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontFamily: "DMSans_700Bold", fontSize: 10, letterSpacing: 1 },
  bold: { fontFamily: "DMSans_700Bold", color: "#1A0E14" },
});
