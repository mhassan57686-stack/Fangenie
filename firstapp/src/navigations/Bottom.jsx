import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Image, StyleSheet } from 'react-native';
import HomeScreen from '../screens/HomeScreen';
import recommandation from '../screens/recommandation';
import referral from '../screens/Referral';
import settings  from '../screens/Settings';
const Tab = createBottomTabNavigator();

function MyTabs() {
  const getTabIcon = (routeName, focused) => {
    let iconSource;
    
    switch (routeName) {
      case 'Tab1':
        iconSource = focused 
          ? require('../assets/events.png') 
          : require('../assets/events.png');
        break;
      case 'Tab2':
        iconSource = focused 
          ? require('../assets/secondicon.png') 
          : require('../assets/secondicon.png');
        break;
      case 'Tab3':
        iconSource = focused 
          ? require('../assets/thirdicon.png') 
          : require('../assets/thirdicon.png');
        break;
      case 'Tab4':
        iconSource = focused 
          ? require('../assets/forth.png') 
          : require('../assets/forth.png');
        break;
      case 'Tab5':
        iconSource = focused 
          ? require('../assets/like.png') 
          : require('../assets/like.png');
        break;
      case 'Tab6':
        iconSource = focused 
          ? require('../assets/sixth.png') 
          : require('../assets/sixth.png');
        break;
      default:
        iconSource = require('../assets/events.png');
    }

    return (
      <Image 
        source={iconSource} 
        style={[
          styles.tabIcon,
          focused ? styles.activeIcon : styles.inactiveIcon
        ]} 
        resizeMode="contain"
      />
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => getTabIcon(route.name, focused),
        tabBarActiveTintColor: styles.activeText.color,
        tabBarInactiveTintColor: styles.inactiveText.color,
        tabBarStyle: styles.tabBarStyle,
        tabBarLabelStyle: styles.tabBarLabelStyle,
        tabBarIconStyle: styles.tabBarIconStyle,
        headerShown: false,
        tabBarShowLabel: false, 
      })}
    >
      <Tab.Screen 
        name="Tab1" 
        component={HomeScreen}
      />
      
      <Tab.Screen 
        name="Tab2" 
        component={recommandation}
      />
      
     
      
      <Tab.Screen 
        name="Tab4" 
        component={referral}
      />
      
      <Tab.Screen 
        name="Tab5" 
        component={HomeScreen}
      />
      
      <Tab.Screen 
        name="Tab6" 
        component={settings}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
   tabBarStyle: {
    backgroundColor: 'rgba(255, 255, 255, 1)',

    borderTopWidth: 0,
    borderTopColor: '#E8E8E8',
    paddingBottom: 12,
    paddingTop: 12,
    paddingHorizontal: 20,
    height: 60,
    elevation: 8,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    shadowColor: '#000000',
    borderRadius: 35,
    position: 'absolute',
    marginHorizontal: 20,
    marginBottom: 25,
  },
  tabBarLabelStyle: {
    fontSize: 0,
  },
  tabBarIconStyle: {
    marginBottom: 0,
    marginTop: 0,
  },
  tabIcon: {
    width: 24,
    height: 24,
    
  },
  activeIcon: {
    tintColor: '#FF9500', 
    opacity: 1,
  },
  inactiveIcon: {
    tintColor: '#70707cff', 
    opacity: 1,
  },
  activeText: {
    color: '#FF9500',
  },
  inactiveText: {
    color: '#8E8E93',
  },
});

export default MyTabs;