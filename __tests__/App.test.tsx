import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('react-native-gesture-handler', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  return {
    GestureHandlerRootView: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, null, children),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, null, children),
    SafeAreaView: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
  };
});

jest.mock('react-native-screens', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  return {
    enableScreens: jest.fn(),
    ScreenContainer: View,
    Screen: View,
    NativeScreen: View,
    ScreenStack: View,
    ScreenStackHeaderConfig: () => null,
    ScreenStackItem: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(View, null, children),
  };
});

jest.mock('react-native-svg', () => {
  const ReactActual = require('react');
  const { View } = require('react-native');
  const createMockSvg = (name: string) => {
    const MockComponent = (props: Record<string, unknown>) =>
      ReactActual.createElement(View, { ...props, testID: name });
    return MockComponent;
  };
  return {
    __esModule: true,
    default: createMockSvg('Svg'),
    Svg: createMockSvg('Svg'),
    Path: createMockSvg('Path'),
    Polyline: createMockSvg('Polyline'),
    Circle: createMockSvg('Circle'),
    Line: createMockSvg('Line'),
    Defs: createMockSvg('Defs'),
    LinearGradient: createMockSvg('LinearGradient'),
    Stop: createMockSvg('Stop'),
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const ReactActual = require('react');
  return {
    createNativeStackNavigator: () => ({
      Navigator: ({ children }: { children: React.ReactNode }) =>
        ReactActual.createElement(ReactActual.Fragment, null, children),
      Screen: ({
        component: Component,
      }: {
        component: React.ComponentType;
      }) => ReactActual.createElement(Component),
    }),
  };
});

jest.mock('@react-navigation/bottom-tabs', () => {
  const ReactActual = require('react');
  return {
    createBottomTabNavigator: () => ({
      Navigator: ({ children }: { children: React.ReactNode }) =>
        ReactActual.createElement(ReactActual.Fragment, null, children),
      Screen: ({
        component: Component,
      }: {
        component: React.ComponentType;
      }) => ReactActual.createElement(Component),
    }),
  };
});

jest.mock('@react-navigation/native', () => {
  const ReactActual = require('react');
  return {
    DarkTheme: { dark: true, colors: {}, fonts: {} },
    NavigationContainer: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(ReactActual.Fragment, null, children),
    createNavigationContainerRef: () => ({
      isReady: () => true,
      navigate: jest.fn(),
    }),
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
    useRoute: () => ({ params: { symbol: 'RELIANCE' } }),
  };
});

import App from '../App';
import { marketSocket } from '../src/services/marketSocket';

test('renders app root cleanly', async () => {
  jest.useFakeTimers();
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(renderer?.toJSON()).not.toBeNull();
  await ReactTestRenderer.act(() => {
    renderer?.unmount();
  });
  marketSocket.disconnect();
  jest.useRealTimers();
});
