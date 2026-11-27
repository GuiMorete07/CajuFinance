import type { ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, layoutSpacing } from '@/theme';

type ScreenContainerProps = {
  children: ReactNode;
  /** Informe somente as bordas que o navegador ainda não cobre. */
  safeAreaEdges?: readonly Edge[];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
} & (
  | { scroll?: false; scrollViewProps?: never }
  | {
      scroll: true;
      scrollViewProps?: Omit<
        ScrollViewProps,
        | 'children'
        | 'style'
        | 'contentContainerStyle'
        | 'contentInsetAdjustmentBehavior'
        | 'automaticallyAdjustContentInsets'
      >;
    }
);

export function ScreenContainer({
  children,
  safeAreaEdges = [],
  style,
  contentStyle,
  scroll,
  scrollViewProps,
}: ScreenContainerProps) {
  return (
    <SafeAreaView edges={safeAreaEdges} style={[styles.screen, style]}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          {...scrollViewProps}
          style={styles.fill}
          contentContainerStyle={[styles.scrollContent, styles.gutter, contentStyle]}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.gutter, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  gutter: { paddingHorizontal: layoutSpacing.screenHorizontal },
});
