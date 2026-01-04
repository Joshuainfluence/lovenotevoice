import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoveNote } from '../types';

const NOTES_KEY = '@LoveNotes';

export const saveNote = async (note: LoveNote): Promise<void> => {
  try {
    const existing = await getAllNotes();
    const updated = [...existing, note];
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save note', e);
  }
};

export const getAllNotes = async (): Promise<LoveNote[]> => {
  try {
    const json = await AsyncStorage.getItem(NOTES_KEY);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    console.error('Failed to load notes', e);
    return [];
  }
};

export const deleteNote = async (id: string): Promise<void> => {
  try {
    const notes = await getAllNotes();
    const filtered = notes.filter(note => note.id !== id);
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to delete note', e);
  }
};