import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Dimensions, Platform, Image } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useState } from 'react';
const { width, height } = Dimensions.get('window');

const Referral = () => {
  const [email, setEmail] = useState('');
  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image source={require('../assets/Icon.png')} style={styles.logo} />
            <Text style={styles.logoText}>FanGenie</Text>
          </View>
          <View style={styles.profileIcon} />
        </View>

        <LinearGradient
          colors={['#1A1A2E', '#1A1A2E', '#1A1A2E']}
          style={styles.mainCardContainer}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.topCardsRow}>
            <View style={styles.spendingCard}>
              <Text style={styles.cardLabel}>Total Spent</Text>
              <Text style={styles.cardAmount}>$0.00</Text>
              <Text style={styles.cardSubtext}>Available for Withdraw</Text>
            </View>
            
            <View style={styles.spendingCard}>
              <Text style={styles.cardLabel}>This Month</Text>
              <Text style={styles.cardAmount}>$0.00</Text>
              <Text style={styles.cardSubtext}>code use by other </Text>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.emailInput}
              placeholder="fangenie.com/u/invite/7gbx233"
              placeholderTextColor="#D1D5DB"
              value={email}
              onChangeText={setEmail}
            />
            <TouchableOpacity style={styles.inviteButton} onPress={() => console.log('Invite pressed')}>
              <Text style={styles.inviteButtonText}>Copy</Text>
              <View style={styles.inviteIcon} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <LinearGradient
          colors={['#471766ff', '#471766ff']}
          style={styles.container1}
        >
          <View style={styles.qrContainer}>
            <Image source={require('../assets/scanbar.png')} style={styles.qrCode} resizeMode="contain" />
          </View>
          <Text style={styles.title}>Invite via Email</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.emailInput}
              placeholder="Email Address"
              placeholderTextColor="#D1D5DB"
              value={email}
              onChangeText={setEmail}
            />
            <TouchableOpacity style={styles.inviteButton} onPress={() => console.log('Invite pressed')}>
              <Text style={styles.inviteButtonText}>Invite</Text>
              <View style={styles.inviteIcon} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <LinearGradient
          colors={['#1A1A2E', '#1A1A2E', '#1A1A2E']}
          style={styles.tableContainer}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.dateColumn]}>Date</Text>
            <Text style={[styles.tableHeaderText, styles.eventColumn]}>Event</Text>
            <Text style={[styles.tableHeaderText, styles.costColumn]}>Cost</Text>
          </View>
          
          <View style={styles.tableBody}>
            {[
              { date: '14-09-2024', event: 'Cold Play Night', cost: '0.00$' },
              { date: '14-08-2024', event: 'Cold Play Night', cost: '0.00$' },
              { date: '14-07-2024', event: 'Cold Play Night', cost: '0.00$' },
              { date: '14-06-2024', event: 'Cold Play Night', cost: '0.00$' }
            ].map((row, index) => (
              <View key={index} style={[styles.tableRow, index < 3 && styles.tableRowBorder]}>
                <Text style={[styles.tableCell, styles.dateColumn]}>{row.date}</Text>
                <Text style={[styles.tableCell, styles.eventColumn]}>{row.event}</Text>
                <Text style={[styles.tableCell, styles.costColumn]}>{row.cost}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </ScrollView>

      
      </View>
    
  );
};
const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  container: {
    flex: 1,
    paddingTop: height * 0.05,
  },
  scrollContent: {
    paddingBottom: height * 0.12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: width * 0.05,
    paddingVertical: Platform.OS === 'ios' ? height * 0.03 : 0,
    marginBottom: height * 0.02,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 32,
    height: 32,
    marginRight: 8,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  profileIcon: {
    width: width * 0.08,
    height: width * 0.08,
    backgroundColor: '#666666',
    borderRadius: width * 0.04,
  },
  mainCardContainer: {
    backgroundColor: '#471766ff',
    marginHorizontal: width * 0.04,
    borderRadius: width * 0.05,
    marginBottom: height * 0.02,
    borderWidth: 1,
    borderColor: '#7227a4ff',
  },
  topCardsRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: height * 0.02,
    width: '90%',
    alignSelf: 'center',
  },
  spendingCard: {
    backgroundColor: '#471766ff',
    borderRadius: width * 0.03,
    padding: width * 0.03,
    borderWidth: 2,
    borderColor: '#7227a4ff',
    width: '48%',
  },
  cardLabel: {
    color: '#CCCCCC',
    fontSize: width * 0.03,
    marginBottom: height * 0.01,
  },
  cardAmount: {
    color: '#FFFFFF',
    fontSize: width * 0.07,
    fontWeight: 'bold',
    marginBottom: height * 0.01,
  },
  cardSubtext: {
    color: '#f3f3f3ff',
    fontSize: width * 0.03,
  },
  discountsCard: {
    backgroundColor: '#471766ff',
    borderRadius: width * 0.03,
    padding: width * 0.04,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#7227a4ff',
    alignSelf: 'center',
    width: '90%',
    marginBottom: 10,
  },
  discountAmount: {
    color: '#FFFFFF',
    fontSize: width * 0.05,
    fontWeight: 'bold',
  },
  container1: {
    margin: 16,
    borderRadius: 16,
    backgroundColor: '#471766ff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#6B21A8',
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 20,
    marginLeft: 36,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  qrCode: {
    width: 100,
    height: 100,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#6B21A8',
    resizeMode: 'contain', // Ensures the image scales properly
    padding:6
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '400',
    textAlign: 'center',
    marginBottom: 20,
    textTransform: 'uppercase',
    marginRight: 180,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    width: 375,
    marginLeft:10
  },
  emailInput: {
    flex: 1,
    backgroundColor: '#471766ff',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 14,
    borderWidth: 2,
    borderColor: '#6B21A8',
    paddingRight: 90,
    marginBottom: 20,
    marginLeft: 10,
    marginRight: 36,
  },
  inviteButton: {
    backgroundColor: '#d88613ff',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
    position: 'absolute',
    right: 10,
    top: 5,
    height: 28,
    marginRight: 34,
    marginTop: 3,
  },
  inviteButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  inviteIcon: {
    width: 12,
    height: 12,
    backgroundColor: '#FFFFFF',
    marginLeft: 8,
    borderRadius: 2,
  },
  tableContainer: {
    marginHorizontal: width * 0.04,
    borderRadius: width * 0.05,
    overflow: 'hidden',
    marginBottom: height * 0.02,
    borderWidth: 0,
    borderColor: '#7227a4ff',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#471766ff',
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.04,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  tableHeaderText: {
    color: '#CCCCCC',
    fontSize: width * 0.04,
    fontWeight: '600',
  },
  tableBody: {
    marginTop: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.04,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  tableCell: {
    color: '#FFFFFF',
    fontSize: width * 0.04,
  },
  dateColumn: {
    flex: 0.35,
  },
  eventColumn: {
    flex: 0.45,
  },
  costColumn: {
    flex: 0.2,
    textAlign: 'right',
  },
  bottomNavFixed: {
    position: 'absolute',
    bottom: height * 0.02,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  navContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    paddingHorizontal: width * 0.02,
    paddingVertical: height * 0.015,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    width: 370,
  },
  navItem: {
    paddingHorizontal: width * 0.025,
    paddingVertical: height * 0.01,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 25,
  },
  calendarIcon: {
    width: 20,
    height: 20,
  },
  calendarTop: {
    width: 20,
    height: 4,
    backgroundColor: '#CCCCCC',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  calendarBody: {
    width: 20,
    height: 16,
    backgroundColor: '#CCCCCC',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: -1,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 2,
    justifyContent: 'space-between',
  },
  calendarDot: {
    width: 2,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
    margin: 1,
  },
  folderIconActive: {
    width: 20,
    height: 20,
  },
  folderTab: {
    width: 8,
    height: 3,
    backgroundColor: '#FF6B35',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  folderBody: {
    width: 20,
    height: 14,
    backgroundColor: '#FF6B35',
    borderRadius: 2,
    marginTop: -1,
  },
  bellIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
  },
  bellBody: {
    width: 14,
    height: 14,
    backgroundColor: '#CCCCCC',
    borderRadius: 7,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  bellHandle: {
    width: 4,
    height: 3,
    backgroundColor: '#CCCCCC',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    marginTop: -2,
  },
  bellClapper: {
    width: 2,
    height: 2,
    backgroundColor: '#CCCCCC',
    borderRadius: 1,
    marginTop: 1,
  },
  userIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
  },
  userHead: {
    width: 8,
    height: 8,
    backgroundColor: '#CCCCCC',
    borderRadius: 4,
  },
  userBody: {
    width: 14,
    height: 8,
    backgroundColor: '#CCCCCC',
    borderRadius: 7,
    marginTop: 2,
  },
  shareIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#CCCCCC',
    marginBottom: 2,
  },
  shareBox: {
    width: 12,
    height: 8,
    backgroundColor: '#CCCCCC',
    borderRadius: 2,
  },
  gearIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearCenter: {
    width: 8,
    height: 8,
    backgroundColor: '#CCCCCC',
    borderRadius: 4,
    position: 'absolute',
    zIndex: 3,
  },
  gearTeeth1: {
    width: 16,
    height: 16,
    backgroundColor: '#CCCCCC',
    borderRadius: 8,
    position: 'absolute',
    zIndex: 1,
  },
  gearTeeth2: {
    width: 20,
    height: 4,
    backgroundColor: '#CCCCCC',
    position: 'absolute',
    zIndex: 2,
    top: 8,
  },
});

export default Referral;