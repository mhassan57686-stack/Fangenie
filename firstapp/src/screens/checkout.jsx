import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Image,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    StatusBar,
    Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const CheckoutScreen = ({ navigation }) => {
    const [vipTickets, setVipTickets] = useState(2);
    const [executiveTickets, setExecutiveTickets] = useState(2);
    const [startingTickets, setStartingTickets] = useState(1);
    const [cardHolderName, setCardHolderName] = useState('JAME PETER');
    const [cardNumber, setCardNumber] = useState('0000 0000 0000 0000');
    const [expiry, setExpiry] = useState('MM/YY');
    const [cvv, setCvv] = useState('000');
    const [discountCode, setDiscountCode] = useState('');

    const TicketRow = ({ title, price, quantity, setQuantity, totalPrice }) => (
        <View style={styles.ticketRow}>
            <View style={styles.ticketLeft}>
                <View style={styles.attendeesContainer}>
                    <Image
                        source={require('../assets/Vector.png')} // Updated to match the image's ticket icon
                        style={styles.smallIcon1}
                    />
                </View>
                <View style={styles.ticketInfo}>
                    <Text style={styles.ticketTitle}>{title}</Text>
                    <Text style={styles.ticketPrice}>/{price}$</Text>
                </View>
            </View>
            <View style={styles.ticketRight}>
                <View style={styles.quantityContainer}>
                    <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => quantity > 0 && setQuantity(quantity - 1)}
                    >
                        <Text style={styles.quantityButtonText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{quantity}</Text>
                    <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => setQuantity(quantity + 1)}
                    >
                        <Text style={styles.quantityButtonText}>+</Text>
                    </TouchableOpacity>
                </View>
                <Text style={styles.totalPrice}>{totalPrice}$</Text>
            </View>
        </View>
    );

    // Function to handle submission or focus movement
    const handleSubmit = (field) => {
        if (field === 'cardHolderName') {
            // Move focus to cardNumber
        } else if (field === 'cardNumber') {
            // Move focus to expiry
        } else if (field === 'expiry') {
            // Move focus to cvv
        } else if (field === 'cvv') {
            // Trigger final submission (e.g., validate and proceed)
            console.log('Payment details submitted:', { cardHolderName, cardNumber, expiry, cvv });
            // Optionally navigate to payment success screen
            navigation.navigate('paymentsuccessful');
        }
    };

    return (
        <SafeAreaProvider style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#16111D" />
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Image source={require('../assets/Icon.png')} style={styles.logoIcon} />
                        <Text style={styles.logo}>FanGenie</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.signInButton}>
                        <Text style={styles.signInText}>Sign in</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.title}>Checkout</Text>

                <LinearGradient colors={['#200034', '#cc7bff', '#200034']} style={styles.ticketsContainer}>
                    <TicketRow
                        title="VIP Tickets"
                        price="400"
                        quantity={vipTickets}
                        setQuantity={setVipTickets}
                        totalPrice={vipTickets * 400}
                    />
                    <View style={styles.separator} />
                    <TicketRow
                        title="Executive Tickets"
                        price="500"
                        quantity={executiveTickets}
                        setQuantity={setExecutiveTickets}
                        totalPrice={executiveTickets * 500}
                    />
                    <View style={styles.separator} />
                    <TicketRow
                        title="Starting Tickets"
                        price="350"
                        quantity={startingTickets}
                        setQuantity={setStartingTickets}
                        totalPrice={startingTickets * 350}
                    />
                </LinearGradient>

                <Text style={styles.sectionTitle}>Payment Method</Text>
                <View style={styles.paymentMethodContainer}>
                    <View style={styles.radioContainer}>
                        <View style={styles.radioButton}>
                            <View style={styles.radioButtonInner} />
                        </View>
                        <Text style={styles.paymentMethodText}>Debit/Credit Card</Text>
                    </View>
                    <View style={styles.cardBrands}>
                        <Text style={styles.visaText}>VISA</Text>
                        <View style={styles.masterCard}>
                            <View style={styles.masterCardCircle1} />
                            <View style={styles.masterCardCircle2} />
                        </View>
                    </View>
                </View>

                <Text style={styles.inputLabel}>Card Holder Name</Text>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.inputText}
                        value={cardHolderName}
                        onChangeText={setCardHolderName}
                        placeholder="Enter Card Holder Name"
                        placeholderTextColor="#888888"
                        onSubmitEditing={() => handleSubmit('cardHolderName')}
                        returnKeyType="next"
                    />
                </View>

                <Text style={styles.inputLabel}>Card Number</Text>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.inputText}
                        value={cardNumber}
                        onChangeText={setCardNumber}
                        placeholder="Enter Card Number"
                        placeholderTextColor="#888888"
                        keyboardType="numeric"
                        onSubmitEditing={() => handleSubmit('cardNumber')}
                        returnKeyType="next"
                    />
                </View>

                <View style={styles.cardDetailsRow}>
                    <View style={styles.expiryContainer}>
                        <Text style={styles.inputLabel}>Expiry</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.inputText}
                                value={expiry}
                                onChangeText={setExpiry}
                                placeholder="MM/YY"
                                placeholderTextColor="#888888"
                                keyboardType="numeric"
                                onSubmitEditing={() => handleSubmit('expiry')}
                                returnKeyType="next"
                            />
                        </View>
                    </View>

                    <View style={styles.cvvContainer}>
                        <Text style={styles.inputLabel}>CVV</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.inputText}
                                value={cvv}
                                onChangeText={setCvv}
                                placeholder="Enter CVV"
                                placeholderTextColor="#888888"
                                keyboardType="numeric"
                                onSubmitEditing={() => handleSubmit('cvv')}
                                returnKeyType="done"
                            />
                        </View>
                    </View>
                </View>

                <Text style={styles.orderDetailsTitle}>Order Details</Text>

                <View style={styles.orderDetailsContainer}>
                    <View style={styles.orderRow}>
                        <Text style={styles.orderLabel}>Subtotal</Text>
                        <Text style={styles.orderAmount}>2150$</Text>
                    </View>

                    <View style={styles.orderRow}>
                        <Text style={styles.orderLabel}>Service Charges</Text>
                        <Text style={styles.orderAmount}>10$</Text>
                    </View>

                    <View style={styles.orderRow}>
                        <Text style={styles.orderLabel}>Tax</Text>
                        <Text style={styles.orderAmount}>102$</Text>
                    </View>

                    <View style={styles.totalSeparator} />

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total</Text>
                        <Text style={styles.totalAmount}>2262$</Text>
                    </View>
                </View>

                <View style={styles.discountContainer}>
                    <View style={styles.discountInputContainer}>
                        <TextInput
                            style={styles.discountPlaceholder}
                            value={discountCode}
                            onChangeText={setDiscountCode}
                            placeholder="Discount Code"
                            placeholderTextColor="#888888"
                            onSubmitEditing={() => console.log('Discount code entered:', discountCode)}
                            returnKeyType="done"
                        />
                    </View>
                    <TouchableOpacity style={styles.applyButton}>
                        <Text style={styles.applyButtonText}>Apply</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => navigation.navigate('paymentsuccessful')} style={styles.payNowButton}>
                    <Text style={styles.payNowText}>Pay Now</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaProvider>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#2A1A3A",
    },
    scrollView: {
        flex: 1,
        paddingHorizontal: width * 0.04, 
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingTop: height * 0.05, 
    },
    logoContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
    },
    logoIcon: {
        width: 32,
        height: 32,
        marginRight: 8,
        tintColor: "#4A9EFF",
        marginTop: 0,
    },
    logo: {
        fontSize: width * 0.05, 
        fontWeight: "bold",
        color: "#fff",
    },
    signInButton: {
        backgroundColor: "#ff9900",
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    signInText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    title: {
        fontSize: width * 0.08, 
        fontWeight: '700',
        color: "#ff9900",
        marginBottom: 24,
        marginTop: 8,
    },
    ticketsContainer: {
        backgroundColor: '#3B2D4B',
        borderRadius: 8,
        marginBottom: 32,
        borderWidth: 1,
        borderColor: '#9C5F9D',
    },
    ticketRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    ticketLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    attendeesContainer: {
        width: 24,
        height: 24,
        borderRadius: 12, // Circular container to match the image
        overflow: 'hidden',
        backgroundColor: '#FFFFFF', // White background for icon
        justifyContent: 'center',
        alignItems: 'center',
    },
    smallIcon1: {
        width: 16,
        height: 16,
        tintColor: '#b81414ff', // Adjust color to match your icon
    },
    ticketInfo: {
        marginLeft: 12,
    },
    ticketTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    ticketPrice: {
        color: '#E6E6FA',
        fontSize: 14,
    },
    ticketRight: {
        alignItems: 'flex-end',
    },
    quantityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#6B4A6C',
        borderRadius: 6,
        height: 32,
        marginBottom: 8,
    },
    quantityButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quantityButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '600',
    },
    quantityText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        paddingHorizontal: 12,
    },
    totalPrice: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
    },
    separator: {
        height: 1,
        backgroundColor: '#a18ba1ff',
        marginHorizontal: 16,
    },
    sectionTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    paymentMethodContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#190F20',
        borderRadius: 8,
        padding: 16,
        marginBottom: 24,
    },
    radioContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    radioButton: {
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: "#ff9900",
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    radioButtonInner: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#f59e0b',
    },
    paymentMethodText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '500',
    },
    cardBrands: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    visaText: {
        color: '#1A1F71',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        fontSize: 10,
        fontWeight: '700',
        marginRight: 8,
        borderRadius: 2,
    },
    masterCard: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    masterCardCircle1: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#EB001B',
        marginRight: -3,
    },
    masterCardCircle2: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#FF5F00',
    },
    inputLabel: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 16,
    },
    inputContainer: {
        backgroundColor: '#190F20',
        borderRadius: 8,
        padding: 16,
        minHeight: 50,
        justifyContent: 'center',
    },
    inputText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '500',
    },
    cardDetailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    expiryContainer: {
        flex: 0.48,
    },
    cvvContainer: {
        flex: 0.48,
    },
    orderDetailsTitle: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '700',
        marginTop: 32,
        marginBottom: 16,
    },
    orderDetailsContainer: {
        paddingTop: 16,
    },
    orderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    orderLabel: {
        color: '#CCCCCC',
        fontSize: 16,
        fontWeight: '500',
    },
    orderAmount: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    totalSeparator: {
        height: 1,
        backgroundColor: '#444444',
        marginVertical: 8,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 8,
    },
    totalLabel: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
    },
    totalAmount: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
    },
    discountContainer: {
        flexDirection: 'row',
        marginTop: 24,
        marginBottom: 32,
    },
    discountInputContainer: {
        flex: 1,
        backgroundColor: '#190F20',
        borderRadius: 8,
        padding: 16,
        marginRight: 12,
        minHeight: 50,
        justifyContent: 'center',
    },
    discountPlaceholder: {
        color: '#FFFFFF',
        fontSize: 16,
    },
    applyButton: {
        backgroundColor: '#f59e0b',
        borderRadius: 8,
        paddingHorizontal: 24,
        paddingVertical: 16,
        justifyContent: 'center',
        minHeight: 50,
    },
    applyButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    payNowButton: {
        backgroundColor: "#ff9900",
        borderRadius: 24,
        padding: 14,
        alignItems: 'center',
        marginBottom: 32,
    },
    payNowText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
    },
});

export default CheckoutScreen;