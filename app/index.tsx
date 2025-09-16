import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAudioRecorder } from "../hooks/useAudioRecorder";

export default function AudioRecorderWithPlayback() {
  const {
    state,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    playRecording,
    pausePlayback,
    stopPlayback,
    clearRecording,
    error,
  } = useAudioRecorder();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const handleStartRecording = async () => {
    try {
      await startRecording();
    } catch (err) {
      console.error("Start recording error:", err);
      Alert.alert("Error", "Failed to start recording");
    }
  };

  const handlePauseRecording = async () => {
    try {
      await pauseRecording();
    } catch (err) {
      console.error("Pause recording error:", err);
      Alert.alert("Error", "Failed to pause recording");
    }
  };

  const handleResumeRecording = async () => {
    try {
      await resumeRecording();
    } catch (err) {
      console.error("Resume recording error:", err);
      Alert.alert("Error", "Failed to resume recording");
    }
  };

  const handleStopRecording = async () => {
    try {
      const uri = await stopRecording();
      if (uri) {
        Alert.alert("Success", "Recording saved successfully!");
      }
    } catch (err) {
      console.error("Stop recording error:", err);
      Alert.alert("Error", "Failed to stop recording");
    }
  };

  const handlePlayRecording = async () => {
    if (state.uri) {
      try {
        await playRecording(state.uri);
      } catch (err) {
        console.error("Play recording error:", err);
        Alert.alert("Error", "Failed to play recording");
      }
    }
  };

  const handlePausePlayback = async () => {
    try {
      await pausePlayback();
    } catch (err) {
      console.error("Pause playback error:", err);
      Alert.alert("Error", "Failed to pause playback");
    }
  };

  const handleStopPlayback = async () => {
    try {
      await stopPlayback();
    } catch (err) {
      console.error("Stop playback error:", err);
      Alert.alert("Error", "Failed to stop playback");
    }
  };

  const handleClearRecording = () => {
    clearRecording();
  };

  const getStatusText = () => {
    if (state.isRecording) {
      if (state.isMicrophoneInterrupted) {
        return "Recording Paused - Microphone in Use";
      }
      if (state.isBackgroundRecording) {
        return "Recording in Background...";
      }
      return state.isPaused ? "Recording Paused" : "Recording...";
    }
    return state.uri ? "Recording Complete" : "Ready to Record";
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Audio Recorder</Text>

        {error && <Text style={styles.errorText}>Error: {error}</Text>}

        {/* Recording Status */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>{getStatusText()}</Text>
          {state.isRecording && (
            <Text style={styles.timerText}>{formatTime(state.duration)}</Text>
          )}

          {/* Background Recording Indicator */}
          {state.isBackgroundRecording && (
            <View style={styles.backgroundIndicator}>
              <Text style={styles.backgroundText}>
                🔄 Recording continues in background
              </Text>
            </View>
          )}

          {/* Microphone Interruption Indicator */}
          {state.isMicrophoneInterrupted && (
            <View style={styles.interruptionIndicator}>
              <Text style={styles.interruptionText}>
                🎤{" "}
                {state.microphoneUnavailableReason ||
                  "Microphone is being used by another app"}{" "}
                - will resume when available
              </Text>
            </View>
          )}
        </View>

        {/* Recording Controls */}
        <View style={styles.controlsContainer}>
          {!state.isRecording && !state.uri && (
            <TouchableOpacity
              style={[styles.button, styles.startButton]}
              onPress={handleStartRecording}
            >
              <Text style={styles.buttonText}>Start Recording</Text>
            </TouchableOpacity>
          )}

          {state.isRecording && !state.isPaused && (
            <TouchableOpacity
              style={[styles.button, styles.pauseButton]}
              onPress={handlePauseRecording}
            >
              <Text style={styles.buttonText}>Pause</Text>
            </TouchableOpacity>
          )}

          {state.isRecording && state.isPaused && (
            <TouchableOpacity
              style={[styles.button, styles.resumeButton]}
              onPress={handleResumeRecording}
            >
              <Text style={styles.buttonText}>Resume</Text>
            </TouchableOpacity>
          )}

          {state.isRecording && (
            <TouchableOpacity
              style={[styles.button, styles.stopButton]}
              onPress={handleStopRecording}
            >
              <Text style={styles.buttonText}>Stop Recording</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Playback Controls - Show only when recording is complete */}
        {state.uri && (
          <View style={styles.playbackContainer}>
            <Text style={styles.playbackTitle}>Playback Controls</Text>

            <View style={styles.playbackControls}>
              {!state.isPlaying ? (
                <TouchableOpacity
                  style={[styles.button, styles.playButton]}
                  onPress={handlePlayRecording}
                >
                  <Text style={styles.buttonText}>Play</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.button, styles.pauseButton]}
                  onPress={handlePausePlayback}
                >
                  <Text style={styles.buttonText}>Pause</Text>
                </TouchableOpacity>
              )}

              {state.isPlaying && (
                <TouchableOpacity
                  style={[styles.button, styles.stopButton]}
                  onPress={handleStopPlayback}
                >
                  <Text style={styles.buttonText}>Stop</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.button, styles.clearButton]}
                onPress={handleClearRecording}
              >
                <Text style={styles.buttonText}>Clear</Text>
              </TouchableOpacity>
            </View>

            {/* Playback Progress */}
            {state.isPlaying && (
              <View style={styles.progressContainer}>
                <Text style={styles.progressText}>
                  {formatTime(Math.floor(state.playbackPosition / 1000))} /{" "}
                  {formatTime(Math.floor(state.playbackDuration / 1000))}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    paddingTop: 50, // Add padding to account for status bar
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  errorText: {
    color: "red",
    textAlign: "center",
    marginBottom: 20,
    fontSize: 16,
  },
  statusContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  statusText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  timerText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#007AFF",
  },
  controlsContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  playbackContainer: {
    alignItems: "center",
  },
  playbackTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  playbackControls: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 120,
    alignItems: "center",
  },
  startButton: {
    backgroundColor: "#4CAF50",
  },
  pauseButton: {
    backgroundColor: "#FF9800",
  },
  resumeButton: {
    backgroundColor: "#2196F3",
  },
  stopButton: {
    backgroundColor: "#F44336",
  },
  playButton: {
    backgroundColor: "#4CAF50",
  },
  clearButton: {
    backgroundColor: "#9E9E9E",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  progressContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  progressText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
  },
  backgroundIndicator: {
    backgroundColor: "#E3F2FD",
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#2196F3",
  },
  backgroundText: {
    color: "#1976D2",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  interruptionIndicator: {
    backgroundColor: "#FFF3E0",
    padding: 8,
    borderRadius: 8,
    marginTop: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#FF9800",
  },
  interruptionText: {
    color: "#F57C00",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
});
