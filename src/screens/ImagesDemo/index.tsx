// import React from 'react';
// import { Image, ScrollView, View } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import LottieView from 'lottie-react-native';
// import { images } from '../../utills/Images';
// import { Info, Docs } from '../../utills/Svg';
// import { lottie } from '../../utills/Lottie';


// const ImagesDemo = () => {
//     return (
//         <View  >
//             <ScrollView  >

//                 {/* Lottie Animation */}
//                 {/* <>
//                     {
//                         lottie.success && (
//                             <LottieView
//                                 source={lottie.success}
//                                 autoPlay
//                                 loop
//                                 style={{
//                                     height: 100,
//                                     width: 200,
//                                     alignSelf: 'center',
//                                 }}
//                             />
//                         )
//                     }</> */}


//                 {/* Images Example's */}
//                 <Image
//                     source={images.TestOne}
//                     style={{ height: 200, width: 200 }}
//                 />

//                 <Image
//                     source={images.TestTwo}
//                     style={{ height: 200, width: 200 }}
//                 />

//                 <Image
//                     source={images.TestThree}
//                     style={{ height: 200, width: 200 }}
//                 />

//                 {/* SVG Example's */}
//                 <Info height={50} width={50} />

//                 <Docs height={50} width={50} />

//             </ScrollView>
//         </View>
//     );
// };

// export default ImagesDemo;



import { View, Text } from 'react-native';
import React from 'react';

const ImageDemo = () => {
    return (
        <View>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
            <Text>ImageDemo</Text>
        </View>
    )
}

export default ImageDemo;