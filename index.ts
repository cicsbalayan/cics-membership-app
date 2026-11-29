// Background tasks have to be defined before the app mounts, including when
// Android or iOS starts the app headless just to run them.
import "./src/lib/background-sync"

// Register the app through Expo Router. Keep this import last.
import "expo-router/entry"
