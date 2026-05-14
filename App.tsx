import { Image, View } from 'react-native'
import React from 'react'
import RootNavigator from './src/navigation/RootNavigator'
import { images } from './src/utills/Images'

const App = () => {
  return (
    <View>
      {/* <RootNavigator /> */}

      <Image source={images.TestOne} />

      {/* <Image source={images.TestTwo} /> */}



    </View>
  )
}

export default App