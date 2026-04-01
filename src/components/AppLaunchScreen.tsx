import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {COLORS, SHADOWS, SIZES} from '../utils/theme';
import SportMateIcon from './SportMateIcon';

const ORBIT_ICONS = [
  {name: 'SOCCER', color: '#4CAF50', angle: '0deg'},
  {name: 'TENNIS', color: '#E91E63', angle: '90deg'},
  {name: 'BASKETBALL', color: '#FF9800', angle: '180deg'},
  {name: 'VOLLEYBALL', color: '#2D7FF9', angle: '270deg'},
];

const AppLaunchScreen = () => {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 4400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 850,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    spinLoop.start();
    pulseLoop.start();
    shimmerLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
      shimmerLoop.stop();
    };
  }, [pulse, shimmer, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const glowOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.8],
  });

  return (
    <View style={styles.container}>
      <View style={styles.backBlobTop} />
      <View style={styles.backBlobBottom} />

      <Animated.View style={[styles.glowHalo, {opacity: glowOpacity}]} />

      <Animated.View
        style={[
          styles.orbitRing,
          {
            transform: [{rotate}],
          },
        ]}>
        {ORBIT_ICONS.map(icon => (
          <View
            key={icon.name}
            style={[
              styles.orbitItem,
              {
                transform: [{rotate: icon.angle}],
              },
            ]}>
            <View
              style={[
                styles.orbitBadge,
                {
                  borderColor: `${icon.color}55`,
                  backgroundColor: `${icon.color}18`,
                },
              ]}>
              <SportMateIcon name={icon.name} size={22} color={icon.color} />
            </View>
          </View>
        ))}
      </Animated.View>

      <Animated.View style={[styles.centerBadge, {transform: [{scale: pulse}]}]}>
        <View style={styles.centerBadgeInner}>
          <SportMateIcon name="SPORT" size={38} color={COLORS.secondary} />
        </View>
      </Animated.View>

      <View style={styles.titleWrap}>
        <Text style={styles.title}>
          <Text style={styles.titlePrimary}>SPORT</Text>
          <Text style={styles.titleSecondary}>MATE</Text>
        </Text>
        <Text style={styles.subtitle}>Futbol, tenis, basketbol ve daha fazlasi</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    zIndex: 30,
  },
  backBlobTop: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(107,45,139,0.12)',
  },
  backBlobBottom: {
    position: 'absolute',
    bottom: -90,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(245,197,24,0.14)',
  },
  glowHalo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(107,45,139,0.08)',
  },
  orbitRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitItem: {
    position: 'absolute',
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  orbitBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  centerBadge: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: COLORS.secondary,
    ...SHADOWS.medium,
  },
  centerBadgeInner: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleWrap: {
    marginTop: 168,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  titlePrimary: {
    color: COLORS.primary,
  },
  titleSecondary: {
    color: COLORS.secondary,
  },
  subtitle: {
    marginTop: 10,
    fontSize: SIZES.md,
    color: COLORS.gray,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default AppLaunchScreen;
