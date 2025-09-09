import React, { useEffect, useState } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { CommonActions } from "@react-navigation/native";
import SignupScreen from "../screens/SignUp";
import LoginScreen from "../screens/LoginScreen";
import ForgetScreen from "../screens/ForgetScreen";
import VerifyScreen from "../screens/verifyScreen";
import Passwordreset from "../screens/Passwordreset";
import HomeScreen from "../screens/HomeScreen";
import Details from "../screens/Details";
import Checkout from "../screens/checkout";
import PaymentSuccessful from "../screens/paymentsuccessfull";
import Recommandation from "../screens/recommandation";
import Referral from "../screens/Referral";
import Settings from "../screens/Settings";
import PracticeScreen from "../screens/PracticeScreen";
import OtpScreen from "../screens/OtpScreen";
import MyTabs from './Bottom';
import AsyncStorage from "@react-native-async-storage/async-storage";

const Stack = createNativeStackNavigator();

export default function MyStack() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [initialRoute, setInitialRoute] = useState<'Login' | 'Tabs'>('Login');

  const getToken = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('authToken');
      if (storedToken) {
        console.log('Token found:', storedToken);
        setToken(storedToken);
        setInitialRoute('Tabs');
      } else {
        console.log('No token found');
        setToken(null);
        setInitialRoute('Login');
      }
    } catch (error) {
      console.error('Error retrieving token:', error);
      setToken(null);
      setInitialRoute('Login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getToken();
  }, []);

  if (loading) {
    return null; // Or return a loading component
  }

  return (
    <Stack.Navigator 
      screenOptions={{ headerShown: false }}
      initialRouteName={initialRoute}
    >
      {/* Auth screens - always available but only shown when not authenticated */}
      <Stack.Screen 
        name="Login" 
        component={LoginScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen 
        name="SignUp" 
        component={SignupScreen}
      />
      <Stack.Screen 
        name="ForgetScreen" 
        component={ForgetScreen}
      />
      <Stack.Screen 
        name="verifyScreen" 
        component={VerifyScreen}
      />
      <Stack.Screen 
        name="Passwordreset" 
        component={Passwordreset}
      />
      <Stack.Screen 
        name="OtpScreen" 
        component={OtpScreen}
      />

      {/* Main authenticated screens */}
      <Stack.Screen
        name="Tabs"
        component={MyTabs}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="HomeScreen" component={HomeScreen} />
      <Stack.Screen name="Details" component={Details} />
      <Stack.Screen name="checkout" component={Checkout} />
      <Stack.Screen name="paymentsuccessful" component={PaymentSuccessful} />
      <Stack.Screen name="recommandation" component={Recommandation} />
      <Stack.Screen name="settings" component={Settings} />
      <Stack.Screen name="referral" component={Referral} />
      <Stack.Screen name="PracticeScreen" component={PracticeScreen} />
    </Stack.Navigator>
  );
}