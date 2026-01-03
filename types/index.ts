export interface LoveNote {
  id: string;
  text: string;
  audioUri: string;
  createdAt: string;
  backgroundSound?: 'none' | 'rain' | 'heartbeat' | 'piano';
}