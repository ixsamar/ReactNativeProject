import React, { useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createNavigationContainerRef,
  DarkTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, View } from 'react-native';
import {
  MarketTabIcon,
  PortfolioTabIcon,
  StarIcon,
} from '../components/Icons';
import { ToastBanner } from '../components/ToastBanner';
import { useMarketFeed } from '../hooks/useMarketFeed';
import { MarketsScreen } from '../screens/MarketsScreen';
import { PortfolioScreen } from '../screens/PortfolioScreen';
import { StockDetailScreen } from '../screens/StockDetailScreen';
import { WatchlistScreen } from '../screens/WatchlistScreen';
import { useMarketStore } from '../store/marketStore';
import { colors, typography } from '../theme/tokens';
import { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.borderSubtle,
    primary: colors.accent,
  },
};

const renderMarketsIcon = ({
  color,
  size,
}: {
  color: string;
  size: number;
}) => <MarketTabIcon color={color} size={size - 2} />;

const renderWatchlistIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}) => (
  <StarIcon
    color={focused ? colors.star : color}
    size={size - 2}
    filled={focused}
  />
);

const renderPortfolioIcon = ({
  color,
  size,
}: {
  color: string;
  size: number;
}) => <PortfolioTabIcon color={color} size={size - 2} />;

const MainTabs = () => {
  const watchlistCount = useMarketStore(
    state => Object.keys(state.watchlist).length,
  );
  const activeAlertsCount = useMarketStore(
    state => state.alerts.filter(alert => alert.triggeredAt === null).length,
  );

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen
        name="Markets"
        component={MarketsScreen}
        options={{
          tabBarIcon: renderMarketsIcon,
        }}
      />
      <Tab.Screen
        name="Watchlist"
        component={WatchlistScreen}
        options={{
          tabBarBadge: watchlistCount > 0 ? watchlistCount : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: renderWatchlistIcon,
        }}
      />
      <Tab.Screen
        name="Portfolio"
        component={PortfolioScreen}
        options={{
          tabBarBadge: activeAlertsCount > 0 ? activeAlertsCount : undefined,
          tabBarBadgeStyle: styles.portfolioBadge,
          tabBarIcon: renderPortfolioIcon,
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  useMarketFeed();

  const handleOpenSymbol = useCallback((symbol: string) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('StockDetail', { symbol });
    }
  }, []);

  return (
    <View style={styles.root}>
      <NavigationContainer ref={navigationRef} theme={navigationTheme}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="StockDetail" component={StockDetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <ToastBanner onOpenSymbol={handleOpenSymbol} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 6,
    height: 64,
  },
  tabLabel: {
    fontSize: typography.micro,
    fontWeight: '600',
    marginTop: 2,
  },
  badge: {
    backgroundColor: colors.star,
    color: colors.black,
    fontSize: 10,
    fontWeight: '700',
    minWidth: 18,
    height: 18,
    lineHeight: 18,
  },
  portfolioBadge: {
    backgroundColor: colors.accent,
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
    minWidth: 18,
    height: 18,
    lineHeight: 18,
  },
});
