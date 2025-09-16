import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus } from "react-native";

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  uri: string | null;
  isPlaying: boolean;
  playbackPosition: number;
  playbackDuration: number;
  isBackgroundRecording: boolean;
  isMicrophoneInterrupted: boolean;
  microphoneUnavailableReason: string | null;
  wasRecordingBeforeInterruption: boolean;
}

export interface UseAudioRecorderReturn {
  state: RecordingState;
  startRecording: () => Promise<void>;
  pauseRecording: () => Promise<void>;
  resumeRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  playRecording: (uri: string) => Promise<void>;
  pausePlayback: () => Promise<void>;
  stopPlayback: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;
  clearRecording: () => void;
  error: string | null;
}

export const useAudioRecorder = (): UseAudioRecorderReturn => {
  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    uri: null,
    isPlaying: false,
    playbackPosition: 0,
    playbackDuration: 0,
    isBackgroundRecording: false,
    isMicrophoneInterrupted: false,
    microphoneUnavailableReason: null,
    wasRecordingBeforeInterruption: false,
  });

  const [error, setError] = useState<string | null>(null);
  const appState = useRef(AppState.currentState);
  const durationInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const recording = useRef<Audio.Recording | null>(null);
  const sound = useRef<Audio.Sound | null>(null);
  const microphoneMonitorInterval = useRef<ReturnType<
    typeof setInterval
  > | null>(null);
  const retryRecordingTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  // Timer logic for recording duration
  useEffect(() => {
    if (state.isRecording && !state.isPaused) {
      // Start timer
      durationInterval.current = setInterval(() => {
        setState((prev) => ({
          ...prev,
          duration: prev.duration + 1,
        }));
      }, 1000);
    } else if (durationInterval.current) {
      // Stop timer
      clearInterval(durationInterval.current);
      durationInterval.current = null;
    }

    // Cleanup on unmount
    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = null;
      }
    };
  }, [state.isRecording, state.isPaused]);

  // Request permissions
  const requestPermissions = useCallback(async () => {
    try {
      console.log("Requesting microphone permissions...");

      // Check current permission status first
      const currentStatus = await Audio.getPermissionsAsync();
      console.log("Current permission status:", currentStatus);

      if (currentStatus.granted) {
        console.log("Permissions already granted");
        return;
      }

      // Request permissions with retry for Android
      let granted = false;
      let attempts = 0;
      const maxAttempts = 2; // Reduced to avoid too many prompts

      while (!granted && attempts < maxAttempts) {
        attempts++;
        console.log(`Permission request attempt ${attempts}/${maxAttempts}`);

        const permissionResult = await Audio.requestPermissionsAsync();
        granted = permissionResult.granted;
        console.log("Permission result:", permissionResult);

        if (!granted) {
          console.log("Permission denied, status:", permissionResult.status);
          if (attempts < maxAttempts) {
            console.log("Waiting before retry...");
            await new Promise((resolve) => setTimeout(resolve, 500));
          }
        }
      }

      if (!granted) {
        throw new Error(
          "Microphone permission is required to record audio. Please check your device settings."
        );
      }

      // Wait a bit for permissions to be fully processed on Android
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Reset audio session completely for Android
      console.log("Resetting audio session...");
      try {
        // First, reset to default state
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: false,
        });

        // Wait for reset to complete
        await new Promise((resolve) => setTimeout(resolve, 300));

        // Now set recording mode with background support
        console.log("Setting audio mode for recording...");
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: false,
          staysActiveInBackground: true, // Enable background recording
        });
        console.log("Audio mode set successfully");
      } catch (audioModeError) {
        console.log(
          "Audio mode setting failed, continuing anyway:",
          audioModeError
        );
        // Don't throw here, try to continue with recording
      }
    } catch (err) {
      console.error("Permission error:", err);
      setError("Failed to get microphone permission");
      throw err;
    }
  }, []);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      console.log("Starting recording...");
      setError(null);

      // Request permissions first
      await requestPermissions();

      console.log("Permissions confirmed");

      // Stop any existing playback
      if (sound.current) {
        await sound.current.unloadAsync();
        sound.current = null;
      }

      // Clear any existing timer
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = null;
      }

      // Clean up any existing recording
      if (recording.current) {
        try {
          const status = await recording.current.getStatusAsync();
          if (status.isRecording || status.isDoneRecording) {
            await recording.current.stopAndUnloadAsync();
          }
        } catch (e) {
          console.log("Error cleaning up existing recording:", e);
        }
        recording.current = null;
      }

      // Wait a bit to ensure cleanup is complete
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Create new recording using the older, more reliable API approach
      console.log("Creating recording using older API...");

      // Use the approach from Stack Overflow that works reliably
      recording.current = new Audio.Recording();

      // Try different recording presets in order of preference
      const recordingOptions = [
        {
          name: "HIGH_QUALITY_PRESET",
          options: Audio.RecordingOptionsPresets.HIGH_QUALITY,
        },
        {
          name: "DEFAULT_PRESET",
          options: Audio.RecordingOptionsPresets.DEFAULT,
        },
        {
          name: "LOW_QUALITY_PRESET",
          options: Audio.RecordingOptionsPresets.LOW_QUALITY,
        },
      ];

      let prepareError = null;
      let prepared = false;

      for (const config of recordingOptions) {
        try {
          console.log(`Trying to prepare recording with: ${config.name}`);
          await recording.current.prepareToRecordAsync(config.options);
          console.log(`Recording prepared successfully with ${config.name}`);
          prepared = true;
          break;
        } catch (error) {
          console.log(`${config.name} preparation failed:`, error);
          prepareError = error;
          continue;
        }
      }

      if (!prepared) {
        throw new Error(
          `Failed to prepare recording with any preset. Last error: ${prepareError}`
        );
      }

      // Wait a bit for the recording to be ready
      console.log("Waiting for recording to be ready...");
      await new Promise((resolve) => setTimeout(resolve, 500));

      console.log("Starting recording...");

      // Start recording - monitoring will be handled by the microphone monitoring effect
      await recording.current.startAsync();

      // Wait a moment to ensure it started
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Verify recording started
      const status = await recording.current.getStatusAsync();
      console.log("Recording status:", status);

      if (!status.isRecording) {
        throw new Error(
          "Recording failed to start. Check microphone permissions and ensure no other app is using the microphone."
        );
      }

      console.log("Recording started successfully!");

      setState((prev) => ({
        ...prev,
        isRecording: true,
        isPaused: false,
        duration: 0,
        uri: null,
        isPlaying: false,
        playbackPosition: 0,
        playbackDuration: 0,
        isBackgroundRecording: false,
        isMicrophoneInterrupted: false,
      }));
      console.log("Recording state updated successfully");
    } catch (err) {
      console.error("Failed to start recording:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(`Failed to start recording: ${errorMessage}`);

      // Clean up on error
      if (recording.current) {
        try {
          await recording.current.stopAndUnloadAsync();
        } catch (e) {
          console.log("Error cleaning up recording:", e);
        }
        recording.current = null;
      }

      // Reset state
      setState((prev) => ({
        ...prev,
        isRecording: false,
        isPaused: false,
        duration: 0,
        isBackgroundRecording: false,
        isMicrophoneInterrupted: false,
      }));

      // For Android-specific errors, provide more helpful guidance
      if (
        errorMessage.includes("recording not started") ||
        errorMessage.includes("Start encountered an error")
      ) {
        setError(
          "Android recording failed. Try: 1) Restart the app 2) Check microphone permissions in device settings 3) Close other apps using microphone"
        );
      }
    }
  }, [requestPermissions]);

  // Pause recording
  const pauseRecording = useCallback(async () => {
    try {
      if (state.isRecording && !state.isPaused && recording.current) {
        await recording.current.pauseAsync();
        setState((prev) => ({
          ...prev,
          isPaused: true,
        }));
      }
    } catch (err) {
      setError(`Failed to pause recording: ${err}`);
    }
  }, [state.isRecording, state.isPaused]);

  // Resume recording
  const resumeRecording = useCallback(async () => {
    try {
      if (state.isRecording && state.isPaused && recording.current) {
        await recording.current.startAsync();
        setState((prev) => ({
          ...prev,
          isPaused: false,
        }));
      }
    } catch (err) {
      setError(`Failed to resume recording: ${err}`);
    }
  }, [state.isRecording, state.isPaused]);

  // Stop recording
  const stopRecording = useCallback(async (): Promise<string | null> => {
    try {
      if (state.isRecording && recording.current) {
        console.log("Stopping recording...");

        // Clear the duration timer
        if (durationInterval.current) {
          clearInterval(durationInterval.current);
          durationInterval.current = null;
        }

        // Stop the recorder
        await recording.current.stopAndUnloadAsync();
        const uri = recording.current.getURI();

        console.log("Recording URI:", uri);

        setState((prev) => ({
          ...prev,
          isRecording: false,
          isPaused: false,
          uri: uri,
        }));

        // Save recording info to storage
        if (uri) {
          const recordingInfo = {
            uri: uri,
            duration: state.duration,
            timestamp: new Date().toISOString(),
          };
          await AsyncStorage.setItem(
            "lastRecording",
            JSON.stringify(recordingInfo)
          );
          console.log("Recording info saved to storage:", recordingInfo);
        }

        // Clean up recording reference
        recording.current = null;

        return uri;
      }
      console.log("No active recording to stop");
      return null;
    } catch (err) {
      console.error("Failed to stop recording:", err);
      setError(`Failed to stop recording: ${err}`);
      return null;
    }
  }, [state.isRecording, state.duration]);

  // Play recording
  const playRecording = useCallback(async (uri: string) => {
    try {
      console.log("Playing recording:", uri);
      setError(null);

      // Unload any existing sound
      if (sound.current) {
        await sound.current.unloadAsync();
      }

      // Load and play the audio file
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        (status: any) => {
          if (status.isLoaded) {
            setState((prev) => ({
              ...prev,
              isPlaying: status.isPlaying || false,
              playbackPosition: Math.floor(status.positionMillis || 0),
              playbackDuration: Math.floor(status.durationMillis || 0),
            }));
          }
        }
      );

      sound.current = newSound;

      setState((prev) => ({
        ...prev,
        isPlaying: true,
        uri,
      }));
      console.log("Playback started");
    } catch (err) {
      console.error("Failed to play recording:", err);
      setError(`Failed to play recording: ${err}`);
    }
  }, []);

  // Pause playback
  const pausePlayback = useCallback(async () => {
    try {
      if (sound.current) {
        await sound.current.pauseAsync();
        setState((prev) => ({
          ...prev,
          isPlaying: false,
        }));
      }
    } catch (err) {
      setError(`Failed to pause playback: ${err}`);
    }
  }, []);

  // Stop playback
  const stopPlayback = useCallback(async () => {
    try {
      if (sound.current) {
        await sound.current.stopAsync();
        setState((prev) => ({
          ...prev,
          isPlaying: false,
          playbackPosition: 0,
        }));
      }
    } catch (err) {
      setError(`Failed to stop playback: ${err}`);
    }
  }, []);

  // Seek to position
  const seekTo = useCallback(async (position: number) => {
    try {
      if (sound.current) {
        await sound.current.setPositionAsync(position);
        setState((prev) => ({
          ...prev,
          playbackPosition: position,
        }));
      }
    } catch (err) {
      setError(`Failed to seek: ${err}`);
    }
  }, []);

  // Clear recording
  const clearRecording = useCallback(() => {
    // Clear timers and intervals
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
      durationInterval.current = null;
    }
    if (microphoneMonitorInterval.current) {
      clearInterval(microphoneMonitorInterval.current);
      microphoneMonitorInterval.current = null;
    }
    if (retryRecordingTimeout.current) {
      clearTimeout(retryRecordingTimeout.current);
      retryRecordingTimeout.current = null;
    }

    setState({
      isRecording: false,
      isPaused: false,
      duration: 0,
      uri: null,
      isPlaying: false,
      playbackPosition: 0,
      playbackDuration: 0,
      isBackgroundRecording: false,
      isMicrophoneInterrupted: false,
      microphoneUnavailableReason: null,
      wasRecordingBeforeInterruption: false,
    });
    setError(null);
  }, []);

  // Enhanced app state handling for background recording
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      console.log(
        `App state changing from ${appState.current} to ${nextAppState}`
      );

      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App has come to the foreground
        console.log("App came to foreground");
        setState((prev) => ({
          ...prev,
          isBackgroundRecording: false,
        }));
      } else if (
        appState.current === "active" &&
        nextAppState.match(/inactive|background/)
      ) {
        // App has gone to the background
        console.log("App went to background");
        if (
          state.isRecording &&
          !state.isPaused &&
          !state.isMicrophoneInterrupted
        ) {
          // Continue recording in background if microphone is available
          setState((prev) => ({
            ...prev,
            isBackgroundRecording: true,
          }));
        }
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, [state.isRecording, state.isPaused, state.isMicrophoneInterrupted]);

  // Microphone availability monitoring
  const startMicrophoneMonitoring = useCallback(() => {
    if (microphoneMonitorInterval.current) {
      clearInterval(microphoneMonitorInterval.current);
    }

    console.log("Starting microphone availability monitoring...");

    microphoneMonitorInterval.current = setInterval(async () => {
      if (recording.current && state.isRecording) {
        try {
          const status = await recording.current.getStatusAsync();

          if (!status.isRecording && !state.isPaused) {
            // Recording unexpectedly stopped - microphone was taken by another app
            console.log(
              "Microphone interruption detected - recording was stopped by another app"
            );

            setState((prev) => ({
              ...prev,
              isPaused: true,
              isMicrophoneInterrupted: true,
              microphoneUnavailableReason:
                "Microphone is being used by another application",
              wasRecordingBeforeInterruption: true,
            }));

            // Clear any existing retry timeout
            if (retryRecordingTimeout.current) {
              clearTimeout(retryRecordingTimeout.current);
            }

            // Try to resume recording periodically
            const attemptResume = async () => {
              try {
                console.log("Attempting to resume recording...");

                // Check if we can start recording again
                const testRecording = new Audio.Recording();
                await testRecording.prepareToRecordAsync(
                  Audio.RecordingOptionsPresets.HIGH_QUALITY
                );
                await testRecording.startAsync();

                // If we reach here, microphone is available again
                await testRecording.stopAndUnloadAsync();

                console.log(
                  "Microphone is available again - resuming recording"
                );

                // Resume the actual recording
                if (recording.current) {
                  await recording.current.startAsync();
                  setState((prev) => ({
                    ...prev,
                    isPaused: false,
                    isMicrophoneInterrupted: false,
                    microphoneUnavailableReason: null,
                    wasRecordingBeforeInterruption: false,
                  }));
                }
              } catch (resumeError) {
                console.log(
                  "Microphone still unavailable, will retry...",
                  resumeError
                );
                // Schedule another attempt
                retryRecordingTimeout.current = setTimeout(attemptResume, 3000);
              }
            };

            // Start attempting to resume after a short delay
            retryRecordingTimeout.current = setTimeout(attemptResume, 2000);
          }
        } catch (error) {
          console.log("Error checking recording status:", error);
        }
      }
    }, 1000); // Check every second for more responsive detection
  }, [state.isRecording, state.isPaused]);

  // Stop microphone monitoring
  const stopMicrophoneMonitoring = useCallback(() => {
    if (microphoneMonitorInterval.current) {
      console.log("Stopping microphone monitoring");
      clearInterval(microphoneMonitorInterval.current);
      microphoneMonitorInterval.current = null;
    }
    if (retryRecordingTimeout.current) {
      clearTimeout(retryRecordingTimeout.current);
      retryRecordingTimeout.current = null;
    }
  }, []);

  // Start monitoring when recording begins
  useEffect(() => {
    if (state.isRecording) {
      startMicrophoneMonitoring();
    } else {
      stopMicrophoneMonitoring();
    }

    return () => {
      stopMicrophoneMonitoring();
    };
  }, [state.isRecording, startMicrophoneMonitoring, stopMicrophoneMonitoring]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Stop monitoring
      stopMicrophoneMonitoring();

      if (recording.current) {
        recording.current.stopAndUnloadAsync();
      }
      if (sound.current) {
        sound.current.unloadAsync();
      }

      // Clear all timers and intervals
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, [stopMicrophoneMonitoring]);

  return {
    state,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    playRecording,
    pausePlayback,
    stopPlayback,
    seekTo,
    clearRecording,
    error,
  };
};
