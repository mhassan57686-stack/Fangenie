import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, Image, ImageBackground, TouchableOpacity } from 'react-native';


const getNextEventISO = ({ day, monthIndex, hour = 22, minute = 0 }) => {

  const now = new Date();
  let candidate = new Date(
    now.getFullYear(),
    monthIndex,
    day,
    hour,
    minute,
    0,
    0
  );
  if (candidate.getTime() <= now.getTime()) {
    candidate = new Date(
      now.getFullYear() + 1,
      monthIndex,
      day,
      hour,
      minute,
      0,
      0
    );
  }
  return candidate.toISOString();
};

const pad2 = (n) => n.toString().padStart(2, '0');


const ScheduleItem = ({ number, title, description }) => (
  <View style={styles.itemContainer}>
    <View style={styles.numberCircle}>
      <Text style={styles.numberText}>{number}</Text>
    </View>
    <View style={styles.textContainer}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  </View>
);

const CountdownTimer = ({ targetDate }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  });

  useEffect(() => {
    const target = new Date(targetDate).getTime();

    const tick = () => {
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: '00', hours: '00', minutes: '00', seconds: '00' });
        return false; // signal to stop
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({
        days: pad2(days),
        hours: pad2(hours),
        minutes: pad2(minutes),
        seconds: pad2(seconds),
      });
      return true;
    };


    let keepGoing = tick();
    const timer = setInterval(() => {
      if (!tick()) clearInterval(timer);
    }, 1000);


    if (!keepGoing) clearInterval(timer);

    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <View style={styles.countdownContainer}>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownNumber}>{timeLeft.days}</Text>
        <Text style={styles.countdownLabel}>Days</Text>
      </View>
      <Text style={styles.countdownSeparator}>:</Text>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownNumber}>{timeLeft.hours}</Text>
        <Text style={styles.countdownLabel}>Hours</Text>
      </View>
      <Text style={styles.countdownSeparator}>:</Text>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownNumber}>{timeLeft.minutes}</Text>
        <Text style={styles.countdownLabel}>Mins</Text>
      </View>
      <Text style={styles.countdownSeparator}>:</Text>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownNumber}>{timeLeft.seconds}</Text>
        <Text style={styles.countdownLabel}>Secs</Text>
      </View>
    </View>
  );
};

