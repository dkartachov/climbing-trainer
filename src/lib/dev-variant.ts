import * as Application from 'expo-application';

/**
 * Whether this is the "CruxWork (Dev)" app. The installed app's ID rather than `__DEV__`, which a
 * development build loses when it runs an EAS update.
 */
export const isDevVariant = Application.applicationId === 'com.hogos.cruxwork.dev';
