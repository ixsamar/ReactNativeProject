import { Image, ScrollView, Text } from 'react-native';
import React from 'react';
import { images } from '../../utills/Images';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Info, Docs } from '../../utills/Svg';

const ImagesDemo = () => {
    return (
        <SafeAreaView>
            <ScrollView>

                <Text>jdbjhddbkdkhd</Text>
                <Text>jdbjhddbkdkhd</Text>
                <Text>jdbjhddbkdkhd</Text>
                <Text>jdbjhddbkdkhd</Text>
                <Text>jdbjhddbkdkhd</Text>

                {/* Images Example */}
                <Image source={images.TestOne} style={{ height: 200, width: 200 }} />
                <Image source={images.TestTwo} style={{ height: 200, width: 200 }} />
                <Image source={images.TestThree} style={{ height: 200, width: 200 }} />

                {/* SVG Example */}
                <Info height="50" width="50" />
                <Docs height="50" width="50" />


            </ScrollView>
        </SafeAreaView>
    )
}

export default ImagesDemo;