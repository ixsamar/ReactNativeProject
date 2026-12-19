import { View, Text, SafeAreaView, FlatList } from 'react-native'
import React, { useEffect } from 'react'
import axios, {Axios} from 'axios'




const Home = () => {

    const apiURL = 'https://fakestoreapi.com/products';
  
  
    const [products, setProducts] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    useEffect(() => {}, [
      axios.get(apiURL)
        .then((response) => {
          setProducts(response.data);
          setLoading(false);
        })
        .catch((error) => {
          console.error(error);
          setLoading(false);
        })
    ]);


    useEffect(() => {
      console.log('products--->',products);
    }, [products]);
    return (
    <SafeAreaView>


      {loading? (
         <Text>Loading....</Text>
      ):(
        <FlatList
          data={products}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({item}:{item:any})=>(
            <View>
              <Text style={{padding:10}}>{item.title}</Text>
            </View>
          )}

          />
      )}
      <Text>Home</Text>
    </SafeAreaView>
  )
}

export default Home