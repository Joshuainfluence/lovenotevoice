import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { saveNote } from '../storage/loveNotesStorage';
import { LoveNote } from '../types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type RootStackParamList = {
  Home: undefined;
  Record: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Record'>;

const BACKGROUND_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Rain', value: 'rain' },
  { label: 'Heartbeat', value: 'heartbeat' },
  { label: 'Soft Piano', value: 'piano' },
] as const;

type BackgroundSound = typeof BACKGROUND_OPTIONS[number]['value'];

export default function RecordScreen({ navigation }: Props) {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [permissionResponse, requestPermission] = Audio.usePermissions();
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [loveText, setLoveText] = useState('');
  const [backgroundSound, setBackgroundSound] = useState<BackgroundSound>('none');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (permissionResponse?.status !== 'granted') {
        const { status } = await requestPermission();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Microphone access is required to record voice notes.');
        }
      }
    })();
  }, [permissionResponse]);

  const startRecording = async () => {
    try {
      if (permissionResponse?.status !== 'granted') return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      await recording.startAsync();
      setRecording(recording);
      setIsRecording(true);
      setAudioUri(null);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording');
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

      // Optional: move file to persistent storage
      if (uri) {
        const newUri = `${FileSystem.documentDirectory}love_note_${Date.now()}.m4a`;
        await FileSystem.moveAsync({ from: uri, to: newUri });
        setAudioUri(newUri);
      }
    } catch (err) {
      console.error('Failed to stop recording', err);
    }
  };

  const playPreview = async () => {
    if (!audioUri || sound) return;

    try {
      const { sound: playbackSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true }
      );
      setSound(playbackSound);

      playbackSound.setOnPlaybackStatusUpdate(status => {
        if (status.isLoaded && status.didJustFinish) {
          playbackSound.unloadAsync();
          setSound(null);
        }
      });
    } catch (err) {
      console.error('Failed to play preview', err);
    }
  };

  const saveLoveNote = async () => {
    if (!audioUri) {
      Alert.alert('No recording', 'Please record something first');
      return;
    }

    if (!loveText.trim()) {
      Alert.alert('Empty message', 'Would you like to add a sweet message?');
      // You can make text optional if you want
    }

    setIsSaving(true);

    const newNote: LoveNote = {
      id: Date.now().toString(),
      text: loveText.trim(),
      audioUri,
      createdAt: new Date().toISOString(),
      backgroundSound,
    };

    await saveNote(newNote);
    setIsSaving(false);

    Alert.alert('Saved!', 'Your love note has been saved ♡', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Record Your Love</Text>

      {/* Recording Controls */}
      <TouchableOpacity
        style={[styles.recordButton, isRecording && styles.recordingActive]}
        onPress={isRecording ? stopRecording : startRecording}
        disabled={!!audioUri || isSaving}
      >
        <Text style={styles.recordText}>
          {isRecording ? '■ STOP' : '● RECORD'}
        </Text>
      </TouchableOpacity>

      {/* Preview */}
      {audioUri && (
        <View style={styles.previewContainer}>
          <TouchableOpacity
            style={styles.previewButton}
            onPress={playPreview}
            disabled={!!sound}
          >
            <Text style={styles.previewText}>
              {sound ? 'Playing...' : 'Listen to your voice ♡'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Love Note Text */}
      <TextInput
        style={styles.input}
        placeholder="Write something sweet..."
        placeholderTextColor="#aaa"
        value={loveText}
        onChangeText={setLoveText}
        multiline
        numberOfLines={4}
        maxLength={300}
      />

      {/* Background Sound Selector (placeholder) */}
      <Text style={styles.label}>Background Sound</Text>
      <View style={styles.pickerContainer}>
        {BACKGROUND_OPTIONS.map(option => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.optionButton,
              backgroundSound === option.value && styles.optionSelected,
            ]}
            onPress={() => setBackgroundSound(option.value)}
          >
            <Text style={[
              styles.optionText,
              backgroundSound === option.value && { color: 'white' },
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveButton, (!audioUri || isSaving) && styles.saveDisabled]}
        onPress={saveLoveNote}
        disabled={!audioUri || isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.saveText}>SAVE LOVE NOTE ♡</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#fff0f5',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#c2185b',
    textAlign: 'center',
    marginBottom: 32,
  },
  recordButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f8bbd0',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 32,
    elevation: 8,
    shadowColor: '#e91e63',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  recordingActive: {
    backgroundColor: '#e91e63',
    transform: [{ scale: 1.08 }],
  },
  recordText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  previewButton: {
    backgroundColor: '#fce4ec',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 30,
  },
  previewText: {
    color: '#c2185b',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  label: {
    fontSize: 16,
    color: '#555',
    marginBottom: 12,
    fontWeight: '500',
  },
  pickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  optionButton: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginBottom: 8,
    marginRight: 8,
  },
  optionSelected: {
    backgroundColor: '#e91e63',
  },
  optionText: {
    color: '#555',
    fontWeight: '500',
  },
  saveButton: {
    backgroundColor: '#e91e63',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    elevation: 6,
  },
  saveDisabled: {
    backgroundColor: '#ccc',
  },
  saveText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});