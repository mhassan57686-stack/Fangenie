import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from "react-native";

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState(" ");

  return (
    <View style={styles.container}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <Image source={require('../assets/Icon.png')} style={styles.logoIcon} />
        <Text style={styles.logo}>FanGenie</Text>
      </View>

      {/* Header */}
      <View style={styles.headerSection}>
        <Text style={styles.title}>Forgot Password</Text>
        <View style={styles.backContainer}>
          <Text style={styles.backText}>Back to </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.backLink}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      
      <View style={styles.formSection}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
          placeholderTextColor="#aaa"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => navigation.navigate('verifyScreen')}
        >
          <Text style={styles.buttonText}>Send Email</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#2A1A3A",
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 60,
  },
  logoIcon: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  logo: {
    fontSize: 28,
    fontWeight: "600",
    color: "#fff",
  },
  headerSection: {
    alignItems: "flex-start",
    width: "100%",
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 8,
  },
  backContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    color: "#B0B0B0",
    fontSize: 16,
  },
  backLink: {
    color: "#FF9900",
    fontSize: 16,
  },
  formSection: {
    width: "100%",
  },
  label: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  input: {
    width: "100%",
    backgroundColor: "#3A3A3A",
    borderRadius: 8,
    padding: 16,
    color: "#B0B0B0",
    fontSize: 16,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: "#FF9900",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});