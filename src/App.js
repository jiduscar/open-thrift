import React, { useState } from 'react'
import { StatusBar, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Compass, Heart, Inbox as InboxIcon, PlusCircle, User } from 'lucide-react-native'
import { ToastProvider } from './contexts/ToastContext'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SettingsProvider } from './contexts/SettingsContext'
import { useInbox } from './hooks/useInbox'
import { Loader } from './components/ui'
import Intro from './screens/Intro'
import Explore from './screens/Explore'
import Item from './screens/Item'
import Sell from './screens/Sell'
import InboxScreen, { Thread } from './screens/Inbox'
import { Favorites, MyItems, Transactions } from './screens/Library'
import { Profile, Tokens, Help, Seller, Suspended } from './screens/Account'
import { Login, Register, Forgot } from './screens/Auth'
import { Admin, AdminUsers, AdminListings, AdminSupport, AdminBroadcast } from './screens/Admin'
import { c } from './theme'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: c.cream, primary: c.royal600 } }

function Gate({ name, children, navigation }) {
  const { user } = useAuth()
  React.useEffect(() => { if (user === null) navigation.navigate('Login') }, [user]) // eslint-disable-line react-hooks/exhaustive-deps
  return user ? children : <Loader />
}
const gated = (Comp) => (props) => <Gate navigation={props.navigation}><Comp {...props} /></Gate>
const FavG = gated(Favorites), SellG = gated(Sell), InboxG = gated(InboxScreen), ProfileG = gated(Profile)

function Tabs() {
  const { unread } = useInbox()
  const icon = (Icon) => ({ color, size }) => <Icon size={size} color={color} />
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: c.royal600, tabBarInactiveTintColor: c.navy400, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' }, tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6 } }}>
      <Tab.Screen name="Explore" component={Explore} options={{ tabBarIcon: icon(Compass) }} />
      <Tab.Screen name="Favorites" component={FavG} options={{ tabBarIcon: icon(Heart) }} />
      <Tab.Screen name="Sell" component={SellG} options={{ tabBarIcon: icon(PlusCircle) }} />
      <Tab.Screen name="Inbox" component={InboxG} options={{ tabBarIcon: icon(InboxIcon), tabBarBadge: unread || undefined }} />
      <Tab.Screen name="Profile" component={ProfileG} options={{ tabBarIcon: icon(User) }} />
    </Tab.Navigator>
  )
}

function Root() {
  const { loading, user, suspended } = useAuth()
  const [intro, setIntro] = useState(true)
  if (loading) return <Loader />
  if (!user && intro) return <Intro onDone={() => setIntro(false)} />
  const wrap = (C) => (p) => <Gate navigation={p.navigation}><C {...p} /></Gate>
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }} pointerEvents={suspended ? 'none' : 'auto'} importantForAccessibility={suspended ? 'no-hide-descendants' : 'auto'}>
        <NavigationContainer theme={theme}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Item" component={Item} />
            <Stack.Screen name="Seller" component={Seller} />
            <Stack.Screen name="Login" component={Login} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Register" component={Register} />
            <Stack.Screen name="Forgot" component={Forgot} />
            <Stack.Screen name="Sell" component={wrap(Sell)} />
            <Stack.Screen name="MyItems" component={wrap(MyItems)} />
            <Stack.Screen name="Transactions" component={wrap(Transactions)} />
            <Stack.Screen name="Tokens" component={wrap(Tokens)} />
            <Stack.Screen name="Help" component={Help} />
            <Stack.Screen name="Thread" component={wrap(Thread)} />
            <Stack.Screen name="Admin" component={wrap(Admin)} />
            <Stack.Screen name="AdminUsers" component={wrap(AdminUsers)} />
            <Stack.Screen name="AdminListings" component={wrap(AdminListings)} />
            <Stack.Screen name="AdminSupport" component={wrap(AdminSupport)} />
            <Stack.Screen name="AdminBroadcast" component={wrap(AdminBroadcast)} />
          </Stack.Navigator>
        </NavigationContainer>
      </View>
      {suspended ? <Suspended /> : null}
    </View>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={c.cream} />
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
            <Root />
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  )
}
