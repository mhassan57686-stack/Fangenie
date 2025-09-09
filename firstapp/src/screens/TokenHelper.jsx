// TokenHelper.js - Utility functions for token management
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';

const LocalHost = Platform.OS === 'ios' ? 'localhost' : '10.0.2.2';
const TOKEN_KEY = 'authToken';

const TokenHelper = {
  // Save token to AsyncStorage
  saveToken: async (token) => {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      console.log('Token saved successfully');
      return true;
    } catch (error) {
      console.error('Error saving token:', error);
      return false;
    }
  },

  // Get token from AsyncStorage
  getToken: async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      return token;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  },

  // Remove token from AsyncStorage
  removeToken: async () => {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
      console.log('Token removed successfully');
      return true;
    } catch (error) {
      console.error('Error removing token:', error);
      return false;
    }
  },

  // Verify token with backend
  verifyToken: async (token) => {
    try {
      const response = await axios.get(`http://${LocalHost}:8000/api/v1/auth/verify-token`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      return response.status === 200;
    } catch (error) {
      console.error('Token verification failed:', error);
      return false;
    }
  },

  // Check if user is authenticated
  isAuthenticated: async () => {
    try {
      const token = await TokenHelper.getToken();
      if (!token) return false;

      const isValid = await TokenHelper.verifyToken(token);
      if (!isValid) {
        // Remove invalid token
        await TokenHelper.removeToken();
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  },

  // Logout user
  logout: async () => {
    try {
      await TokenHelper.removeToken();
      console.log('User logged out successfully');
      return true;
    } catch (error) {
      console.error('Error during logout:', error);
      return false;
    }
  }
};

export default TokenHelper;