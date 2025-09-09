import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, Platform } from "react-native";
import { CommonActions } from "@react-navigation/native";
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMessage("Please enter both email and password");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    const LocalHost = Platform.OS === 'ios' ? 'localhost' : '10.0.2.2'; 

    try {
      const res = await axios.post(`http://${LocalHost}:8000/api/v1/auth/login`, { 
        email,
        password,
      });
      
      console.log("API Response:", res);  

      if (res.status === 200) {
        console.log("Login successful:", res.data.data);
        
        if (res.data.data && res.data.data.token) {
          await AsyncStorage.setItem('authToken', res.data.data.token);
          console.log("Token saved in AsyncStorage");
          
          // Reset navigation to Tabs instead of HomeScreen
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'Tabs' }],
            })
          );
        } else {
          console.error("Token not found in API response");
          setErrorMessage("Login failed. No token received.");
        }
      } else {
        setErrorMessage("Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Login error:", error.response || error.message); 
      const errorMsg = error.response?.data?.message || "Invalid email or password.";
      setErrorMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image source={require('../assets/Icon.png')} style={styles.logoIcon} />
        <Text style={styles.logo}>FanGenie</Text>
      </View>
      <Text style={styles.title}>Login to your account</Text>
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      <View style={styles.signupContainer}>
        <Text style={styles.signup}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
          <Text style={styles.signupLink}>Signup</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        placeholder="example@domain.com"
        placeholderTextColor="#aaa"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Text style={styles.label}>Password</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          style={[styles.passwordInput, { borderTopRightRadius: 0, borderBottomRightRadius: 0 }]}
          placeholder="Enter your Password"
          placeholderTextColor="#aaa"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setShowPassword(!showPassword)}
        >
          <Image
            source={require('../assets/eye.png')}
            resizeMode="contain"
            style={[styles.eyeIcon, { opacity: showPassword ? 1 : 0.5 }]}
          />
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => navigation.navigate('ForgetScreen')}>
        <Text style={styles.forgot}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleLogin} style={styles.loginBtn} disabled={loading}>
        {loading ? (
          <Text style={styles.loginText}>Logging in...</Text>
        ) : (
          <Text style={styles.loginText}>Login</Text>
        )}
      </TouchableOpacity>

      <View style={styles.keepMe}>
        <View style={styles.checkbox}></View>
        <Text style={styles.keepText}>
          Keep me <Text style={styles.keepHighlight}>Logged in</Text>
        </Text>
      </View>

      <View style={styles.orRow}>
        <View style={styles.line} />
        <Text style={styles.orText}>OR</Text>
        <View style={styles.line} />
      </View>

      <TouchableOpacity style={styles.socialBtn}>
        <View style={styles.socialContent}>
          <Image source={require('../assets/google.png')} style={styles.socialIcon} />
          <Text style={styles.socialText}>Google</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.socialBtn}>
        <View style={styles.socialContent}>
          <Image source={require('../assets/facebook.png')} style={styles.socialIcon} />
          <Text style={styles.socialText}>Facebook</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 15,
    fontSize: 14,
  },
  container: {
    flex: 1,
    backgroundColor: "#2A1A3A",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  logoIcon: {
    width: 32,
    height: 32,
    marginRight: 8,
    tintColor: "#4A9EFF", 
  },
  logo: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  title: {
    fontSize: 20,
    color: "#fff",
    marginBottom: 5,
    fontWeight: "500",
    alignSelf:'flex-start',
  },
  signupContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    alignSelf:'flex-start',
  },
  signup: {
    color: "#aaa",
  },
  signupLink: {
    color: "#ff9900",
    fontWeight: "600",
  },
  label: {
    alignSelf: "flex-start",
    color: "#fff",
    marginTop: 15,
    marginBottom: 8,
    fontSize: 14,
  },
  input: {
    width: "100%",
    backgroundColor: "#3A3A3A",
    padding: 14,
    borderRadius: 8,
    color: "#fff",
    fontSize: 16,
  },
  passwordContainer: {
    width: "100%",
    flexDirection:'row',
  },
  passwordInput: {
    flex: 1,
    backgroundColor: "#3A3A3A",
    padding: 15,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    color: "#fff",
    fontSize: 16,
  },
  eyeButton: {
    backgroundColor:'#3A3A3A',
    justifyContent:"center",
    alignItems:"center",
    paddingHorizontal: 10,
    borderTopRightRadius:8,
    borderBottomRightRadius:8,
  },
  eyeIcon: {
    width: 24,
    height: 24,
    tintColor: "#aaa",
  },
  forgot: {
    alignSelf: "flex-end",
    color: "#ff9900",
    marginTop: 8,
    marginBottom: 20,
    fontSize: 14,
    marginLeft:230,
    
  },
  loginBtn: {
    width: "100%",
    backgroundColor: "#ff9900",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  loginText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  keepMe: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    alignSelf: "flex-start",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: "#aaa",
    borderRadius: 3,
    marginRight: 10,
  },
  keepText: {
    color: "#fff",
    fontSize: 14,
  },
  keepHighlight: {
    color: "#ff9900",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
    width: "100%",
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#444",
  },
  orText: {
    color: "#fff",
    marginHorizontal: 15,
    fontSize: 14,
  },
  socialBtn: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#444",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
    backgroundColor: "#2E2E2E",
  },
  socialContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  socialIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  socialText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 16,
  },
});