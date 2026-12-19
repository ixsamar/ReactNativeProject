import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Markets: undefined;
  Watchlist: undefined;
  Portfolio: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  StockDetail: { symbol: string };
};
