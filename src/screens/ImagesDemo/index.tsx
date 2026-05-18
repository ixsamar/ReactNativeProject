import React from 'react';
import { Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { images } from '../../utills/Images';
import { Info, Docs } from '../../utills/Svg';
import { lottie } from '../../utills/Lottie';

const ImagesDemo = () => {
    return (
        <SafeAreaView  >
            <ScrollView  >

                {/* Lottie Animation */}
                <LottieView
                    source={lottie.success}
                    autoPlay
                    loop
                    style={{
                        height: 100,
                        width: 200,
                        alignSelf: 'center',
                    }}
                />

                {/* Images Example */}
                <Image
                    source={images.TestOne}
                    style={{ height: 200, width: 200 }}
                />

                <Image
                    source={images.TestTwo}
                    style={{ height: 200, width: 200 }}
                />

                <Image
                    source={images.TestThree}
                    style={{ height: 200, width: 200 }}
                />

                {/* SVG Example */}
                <Info height={50} width={50} />

                <Docs height={50} width={50} />

            </ScrollView>
        </SafeAreaView>
    );
};

export default ImagesDemo;