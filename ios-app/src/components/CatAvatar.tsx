import React from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

interface CatAvatarProps {
  catId: string;
  size?: number;
}

export const CatAvatar: React.FC<CatAvatarProps> = ({ catId, size = 38 }) => {
  if (catId === 'cat_naicha') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Path
          d="M11 19L14 8L22 15H26L34 8L37 19C39 22 40 25 40 29C40 37 33 42 24 42C15 42 8 37 8 29C8 25 9 22 11 19Z"
          fill="#FFF7EB"
          stroke="#8C6D53"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path d="M14 11L17 15L12 17L14 11Z" fill="#C49A76" />
        <Path d="M34 11L31 15L36 17L34 11Z" fill="#C49A76" />
        <Ellipse cx={24} cy={29} rx={11} ry={8} fill="#E8D2BD" opacity={0.65} />
        <Circle cx={18.5} cy={26.5} r={2.6} fill="#3B82F6" />
        <Circle cx={29.5} cy={26.5} r={2.6} fill="#3B82F6" />
        <Circle cx={19.3} cy={25.7} r={0.9} fill="#FFFFFF" />
        <Circle cx={30.3} cy={25.7} r={0.9} fill="#FFFFFF" />
        <Path d="M22.5 30.5L24 32L25.5 30.5" stroke="#7A5A42" strokeWidth={1.8} strokeLinecap="round" />
        <Circle cx={14} cy={30} r={2.2} fill="#FDA4AF" opacity={0.55} />
        <Circle cx={34} cy={30} r={2.2} fill="#FDA4AF" opacity={0.55} />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M10 20L13 9L21 15H27L35 9L38 20C40 23 41 26 41 30C41 37.5 33.5 42 24 42C14.5 42 7 37.5 7 30C7 26 8 23 10 20Z"
        fill="#B8C4CE"
        stroke="#475569"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <Path d="M13.5 12L17 15.5L12 17.5L13.5 12Z" fill="#F9A8D4" opacity={0.7} />
      <Path d="M34.5 12L31 15.5L36 17.5L34.5 12Z" fill="#F9A8D4" opacity={0.7} />
      <Circle cx={18} cy={27} r={2.7} fill="#F59E0B" />
      <Circle cx={30} cy={27} r={2.7} fill="#F59E0B" />
      <Circle cx={18} cy={27} r={1.4} fill="#1E293B" />
      <Circle cx={30} cy={27} r={1.4} fill="#1E293B" />
      <Path d="M22.5 31L24 32.5L25.5 31" stroke="#334155" strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={13.5} cy={30.5} r={2.3} fill="#FB923C" opacity={0.45} />
      <Circle cx={34.5} cy={30.5} r={2.3} fill="#FB923C" opacity={0.45} />
    </Svg>
  );
};
