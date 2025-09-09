import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Platform } from "react-native";
import axios from "axios";

const OTP_LENGTH = 6;          
const RESEND_SECONDS = 45;     

export default function OtpScreen({ route, navigation }) {
  const email = route?.params?.email || "";
  const devOtp = route?.params?.otp;

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputsRef = useRef([]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    inputsRef.current?.[0]?.focus?.();
  }, []);

  const onChangeDigit = (text, idx) => {
    if (text.length > 1) {
      const chars = text.replace(/\D/g, "").slice(0, OTP_LENGTH).split("");
      const next = Array(OTP_LENGTH).fill("");
      for (let i = 0; i < chars.length; i++) next[i] = chars[i];
      setDigits(next);
      const lastFilled = Math.min(chars.length, OTP_LENGTH) - 1;
      inputsRef.current?.[lastFilled]?.focus?.();
      return;
    }

    const next = [...digits];
    next[idx] = text.replace(/\D/g, "").slice(0, 1);
    setDigits(next);

    if (text && idx < OTP_LENGTH - 1) {
      inputsRef.current?.[idx + 1]?.focus?.();
    }
  };

  const onKeyPress = (e, idx) => {
    if (e.nativeEvent.key === "Backspace" && !digits[idx] && idx > 0) {
      inputsRef.current?.[idx - 1]?.focus?.();
    }
  };

  const getOtpString = () => digits.join("");
  const LocalHost = Platform.OS === 'ios' ? 'localhost' : '10.0.2.2';

  const verifyOtp = async () => {
    const otp = getOtpString();
    if (otp.length !== OTP_LENGTH) {
      Alert.alert("Invalid", `Please enter the ${OTP_LENGTH}-digit code.`);
      return;
    }
    try {
      const res = await axios.post(`http://${LocalHost}:8000/api/v1/auth/verify-otp`, {
        email,
        otp,
      });
      
      if (res.status === 200) {
        Alert.alert("Verified", "Your account has been verified.");
        navigation.replace("Login");
      }
    } catch (error) {
      console.log(error.response?.data || error.message);
      Alert.alert("Error", error.response?.data?.message || "Invalid or expired code");
    }
  };

  const resendOtp = async () => {
    if (secondsLeft > 0) return;
    try {
      const res = await axios.post(`http://${LocalHost}:8000/api/v1/auth/resend-otp`, { email });
      if (res.status === 200) {
        Alert.alert("Sent", "A new verification code has been sent.");
        setSecondsLeft(RESEND_SECONDS);
      }
    } catch (error) {
      console.log(error.response?.data || error.message);
      Alert.alert("Error", error.response?.data?.message || "Could not resend code");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify your email</Text>
      <Text style={styles.subtitle}>
        Enter the code we sent to{" "}
        <Text style={{ fontWeight: "700" }}>{email || "your email"}</Text>
      </Text>

      {!!devOtp && (
        <Text style={styles.devOtp}>Dev OTP: {devOtp}</Text>
      )}

      <View style={styles.otpRow}>
        {digits.map((d, i) => (
          <TextInput
            key={i}
            ref={(r) => (inputsRef.current[i] = r)}
            value={d}
            onChangeText={(t) => onChangeDigit(t, i)}
            onKeyPress={(e) => onKeyPress(e, i)}
            keyboardType="number-pad"
            maxLength={1}
            style={styles.otpBox}
            returnKeyType={i === OTP_LENGTH - 1 ? "done" : "next"}
          />
        ))}
      </View>

      <TouchableOpacity style={styles.verifyBtn} onPress={verifyOtp}>
        <Text style={styles.verifyText}>Verify</Text>
      </TouchableOpacity>

      <View style={styles.resendRow}>
        <Text style={styles.resendLabel}>Didn’t receive the code?</Text>
        <TouchableOpacity onPress={resendOtp} disabled={secondsLeft > 0}>
          <Text style={[styles.resendLink, secondsLeft > 0 && { opacity: 0.5 }]}>
            Resend {secondsLeft > 0 ? `in ${secondsLeft}s` : ""}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.changeEmail} onPress={() => navigation.goBack()}>
        <Text style={styles.changeEmailText}>Change email</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#2A1A3A", paddingHorizontal: 24, paddingTop: 80 },
  title: { color: "#fff", fontSize: 24, fontWeight: "800", marginBottom: 8 },
  subtitle: { color: "#ccc", fontSize: 14, marginBottom: 24, lineHeight: 20 },
  devOtp: { color: "#ff9900", marginBottom: 12, fontWeight: "700" },
  otpRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  otpBox: {
    width: 48,
    height: 56,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#444",
    backgroundColor: "#3A3A3A",
    textAlign: "center",
    fontSize: 22,
    color: "#fff",
  },
  verifyBtn: {
    backgroundColor: "#ff9900",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 16,
  },
  verifyText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  resendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  resendLabel: { color: "#aaa" },
  resendLink: { color: "#fff", fontWeight: "700" },
  changeEmail: { marginTop: 24, alignSelf: "center" },
  changeEmailText: { color: "#ff9900", fontWeight: "700" },
});
