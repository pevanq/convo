import { Redirect } from 'expo-router';

// This file ensures that the (auth) route is properly defined
// and redirects to the Login screen
export default function AuthIndex() {
  return <Redirect href="/(auth)/Login" />;
}
