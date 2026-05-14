import { View, Text, Button } from 'react-native'
import React, { useState } from 'react'


const App = () => {
  const [count, setCount] = useState<number>(0);

  // const { } = store();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', }}>

      <Text style={{ fontSize: 40 }}>{count}</Text>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Button title='Increment' onPress={() => { setCount(count + 1) }} />
        <Button title='Decrement' onPress={() => { setCount(count - 1) }} />
      </View>

    </View>
  )
}

export default App;