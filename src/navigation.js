// Small navigation helper.

import { router } from 'expo-router';

// Go back one screen, or to the Players screen if there's nothing to go back to
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
