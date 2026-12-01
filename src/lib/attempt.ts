import { Alert } from 'react-native';

/**
 * Runs something that can fail, like a save, and tells the user if it does. Resolves to whether it
 * worked, so callers only move on when it did.
 */
export async function attempt(action: () => Promise<unknown>, failure = 'Couldn’t save that'): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (error) {
    console.error(error);
    Alert.alert(failure, 'Something went wrong. Please try again.');
    return false;
  }
}
