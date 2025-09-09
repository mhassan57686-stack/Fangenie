import React, { useState, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from "react-native";

export default function VerifyEmailScreen({ navigation }) {
  const [otp, setOtp] = useState(['', '', '', '', '']);
  const inputRefs = useRef([]);

  const handleOtpChange = (value, index) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      if (value && index < 4) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const otpCode = otp.join('');
    if (otpCode.length === 5) {
      console.log('OTP entered:', otpCode);
     navigation.navigate('Passwordreset')
    } else {
      alert('Please enter complete OTP');
    }
  };

  return (
    <View style={styles.container}>
   
      <View style={styles.logoContainer}>
        <Image source={require('../assets/Icon.png')} style={styles.logoIcon} />
        <Text style={styles.logo}>FanGenie</Text>
      </View>

      <View style={styles.headerSection}>
        <Text style={styles.title}>Verify Email</Text>
        <View style={styles.backContainer}>
          <Text style={styles.backText}>Back to </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.backLink}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.label}>OTP</Text>
        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => inputRefs.current[index] = ref}
              style={styles.otpInput}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              maxLength={1}
              keyboardType="numeric"
              textAlign="center"
            />
          ))}
        </View>
        
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={handleVerify}
        >
          <Text style={styles.buttonText}>Verify</Text>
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
    marginBottom: 16,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
    gap: 12,
  },
  otpInput: {
    flex: 1,
    height: 50,
    backgroundColor: "#3A3A3A",
    borderRadius: 8,
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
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