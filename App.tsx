// import { StatusBar } from 'expo-status-bar';
// import { StyleSheet, Text, View } from 'react-native';

// export default function App() {
//   return (
//     <View style={styles.container}>
//       <Text>Open up App.js to start working on your app!</Text>
//       <StatusBar style="auto" />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
// });

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Audio } from 'expo-av';

export default function App() {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [permissionResponse, requestPermission] = Audio.usePermissions();
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [loveText, setLoveText] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Request microphone permission on mount
  useEffect(() => {
    (async () => {
      const { status } = await requestPermission();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow microphone access to record voice notes.');
      }
    })();
  }, []);

  const startRecording = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const newRecording = new Audio.Recording();
      await newRecording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await newRecording.startAsync();
      
      setRecording(newRecording);
      setIsRecording(true);
      setAudioUri(null);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Could not start recording');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setAudioUri(uri);
      setIsRecording(false);
      setRecording(null);
    } catch (err) {
      console.error('Failed to stop recording', err);
    }
  };

  const playRecording = async () => {
    if (!audioUri || isPlaying) return;

    try {
      const { sound: playback } = await Audio.Sound.createAsync(
        { uri: audioUri! },
        { shouldPlay: true }
      );
      setSound(playback);
      setIsPlaying(true);

      playback.setOnPlaybackStatusUpdate(status => {
        if (status.isLoaded && status.didJustFinish) {
          playback.unloadAsync();
          setSound(null);
          setIsPlaying(false);
        }
      });
    } catch (err) {
      console.error('Failed to play', err);
      Alert.alert('Error', 'Could not play recording');
    }
  };

  const saveNote = () => {
    if (!audioUri) {
      Alert.alert("No recording", "Please record something first ♡");
      return;
    }

    setIsSaving(true);
    // Here we just simulate saving - in real app you'd use AsyncStorage
    setTimeout(() => {
      Alert.alert(
        "Saved! ♡",
        `Your love note was saved:\n\n${loveText || "(no message)"}\n\nVoice recorded!`,
        [{ text: "OK" }]
      );
      setIsSaving(false);
      // Reset for next note
      setAudioUri(null);
      setLoveText('');
    }, 800);
  };

  return (
    <ScrollView style={styles.container}>
      <StatusBar style="dark" />

      <Text style={styles.title}>Love Notes & Voice 💕</Text>
      <Text style={styles.subtitle}>Record your feelings for someone special</Text>

      {/* Record Button */}
      <TouchableOpacity
        style={[styles.bigButton, isRecording && styles.recordingActive]}
        onPress={isRecording ? stopRecording : startRecording}
        disabled={!!audioUri}
      >
        <Text style={styles.buttonText}>
          {isRecording ? '■ STOP RECORDING' : '● START RECORDING'}
        </Text>
      </TouchableOpacity>

      {/* Preview + Play */}
      {audioUri && (
        <>
          <TouchableOpacity
            style={styles.playButton}
            onPress={playRecording}
            disabled={isPlaying}
          >
            <Text style={styles.playText}>
              {isPlaying ? 'Playing...' : '♡ Listen to your voice ♡'}
            </Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="Write something sweet..."
            placeholderTextColor="#aaa"
            value={loveText}
            onChangeText={setLoveText}
            multiline
            numberOfLines={4}
          />

          <TouchableOpacity
            style={[styles.saveButton, (!audioUri || isSaving) && styles.disabled]}
            onPress={saveNote}
            disabled={!audioUri || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.saveText}>SAVE THIS LOVE NOTE ♡</Text>
            )}
          </TouchableOpacity>
        </>
      )}

      {audioUri && (
        <Text style={styles.info}>
          Recording saved temporarily! (will be lost when app restarts)
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff0f5',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#c2185b',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    marginBottom: 40,
  },
  bigButton: {
    backgroundColor: '#f8bbd0',
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    elevation: 8,
  },
  recordingActive: {
    backgroundColor: '#e91e63',
    transform: [{ scale: 1.05 }],
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  playButton: {
    backgroundColor: '#fce4ec',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 24,
  },
  playText: {
    color: '#c2185b',
    fontSize: 18,
    fontWeight: '600',
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
    marginBottom: 24,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#e91e63',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 16,
  },
  disabled: {
    backgroundColor: '#ccc',
  },
  saveText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  info: {
    textAlign: 'center',
    color: '#777',
    fontSize: 13,
    marginTop: 20,
  },
});

