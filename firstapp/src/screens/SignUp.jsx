import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, Platform, ScrollView } from "react-native";
import axios from "axios";

export default function SignupScreen({ navigation }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const handleSignup = async () => {
    // Convert email to lowercase before sending to backend
    const emailLowerCase = email.toLowerCase(); 

    if (!firstName || !lastName || !email || !password) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }
    if (!agreeTerms) {
      Alert.alert("Error", "Please agree to Terms & Conditions");
      return;
    }

    
    const LocalHost = Platform.OS === 'ios' ? 'localhost' : '10.0.2.2'; 

    try {
      const res = await axios.post(`http://${LocalHost}:8000/api/v1/auth/register`, {
        firstName,
        lastName,
        email: emailLowerCase, 
        password,
      });

      if (res.status === 201) {
        Alert.alert("Success", "Account created successfully!");
        navigation.navigate("OtpScreen", { email: emailLowerCase });
      }
    } catch (error) {
      console.log(error);
      console.log(error.response?.data || error.message);
      Alert.alert("Error", error.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.logoSection}>
        <View style={styles.logoContainer}>
          <Image source={require("../assets/Icon.png")} style={styles.logoIcon} />
          <Text style={styles.logo}>FanGenie</Text>
        </View>
      </View>

      <View style={styles.formSection}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Create an account</Text>
          <View style={styles.loginContainer}>
            <Text style={styles.loginLink}>Already an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Login")}>
              <Text style={styles.loginLinkText}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.nameRow}>
          <View style={styles.nameField}>
            <Text style={styles.label}>First Name</Text>
            <TextInput
              style={styles.input}
              placeholder="John"
              placeholderTextColor="#aaa"
              value={firstName}
              onChangeText={setFirstName}
            />
          </View>
          <View style={styles.nameField}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Doe"
              placeholderTextColor="#aaa"
              value={lastName}
              onChangeText={setLastName}
            />
          </View>
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.inputFull}
            placeholder="example@domain.com"
            placeholderTextColor="#aaa"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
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
                source={require("../assets/eye.png")}
                resizeMode="contain"
                style={[styles.eyeIcon, { opacity: showPassword ? 1 : 0.5 }]}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity onPress={handleSignup} style={styles.signupBtn}>
            <Text style={styles.signupText}>Signup</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.termsContainer}>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setAgreeTerms(!agreeTerms)}
          >
            <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
              {agreeTerms && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.termsText}>
              Agree to <Text style={styles.termsLink}>Terms & Conditions</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.orContainer}>
          <View style={styles.orRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.line} />
          </View>
        </View>

        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.socialBtn}>
            <View style={styles.socialContent}>
              <Image source={require("../assets/google.png")} style={styles.socialIcon} />
              <Text style={styles.socialText}>Google</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialBtn}>
            <View style={styles.socialContent}>
              <Image source={require("../assets/facebook.png")} style={styles.socialIcon} />
              <Text style={styles.socialText}>Facebook</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: "#2A1A3A" },
  logoSection: { flex: 0.15, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  logoContainer: { flexDirection: "row", alignItems: "center" },
  logoIcon: { width: 32, height: 32, marginRight: 8, tintColor: "#4A9EFF" },
  logo: { fontSize: 28, fontWeight: "bold", color: "#fff" },
  formSection: { flex: 0.85, paddingHorizontal: 20, paddingTop: 20 },
  headerContainer: { marginBottom: 25 },
  title: { fontSize: 18, color: "#fff", fontWeight: "500", marginBottom: 5 },
  loginContainer: { flexDirection: "row", alignItems: "center" },
  loginLink: { color: "#aaa", fontSize: 14 },
  loginLinkText: { color: "#ff9900", fontWeight: "600" },
  nameRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 15 },
  nameField: { flex: 0.48 },
  fieldContainer: { marginBottom: 15 },
  label: { color: "#fff", marginBottom: 8, fontSize: 14, fontWeight: "500" },
  input: { backgroundColor: "#3A3A3A", padding: 15, borderRadius: 8, color: "#fff", fontSize: 16 },
  inputFull: { backgroundColor: "#3A3A3A", padding: 15, borderRadius: 8, color: "#fff", fontSize: 16 },
  passwordContainer: { position: "relative" },
  passwordInput: {
    backgroundColor: "#3A3A3A",
    padding: 15,
    paddingRight: 50,
    borderRadius: 8,
    color: "#fff",
    fontSize: 16,
  },
  eyeButton: { position: "absolute", right: 15, top: "50%", transform: [{ translateY: -12 }] },
  eyeIcon: { width: 24, height: 24, tintColor: "#aaa" },
  buttonContainer: { marginTop: 20, marginBottom: 20 },
  signupBtn: { backgroundColor: "#ff9900", padding: 16, borderRadius: 8, alignItems: "center" },
  signupText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  termsContainer: { alignItems: "flex-start", marginBottom: 25 },
  checkboxContainer: { flexDirection: "row", alignItems: "center" },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "#aaa",
    borderRadius: 4,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: { backgroundColor: "#ff9900", borderColor: "#ff9900" },
  checkmark: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  termsText: { color: "#fff", fontSize: 14 },
  termsLink: { color: "#ff9900", fontWeight: "600" },
  orContainer: { marginBottom: 25 },
  orRow: { flexDirection: "row", alignItems: "center" },
  line: { flex: 1, height: 1, backgroundColor: "#444" },
  orText: { color: "#fff", marginHorizontal: 15, fontSize: 14 },
  socialContainer: { gap: 12 },
  socialBtn: {
    borderWidth: 1,
    borderColor: "#444",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#2E2E2E",
  },
  socialContent: { flexDirection: "row", alignItems: "center" },
  socialIcon: { width: 20, height: 20, marginRight: 10 },
  socialText: { color: "#fff", fontWeight: "500", fontSize: 16 },
});
