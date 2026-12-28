const { withGradleProperties } = require('expo/config-plugins');

/**
 * Sets the Android target SDK. React Native 0.89 raised its default from 36 to 37. An app that
 * targets 37 cannot reach a server on the local network without the runtime permission
 * ACCESS_LOCAL_NETWORK, which this app does not request yet: a self-hosted server on the home
 * network would look unreachable. Raise the target together with that request.
 */
module.exports = function withAndroidTargetSdk(config, { targetSdkVersion }) {
  const key = 'android.targetSdkVersion';
  return withGradleProperties(config, (gradle) => {
    gradle.modResults = gradle.modResults.filter(
      (item) => item.type !== 'property' || item.key !== key,
    );
    gradle.modResults.push({ type: 'property', key, value: String(targetSdkVersion) });
    return gradle;
  });
};
