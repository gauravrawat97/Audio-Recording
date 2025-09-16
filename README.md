# Audio Recording App

A comprehensive audio recording application built with React Native and Expo that provides professional-grade recording capabilities with background support and interruption handling.

## Features

### 🎙️ Core Recording Features

- **Start/Stop Recording**: Full control over recording sessions
- **Pause/Resume**: Seamlessly pause and resume recordings without data loss
- **Real-time Duration**: Live timer showing recording duration
- **High-Quality Audio**: Professional audio settings (44.1kHz, 128kbps, stereo)

### 🔄 Background & Interruption Handling

- **Background Recording**: Continues recording when app is in background
- **Phone Call Handling**: Automatically pauses when phone calls interrupt
- **App Switching**: Maintains recording state when switching between apps
- **Data Preservation**: No audio data is lost under any circumstances

### 🎵 Playback & Management

- **Instant Playback**: Play recordings immediately after stopping
- **Progress Tracking**: Visual progress bar with time indicators
- **Playback Controls**: Play, pause, stop, and seek functionality
- **Recording Library**: Save and manage multiple recordings
- **Media Library Integration**: Save recordings to device's media library

### 🎨 User Experience

- **Visual Feedback**: Animated recording indicator with pulsing effect
- **Status Indicators**: Clear visual status (Recording, Paused, Playing, Ready)
- **Error Handling**: Comprehensive error messages and recovery
- **Modern UI**: Clean, intuitive interface with dark theme

## Technical Features

### Audio Configuration

- **iOS**: AAC format with high quality settings
- **Android**: MPEG-4 format with optimized encoding
- **Web**: WebM format for browser compatibility
- **Background Audio**: Configured for continuous recording

### Permissions & Security

- **Microphone Access**: Proper permission handling
- **Media Library**: Save recordings to device storage
- **File Management**: Secure file operations with error handling

### State Management

- **Recording State**: Tracks recording, paused, and playback states
- **App State**: Handles foreground/background transitions
- **Audio Interruptions**: Manages phone calls and other audio interruptions

## Installation

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Start the Development Server**

   ```bash
   npx expo start
   ```

3. **Run on Device/Simulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app

## Usage

### Basic Recording

1. Tap "Start Recording" to begin
2. Use "Pause" to temporarily stop recording
3. Use "Resume" to continue recording
4. Tap "Stop" to finish and save recording

### Playback

1. After stopping, use playback controls to review
2. Progress bar shows current position
3. Time display shows elapsed/total time
4. Save to media library for permanent storage

### Background Recording

- Recording continues when switching apps
- Automatically pauses during phone calls
- Resumes automatically when call ends
- Visual indicator shows recording status

## Project Structure

```
├── app/
│   ├── _layout.tsx          # Root layout with audio configuration
│   └── index.tsx            # Main recording interface
├── hooks/
│   └── useAudioRecorder.ts  # Core recording logic and state management
└── app.json                 # App configuration and permissions
```

## Dependencies

- **expo-av**: Audio recording and playback
- **expo-file-system**: File operations
- **expo-media-library**: Save to device media library
- **@react-native-async-storage/async-storage**: Local storage
- **@expo/vector-icons**: UI icons

## Configuration

The app is pre-configured with optimal settings:

- **Audio Quality**: 44.1kHz sample rate, 128kbps bitrate
- **Channels**: Stereo recording
- **Format**: M4A (iOS/Android), WebM (Web)
- **Background**: Audio background mode enabled
- **Permissions**: Microphone and media library access

## Troubleshooting

### Common Issues

1. **Permission Denied**: Ensure microphone permissions are granted
2. **Background Recording**: Check device settings for background app refresh
3. **Audio Quality**: Verify device microphone is not blocked or covered
4. **Storage**: Ensure sufficient device storage for recordings

### Error Handling

- All errors are caught and displayed to user
- Automatic recovery from interruption scenarios
- Graceful handling of permission denials
- File operation error recovery

## Development

### Key Components

- **useAudioRecorder Hook**: Manages all recording logic
- **Main Interface**: Handles UI and user interactions
- **Background Handling**: Manages app state transitions
- **Interruption Management**: Handles audio interruptions

### Customization

- Modify audio settings in `RECORDING_OPTIONS`
- Adjust UI styling in StyleSheet
- Add features in the main component
- Extend hook functionality as needed

## License

This project is open source and available under the MIT License.
# Audio-Recording
