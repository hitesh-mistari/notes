import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Path,
  Ellipse,
  G,
} from 'react-native-svg';

import { Colors } from '../constants/theme';

interface PageCurlProps {
  size?: number;
}

export default function PageCurl({ size = 80 }: PageCurlProps) {
  const S = size;

  return (
    <View style={[styles.wrap, { width: S, height: S }]} pointerEvents="none">
      <Svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
        <Defs>
          {/* Softer but deeper outer shadow */}
          <RadialGradient id="outerGlow" cx="100%" cy="100%" r="100%">
            <Stop offset="0%" stopColor="rgba(26,24,16,0.22)" />
            <Stop offset="70%" stopColor="rgba(26,24,16,0.05)" />
            <Stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </RadialGradient>

          {/* Stronger core shadow for depth */}
          <RadialGradient id="deepShadow" cx="100%" cy="100%" r="80%">
            <Stop offset="0%" stopColor="rgba(26,24,16,0.3)" />
            <Stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </RadialGradient>

          {/* Darker reveal area */}
          <LinearGradient id="exposedBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#D4A843" />
            <Stop offset="100%" stopColor="#B8860B" />
          </LinearGradient>

          {/* The top surface of the fold - slightly warmer */}
          <LinearGradient id="foldSurface" x1="100%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFEF0" />
            <Stop offset="40%" stopColor="#FDE081" />
            <Stop offset="100%" stopColor="#E6D36C" />
          </LinearGradient>
        </Defs>

        {/* 1. Large soft ambient shadow */}
        <Path
          d={`M 0 ${S} Q ${S*0.6} ${S*0.6} ${S} 0 L ${S} ${S} Z`}
          fill="url(#outerGlow)"
        />

        {/* 2. Deep core shadow */}
        <Path
          d={`M ${S*0.1} ${S} Q ${S*0.75} ${S*0.75} ${S} ${S*0.1} L ${S} ${S} Z`}
          fill="url(#deepShadow)"
          opacity={0.8}
        />

        {/* 3. The dark reveal */}
        <Path
          d={`M 0 ${S} L ${S} 0 L ${S} ${S} Z`}
          fill="url(#exposedBg)"
        />

        {/* 4. The main fluid curve flap */}
        <Path
          d={`M 0 ${S} Q ${S*0.02} ${S*0.02} ${S} 0 Q ${S*0.65} ${S*0.65} 0 ${S} Z`}
          fill="url(#foldSurface)"
        />

        {/* 5. Edge highlight */}
        <Path
          d={`M 0 ${S} Q ${S*0.02} ${S*0.02} ${S} 0`}
          stroke="rgba(255,255,255,0.6)"
          strokeWidth={0.8}
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
});
