import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Platform } from 'react-native';
import { Colors } from '../constants/theme';

const BAR_COUNT = 7;

// CSS for Web performance
const webStyles = Platform.OS === 'web' ? `
  @keyframes wave {
    0% { transform: scaleY(0.3); }
    50% { transform: scaleY(1); }
    100% { transform: scaleY(0.3); }
  }
  .waveform-bar {
    animation: wave 0.7s infinite ease-in-out;
  }
` : '';

export default function WaveformAnimation({ active = false }: { active?: boolean }) {
  const bars = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(0.3))
  ).current;

  useEffect(() => {
    if (Platform.OS === 'web') return; // Handled by CSS
    
    if (!active) {
      bars.forEach(bar => bar.setValue(0.3));
      return;
    }
    const animations = bars.map((bar, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 80),
          Animated.timing(bar, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(bar, {
            toValue: 0.3,
            duration: 350,
            useNativeDriver: true,
          }),
        ])
      )
    );
    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, [bars, active]);

  if (Platform.OS === 'web') {
    return (
      <>
        <style>{webStyles}</style>
        <View style={styles.container}>
          {Array.from({ length: BAR_COUNT }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.bar,
                active ? { animationDelay: `${i * 0.1}s` } : { transform: [{ scaleY: 0.3 }] },
              ]}
              // @ts-ignore
              className={active ? 'waveform-bar' : ''}
            />
          ))}
        </View>
      </>
    );
  }

  return (
    <View style={styles.container}>
      {bars.map((bar, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              transform: [{ scaleY: bar }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
  },
  bar: {
    width: 4,
    height: 28,
    backgroundColor: Colors.accent,
    borderRadius: 2,
    // @ts-ignore
    transformOrigin: 'center',
  },
});
