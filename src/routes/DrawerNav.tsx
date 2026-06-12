import { View, Text } from 'react-native'
import React from 'react'
import { DrawerContentComponentProps } from '@react-navigation/drawer'

const DrawerNav = (_props: DrawerContentComponentProps) => {
    return (
        <View style={{ backgroundColor: 'green', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20, color: '#fff' }}>Drawer Test</Text>
        </View>
    )
}

export default DrawerNav