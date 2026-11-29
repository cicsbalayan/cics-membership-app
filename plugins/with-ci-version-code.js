const { withAppBuildGradle } = require("expo/config-plugins")

/**
 * Lets CI set the Android versionCode without editing android/ by hand:
 *   ./gradlew assembleRelease -PappVersionCode=<run number>
 * Each build then counts up, so Android installs it as an update over the
 * previous one. Without the property it stays 1, as before.
 */
module.exports = function withCiVersionCode(config) {
  return withAppBuildGradle(config, (config) => {
    config.modResults.contents = config.modResults.contents.replace(
      /versionCode \d+/,
      'versionCode((findProperty("appVersionCode") ?: "1").toInteger())'
    )
    return config
  })
}
