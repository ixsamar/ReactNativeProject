import { View, Text, Button } from 'react-native'
import React from 'react'
import { store } from './src/stateManagement/store'


const App = () => {

  const { count, increment, decrement } = store();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', }}>

      <Text style={{ fontSize: 40 }}>{count}</Text>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Button title='Increment' onPress={increment} />
        <Button title='Decrement' onPress={decrement} />
      </View>

    </View>
  )
}

export default App;