import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DURATION = 600;
const NATIVE_HIDE_TIMEOUT = 1500;

export function AnimatedSplashOverlay() {
  const [laidOut, setLaidOut] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!laidOut) return;
    let finished = false;
    const timeout = setTimeout(() => finish(true), NATIVE_HIDE_TIMEOUT);

    function finish(retryNativeHide: boolean) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      if (retryNativeHide) {
        try {
          SplashScreen.hide();
        } catch {
          console.warn('Não foi possível ocultar o splash nativo.');
        }
      }
      setAnimate(true);
    }

    void SplashScreen.hideAsync().then(() => finish(false), () => finish(true));
    return () => {
      finished = true;
      clearTimeout(timeout);
    };
  }, [laidOut]);

  useEffect(() => {
    if (!animate || !visible) return;
    // Libera a interface mesmo se o callback da animação não chegar.
    const timeout = setTimeout(() => setVisible(false), DURATION * 2);
    return () => clearTimeout(timeout);
  }, [animate, visible]);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      transform: [{ scale: 1 }],
      opacity: 1,
    },
    20: {
      opacity: 1,
    },
    70: {
      opacity: 0,
      easing: Easing.elastic(0.7),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1 }],
      easing: Easing.elastic(0.7),
    },
  });

  const image = <Image style={styles.image} source={require('../../assets/images/expo-logo.png')} />;

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback(() => {
        'worklet';
        scheduleOnRN(setVisible, false);
      })}
      style={styles.splashOverlay}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => setLaidOut(true)}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    width: 76,
    height: 71,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#208AEF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