const Details = ({ navigation }) => {

  const eventDate = getNextEventISO({ day: 29, monthIndex: 2, hour: 22, minute: 0 });

  const data = [
    { type: 'header-section' },
    { type: 'artistImage', content: require("../assets/image3.png") },
    { type: 'header', content: 'Performing Artist' },
    { type: 'section', content: 'Golden Hour Party' },
    { type: 'section', content: 'By Coldplay' },
    {
      type: 'description',
      content: `Step into a world where music and atmosphere become one with Coldplay's Golden Hour Party! An event designed to mesmerize and captivate, the Golden Hour Party promises an evening filled with the soulful melodies and vibrant energy that Coldplay is renowned for.\n\nAs the sun begins to dip below the horizon, painting the sky with hues of gold and amber, the stage comes alive with Coldplay's electrifying performance. Imagine the mesmerizing glow of twilight blending seamlessly with the band's iconic tunes, as shimmering lights and immersive visuals create a dreamlike setting that will leave you breathless.\n\nThis is not just a concert – it's an experience where emotions soar and memories are made. Feel the rush of adrenaline as Coldplay performs their biggest hits, from the anthemic "Viva La Vida" to the ethereal "Yellow" and the uplifting "A Sky Full of Stars." The band's signature fusion of rock, pop, and atmospheric melodies will keep your heart pounding and your soul singing.\n\nJoin thousands of fans in a celebration of music and connection as Coldplay takes you on a journey through their timeless discography, including tracks from their latest album that explore love, loss, hope, and triumph. With captivating visuals, dynamic light shows, and a passionate performance that transcends ordinary concerts, the Golden Hour Party will be a truly transformative experience.\n\nWhether you're a devoted fan or new to Coldplay's world, this event offers something for everyone – a celebration of life, light, and love wrapped in an evening of unforgettable music. Come as you are, sing along, and let the Golden Hour Party become a cherished memory you'll carry with you forever.`
    },
    { type: 'imagePair', content: [require("../assets/image4.png"), require("../assets/image4.png")] },
    { type: 'scheduleHeader', content: 'Event Schedule' },
    ...[
      {
        number: 1,
        title: 'Gates Open - 4:30 PM',
        description: 'Start Arriving Early To Soak In The Atmosphere, Grab Your Favorite Merch, Enjoy Food Stalls, And Secure The Best Spot For The Evening.'
      },
      {
        number: 2,
        title: 'Pre-Show Vibes - 5:00 PM',
        description: 'Live DJ Sets, Ambient Lighting, And Interactive Booths To Get You In The Mood. A Great Time To Chill, Connect With Other Fans, And Take Photos.'
      },
      {
        number: 3,
        title: 'Opening Act - 6:00 PM',
        description: 'A Surprise Guest Artist Will Take The Stage To Warm Up The Crowd With Soulful Tunes And Energetic Beats Before Coldplay Begins.'
      },
      {
        number: 4,
        title: 'Golden Hour Begins - 7:00 PM',
        description: 'As The Sun Sets, Coldplay Makes Their Grand Entrance. This Magical Moment Kicks Off The Main Performance In Perfect Harmony With The Evening Sky.'
      },
      {
        number: 5,
        title: 'Main Performance - 7:15 PM To 9:00 PM',
        description: 'A Breathtaking Journey Through Coldplays Greatest Hits And Latest Tracks, Paired With Stunning Visuals, Lights, And Crowd Engagement Moments.'
      },
      {
        number: 6,
        title: 'Encore + Crowd Moments - 9:00 PM',
        description: 'The Band Returns For An Encore Featuring Fan-Favorite Anthems And A Surprise Acoustic Performance To Connect Deeply With The Audience.'
      },
      {
        number: 7,
        title: 'Closing Ceremony - 9:30 PM',
        description: 'A Heartfelt Thank You From The Band, A Final Light Show, And A Golden Confetti Send-Off To Wrap Up An Unforgettable Night.'
      },
    ].map(item => ({ type: 'schedule', ...item })),
    { type: 'seatimage', content: require("../assets/stage.png") },
    { type: 'checkout' },
  ];

  const renderItem = ({ item }) => {
    switch (item.type) {
      case 'header-section':
        return (
          <ImageBackground source={require("../assets/image-2.png")} style={styles.headerSection}>
            <View style={styles.overlay}>
             
              <View style={styles.topNav}>
                <View style={styles.logoContainer}>
                  <Image source={require("../assets/Icon.png")} style={styles.logoIcon} />
                  <Text style={styles.logoText}>FanGenie</Text>
                </View>
                <TouchableOpacity style={styles.signInButton}>
                  <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
              </View>

              
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle}>Golden Hour</Text>
                <Text style={styles.eventSubtitle}>Party</Text>

                <View style={styles.eventDetails}>
                 
                  <Text style={styles.eventDateTime}>📅 10:00 PM Fri 29 Mar, 2025</Text>
                </View>

                <View style={styles.eventMeta}>
                  <View style={styles.metaItem}>
                    <Image source={require("../assets/Vector.png")} style={styles.metaIcon} />
                    <Text style={styles.metaText}>190</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Image source={require("../assets/mic.png")} style={styles.metaIcon} />
                    <Text style={styles.metaText}>Cold Play</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Image source={require("../assets/location.png")} style={styles.metaIcon} />
                    <Text style={styles.metaText}>New York</Text>
                  </View>
                </View>

                
                <CountdownTimer targetDate={eventDate} />

                <Text style={styles.priceText}>350$/Starting From</Text>
              </View>
            </View>
          </ImageBackground>
        );
      case 'banner':
        return <Image source={item.content} style={styles.banner} />;
      case 'artistImage':
        return <Image source={item.content} style={styles.artistImage} />;
      case 'seatimage':
        return <Image source={item.content} style={styles.seatsImage} />;
      case 'header':
        return (
          <View style={styles.center}>
            <Text style={styles.textWhite}>
              {item.content} <Text style={styles.textGold}>Artist</Text>
            </Text>
          </View>
        );
      case 'section':
        return (
          <View style={styles.section}>
            <Text style={styles.textWhite}>
              {item.content.split(' ')[0]} <Text style={styles.textGold}>{item.content.split(' ')[1]}</Text>
            </Text>
          </View>
        );
      case 'description':
        return (
          <View style={styles.section}>
            <Text style={styles.textDescription}>{item.content}</Text>
          </View>
        );
      case 'imagePair':
        return (
          <View style={styles.container1}>
            <Image source={item.content[0]} style={styles.vimages} />
            <Image source={item.content[1]} style={styles.vimages} />
          </View>
        );
      case 'scheduleHeader':
        return (
          <View style={styles.textc}>
            <Text style={styles.textWhite}>Event <Text style={styles.textGold}>Schedule</Text></Text>
          </View>
        );
      case 'schedule':
        return (
          <ScheduleItem
            number={item.number}
            title={item.title}
            description={item.description}
          />
        );
      case 'checkout':
        return (
          <View style={styles.checkoutContainer}>
            <TouchableOpacity onPress={() => navigation.navigate('checkout')} style={styles.checkoutButton} >
              <Text style={styles.checkoutText}>Checkout</Text>
            </TouchableOpacity>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={(_, index) => index.toString()}
      contentContainerStyle={styles.container}
    />
  );
};


const styles = StyleSheet.create({
  container: {
    backgroundColor: "#2A1A3A",
    paddingBottom: 20,
  },

  headerSection: {
    height: 450,
    width: '100%',
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingTop: 40,
    paddingBottom: 30,
    paddingHorizontal: 15,
    justifyContent: 'space-between',
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    width: 24,
    height: 24,
    marginRight: 6,
    resizeMode: 'contain',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: 1,
  },
  signInButton: {
    backgroundColor: '#FFA500',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#FFA500',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  signInText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  eventInfo: {
    alignItems: 'flex-start',
    flex: 1,
    justifyContent: 'center',
  },
  eventTitle: {
    fontSize: 46,
    fontWeight: '900',
    color: 'white',
    textAlign: 'left',
    lineHeight: 50,
    letterSpacing: -1,
    marginBottom: -5,
  },
  eventSubtitle: {
    fontSize: 46,
    fontWeight: '900',
    color: '#FFA500',
    textAlign: 'left',
    lineHeight: 50,
    letterSpacing: -1,
    marginBottom: 20,
  },
  eventDetails: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  eventDateTime: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  eventMeta: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 25,
  },
  metaIcon: {
    width: 16,
    height: 16,
    marginRight: 6,
    resizeMode: 'contain',
  },
  metaText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Countdown Timer Styles
  countdownContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 15,
  },
  countdownBox: {
    backgroundColor: 'rgba(95, 44, 95, 0.77)',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 1,
    alignItems: 'center',
    minWidth: 42,
    borderColor: '#FFA500',
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#800080',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  countdownNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: 'white',
  },
  countdownLabel: {
    fontSize: 9,
    color: 'white',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  countdownSeparator: {
    fontSize: 20,
    color: 'white',
    fontWeight: 'bold',
    marginHorizontal: 4,
  },
  priceText: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
    alignSelf: 'flex-start',
  },
  // Existing styles
  banner: {
    height: 400,
    width: "100%",
  },
  artistImage: {
    height: 120,
    width: 280,
    marginTop: 20,
    alignSelf: "center",
    borderRadius: 10,
  },
  seatsImage: {
    height: 400,
    width: 400,
    marginTop: 30,
    marginBottom: 20,
    alignSelf: "center",
    borderRadius: 15,
    resizeMode: 'contain',
  },
  textWhite: {
    fontSize: 25,
    fontWeight: "bold",
    color: "white",
  },
  textGold: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#ff9900",
  },
  textDescription: {
    fontSize: 14,
    color: "white",
    lineHeight: 20,
    textAlign: "justify",
  },
  section: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  center: {
    marginVertical: 30,
    alignItems: "center",
  },
  vimages: {
    marginTop: 20,
    height: 300,
    width: 150,
    marginBottom: 20,
  },
  container1: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  textc: {
    alignItems: 'center',
    marginBottom: 20,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  numberCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#800080',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  numberText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    color: '#00d4ff',
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: '#d3d3d3',
    lineHeight: 20,
  },
  verticleLine: {
    height: '100%',
    width: 1,
    backgroundColor: '#615e5eff',
  },
  checkoutContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 30,
  },
  checkoutButton: {
    backgroundColor: "#ff9900",
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: "#ff9900",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    height: 50,
    width: 200,
    alignSelf: 'center',
  },
  checkoutText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f6f4f9ff',
    textTransform: 'uppercase',
  },
});

export default Details;
