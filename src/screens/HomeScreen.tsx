import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Audio } from 'expo-av';
import { getAllNotes, deleteNote } from '../storage/loveNotesStorage';
import { LoveNote } from '../types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type RootStackParamList = {
  Home: undefined;
  Record: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const [notes, setNotes] = useState<LoveNote[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const loadNotes = async () => {
    const loaded = await getAllNotes();
    setNotes(loaded.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  };

  useEffect(() => {
    loadNotes();

    const unsubscribe = navigation.addListener('focus', loadNotes);
    return unsubscribe;
  }, [navigation]);

  const playSound = async (uri: string) => {
    if (playingId) return;

    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true }
    );

    setPlayingId(uri); // using uri as temp id for simplicity

    await sound.playAsync();

    sound.setOnPlaybackStatusUpdate(status => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
        setPlayingId(null);
      }
    });
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Note', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(id);
          loadNotes();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={notes}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No love notes yet... 💔</Text>
            <Text>Create your first one!</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.noteCard}>
            <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
            <Text style={styles.text}>{item.text || '(no message)'}</Text>

            <TouchableOpacity
              style={styles.playButton}
              onPress={() => playSound(item.audioUri)}
              disabled={!!playingId}
            >
              <Text style={styles.playText}>
                {playingId === item.audioUri ? 'Playing...' : 'Play Voice ♡'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => handleDelete(item.id)}>
              <Text style={styles.delete}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Record')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff0f5' },
  noteCard: {
    backgroundColor: 'white',
    margin: 12,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  date: { color: '#777', fontSize: 12, marginBottom: 6 },
  text: { fontSize: 16, marginBottom: 12, lineHeight: 22 },
  playButton: {
    backgroundColor: '#f8bbd0',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  playText: { color: '#c2185b', fontWeight: '600' },
  delete: { color: '#d32f2f', textAlign: 'right', fontSize: 13 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  emptyText: { fontSize: 18, color: '#777', marginBottom: 8 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#e91e63',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  fabText: { color: 'white', fontSize: 32, fontWeight: 'bold' },
});