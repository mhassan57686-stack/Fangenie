import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Platform, Image } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient'; 
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
const { width, height } = Dimensions.get('window');
const MyTabs = createBottomTabNavigator();
const FanGenieUI = ({navigation}) => {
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
              <Text style={styles.cardSubtext}>Today</Text>
            </View>
            
            <View style={styles.spendingCard}>
              <Text style={styles.cardLabel}>This Month</Text>
              <Text style={styles.cardAmount}>$0.00</Text>
              <Text style={styles.cardSubtext}>Sep 12 - Oct 11</Text>
            </View>
          </View>

          <View style={styles.discountsCard}>
            <Text style={styles.cardLabel}>Discounts</Text>
            <Text style={styles.discountAmount}>$150</Text>
          </View>
        </LinearGradient>

        <LinearGradient
          colors={['#1A1A2E', '#1A1A2E', '#1A1A2E']}
          style={styles.paymentContainer}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.paymentContent}>
            <View style={styles.paymentHeader}>
              <Text style={styles.sectionTitle}>Payment Method</Text>
              <TouchableOpacity style={styles.editButton}>
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.paymentDescription}>Change how you pay for your plan</Text>
            
            <View style={styles.paymentCard}>
              <View style={styles.cardContent}>
                <View style={styles.visaLogoContainer}>
                  <Image 
                    source={require('../assets/visa.png')}  
                    style={styles.visaLogo} 
                  />
                </View>
                
                <View style={styles.cardDetails}>
                  <Text style={styles.cardNumber}>Visa ending with 4954</Text>
                  <Text style={styles.cardExpiry}>Expiry 06/2028</Text>
                  <Text style={styles.cardEmail}>johndoe@domain.com</Text>
                </View>
              </View>
            </View>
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
    paddingVertical: Platform.OS=='ios' ?  height * 0.03 :0,
    marginBottom: height * 0.02,

  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    width: width * 0.06,
    height: width * 0.06,
    backgroundColor: '#4A86E8',
    borderRadius: 4,
    marginRight: width * 0.02,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: width * 0.05,
    fontWeight: 'bold',
  },
  profileIcon: {
    width: width * 0.08,
    height: width * 0.08,
    backgroundColor: '#666666',
    borderRadius: width * 0.04,
  },

  mainCardContainer: {
    backgroundColor:'#1A1A2E',
    marginHorizontal: width * 0.04,
    borderRadius: width * 0.05,
    
    marginBottom: height * 0.02,
    borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  topCardsRow: {
  
    marginTop:10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: height * 0.02,
    width:'90%',

    alignSelf:'center',
  },
  spendingCard: {
    backgroundColor: '#471766ff',
    borderRadius: width * 0.03,
    padding: width * 0.03,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    width: '48%',
     borderWidth: 2,
    borderColor: '#7227a4ff',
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
    color: '#999999',
    fontSize: width * 0.03,
  },
  discountsCard: {
    backgroundColor: '#471766ff',
    borderRadius: width * 0.03,
    padding: width * 0.04,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7227a4ff',
    alignSelf:'center',
    width:'90%',
    marginBottom:10,
     borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  discountAmount: {
    color: '#FFFFFF',
    fontSize: width * 0.05,
    fontWeight: 'bold',
  },

  paymentContainer: {
    marginHorizontal: width * 0.04,
    borderRadius: width * 0.05,
    marginBottom: height * 0.02,
    borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  paymentContent: {
    padding: width * 0.04,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: height * 0.02,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: width * 0.045,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  editButton: {
    backgroundColor: '#471766ff',
    paddingHorizontal: width * 0.04,
    paddingVertical: height * 0.015,
    borderRadius: width * 0.02,
   borderWidth: 2,
    borderColor: '#471766ff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: width * 0.035,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  paymentDescription: {
    color: '#CCCCCC',
    fontSize: width * 0.035,
    marginBottom: height * 0.02,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    opacity: 0.9,
  },
  paymentCard: {
    backgroundColor: '#471766ff',
    borderRadius: width * 0.03,
    padding: width * 0.04,
    borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  visaLogoContainer: {
    marginRight: width * 0.04,
    alignItems: 'center',
    justifyContent: 'center',
  },
   visaLogo: {
    width: width * 0.25,
    height: width * 0.20,
    resizeMode: 'contain',
    borderRadius: width * 0.015,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  visaLogoText: {
    color: '#FFFFFF',
    fontSize: width * 0.04,
    fontWeight: 'bold',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'Roboto',
  },
  cardDetails: {
    flex: 1,
    justifyContent: 'center',
    
  },
  cardNumber: {
    color: '#FFFFFF',
    fontSize: width * 0.04,
    fontWeight: '600',
    marginBottom: height * 0.008,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  cardExpiry: {
    color: '#CCCCCC',
    fontSize: width * 0.035,
    marginBottom: height * 0.008,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  cardEmail: {
    color: '#CCCCCC',
    fontSize: width * 0.035,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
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
    borderRadius:20,
 borderWidth: 2,
    borderColor: '#7227a4ff',
  },
  tableHeaderText: {
    color: '#CCCCCC',
    fontSize: width * 0.04,
    fontWeight: '600',
  },
  tableBody: {
    marginTop:10,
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
  },
  navItem: {
    paddingHorizontal: width * 0.025,
    paddingVertical: height * 0.01,
    alignItems: 'center',
    justifyContent: 'center',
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
});

export default FanGenieUI;