import React from 'react';
import { Button, Text, View } from 'react-native';
import { store } from './src/stateManagement/store';

const App = () => {

  const { count, increment, decrement } = store()

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>{count}</Text>

      <Button title="Count Increase" onPress={increment} />
      <Button title="Count Decrease" onPress={decrement} />

    </View>
  )
}

export default App;



