import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ImagesDemo from '../screens/ImagesDemo';
import { BottomParamList, DrawerParamList, RootStackParamList } from './types';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import DrawerNav from './DrawerNav';
import Home from '../screens/Home';
import Settings from '../screens/Settings';


const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();
const Bottom = createBottomTabNavigator<BottomParamList>();


const RootNavigator = () => {
    return (
        <NavigationContainer >
            <Stack.Navigator screenOptions={{ headerShown: true }}>
                <Stack.Screen name="DrawerNavigator" component={DrawerNavigator} />
                <Stack.Screen name="ImagesDemo" component={ImagesDemo} />
            </Stack.Navigator>
        </NavigationContainer>
    );
};

const DrawerNavigator = () => {
    return (
        <Drawer.Navigator
            drawerContent={props => <DrawerNav {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Drawer.Screen name="BottomNavigator" component={BottomNavigator} />
        </Drawer.Navigator>
    );
};


const BottomNavigator = () => {
    return (
        <Bottom.Navigator screenOptions={{
            headerShown: false,
            tabBarStyle: { height: 60 },
        }}
        >
            <Bottom.Screen name="Home" component={Home} />
            <Bottom.Screen name="Settings" component={Settings} />
        </Bottom.Navigator>
    );
};


export default RootNavigator;
