import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    StatusBar,
    Image,
} from 'react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';



export default function Passwordreset({ navigation }) {

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleResetPassword = () => {
  if (password !== confirmPassword) {
    Alert.alert('Error', 'Passwords do not match!');
    return;
  }

  if (password.length < 6) {
    Alert.alert('Error', 'Password must be at least 6 characters long!');
    return;
  }

 
  Alert.alert(
    'Success',
    'Password reset successful!',
    [
      {
        text: 'OK',
        onPress: () => navigation.navigate('Login'), 
      },
    ],
    { cancelable: false }
  );
};



    return (
        <SafeAreaProvider style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#2A1A3A" />

            <View style={styles.content}>

                <View style={styles.logoContainer}>
                    <Image
                        source={require('../assets/Icon.png')}
                        style={styles.logoIcon}
                        resizeMode="contain"
                    />
                    <Text style={styles.logo}>FanGenie</Text>
                </View>

                <View style={styles.formSection}>

                    <View style={styles.header}>
                        <Text style={styles.title}>Reset Password</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}
                            style={styles.backButton}
                        >
                            <Text style={styles.backButtonText}>Back to </Text>
                            <Text style={styles.loginText}>Login</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Password</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Enter your Password"
                                placeholderTextColor="#6B7280"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={styles.eyeIcon}
                                onPress={() => setShowPassword(!showPassword)}
                            >
                                <Image
                                    source={require('../assets/eye.png')}
                                    style={styles.eyeIconImage}
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Confirm Password</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Enter your Password"
                                placeholderTextColor="#6B7280"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry={!showConfirmPassword}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={styles.eyeIcon}
                                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                <Image
                                    source={require('../assets/eye.png')}
                                    style={styles.eyeIconImage}
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.resetButton}
                        onPress={handleResetPassword}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.resetButtonText}>Reset Password</Text>
                    </TouchableOpacity>

                </View>
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#2A1A3A",
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 40,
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
    formSection: {
        width: '100%',
    },
    header: {
        alignItems: 'flex-start',
        marginBottom: 40,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: '600',
        marginBottom: 8,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    backButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '400',
    },
    loginText: {
        color: '#F59E0B',
        fontSize: 16,
        fontWeight: '400',
    },
    inputGroup: {
        marginBottom: 28,
    },
    label: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 12,
    },
    inputContainer: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
    },
    textInput: {
        flex: 1,
        backgroundColor: '#374151',
        color: '#FFFFFF',
        fontSize: 16,
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderRadius: 8,
        paddingRight: 50,
        fontWeight: '400',
    },
    eyeIcon: {
        position: 'absolute',
        right: 16,
        padding: 4,
    },
    eyeIconImage: {
        width: 20,
        height: 20,
        tintColor: '#9CA3AF',
    },
    resetButton: {
        backgroundColor: '#F59E0B',
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 16,
        shadowColor: '#F59E0B',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    resetButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
});
