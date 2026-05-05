import React from 'react';
import Svg, { Path, Circle, G } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const HandDrawnSmile = ({ size = 24, color = '#1A1810', strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {/* Wiggly Outer Circle */}
    <Path
      d="M12 2.5c2.5-.2 5.1.5 7.1 2.2 1.9 1.6 2.9 4.1 2.8 6.6-.1 2.5-1.3 4.9-3.3 6.3-2 1.5-4.7 1.9-7.1 1.4-2.4-.5-4.6-2-5.7-4.1-1.2-2.1-1.3-4.7-.4-6.9.9-2.3 2.8-4.1 5.1-4.9.5-.2 1-.3 1.5-.6z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Eyes */}
    <Path d="M9 10c0 .3.2.5.5.5s.5-.2.5-.5-.2-.5-.5-.5-.5.2-.5.5z" fill={color} />
    <Path d="M14.5 10c0 .3.2.5.5.5s.5-.2.5-.5-.2-.5-.5-.5-.5.2-.5.5z" fill={color} />
    {/* Smile */}
    <Path
      d="M8.5 14.5c1 1.2 2.5 2 4 2s3-.8 4-2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);

export const HandDrawnFrown = ({ size = 24, color = '#1A1810', strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12.5 3c2.4.1 4.8 1.1 6.5 2.8 1.7 1.7 2.6 4.2 2.4 6.6-.2 2.4-1.5 4.6-3.5 5.9-2 1.3-4.5 1.6-6.8 1.1-2.3-.5-4.3-2-5.4-4-1.1-2-1.2-4.5-.4-6.6.8-2.1 2.5-3.9 4.7-4.7.8-.3 1.7-.5 2.5-.1z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M9 10.5h.01M15 10.5h.01" stroke={color} strokeWidth={strokeWidth * 1.5} strokeLinecap="round" />
    <Path
      d="M9 16c1-1.2 2.5-2 4-2s3 .8 4 2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);

export const HandDrawnNeutral = ({ size = 24, color = '#1A1810', strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11.5 2.8c2.4.3 4.6 1.6 5.9 3.7 1.3 2.1 1.6 4.7 1 7.1-.6 2.4-2.1 4.5-4.3 5.7-2.2 1.2-4.9 1.3-7.2.5-2.3-.8-4.2-2.7-5-5-.8-2.3-.5-4.9.7-7.1 1.2-2.2 3.4-3.7 5.8-4.3.7-.2 1.4-.4 2.1-.6z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M8.5 10.5h.01M14.5 10.5h.01" stroke={color} strokeWidth={strokeWidth * 1.5} strokeLinecap="round" />
    <Path
      d="M9 15h6"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);

export const HandDrawnExcited = ({ size = 24, color = '#1A1810', strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2c2.7.2 5.2 1.5 6.8 3.7 1.6 2.2 2 5 1.2 7.6-.8 2.6-2.8 4.7-5.4 5.6-2.6.9-5.6.4-7.8-1.3-2.2-1.7-3.4-4.5-3.2-7.3.2-2.8 1.8-5.3 4.3-6.6 1.3-.7 2.7-.9 4.1-1.7z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <Path d="M9.5 9l-1 1 1 1M14.5 9l1 1-1 1" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path
      d="M8.5 14.5c.5.8 1.5 1.5 3.5 1.5s3-.7 3.5-1.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      fill="none"
    />
    <Path d="M8.5 14.5h7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HandDrawnCalm = ({ size = 24, color = '#1A1810', strokeWidth = 1.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12.5 2.5c2.3.1 4.6 1.1 6.2 2.8 1.6 1.7 2.4 4 2.3 6.3-.1 2.3-1.1 4.5-2.9 5.9-1.8 1.4-4.2 2-6.5 1.8-2.3-.2-4.5-1.3-5.8-3.3-1.3-2-1.7-4.5-1.1-6.8.6-2.3 2.1-4.3 4.2-5.3.8-.4 1.7-.7 2.6-.4z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <Path d="M8.5 11c.5-.5 1.5-.5 2 0M13.5 11c.5-.5 1.5-.5 2 0" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path
      d="M10 15.5c1 .5 2 .5 3 0"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);
