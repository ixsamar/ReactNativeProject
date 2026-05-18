import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BottomParamList, DrawerParamList, RootStackParamList } from './types';

import DrawerNav from './DrawerNav';
import Home from '../screens/Home';
import Settings from '../screens/Settings';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();
const Bottom = createBottomTabNavigator<BottomParamList>()

const RootNavigator = () => {
    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name='DrawerNavigator' component={DrawerNavigator} />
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
        <Bottom.Navigator screenOptions={{ headerShown: false }}>
            <Bottom.Screen name='Home' component={Home} />
            <Bottom.Screen name='Settings' component={Settings} />
        </Bottom.Navigator>
    )
}

export default RootNavigator