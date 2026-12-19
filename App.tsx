import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native'

const App = () => {

  const [query,setQuery] = useState("")
  const [products,setProducts] = useState([])

  useEffect(() => {
    fetch(`https://dummyjson.com/products/search?q=${query}`)
      .then(res => res.json())
      .then(data => setProducts(data.products || []));
  }, [query]);

  const renderItem = ({ item }: { item: any }) => (
  <View style={{ padding: 10, borderBottomWidth: 1 }}>
    <Text>{item.title}</Text>
    <Text>${item.price}</Text>
  </View>
);

  return (
    <View style={styles.container}>
      <Text>App</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        style={styles.input}
        placeholder='Search here'

      />
      <FlatList
        data={products}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        style={{ marginTop: 10 }}
      />
    </View>
  )
}

export default App

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    marginTop: 40
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderColor: '#ccc',
    marginBottom: 20,
    paddingHorizontal: 10
  },
  item: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
})