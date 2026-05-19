import React from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconI from 'react-native-vector-icons/Ionicons';

const Home = () => {
    return (
        <SafeAreaView
            style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <Text>Home</Text>

            <IconI name="arrow-back-outline" size={30} color="red" />
        </SafeAreaView>
    );
};

export default Home;