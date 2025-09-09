import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Image,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native'; 

const { width, height } = Dimensions.get('window');

const PaymentSuccessScreen = () => {
    const [email, setEmail] = useState('');
    const navigation = useNavigation(); 

    return (
        <SafeAreaProvider style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#1A0F2E" />
            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView
                    style={styles.keyboardView}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.logoContainer}>
                            <Image source={require('../assets/Icon.png')} style={styles.logoIcon} />
                            <Text style={styles.logo}>FanGenie</Text>
                        </View>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.signInButton}>
                            <Text style={styles.signInText}>Sign in</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Main Content */}
                    <View style={styles.mainContent}>
                        {/* Success Icon */}
                        <View style={styles.successIconContainer}>
                            <Image source={require('../assets/check.png')} style={styles.checkIcon} />
                        </View>

                        {/* Success Title */}
                        <Text style={styles.successTitle}>Payment Successful</Text>

                        {/* Success Message */}
                        <Text style={styles.successMessage}>
                            Your payment was successful! Your tickets for Golden Hour Party by Coldplay are ready. You can download them now and keep a copy on your phone for easy access at the event. If you'd like, simply enter your email below and we'll send the tickets straight to your inbox as well. No need to print—just show your ticket on your phone at the entrance. Thank you for choosing FanGenie, and enjoy the show!
                        </Text>
                    </View>

                    {/* Bottom Section */}
                    <View style={styles.bottomSection}>
                        <View style={styles.emailSendContainer}>
                            {/* Email Input */}
                            <View style={styles.emailContainer}>
                                <TextInput
                                    style={styles.emailInput}
                                    placeholder="Email Address"
                                    placeholderTextColor="#888888"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>

                            {/* Send Button */}
                            <TouchableOpacity style={styles.sendButton}>
                                <Text style={styles.sendButtonText}>Send</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#2A1A3A",
    },
    safeArea: {
        flex: 1,
        backgroundColor: "#1A0F2E",
    },
    keyboardView: {
        flex: 1,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingTop: 20,
    },
    logoContainer: {
        flexDirection: "row",
        alignItems: "center",
    },
    logoIcon: {
        width: 32,
        height: 32,
        marginRight: 8,
        tintColor: "#4A9EFF",
    },
    logo: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#FFFFFF",
    },
    signInButton: {
        backgroundColor: "#ff9900",
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    signInText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    mainContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    successIconContainer: {
        marginBottom: 40,
    },
    checkIcon: {
        width: 80,
        height: 80,
        tintColor: "#00D764",
    },
    successTitle: {
        fontSize: 26,
        fontWeight: '700',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 16,
    },
    successMessage: {
        fontSize: 15,
        color: 'white',
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 8,
        maxWidth: width * 0.85,
        fontWeight: '300',
    },
    bottomSection: {
        paddingBottom: 20,
        paddingTop: 20,
    },
    emailSendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emailContainer: {
        flex: 1,
        marginRight: 10,
    },
    emailInput: {
        backgroundColor: '#190F20',
        borderRadius: 120,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 16,
        color: '#FFFFFF',
        height: 60,
        width: 370,
        borderWidth: 1,
        borderColor: '#3A2D4E',
        marginBottom: 150,
    },
    sendButton: {
        backgroundColor: "#ff9900",
        borderRadius: 50,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
        height: 40,
        width: 90,
        shadowColor: "#ff9900",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        marginBottom: 150,
    },
    sendButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
});

export default PaymentSuccessScreen;