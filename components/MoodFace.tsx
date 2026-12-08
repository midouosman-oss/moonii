import React from "react";
import Svg, { Circle, Path, Line } from "react-native-svg";

type Props = { mood: string; size?: number; color?: string };

export default function MoodFace({ mood, size = 28, color = "#2E1A24" }: Props) {
  const s = size;
  const c = color;
  const sw = 1.6;
  return (
    <Svg width={s} height={s} viewBox="0 0 32 32">
      <Circle cx="16" cy="16" r="13" stroke={c} strokeWidth={sw} fill="none" />
      {mood === "happy" && (
        <>
          <Circle cx="11" cy="13" r="1.3" fill={c} />
          <Circle cx="21" cy="13" r="1.3" fill={c} />
          <Path d="M10 19 Q16 25 22 19" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "calm" && (
        <>
          <Line x1="10" y1="13" x2="13" y2="13" stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="19" y1="13" x2="22" y2="13" stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M11 20 Q16 22 21 20" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "tired" && (
        <>
          <Path d="M9 13 Q11 11 13 13" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
          <Path d="M19 13 Q21 11 23 13" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
          <Line x1="11" y1="21" x2="21" y2="21" stroke={c} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {mood === "anxious" && (
        <>
          <Circle cx="11" cy="13" r="1.3" fill={c} />
          <Circle cx="21" cy="13" r="1.3" fill={c} />
          <Path d="M10 21 Q12 19 14 21 Q16 23 18 21 Q20 19 22 21" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "irritable" && (
        <>
          <Path d="M9 12 L13 14" stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M19 14 L23 12" stroke={c} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M10 22 Q16 18 22 22" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "confident" && (
        <>
          <Circle cx="11" cy="13" r="1.3" fill={c} />
          <Circle cx="21" cy="13" r="1.3" fill={c} />
          <Path d="M10 19 Q13 22 16 19 Q19 22 22 19" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === "withdrawn" && (
        <>
          <Circle cx="11" cy="13" r="1.3" fill={c} />
          <Circle cx="21" cy="13" r="1.3" fill={c} />
          <Line x1="12" y1="21" x2="20" y2="21" stroke={c} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {mood === "energised" && (
        <>
          <Circle cx="11" cy="13" r="1.3" fill={c} />
          <Circle cx="21" cy="13" r="1.3" fill={c} />
          <Path d="M10 18 L13 20 L16 17 L19 20 L22 18" stroke={c} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}