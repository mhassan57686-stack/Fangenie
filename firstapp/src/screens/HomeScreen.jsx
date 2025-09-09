import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ImageBackground,
  StatusBar,
  Image,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FanGenieApp = ({ navigation }) => {
  const clearToken = async () => {
    try {
      const currentToken = await AsyncStorage.getItem('authToken');
      console.log('Current token before clearing:', currentToken);
      
      await AsyncStorage.removeItem('authToken'); 
      console.log('Token cleared successfully from AsyncStorage.');
      
      const tokenAfterClear = await AsyncStorage.getItem('authToken');
      console.log('Token After Logout---->>>', tokenAfterClear);
      
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        })
      );
    } catch (error) {
      console.error('Error clearing token from AsyncStorage:', error);
    }
  };

  const EventCard = ({ date, time, attendees, title, artist, location }) => (
    <TouchableOpacity onPress={() => navigation.navigate('Details')} style={styles.eventCard}>
      <ImageBackground
        source={require('../assets/image-2.png')}
        style={styles.eventImage}
        imageStyle={styles.imageStyle}
      >
        <View style={styles.overlay} />
        <View style={styles.eventHeader}>
          <View style={styles.dateTimeContainer}>
            <Image
              source={require('../assets/calendar.png')}
              style={styles.smallIcon}
            />
            <Text style={styles.dateText}>{time} {date}</Text>
          </View>
          <View style={styles.attendeesContainer}>
            <Image
              source={require('../assets/Vector.png')}
              style={styles.smallIcon1}
            />
            <Text style={styles.attendeesText}>{attendees}</Text>
          </View>
        </View>

        <View style={styles.eventContent}>
          <Text style={styles.eventTitle}>{title}</Text>
          <View style={styles.eventDetails}>
            <View style={styles.detailItem}>
              <Image
                source={require('../assets/mic.png')}
                style={styles.smallIcon}
              />
              <Text style={styles.detailText}>{artist}</Text>
            </View>
            <View style={styles.detailItem}>
              <Image
                source={require('../assets/location.png')}
                style={styles.smallIcon}
              />
              <Text style={styles.detailText}>{location}</Text>
            </View>
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1a1625" />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../assets/Icon.png')}
              style={styles.logo}
            />
            <Text style={styles.logoText}>FanGenie</Text>
          </View>
          <TouchableOpacity onPress={clearToken} style={styles.signInButton}>
            <Text style={styles.signInText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.navigation}>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navText}>Acoustic Sessions</Text>
            <Image
              source={require('../assets/down.png')}
              style={styles.smallIcon}
            />
          </TouchableOpacity>
          <TouchableOpacity>
            <Image
              source={require('../assets/filter.png')}
              style={styles.mediumIcon}
            />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <EventCard
            date="Fri 29 Mar, 2025"
            time="10:00 PM"
            attendees="190"
            title="Golden Hour Party"
            artist="Cold Play"
            location="New York"
          />

          <EventCard
            date="Fri 29 Mar, 2025"
            time="10:00 PM"
            attendees="190"
            title="Golden Hour Party"
            artist="Cold Play"
            location="New York"
          />

          <EventCard
            date="Sat 30 Mar, 2025"
            time="08:00 PM"
            attendees="250"
            title="Midnight Sessions"
            artist="Arctic Monkeys"
            location="Los Angeles"
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#2A1A3A",
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 32,
    height: 32,
    marginRight: 8,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  signInButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  signInText: {
    color: '#fff',
    fontWeight: '600',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navText: {
    color: '#fff',
    fontSize: 16,
    marginRight: 5,
  },
  smallIcon: {
    width: 16,
    height: 16,
    marginRight: 5,
    tintColor: '#6a6363e2',
    resizeMode: 'contain',
  },
  smallIcon1: {
    width: 16,
    height: 16,
    marginRight: 5,
    tintColor: '#ffffffff',
    resizeMode: 'contain',
  },
  mediumIcon: {
    width: 18,
    height: 18,
    tintColor: 'rgba(229, 220, 220, 1)',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
    marginBottom: 47,
  },
  eventCard: {
    marginBottom: 20,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  eventImage: {
    height: 300,
    justifyContent: 'space-between',
    padding: 20,
  },
  imageStyle: {
    borderRadius: 15,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 15,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 5,
    color: 'black'
  },
  attendeesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  attendeesText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 5,
  },
  eventContent: {
    alignSelf: 'flex-start',
  },
  eventTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  eventDetails: {
    flexDirection: 'row',
    gap: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 5,
    fontWeight: '500',
  },
});

export default FanGenieApp;