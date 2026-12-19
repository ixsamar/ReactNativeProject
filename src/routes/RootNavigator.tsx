import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BottomParamList, DrawerParamList, RootStackParamList } from './types';
import IconI from 'react-native-vector-icons/Ionicons';
import DrawerNav from './DrawerNav';
import Home from '../screens/Home';
import Settings from '../screens/Settings';
import Offline from '../screens/Offline';
import HistoryScreen from '../screens/History';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();
const Bottom = createBottomTabNavigator<BottomParamList>()

const RootNavigator = () => {
    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name='DrawerNavigator' component={DrawerNavigator} />
                <Stack.Screen name='Offline' component={Offline} />
              


            </Stack.Navigator>
        </NavigationContainer>
    )
}


const DrawerNavigator = () => {
    return (
        <Drawer.Navigator screenOptions={{ headerShown: false }} drawerContent={props => <DrawerNav {...props} />}>
            <Drawer.Screen name='BottomNavigator' component={BottomNavigator} />
        </Drawer.Navigator>
    )
}

const BottomNavigator = () => {
    return (
        <Bottom.Navigator screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: '#007AFF',
            tabBarInactiveTintColor: 'gray',

            tabBarIcon: ({ color, size, focused }) => {
                let iconName;

                if (route.name === 'Home') {
                    iconName = focused ? 'home' : 'home-outline';
                } else if (route.name === 'Settings') {
                    iconName = focused ? 'settings' : 'settings-outline';
                } else if (route.name === 'History') {
                    iconName = focused ? 'cloud-done' : 'cloud-done-outline';
                }

                return (
                    <IconI
                        name={iconName || ''}
                        size={size || 24}
                        color={color}
                    />
                );
            },
        })}
        >
            <Bottom.Screen name='Home' component={Home} />
            <Bottom.Screen name='History' component={HistoryScreen} />
            <Bottom.Screen name='Settings' component={Settings} />
        </Bottom.Navigator>
    )
}

export default RootNavigator