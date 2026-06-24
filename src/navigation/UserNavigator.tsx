import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createStackNavigator} from '@react-navigation/stack';
import {COLORS} from '../utils/theme';
import BadgeIcon from '../components/BadgeIcon';

import HomeScreen from '../screens/Home/HomeScreen';
import RentalScreen from '../screens/Rental/RentalScreen';
import LessonListScreen from '../screens/Instructor/LessonListScreen';
import InstructorScreen from '../screens/Instructor/InstructorScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import UserProfileScreen from '../screens/Profile/UserProfileScreen';
import ChatHubScreen from '../screens/Chat/ChatHubScreen';
import ChatConversationScreen from '../screens/Chat/ChatConversationScreen';
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';
import MapScreen from '../screens/Map/MapScreen';
import ActivityFeedScreen from '../screens/Feed/ActivityFeedScreen';
import AchievementsScreen from '../screens/Achievements/AchievementsScreen';
import CalendarScreen from '../screens/Calendar/CalendarScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const HomeStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="HomeMain" component={HomeScreen} />
    <Stack.Screen name="UserProfile" component={UserProfileScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="MapView" component={MapScreen} />
    <Stack.Screen name="ActivityFeed" component={ActivityFeedScreen} />
    <Stack.Screen name="Calendar" component={CalendarScreen} />
    <Stack.Screen name="Achievements" component={AchievementsScreen} />
  </Stack.Navigator>
);

const RentalStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="RentalMain" component={RentalScreen} />
    <Stack.Screen name="RentalMap" component={MapScreen} />
  </Stack.Navigator>
);

const ChatStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="ChatMain" component={ChatHubScreen} />
    <Stack.Screen name="ChatConversation" component={ChatConversationScreen} />
  </Stack.Navigator>
);

const LessonStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="LessonList" component={LessonListScreen} />
    <Stack.Screen name="InstructorPanel" component={InstructorScreen} />
  </Stack.Navigator>
);

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{headerShown: false}}>
    <Stack.Screen name="ProfileMain" component={ProfileScreen} />
    <Stack.Screen name="Achievements" component={AchievementsScreen} />
    <Stack.Screen name="Calendar" component={CalendarScreen} />
  </Stack.Navigator>
);

const UserNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarIcon: ({color, size}) => {
          let iconName = 'AS';
          switch (route.name) {
            case 'HomeTab':
              iconName = 'AS';
              break;
            case 'RentalTab':
              iconName = 'KR';
              break;
            case 'ChatTab':
              iconName = 'CH';
              break;
            case 'LessonTab':
              iconName = 'DR';
              break;
            case 'ProfileTab':
              iconName = 'PR';
              break;
          }
          return (
            <BadgeIcon
              label={iconName}
              size={size + 4}
              color={color}
              backgroundColor="transparent"
            />
          );
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -2},
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 85,
          paddingBottom: 25,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      })}>
      <Tab.Screen name="HomeTab" component={HomeStack} options={{title: 'Ana Sayfa'}} />
      <Tab.Screen name="ChatTab" component={ChatStack} options={{title: 'Sohbetler'}} />
      <Tab.Screen name="RentalTab" component={RentalStack} options={{title: 'Kiralama'}} />
      <Tab.Screen name="LessonTab" component={LessonStack} options={{title: 'Dersler'}} />
      <Tab.Screen name="ProfileTab" component={ProfileStack} options={{title: 'Profil'}} />
    </Tab.Navigator>
  );
};

export default UserNavigator;
