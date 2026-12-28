import React from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Pattern,
  Rect,
  Stop,
} from "react-native-svg";

// Decorative barbell illustration from the Repbook hero card.
export function BarbellArt() {
  const plates = [-100, -84, 76, 92];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 465 222" fill="none">
      <Defs>
        <Pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse">
          <Circle cx="2" cy="2" r="1" fill="#768b41" opacity={0.38} />
        </Pattern>
        <LinearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#4a6247" />
          <Stop offset="1" stopColor="#202f23" />
        </LinearGradient>
        <LinearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#e5f0ba" />
          <Stop offset="0.28" stopColor="#a7b585" />
          <Stop offset="0.54" stopColor="#536849" />
          <Stop offset="1" stopColor="#253b29" />
        </LinearGradient>
      </Defs>

      <Path d="M80 0h385v222H45z" fill="url(#dots)" />

      <G fill="none" stroke="#91a557" strokeWidth={1} opacity={0.48}>
        <Ellipse cx={252} cy={115} rx={151} ry={64} transform="rotate(-17 252 115)" />
        <Ellipse cx={252} cy={115} rx={180} ry={83} transform="rotate(-17 252 115)" />
        <Ellipse cx={252} cy={115} rx={209} ry={101} transform="rotate(-17 252 115)" />
      </G>

      <G transform="translate(249 111) rotate(-24)">
        <Ellipse cx={4} cy={64} rx={154} ry={16} fill="#6e823b" opacity={0.15} />
        <Rect
          x={-161}
          y={-8}
          width={317}
          height={16}
          rx={8}
          fill="url(#shaft)"
          stroke="#263b29"
          strokeWidth={1.5}
        />

        {plates.map((x, i) => {
          const ry = i % 2 ? 50 : 56;
          return (
            <G key={x}>
              <Path d={`M${x} -${ry}h12v${ry * 2}h-12z`} fill="#24382a" />
              <Ellipse
                cx={x}
                cy={0}
                rx={21}
                ry={ry}
                fill="#283d2d"
                stroke="#192b20"
                strokeWidth={2}
              />
              <Ellipse
                cx={x + 10}
                cy={0}
                rx={21}
                ry={ry}
                fill="url(#plate)"
                stroke="#203226"
                strokeWidth={2}
              />
              <Ellipse
                cx={x + 10}
                cy={0}
                rx={14}
                ry={i % 2 ? 42 : 48}
                fill="none"
                stroke="#8b9d6e"
                strokeWidth={1.2}
                opacity={0.65}
              />
              <Ellipse
                cx={x + 10}
                cy={0}
                rx={6}
                ry={14}
                fill="#1d3024"
                stroke="#84986c"
              />
            </G>
          );
        })}

        <Rect
          x={102}
          y={-7}
          width={53}
          height={14}
          rx={7}
          fill="url(#shaft)"
          stroke="#263b29"
          strokeWidth={1.5}
        />
        <Ellipse cx={154} cy={0} rx={4} ry={6} fill="#9bab79" stroke="#2b402c" />
        <Path
          d="M-44-5v10m6-10v10m6-10v10m6-10v10m52-10v10m6-10v10m6-10v10m6-10v10"
          stroke="#d1dfa7"
          opacity={0.6}
        />
      </G>

      <Path
        d="M117 45v16m-8-8h16m259 92v22m-11-11h22m-51-120v12m-6-6h12M84 151v10m-5-5h10"
        fill="none"
        stroke="#688245"
        strokeWidth={1.4}
      />
    </Svg>
  );
}
